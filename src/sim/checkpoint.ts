import { alijoValido } from './alijoPatio';
// Un relevo necesita estado de *reglas*, no la foto compacta y redondeada para el dibujo.
import type { GameConfig } from '../config';
import type { GameState } from './types';
import { ensayoValido } from './validar-rebote';
import { Game, WINDUP } from './game';

export interface Checkpoint {
  version: 1;
  mapa: string;
  nivel: number;
  reglas: string;
  state: Omit<GameState,'events'>;
}

// Marca de compatibilidad; NO es una firma, prueba de identidad ni protección antitrampas.
function huella(cfg: GameConfig) {
  let h=2166136261;
  for (const c of JSON.stringify(cfg.patio ? [cfg, WINDUP] : cfg)) h=Math.imul(h^c.charCodeAt(0),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}

export function crearCheckpoint(game: Game): Checkpoint {
  // Los eventos son salidas de un paso ya ejecutado; reproducirlos duplicaría sonido, efectos o resultados.
  const {events: _salidas, ...state}=game.state;
  return {version:1,mapa:game.cfg.mapa.id,nivel:game.cfg.nivel,reglas:huella(game.cfg),state:structuredClone(state)};
}

type Obj = Record<string,unknown>;
function requireValue(ok: unknown): asserts ok {
  if(!ok) throw new Error('Checkpoint ausente, incompatible o inválido.');
}
function obj(value: unknown): Obj {
  requireValue(value!==null && typeof value==='object' && !Array.isArray(value));
  const proto=Object.getPrototypeOf(value);
  requireValue(proto===Object.prototype || proto===null);
  return value as Obj;
}
function keys(o: Obj, required: string, optional = '') {
  const req=required.split(' '), allow=new Set([...req,...optional.split(' ').filter(Boolean)]);
  requireValue(req.every(k=>Object.hasOwn(o,k)) && Object.keys(o).every(k=>allow.has(k)));
}
function list(v: unknown, max: number) {
  requireValue(Array.isArray(v) && v.length<=max);
  return v as unknown[];
}
function num(v: unknown, lo=-1e12, hi=1e12): v is number {
  return typeof v==='number' && Number.isFinite(v) && v>=lo && v<=hi;
}
function int(v: unknown, lo=0, hi=0x7fffffff): v is number {
  return num(v,lo,hi) && Number.isInteger(v);
}
function known(v: unknown, choices: object): v is string {
  return typeof v==='string' && Object.hasOwn(choices,v);
}
function validateState(raw: unknown, cfg: GameConfig): asserts raw is Checkpoint['state'] {
  const s=obj(raw);
  keys(s,'time phase phaseTimer wave scrap radioHp radioMax upgrades offer ready players zombies rockets pieces spawnQueue spawnTimer nextZombieId rng kills gridVersion','ensayoRebote alijo fuerte');
  requireValue(cfg.fuerte===Object.hasOwn(s,'fuerte'));
  requireValue(num(s.time,0) && ['preparacion','oleada','victoria','derrota'].includes(String(s.phase)) &&
    num(s.phaseTimer) && int(s.wave,0,cfg.oleadas.total-1) && num(s.scrap,0) && num(s.radioMax,1) && num(s.radioHp,0,s.radioMax) &&
    num(s.spawnTimer) && int(s.nextZombieId,1) && int(s.rng,-2147483648,2147483647) && int(s.kills) && int(s.gridVersion));
  const upgrades=obj(s.upgrades);
  for(const [id,n] of Object.entries(upgrades)) requireValue(known(id,cfg.mejoras) && int(n,0,cfg.mejoras[id as keyof typeof cfg.mejoras].max));
  if(s.offer!==null) {
    const offer=list(s.offer,3);
    requireValue(offer.length>0 && offer.every(id=>known(id,cfg.mejoras)) && new Set(offer).size===offer.length);
  }
  const ready=list(s.ready,2);
  requireValue(ready.every(v=>int(v,0,1)) && new Set(ready).size===ready.length);
  const position=(p: Obj) => num(p.x,-2,cfg.mapa.ancho+2) && num(p.y,-2,cfg.mapa.alto+2);
  const names=new Set<string>(), slots=new Set<number>(), ids=new Set<number>();
  for(const rawPlayer of list(s.players,2)){
    const p=obj(rawPlayer);keys(p,'id slot x y aim cooldown weapon ammo','recarga');
    requireValue((p.recarga===undefined||cfg.fuerte&&num(p.recarga,0,2)) &&
      (cfg.fuerte?p.weapon!=='pistola':p.weapon!=='metralleta'&&p.weapon!=='granada'));
    requireValue(typeof p.id==='string' && p.id.length>0 && p.id.length<=128 && !names.has(p.id) &&
      int(p.slot,0,1) && !slots.has(p.slot) && position(p) && num(p.aim) && num(p.cooldown) && known(p.weapon,cfg.armas));
    slots.add(p.slot);names.add(p.id);
    const ammo=obj(p.ammo);keys(ammo,Object.keys(cfg.armas).join(' '));
    requireValue(Object.values(ammo).every(v=>int(v,-1)));
  }
  const registerId=(id:unknown) => {
    requireValue(int(id,1,(s.nextZombieId as number)-1)&&!ids.has(id));
    ids.add(id);
  };
  if(cfg.fuerte){
    const h=obj(s.fuerte);
    keys(h,'granadas racha mejor margen premios jefe carga aturdido reposo interrumpido estallidos');
    for(const k of ['racha','mejor','premios','interrumpido','estallidos'])requireValue(int(h[k]));
    for(const k of ['margen','carga','aturdido','reposo'])requireValue(num(h[k],0,10));
    requireValue(int(h.jefe,-1,(s.nextZombieId as number)-1)&&
      (h.jefe<=0||list(s.zombies,4096).some(z=>obj(z).id===h.jefe&&obj(z).kind==='bruto')));
    for(const rawGrenade of list(h.granadas,24)){
      const g=obj(rawGrenade);keys(g,'id x y tx ty restante vuelo');registerId(g.id);
      requireValue(position(g)&&num(g.tx,0,cfg.mapa.ancho)&&num(g.ty,0,cfg.mapa.alto)&&
        num(g.vuelo,.1,2)&&num(g.restante,0,g.vuelo));
    }
  }
  const pieces=obj(s.pieces), area=cfg.mapa.ancho*cfg.mapa.alto;
  for(const rawZombie of list(s.zombies,4096)){
    const z=obj(rawZombie);keys(z,'id kind x y hp maxHp attackCd mode slowed slowTimer heading','selfDestruct lanzamientoUsado windup');
    requireValue(z.lanzamientoUsado===undefined||(cfg.patio&&z.kind==='lanzador'&&z.lanzamientoUsado===true));
    registerId(z.id);
    requireValue(known(z.kind,cfg.zombis) && (cfg.patio||z.kind!=='lanzador') && position(z) && num(z.maxHp,1) && num(z.hp,0,z.maxHp) &&
      num(z.attackCd) && num(z.slowTimer) && num(z.heading) && ['andar','barricada','radio'].includes(String(z.mode)) &&
      typeof z.slowed==='boolean' && (z.selfDestruct===undefined||typeof z.selfDestruct==='boolean'));
    if (z.windup !== undefined) {
      const w = obj(z.windup);
      keys(w, 'duration remaining target');
      const duration = WINDUP[z.kind as keyof typeof WINDUP];
      requireValue(cfg.patio && duration > 0 && w.duration === duration &&
        num(w.remaining, 0, duration) && num(z.attackCd, 0, duration + 1e-8) &&
        ((z.mode === 'radio' && w.target === -1) ||
          (z.mode === 'barricada' && int(w.target, 0, area - 1) && cfg.piezas[obj(pieces[w.target]).kind as keyof typeof cfg.piezas]?.bloquea)));
    }
  }
  for(const rawRocket of list(s.rockets,1024)){
    const r=obj(rawRocket);keys(r,'id slot x y dx dy dist');registerId(r.id);
    requireValue(int(r.slot,0,1) && position(r) && num(r.dx,-1,1) && num(r.dy,-1,1) && num(r.dist,0));
  }
  requireValue(Object.keys(pieces).length<=area);
  for(const [cell,value] of Object.entries(pieces)){
    const p=obj(value);keys(p,'kind hp owner','cd aim builderId sos');
    if(p.sos!==undefined){
      const b=obj(p.sos);keys(b,'x y fase ticks ids');
      const activos=list(b.ids,3);
      requireValue(cfg.patio&&p.kind==='baliza'&&b.x===Number(cell)%cfg.mapa.ancho&&b.y===Math.floor(Number(cell)/cfg.mapa.ancho)&&
        (b.fase==='pulso'&&int(b.ticks,0,89)||b.fase==='agotada'&&b.ticks===90&&!activos.length)&&
        activos.every(id=>int(id,1,(s.nextZombieId as number)-1))&&new Set(activos).size===activos.length);
    }
    requireValue(int(Number(cell),0,area-1) && String(Number(cell))===cell && known(p.kind,cfg.piezas) && (cfg.fuerte||p.kind!=='mina') && (cfg.patio&&!cfg.fuerte||p.kind!=='baliza') && num(p.hp,0) &&
      int(p.owner,0,1) && (p.builderId===undefined || (typeof p.builderId==='string' && p.builderId.length>0 && p.builderId.length<=128)) && (p.cd===undefined||num(p.cd)) && (p.aim===undefined||num(p.aim)));
  }
  requireValue(list(s.spawnQueue,4096).every(kind=>known(kind,cfg.zombis)&&(cfg.patio||kind!=='lanzador')));
}

/** Recibe siempre una configuración de confianza local. La sesión debe validar remitente, época y secuencia. */
export function restaurarCheckpoint(raw: unknown, cfg: GameConfig): Game {
  const c=obj(raw);keys(c,'version mapa nivel reglas state');
  requireValue(c.version===1 && c.mapa===cfg.mapa.id && c.nivel===cfg.nivel && c.reglas===huella(cfg));
  validateState(c.state,cfg);
  if (Object.hasOwn(c.state, 'alijo')) requireValue(cfg.patio &&
    alijoValido(c.state.alijo,c.state.wave,c.state.phase));
  const game=new Game(cfg,1); // Mundo y cachés de rutas nuevos, nunca los del anfitrión anterior.
  if(Object.hasOwn(c.state,'ensayoRebote')) requireValue(ensayoValido(
    c.state.ensayoRebote,game,c.state.phase,c.state.zombies,0,c.state.nextZombieId-1));
  game.setState({...structuredClone(c.state),events:[]});
  return game;
}
