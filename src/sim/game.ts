import { cargar, cerrarPaso, elegirCartas, esJefe, frente, interrumpir, lanzarGranada, montarFuerte, pasoCarga,
  pasoExplosivos, pasoJefe, prepararJefe, SOLO_FUERTE } from './fuerte';
import { opcionesAlijo } from './alijoPatio';
import { emitirSOS, nuevaBaliza, pasoSOS, SOS } from './baliza';
import { prepararRebote, pasoRebote, poseRebote, REBOTE } from './rebote';
// Reglas de partida, sin Three.js ni DOM. Se usan igual en local y en el anfitrión online.
import { CONFIG, FUERTE, type GameConfig, type PieceKind, type UpgradeId, type WeaponKind, type ZombieKind } from '../config';
import { hpMultiplier, isBossWave, waveBrief, waveInterval } from './waves';
import { YardMap } from './grid';
import { computeFlowField, diagonalFree, DIRS, INF } from './pathing';
import type { BuildBlock, Command, GameState, PlayerInput, ZombieState } from './types';

export const BUILD_REACH = CONFIG.economia.alcanceDesmontaje;

/** Segundos de aviso antes del impacto en Patio. El hinchado revienta al contacto. */
export const WINDUP: Readonly<Record<ZombieKind, number>> = {
  comun: 0.30, corredor: 0.15, bruto: 0.55, lanzador: 0.35, hinchado: 0,
};

function rand(state: GameState) {
  // mulberry32: aleatorio reproducible guardado en el propio estado.
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Punto resuelto por la autoridad; sin dependencias de navegador ni física externa. */
export type PlayerResolver = (x: number, y: number, dx: number, dy: number) => { x: number; y: number };

export class Game {
  resolvePlayerMove?: PlayerResolver;
  readonly cfg: GameConfig;
  readonly map: YardMap;
  state!: GameState;
  private flow = new Map<ZombieKind, { version: number; dist: Float64Array }>();

  constructor(cfg: GameConfig = CONFIG, seed = 12345) {
    this.cfg = cfg;
    this.map = new YardMap(cfg);
    this.reset(seed);
  }

  reset(seed = (Math.random() * 1e9) | 0) {
    const prevPlayers = this.state?.players.map((p) => ({ id: p.id, slot: p.slot })) ?? [];
    this.state = {
      time: 0,
      phase: 'preparacion',
      phaseTimer: this.cfg.tiempos.preparacionInicial,
      wave: 0,
      scrap: this.cfg.economia.chatarraInicial,
      radioHp: this.cfg.radio.vida,
      radioMax: this.cfg.radio.vida,
      upgrades: {},
      offer: null,
      ready: [],
      players: [],
      zombies: [],
      rockets: [],
      pieces: {},
      spawnQueue: [],
      spawnTimer: 0,
      nextZombieId: 1,
      rng: seed | 0,
      kills: 0,
      gridVersion: 0,
      events: [],
    };
    if(this.cfg.fuerte)montarFuerte(this.cfg,this.state);
    this.flow.clear();
    for (const p of prevPlayers) this.addPlayer(p.id, p.slot);
  }

  /** Sustituye el estado entero (lo usa el invitado al recibir la foto del anfitrión). */
  setState(next: GameState) {
    if (next.time < this.state.time || next.gridVersion < this.state.gridVersion) this.flow.clear();
    this.state = next;
  }

  addPlayer(id: string, slot: number) {
    if (this.state.players.some((p) => p.id === id)) return;
    const c = this.map.radioCenter;
    const A = this.cfg.armas;
    // Llegar mirando el paso libre, con la pareja a un lado para construir a la vez.
    const norte=this.cfg.fuerte && frente(this.cfg.mapa,0,0,1)==='norte';
    const lateral=slot===0?-.39:.52;
    const pos=this.cfg.fuerte
      ? (norte?{x:c.x+(this.cfg.mapa.id==='muelle'?-2.4:0)+lateral,y:c.y-2.95}
              :{x:c.x-2.95,y:c.y+lateral})
      : {x:c.x+(slot===0?-2:2),y:c.y+2.5};
    this.state.players.push({
      id,
      slot,
      ...pos,
      aim: -Math.PI / 2,
      cooldown: 0,
      weapon: this.cfg.fuerte ? 'metralleta' : 'pistola',
      ammo: { metralleta: this.cfg.fuerte ? FUERTE.mag : 0, granada:this.cfg.fuerte ? A.granada.municionInicial : 0, pistola: A.pistola.municionInicial, escopeta: A.escopeta.municionInicial, bazuca: A.bazuca.municionInicial },
    });
  }

  removePlayer(id: string) {
    this.state.players = this.state.players.filter((p) => p.id !== id);
  }

  // ---------- Mejoras ----------

  lvl(id: UpgradeId) {
    return this.state.upgrades[id] ?? 0;
  }
  pieceMaxHp(kind: PieceKind) {
    return Math.round(this.cfg.piezas[kind].vida * (1 + 0.4 * this.lvl('barricadas')));
  }
  spikeDps() {
    return this.cfg.piezas.pinchos.danoPorSegundo * (1 + 0.35 * this.lvl('pinchos'));
  }
  slowFactor() {
    return Math.max(0.15, this.cfg.piezas.ralentizador.factorVelocidad - 0.08 * this.lvl('ralentizador'));
  }
  slowDuration() {
    return this.cfg.piezas.ralentizador.duracionLento + 0.6 * this.lvl('ralentizador');
  }
  damageMult() {
    return 1 + 0.2 * this.lvl('calibre');
  }
  fireRateMult() {
    return 1 + 0.15 * this.lvl('gatillo');
  }
  moveSpeed() {
    return this.cfg.jugador.velocidad * (1 + 0.12 * this.lvl('botas'));
  }
  isUnlocked(kind: PieceKind) {
    if(!Object.hasOwn(this.cfg.piezas,kind))return false;
    if(kind==='mina'&&!this.cfg.fuerte)return false;
    if(kind==='baliza'&&(!this.cfg.patio||this.cfg.fuerte))return false;
    const req = this.cfg.piezas[kind].requiere;
    return !req || this.lvl(req) > 0;
  }

  /** Elige 3 mejoras distintas que todavía se puedan subir. */
  private makeOffer(): UpgradeId[] {
    const s = this.state;
    const pool = (Object.keys(this.cfg.mejoras) as UpgradeId[]).filter((id) => {
      const d = this.cfg.mejoras[id] as { max: number; requiere?: UpgradeId; desdeOleada?: number };
      if (!this.cfg.fuerte && SOLO_FUERTE.includes(id)) return false;
      if (this.lvl(id) >= d.max) return false;
      if (d.requiere && this.lvl(d.requiere) === 0) return false;
      if (d.desdeOleada && s.wave + 1 < d.desdeOleada) return false;
      if (id === 'reparacion' && s.radioHp >= s.radioMax) return false;
      return true;
    });
    if (s.fuerte)return elegirCartas(pool,()=>rand(s));
    const out: UpgradeId[] = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0]);
    return out;
  }

  private applyUpgrade(id: UpgradeId, slot: number) {
    const s = this.state;
    s.upgrades[id] = this.lvl(id) + 1;
    if (id === 'barricadas')
      for (const pc of Object.values(s.pieces)) if (this.cfg.piezas[pc.kind].bloquea) pc.hp = this.pieceMaxHp(pc.kind);
    if (id === 'antena') {
      s.radioMax += 100;
      s.radioHp = Math.min(s.radioMax, s.radioHp + 100);
    }
    if (id === 'reparacion') s.radioHp = Math.min(s.radioMax, s.radioHp + 150);
    if (id === 'cartuchera')
      for (const p of s.players) {
        if(s.fuerte)p.ammo.granada+=2;
        p.ammo.escopeta += 8;
        p.ammo.bazuca += 2;
      }
    s.offer = null;
    if (s.alijo && !s.alijo.chosen) s.alijo.options = opcionesAlijo(s);
    s.events.push({ t: 'mejora', id, slot });
  }

  // ---------- Construcción ----------

  pieceAt(cx: number, cy: number) {
    return this.state.pieces[this.map.idx(cx, cy)];
  }

  isBarricade = (cx: number, cy: number) => {
    if (!this.map.inside(cx, cy)) return false;
    const pc = this.state.pieces[this.map.idx(cx, cy)];
    return !!pc && this.cfg.piezas[pc.kind].bloquea;
  };

  /** Devuelve null si se puede construir, o el motivo por el que no. */
  canBuild(kind: PieceKind, cx: number, cy: number): BuildBlock | null {
    const s = this.state;
    if (s.phase !== 'preparacion' && s.phase !== 'oleada') return 'fase';
    if (!this.isUnlocked(kind)) return 'bloqueada';
    if (!Number.isInteger(cx)||!Number.isInteger(cy)||!this.map.inside(cx, cy) || !this.map.buildable[this.map.idx(cx, cy)]) return 'fuera';
    if (this.pieceAt(cx, cy)) return 'ocupado';
    const arco = s.ensayoRebote?.arco;
    if (arco && arco.fase !== 'cancelado' && arco.fase !== 'aterrizado' &&
      [arco.origen, arco.destino].some(p => {
        const z=s.zombies.find(a=>a.id===arco.pasajero);
        return !!z && circleHitsCell(p.x,p.y,this.cfg.zombis[z.kind].radio,cx,cy);
      })) return 'ocupado';
    if (this.cfg.piezas[kind].bloquea) {
      for (const p of s.players) if (circleHitsCell(p.x, p.y, this.cfg.jugador.radio, cx, cy)) return 'ocupado';
      for (const z of s.zombies) if (circleHitsCell(z.x, z.y, this.cfg.zombis[z.kind].radio, cx, cy)) return 'ocupado';
    }
    if (s.scrap < this.cfg.piezas[kind].coste) return 'chatarra';
    return null;
  }

  canDismantle(slot: number, cx: number, cy: number): BuildBlock | null {
    if (this.state.phase !== 'preparacion') return 'fase';
    if (!Number.isInteger(cx) || !Number.isInteger(cy) || !this.map.inside(cx,cy)) return 'fuera';
    const me=this.state.players.find(p=>p.slot===slot);
    if (!me) return 'ajena';
    if (Math.hypot(me.x-cx-.5,me.y-cy-.5)>this.cfg.economia.alcanceDesmontaje) return 'lejos';
    const pc=this.pieceAt(cx,cy);
    if (!pc) return 'vacia';
    return pc.owner===slot && pc.builderId===me.id ? null : 'ajena';
  }

  dismantleRefund(cx: number, cy: number): number {
    if (!Number.isInteger(cx) || !Number.isInteger(cy) || !this.map.inside(cx,cy)) return 0;
    const pc=this.pieceAt(cx,cy);
    if (!pc) return 0;
    const health=Math.max(0,Math.min(1,pc.hp/this.pieceMaxHp(pc.kind)));
    return Math.floor(this.cfg.piezas[pc.kind].coste * this.cfg.economia.fraccionDesmontaje * health);
  }

  apply(cmd: Command): { ok: boolean; reason?: BuildBlock } {
    const s = this.state;
    switch (cmd.t) {
      case 'recargar': {
        const p=s.players.find(q=>q.slot===cmd.slot);
        return {ok:!!p&&cargar(s,p)};
      }
      case 'alijo': {
        const a = s.alijo;
        if (!this.cfg.patio || cmd.slot !== 0 ||
            !s.players.some(p => p.slot === 0) || s.phase !== 'preparacion' ||
            !a || a.wave !== cmd.wave || a.chosen || !a.options.some(o => o.id === cmd.id)) return { ok: false };
        const options = opcionesAlijo(s);
        const choice = options.find(o => o.id === cmd.id);
        if (!choice) return { ok: false };
        if (choice.id === 'municion') for (const p of s.players) {
          p.ammo.escopeta += choice.escopeta;
          p.ammo.bazuca += choice.bazuca;
        }
        else if (choice.id === 'soldadura') s.radioHp = Math.min(s.radioMax, s.radioHp + choice.value);
        else s.scrap += choice.value;
        a.options = options;
        a.chosen = choice.id;
        s.events.push({ t: 'alijo', id: choice.id, slot: cmd.slot });
        return { ok: true };
      }
      case 'desmontar': {
        const {slot,cx,cy}=cmd;
        const reason=this.canDismantle(slot,cx,cy);
        if(reason) return {ok:false,reason};
        const cell=this.map.idx(cx,cy), {kind}=s.pieces[cell], refund=this.dismantleRefund(cx,cy);
        delete s.pieces[cell];
        if(this.cfg.piezas[kind].bloquea) s.gridVersion++;
        s.scrap+=refund;
        s.events.push({t:'desmontado',slot,cell,kind,refund});
        return {ok:true};
      }
      case 'construir': {
        const reason = this.canBuild(cmd.kind, cmd.cx, cmd.cy);
        if (reason) return { ok: false, reason };
        const st = this.cfg.piezas[cmd.kind];
        // Solo se cobra aquí, cuando la colocación se confirma.
        s.scrap -= st.coste;
        const cell = this.map.idx(cmd.cx, cmd.cy);
        s.pieces[cell] = { kind: cmd.kind, hp: this.pieceMaxHp(cmd.kind), owner: cmd.slot, builderId:s.players.find(p=>p.slot===cmd.slot)?.id };
        if(cmd.kind==='mina')s.pieces[cell].cd=FUERTE.armando;
        if (st.torreta) {
          s.pieces[cell].cd = 0;
          s.pieces[cell].aim = -Math.PI / 2;
        }
        if (st.bloquea) s.gridVersion++;
        s.events.push({ t: 'construido', cell, kind: cmd.kind, slot: cmd.slot });
        return { ok: true };
      }
      case 'listo':
        if (s.phase !== 'preparacion') return { ok: false };
        if (!s.ready.includes(cmd.slot)) s.ready.push(cmd.slot);
        // La oleada empieza cuando todos los jugadores están listos.
        if (s.players.every((p) => s.ready.includes(p.slot))) s.phaseTimer = Math.min(s.phaseTimer, 0.01);
        return { ok: true };
      case 'mejora':
        if (!s.offer || !s.offer.includes(cmd.id)) return { ok: false };
        this.applyUpgrade(cmd.id, cmd.slot);
        return { ok: true };
      case 'reiniciar':
        if (s.phase === 'victoria' || s.phase === 'derrota') this.reset();
        return { ok: true };
    }
  }

  // ---------- Caminos ----------

  flowFor(kind: ZombieKind) {
    const cached = this.flow.get(kind);
    if (cached && cached.version === this.state.gridVersion) return cached.dist;
    const dist = computeFlowField(this.map, this.isBarricade, this.cfg.zombis[kind].costeRomper);
    this.flow.set(kind, { version: this.state.gridVersion, dist });
    return dist;
  }

  /** Siguiente casilla que tomaría un zombi de ese tipo desde (cx, cy). */
  nextCell(kind: ZombieKind, cx: number, cy: number): { x: number; y: number; barricade: boolean } | null {
    const dist = this.flowFor(kind);
    const pen = this.cfg.zombis[kind].costeRomper;
    let best: { x: number; y: number; barricade: boolean } | null = null;
    let bestCost = INF;
    for (const [dx, dy, len] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (this.map.staticBlocked(nx, ny)) continue;
      if (!diagonalFree(this.map, this.isBarricade, cx, cy, dx, dy)) continue;
      const b = this.isBarricade(nx, ny);
      const c = len + (b ? pen : 0) + dist[this.map.idx(nx, ny)];
      if (c < bestCost) {
        bestCost = c;
        best = { x: nx, y: ny, barricade: b };
      }
    }
    return best;
  }

  /** Ruta prevista para un zombi desde una casilla (para dibujarla en pantalla). */
  predictRoute(kind: ZombieKind, sx: number, sy: number) {
    const out: { x: number; y: number; breaks: boolean }[] = [];
    const dist = this.flowFor(kind);
    let x = sx;
    let y = sy;
    const pen = this.cfg.zombis[kind].costeRomper;
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const b = this.isBarricade(x, y);
      const idx = this.map.idx(x, y);
      if (seen.has(idx)) break;
      seen.add(idx);
      out.push({ x, y, breaks: b });
      if (dist[idx] - (b ? pen : 0) <= 0) break;
      const n = this.nextCell(kind, x, y);
      if (!n) break;
      x = n.x;
      y = n.y;
    }
    return out;
  }

  // ---------- Encuentro optativo (no se llama desde campaña ni desde red) ----------
  private campoEnsayo = () => ({
    mapa: this.map,
    barricada: (x: number,y: number) => this.pieceAt(x,y)?.kind === 'barricada',
    ocupado: (x: number,y: number) => !!this.pieceAt(x,y),
  });

  private extremoLibre(p: {x:number;y:number}, id:number, radio:number) {
    const {map,state:s}=this;
    for(let y=Math.floor(p.y-radio);y<=Math.floor(p.y+radio);y++)
      for(let x=Math.floor(p.x-radio);x<=Math.floor(p.x+radio);x++)
        if ((map.staticBlocked(x,y)||this.pieceAt(x,y)) && circleHitsCell(p.x,p.y,radio,x,y)) return false;
    const choca=(a:{x:number;y:number},r:number)=>Math.hypot(a.x-p.x,a.y-p.y)<r+radio;
    if(s.players.some(a=>choca(a,this.cfg.jugador.radio)) ||
      s.zombies.some(a=>a.id!==id && a.hp>0 && choca(a,this.cfg.zombis[a.kind].radio))) return false;
    // Las apariciones normales no se pueden mover: no reservar sus huellas futuras.
    const maxRadio=Math.max(...Object.values(this.cfg.zombis).map(z=>z.radio));
    if(map.spawns.some(g=>choca({x:g.x+.5,y:g.y+.5},maxRadio))) return false;
    // No reservar la aparición inamovible de un jugador que se incorpore.
    const c=map.radioCenter;
    return ![-2,2].some(dx=>choca({x:c.x+dx,y:c.y+2.5},this.cfg.jugador.radio));
  }

  /** Una única activación por reset. El bruto ya existente actúa de suplente del
   * lanzador, sin ampliar el catálogo normal. Solo host, pasos fijos de 1/60 s. */
  iniciarEnsayoRebote(id: number, dx: number, dy: number, bobina?: {x: number;y: number}, pasajeroPreferido?: number) {
    const s = this.state;
    const lanzador = s.zombies.find(z => z.id === id && (z.kind === 'bruto' || (this.cfg.patio && z.kind==='lanzador' && !z.lanzamientoUsado)) && z.hp > 0);
    if (!lanzador || s.ensayoRebote || s.phase !== 'oleada') return false;
    const x = Math.floor(lanzador.x), y = Math.floor(lanzador.y);
    if (this.pieceAt(x,y)) return false;
    if (bobina && (!Number.isInteger(bobina.x) || !Number.isInteger(bobina.y) ||
      !this.map.inside(bobina.x,bobina.y) || !this.map.buildable[this.map.idx(bobina.x,bobina.y)] ||
      this.pieceAt(bobina.x,bobina.y))) return false;
    const arco = prepararRebote(this.campoEnsayo(),lanzador,pasajeroPreferido===undefined?s.zombies:s.zombies.filter(a=>a.id===pasajeroPreferido),dx,dy,new Set(),lanzador.kind==='lanzador');
    if (!arco) return false;
    const pasajero=s.zombies.find(z=>z.id===arco.pasajero)!;
    const radio=this.cfg.zombis[pasajero.kind].radio;
    if (![arco.origen,arco.destino].every(e=>this.extremoLibre(e,pasajero.id,radio))) return false;
    if(lanzador.kind==='lanzador')lanzador.lanzamientoUsado=true;
    s.ensayoRebote = { arco, vidaLanzador: lanzador.hp,
      bobina: bobina ? {id:this.map.idx(bobina.x,bobina.y),x:bobina.x+.5,y:bobina.y+.5,cargada:true} : null };
    return true;
  }

  private lanzamientoPatio(){
    const s=this.state;if(s.phase!=='oleada')return;
    if(s.ensayoRebote){
      const f=s.ensayoRebote.arco.fase;
      if(f==='aterrizado'||f==='cancelado')delete s.ensayoRebote;
      else return;
    }
    for(const z of s.zombies){
      if(z.kind!=='lanzador'||z.lanzamientoUsado||z.hp<=0)continue;
      const d=this.flowFor(z.kind);
      for(const p of s.zombies){
        if(p.hp<=0||(p.kind!=='comun'&&p.kind!=='corredor')||Math.abs(p.x-z.x)>2.6||Math.abs(p.y-z.y)>2.6)continue;
        const x=Math.floor(p.x),y=Math.floor(p.y),actual=d[this.map.idx(x,y)];
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const tx=x+2*dx,ty=y+2*dy;
          if(!this.map.inside(tx,ty)||d[this.map.idx(tx,ty)]>=actual||
            this.pieceAt(x+dx,y+dy)?.kind!=='barricada')continue;
          if(this.iniciarEnsayoRebote(z.id,dx,dy,undefined,p.id)){
            s.events.push({t:'avisoLanzador',x:z.x,y:z.y});
            return;
          }
        }
      }
    }
  }

  private desviosPatio(congelados?:{pasajero:number;lanzador:number}){
    const s=this.state, desvio=new Map<number,{x:number;y:number;barricade:false}>();
    if(!this.cfg.patio||s.phase!=='oleada')return desvio;
    const reservados=new Set(congelados?[congelados.pasajero,congelados.lanzador]:[]);
    const campo={mapa:this.map,bloqueada:this.isBarricade};
    // Claves numéricas de casilla en orden ascendente: el primer pulso tiene prioridad.
    for(const [clave,pc] of Object.entries(s.pieces)){
      if(pc.kind!=='baliza'||pc.sos?.fase==='agotada')continue;
      const i=Number(clave), x=i%this.map.w,y=Math.floor(i/this.map.w);
      let b=pc.sos??nuevaBaliza(x,y);
      if(b.fase==='lista'){
        if(!s.zombies.some(z=>z.kind==='comun'&&z.hp>0&&!reservados.has(z.id)&&
          Math.abs(Math.floor(z.x)-x)+Math.abs(Math.floor(z.y)-y)<=SOS.alcance))continue;
        const candidato=emitirSOS(campo,b,s.zombies,reservados);
        if(!candidato.ids.length)continue;
        b=candidato;
      }
      const paso=pasoSOS(campo,b,s.zombies,reservados);pc.sos=paso.estado;
      for(const o of paso.destinos){reservados.add(o.id);desvio.set(o.id,{...o.celda,barricade:false});}
    }
    return desvio;
  }

  private avanzarEnsayo() {
    const e = this.state.ensayoRebote!;
    const l = this.state.zombies.find(z => z.id === e.arco.lanzador);
    const p = this.state.zombies.find(z => z.id === e.arco.pasajero);
    const faseAnterior = e.arco.fase;
    const campo = this.campoEnsayo();
    if (p) campo.ocupado=(x,y)=>!this.extremoLibre({x:x+.5,y:y+.5},p.id,this.cfg.zombis[p.kind].radio);
    const paso = pasoRebote(e.arco,campo,!!l && l.hp > 0,!!p && p.hp > 0,
      e.bobina?.cargada ? [e.bobina] : [], !!l && l.hp < e.vidaLanzador);
    e.arco = paso.estado;
    if (e.bobina && paso.consume === e.bobina.id) e.bobina.cargada = false;
    if (l) e.vidaLanzador = l.hp;
    if (p && p.hp > 0) {
      const pose = poseRebote(e.arco); p.x = pose.x; p.y = pose.y; p.mode = 'andar';
    }
    // Incluso el tick terminal pertenece al arco; después vuelven las acciones de suelo.
    return { pasajero: e.arco.pasajero, lanzador: faseAnterior === 'aviso' ? e.arco.lanzador : -1 };
  }

  // ---------- Simulación ----------

  step(dt: number, inputs: Record<string, PlayerInput | undefined>) {
    const s = this.state;
    if(this.cfg.patio){
      // Herramientas/bot pueden agrupar ticks; nunca avanza un arco dos ticks de golpe.
      const n=Math.round(dt*REBOTE.hz);
      if(n>1&&Math.abs(n/REBOTE.hz-dt)<1e-8){
        const eventos:GameState['events']=[];
        for(let i=0;i<n;i++){this.step(1/REBOTE.hz,inputs);eventos.push(...s.events);}
        s.events=eventos;return;
      }
    }
    s.events = [];
    if(this.cfg.patio) this.lanzamientoPatio();
    const arco = s.ensayoRebote?.arco;
    const ensayoActivo = arco && arco.fase !== 'aterrizado' && arco.fase !== 'cancelado';
    if (ensayoActivo && Math.abs(dt - 1 / REBOTE.hz) > 1e-8) throw new RangeError('El ensayo requiere pasos de 1/60 s');
    s.time += dt;
    if (s.phase === 'victoria' || s.phase === 'derrota') {
      this.movePlayers(dt, inputs, false);
      return;
    }

    if (s.phase === 'preparacion') {
      s.phaseTimer -= dt;
      if (s.phaseTimer <= 0) this.startWave();
    } else if (s.phase === 'oleada') {
      this.spawnTick(dt);
    }

    // Reservas solo del laboratorio: si un intento de movimiento/acercamiento o
    // empujón invadiría un extremo, se mantiene la última posición terrestre libre.
    const pasajero=ensayoActivo ? s.zombies.find(z=>z.id===arco.pasajero) : undefined;
    const reservas=pasajero && arco ? {
      puntos:[arco.origen,arco.destino], radio:this.cfg.zombis[pasajero.kind].radio,
      actores:[...s.players.map(a=>({a,r:this.cfg.jugador.radio})),
        ...s.zombies.filter(a=>a.id!==pasajero.id).map(a=>({a,r:this.cfg.zombis[a.kind].radio}))]
        .map(({a,r})=>({a,r,x:a.x,y:a.y}))
    } : undefined;
    const proteger=()=>{
      if (!reservas) return;
      for(const {a,r,x,y} of reservas.actores) {
        if(reservas.puntos.some(p=>Math.hypot(p.x-a.x,p.y-a.y)<reservas.radio+r)) {a.x=x;a.y=y;}
      }
    };
    this.movePlayers(dt, inputs, true);
    if(reservas) proteger();
    this.updateRockets(dt);
    this.updateTurrets(dt);
    if(s.fuerte){pasoExplosivos(this.cfg,s,dt);pasoJefe(this.cfg,s,dt)}
    const antes=s.kills;
    this.updateZombies(dt, ensayoActivo ? this.avanzarEnsayo() : undefined);
    if(s.fuerte)cerrarPaso(s,s.kills-antes,dt);
    if(reservas) proteger();

    if (s.radioHp <= 0) {
      s.radioHp = 0;
      s.phase = 'derrota';
      delete s.ensayoRebote;
      s.events.push({ t: 'fin', victoria: false });
      return;
    }

    if (s.phase === 'oleada' && s.spawnQueue.length === 0 && s.zombies.length === 0) {
      if(s.fuerte){s.fuerte.granadas=[];s.rockets=[]}
      if (s.wave >= this.cfg.oleadas.total - 1) {
        s.phase = 'victoria';
        s.events.push({ t: 'fin', victoria: true });
      } else {
        s.wave++;
        s.scrap += this.cfg.economia.bonusOleada;
        const extra = this.lvl('cartuchera');
        for (const p of s.players)
          for (const k of Object.keys(p.ammo) as WeaponKind[]) {
            if(k==='metralleta'){
              if(s.fuerte){p.ammo.metralleta=FUERTE.mag;p.recarga=0}
              continue;
            }
            if(k==='granada'&&!s.fuerte)continue;
            if (p.ammo[k] >= 0) p.ammo[k] += this.cfg.armas[k].municionPorOleada + (k === 'escopeta' ? 4 : k === 'bazuca'||k==='granada' ? 1 : 0) * extra;
          }
        if(s.fuerte&&this.cfg.mapa.id==='hospital')s.radioHp=Math.min(s.radioMax,s.radioHp+FUERTE.reparacionHospital);
        s.offer = this.makeOffer();
        if (this.cfg.patio && !s.fuerte)
          s.alijo = { wave: s.wave, options: opcionesAlijo(s) };
        s.ready = [];
        s.phase = 'preparacion';
        s.phaseTimer = this.cfg.tiempos.entreOleadas;
      }
    }
  }

  private startWave() {
    const s = this.state;
    delete s.alijo;
    const forecast = waveBrief(this.cfg, s.wave, s.players.length);
    // Si nadie eligió mejora, se aplica la primera ofrecida para no perderla.
    if (s.offer && s.offer.length) this.applyUpgrade(s.offer[0], -1);
    s.offer = null;
    s.ready = [];
    // Mezcla los grupos para que lleguen intercalados.
    const queue: ZombieKind[] = [];
    for (const g of forecast.groups) for (let i = 0; i < g.cantidad; i++) queue.push(g.tipo);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(rand(s) * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    s.spawnQueue = queue;
    if(s.fuerte){
      s.fuerte.racha=s.fuerte.margen=0;
      if(isBossWave(this.cfg,s.wave))prepararJefe(s);
    }
    s.spawnTimer = 0;
    s.phase = 'oleada';
    s.phaseTimer = 0;
    s.events.push({ t: 'oleada', n: s.wave + 1, jefe: isBossWave(this.cfg, s.wave) });
  }

  private spawnTick(dt: number) {
    const s = this.state;
    s.spawnTimer -= dt;
    while (s.spawnTimer <= 0 && s.spawnQueue.length > 0) {
      const kind = s.spawnQueue.shift()!;
      let candidatas=this.map.spawns;
      if(s.fuerte){
        const total=waveBrief(this.cfg,s.wave,s.players.length).total;
        const lado=frente(this.cfg.mapa,s.wave,Math.max(0,total-1-s.spawnQueue.length),total);
        candidatas=candidatas.filter(p=>p.lado===lado);
      }
      const sp = candidatas[Math.floor(rand(s) * candidatas.length)];
      this.spawnZombie(kind, sp.x + 0.5, sp.y + 0.5);
      const mult = s.players.length >= 2 ? this.cfg.economia.multiplicadorDosJugadores : 1;
      s.spawnTimer += waveInterval(this.cfg, s.wave) / mult;
    }
  }

  spawnZombie(kind: ZombieKind, x: number, y: number) {
    const s = this.state;
    const z: ZombieState = {
      id: s.nextZombieId++,
      kind,
      x,
      y,
      hp: Math.round(this.cfg.zombis[kind].vida * hpMultiplier(this.cfg, s.wave)),
      maxHp: Math.round(this.cfg.zombis[kind].vida * hpMultiplier(this.cfg, s.wave)),
      attackCd: 0,
      mode: 'andar',
      slowed: false,
      slowTimer: 0,
      heading: 0,
    };
    if(s.fuerte)esJefe(this.cfg,s,z);
    s.zombies.push(z);
    return z;
  }

  private blockedForMovers = (cx: number, cy: number) => this.map.staticBlocked(cx, cy) || this.isBarricade(cx, cy);

  private movePlayers(dt: number, inputs: Record<string, PlayerInput | undefined>, canShoot: boolean) {
    const P = this.cfg.jugador;
    for (const p of this.state.players) {
      const inp = inputs[p.id];
      if(this.state.fuerte)pasoCarga(this.state,p,dt);
      p.cooldown = Math.max(0, p.cooldown - dt);
      if (!inp) continue;
      const len = Math.hypot(inp.mx, inp.my);
      const d = len > 0.01 ? Math.min(1, len) / len * this.moveSpeed() * dt : 0;
      const dx = inp.mx * d, dy = inp.my * d;
      const r = this.resolvePlayerMove?.(p.x, p.y, dx, dy) ??
        resolveCircle(p.x + dx, p.y + dy, P.radio, this.blockedForMovers);
      p.x = r.x;
      p.y = r.y;
      p.aim = inp.aim;
      if (inp.weapon && Object.hasOwn(this.cfg.armas,inp.weapon) && inp.weapon !== p.weapon &&
        (this.cfg.fuerte ? inp.weapon!=='pistola' : inp.weapon!=='metralleta'&&inp.weapon!=='granada')) {
        p.weapon = inp.weapon;
        p.cooldown = Math.max(p.cooldown, this.cfg.fuerte ? .075:0.25); // tiempo de sacar el arma
      }
      if (canShoot && inp.shoot && p.cooldown <= 0 && !(p.weapon==='metralleta' && p.recarga)) this.fire(p,inp.alcanceGranada);
    }
  }

  private fire(p: GameState['players'][number], alcanceGranada?:number) {
    const W = this.cfg.armas[p.weapon];
    if (p.weapon==='metralleta'&&p.ammo.metralleta===0){cargar(this.state,p);return}
    if (p.ammo[p.weapon] === 0) {
      p.cooldown = 0.4;
      this.state.events.push({ t: 'sinMunicion', slot: p.slot });
      return;
    }
    if (p.ammo[p.weapon] > 0) p.ammo[p.weapon]--;
    p.cooldown = W.cadencia / this.fireRateMult();
    if(p.weapon==='granada'){lanzarGranada(this.map,this.cfg,this.state,p,alcanceGranada);return}
    if(p.weapon==='metralleta'&&p.ammo.metralleta===0)cargar(this.state,p);
    // Sale desde delante del jugador, no desde su centro.
    const ox = p.x + Math.cos(p.aim) * 0.35;
    const oy = p.y + Math.sin(p.aim) * 0.35;
    if (W.velocidadProyectil > 0) {
      this.state.rockets.push({ id: this.state.nextZombieId++, slot: p.slot, x: ox, y: oy, dx: Math.cos(p.aim), dy: Math.sin(p.aim), dist: 0 });
      this.state.events.push({ t: 'disparo', slot: p.slot, weapon: p.weapon, x1: ox, y1: oy, x2: ox, y2: oy, hit: false });
      return;
    }
    for (let i = 0; i < W.perdigones; i++) {
      // Reparto uniforme de los perdigones dentro del cono (determinista, sin azar).
      const off = W.perdigones > 1 ? (i / (W.perdigones - 1) - 0.5) * W.dispersion : 0;
      this.hitscan(p.slot, p.weapon, ox, oy, p.aim + off, W.alcance, W.dano * this.damageMult());
    }
  }

  /** Distancia hasta el primer muro u obstáculo (las balas pasan por encima de las barricadas). */
  private wallDistance(x: number, y: number, dx: number, dy: number, max: number) {
    for (let t = 0.05; t < max; t += 0.1) if (this.map.staticBlocked(Math.floor(x + dx * t), Math.floor(y + dy * t))) return t;
    return max;
  }

  private hitscan(slot: number, weapon: WeaponKind, x: number, y: number, aim: number, range: number, damage: number) {
    const s = this.state;
    const dx = Math.cos(aim);
    const dy = Math.sin(aim);
    const maxT = this.wallDistance(x, y, dx, dy, range);
    let hit: ZombieState | null = null;
    let hitT = maxT;
    let segundo:ZombieState|null=null,segundoT=maxT;
    const perfora=weapon==='metralleta'&&!!s.upgrades.perforante;
    for (const z of s.zombies) {
      const r = this.cfg.zombis[z.kind].radio + 0.12;
      const fx = z.x - x;
      const fy = z.y - y;
      const proj = fx * dx + fy * dy;
      if (proj < -r) continue;
      const perp2 = fx * fx + fy * fy - proj * proj;
      if (perp2 > r * r) continue;
      const t = Math.max(0, proj - Math.sqrt(r * r - perp2));
      if (t < hitT) {
        if(perfora){segundo=hit;segundoT=hitT}
        hitT = t;
        hit = z;
      }else if(perfora&&t<segundoT){segundo=z;segundoT=t}
    }
    if (hit) hit.hp -= damage;
    if(segundo){segundo.hp-=damage*FUERTE.metralla;hitT=segundoT}
    s.events.push({ t: 'disparo', slot, weapon, x1: x, y1: y, x2: x + dx * hitT, y2: y + dy * hitT, hit: !!hit });
  }

  private updateRockets(dt: number) {
    const s = this.state;
    const W = this.cfg.armas.bazuca;
    const keep: typeof s.rockets = [];
    for (const r of s.rockets) {
      const step = W.velocidadProyectil * dt;
      let boom = false;
      // Avanza en pasos cortos para no atravesar zombis ni muros.
      for (let t = 0; t < step && !boom; t += 0.1) {
        const d = Math.min(0.1, step - t);
        r.x += r.dx * d;
        r.y += r.dy * d;
        r.dist += d;
        if (this.map.staticBlocked(Math.floor(r.x), Math.floor(r.y)) || r.dist >= W.alcance) boom = true;
        for (const z of s.zombies) if (Math.hypot(z.x - r.x, z.y - r.y) < this.cfg.zombis[z.kind].radio + 0.15) boom = true;
      }
      if (!boom) {
        keep.push(r);
        continue;
      }
      // Explosión: daño máximo en el centro, la mitad en el borde.
      for (const z of s.zombies) {
        const d = Math.hypot(z.x - r.x, z.y - r.y);
        if (d <= W.radioExplosion) {
          z.hp -= W.dano * this.damageMult() * (1 - 0.5 * (d / W.radioExplosion));
          if(s.fuerte)interrumpir(s,z);
        }
      }
      s.events.push({ t: 'explosion', x: r.x, y: r.y, r: W.radioExplosion });
    }
    s.rockets = keep;
  }

  /** Reventón de un hinchado: daña piezas que bloquean, la radio y a otros zombis. */
  private burst(x: number, y: number, e: { radio: number; danoPiezas: number; danoRadio: number; danoZombis: number }) {
    const s = this.state;
    s.events.push({ t: 'revienta', x, y, r: e.radio });
    for (const key of Object.keys(s.pieces)) {
      const cell = Number(key);
      const pc = s.pieces[cell];
      if (!this.cfg.piezas[pc.kind].bloquea) continue;
      const cx = cell % this.map.w;
      const cy = Math.floor(cell / this.map.w);
      if (distToRect(x, y, cx, cy, 1, 1) > e.radio) continue;
      pc.hp -= e.danoPiezas;
      if (pc.hp <= 0) {
        delete s.pieces[cell];
        s.gridVersion++;
        s.events.push({ t: 'roto', cell });
      }
    }
    const r = this.cfg.mapa.radio;
    if (distToRect(x, y, r.x, r.y, r.ancho, r.alto) <= e.radio) s.radioHp -= e.danoRadio;
    for (const z of s.zombies) if (z.hp > 0 && Math.hypot(z.x - x, z.y - y) <= e.radio) z.hp -= e.danoZombis;
  }

  private updateTurrets(dt: number) {
    const s = this.state;
    const T = this.cfg.piezas.torreta.torreta!;
    const plus = this.lvl('torretaPlus');
    const range = T.alcance + plus;
    for (const key of Object.keys(s.pieces)) {
      const pc = s.pieces[Number(key)];
      if (pc.kind !== 'torreta') continue;
      pc.cd = Math.max(0, (pc.cd ?? 0) - dt);
      const cell = Number(key);
      const x = (cell % this.map.w) + 0.5;
      const y = Math.floor(cell / this.map.w) + 0.5;
      let target: ZombieState | null = null;
      let best = range;
      for (const z of s.zombies) {
        const d = Math.hypot(z.x - x, z.y - y);
        if (d < best && this.wallDistance(x, y, (z.x - x) / d, (z.y - y) / d, d) >= d) {
          best = d;
          target = z;
        }
      }
      if (!target) continue;
      pc.aim = Math.atan2(target.y - y, target.x - x);
      if (pc.cd > 0) continue;
      pc.cd = T.cadencia;
      target.hp -= T.dano * (1 + 0.4 * plus);
      s.events.push({ t: 'torreta', x1: x, y1: y, x2: target.x, y2: target.y, hit: true });
    }
  }

  // El primer golpe exige contacto continuo. Los siguientes se preparan DURANTE
  // el enfriamiento, no después: el intervalo entre impactos no aumenta.
  private puedeGolpear(z: ZombieState, target: number, dt: number) {
    if (!this.cfg.patio) return z.attackCd <= 0;
    if (z.hp <= 0) return false;
    const duration = WINDUP[z.kind];
    if (z.attackCd > duration + 1e-8) return false;
    if (z.windup?.target !== target) {
      z.windup = { target, duration, remaining: duration };
      return false;
    }
    z.windup.remaining = Math.max(0, z.windup.remaining - dt);
    if (z.windup.remaining > 1e-8 || z.attackCd > 0) return false;
    delete z.windup;
    return true;
  }

  private updateZombies(dt: number, congelados?: { pasajero: number; lanzador: number }) {
    const s = this.state;
    const map = this.map;
    const desvios=this.cfg.patio?this.desviosPatio(congelados):undefined;
    // El aviso del Lanzador y el vuelo del pasajero interrumpen la acción de suelo.
    if (congelados) for (const z of s.zombies) {
      if (z.id === congelados.pasajero || z.id === congelados.lanzador) delete z.windup;
    }
    const zs = congelados ? s.zombies.filter(z => z.id !== congelados.pasajero && z.id !== congelados.lanzador) : s.zombies;
    for (const z of zs) {
      const st = this.cfg.zombis[z.kind];
      const cx = Math.floor(z.x);
      const cy = Math.floor(z.y);
      z.attackCd = Math.max(0, z.attackCd - dt);
      if(s.fuerte?.jefe===z.id && (s.fuerte.carga>0||s.fuerte.aturdido>0))continue;

      // Trampas en la casilla actual.
      const piece = map.inside(cx, cy) ? s.pieces[map.idx(cx, cy)] : undefined;
      // Solo el ralentizador carga este temporizador. En el último tick mixto
      // se bonifica únicamente el tiempo con pegamento, no el fotograma entero.
      if (piece?.kind === 'pinchos') {
        const segundosPegado = Math.min(dt, z.slowTimer);
        z.hp -= this.spikeDps() * (dt + 0.25 * segundosPegado);
      }
      if (piece?.kind === 'ralentizador') z.slowTimer = this.slowDuration();
      else z.slowTimer = Math.max(0, z.slowTimer - dt);
      z.slowed = z.slowTimer > 0;
      const speed = st.velocidad * (z.slowed ? this.slowFactor() : 1);

      let tx: number;
      let ty: number;
      z.mode = 'andar';
      // ¿Toca la radio?
      const r = this.cfg.mapa.radio;
      const dRadio = distToRect(z.x, z.y, r.x, r.y, r.ancho, r.alto);
      if (dRadio < st.radio + 0.15) {
        z.mode = 'radio';
        tx = map.radioCenter.x;
        ty = map.radioCenter.y;
        if (st.explota) {
          z.hp = 0;
          z.selfDestruct = true;
        } else if (this.puedeGolpear(z, -1, dt)) {
          z.attackCd = st.cadenciaGolpe;
          s.radioHp -= st.danoRadio;
          s.events.push({ t: 'golpe', target: 'radio', x: z.x, y: z.y });
        }
      } else {
        const here = map.inside(cx, cy) ? this.flowFor(z.kind)[map.idx(cx, cy)] : INF;
        // En una casilla pegada a la radio: ir directo a por ella.
        const next = desvios?.get(z.id) ?? (here === 0 ? null : this.nextCell(z.kind, cx, cy));
        if (!next) {
          tx = map.radioCenter.x;
          ty = map.radioCenter.y;
        } else {
          tx = next.x + 0.5;
          ty = next.y + 0.5;
          if (next.barricade && distToRect(z.x, z.y, next.x, next.y, 1, 1) < st.radio + 0.15) {
            z.mode = 'barricada';
            if (st.explota) {
              z.hp = 0;
              z.selfDestruct = true;
            } else if (this.puedeGolpear(z, map.idx(next.x, next.y), dt)) {
              z.attackCd = st.cadenciaGolpe;
              const cell = map.idx(next.x, next.y);
              const b = s.pieces[cell];
              b.hp -= st.danoBarricada;
              s.events.push({ t: 'golpe', target: 'barricada', x: tx, y: ty });
              if (b.hp <= 0) {
                delete s.pieces[cell];
                s.gridVersion++;
                s.events.push({ t: 'roto', cell });
              }
            }
          }
        }
      }

      // La separación entre vecinos puede sacar al atacante del contacto por
      // centésimas. En ese margen se acerca sin avanzar el aviso ni hacer daño.
      const acercarse = z.mode === 'andar';
      if (acercarse && z.windup) {
        const target = z.windup.target;
        const margen = st.radio + 0.15 + 0.04;
        if (target === -1 && dRadio < margen) z.mode = 'radio';
        else if (target >= 0 && map.idx(Math.floor(tx), Math.floor(ty)) === target &&
          distToRect(z.x, z.y, Math.floor(tx), Math.floor(ty), 1, 1) < margen) z.mode = 'barricada';
        else delete z.windup;
      }
      const dx = tx - z.x;
      const dy = ty - z.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001) {
        z.heading = Math.atan2(dy, dx);
        if (acercarse) {
          const stepLen = Math.min(d, speed * dt);
          z.x += (dx / d) * stepLen;
          z.y += (dy / d) * stepLen;
        }
      }
    }

    // Separación entre zombis para que no se apilen.
    for (let i = 0; i < zs.length; i++) {
      for (let j = i + 1; j < zs.length; j++) {
        const a = zs[i];
        const b = zs[j];
        const ra = this.cfg.zombis[a.kind].radio;
        const rb = this.cfg.zombis[b.kind].radio;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = (ra + rb) * 0.9;
        if (d < min && d > 1e-4) {
          const push = (min - d) / 2;
          const wa = rb / (ra + rb); // el grande empuja más
          a.x -= (dx / d) * push * wa * 2;
          a.y -= (dy / d) * push * wa * 2;
          b.x += (dx / d) * push * (1 - wa) * 2;
          b.y += (dy / d) * push * (1 - wa) * 2;
        }
      }
    }
    // Zombis y jugadores no se atraviesan: se empujan entre sí (el zombi grande empuja más).
    const pr = this.cfg.jugador.radio;
    for (const p of s.players) {
      const startX = p.x, startY = p.y;
      for (const z of zs) {
        const zr = this.cfg.zombis[z.kind].radio;
        const dx = z.x - p.x;
        const dy = z.y - p.y;
        const d = Math.hypot(dx, dy);
        const min = pr + zr;
        if (d < min && d > 1e-4) {
          const push = min - d;
          const wz = pr / (pr + zr);
          z.x += (dx / d) * push * wz;
          z.y += (dy / d) * push * wz;
          p.x -= (dx / d) * push * (1 - wz);
          p.y -= (dy / d) * push * (1 - wz);
        }
      }
      const rp = this.resolvePlayerMove?.(startX, startY, p.x - startX, p.y - startY) ??
        resolveCircle(p.x, p.y, pr, this.blockedForMovers);
      p.x = rp.x;
      p.y = rp.y;
    }
    for (const z of zs) {
      const r = resolveCircle(z.x, z.y, this.cfg.zombis[z.kind].radio, this.blockedForMovers);
      z.x = r.x;
      z.y = r.y;
    }

    // Muertes. Los hinchados revientan y pueden matar a otros, así que se repite hasta que no caiga nadie más.
    const exploded = new Set<number>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const z of s.zombies) {
        if (z.hp > 0 || exploded.has(z.id)) continue;
        exploded.add(z.id);
        const st = this.cfg.zombis[z.kind];
        if (st.explota) {
          this.burst(z.x, z.y, st.explota);
          changed = true;
        }
        if (!z.selfDestruct) {
          const k = Math.max(0, s.wave - this.cfg.oleadas.primeras.length + 1);
          const decay = Math.max(this.cfg.oleadas.recompensaMinima, 1 - 0.025 * k);
          s.scrap += Math.max(1, Math.round(st.recompensa * decay * (1 + 0.25 * this.lvl('chatarrero'))));
          s.kills++;
        }
        s.events.push({ t: 'muerte', id: z.id, kind: z.kind, x: z.x, y: z.y });
      }
    }
    const alive: ZombieState[] = [];
    for (const z of s.zombies) if (z.hp > 0) {
      // Otro atacante pudo romper el objetivo este mismo tick. Reconstruir en
      // la misma casilla no debe heredar la preparación contra la pieza anterior.
      if (z.windup && z.windup.target !== -1 && !s.pieces[z.windup.target]) delete z.windup;
      alive.push(z);
    }
    s.zombies = alive;
  }
}

// ---------- Geometría ----------

export function distToRect(px: number, py: number, rx: number, ry: number, rw: number, rh: number) {
  const qx = Math.max(rx, Math.min(px, rx + rw));
  const qy = Math.max(ry, Math.min(py, ry + rh));
  return Math.hypot(px - qx, py - qy);
}

function circleHitsCell(x: number, y: number, r: number, cx: number, cy: number) {
  return distToRect(x, y, cx, cy, 1, 1) < r;
}

/** Empuja un círculo fuera de las casillas bloqueadas que lo rodean. */
export function resolveCircle(x: number, y: number, r: number, blocked: (cx: number, cy: number) => boolean) {
  for (let iter = 0; iter < 3; iter++) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const bx = cx + ox;
        const by = cy + oy;
        if (!blocked(bx, by)) continue;
        const qx = Math.max(bx, Math.min(x, bx + 1));
        const qy = Math.max(by, Math.min(y, by + 1));
        let dx = x - qx;
        let dy = y - qy;
        let d = Math.hypot(dx, dy);
        if (d >= r) continue;
        if (d < 1e-6) {
          // Centro dentro de la casilla: sal por el lado más cercano.
          const left = x - bx;
          const right = bx + 1 - x;
          const up = y - by;
          const down = by + 1 - y;
          const m = Math.min(left, right, up, down);
          if (m === left) x = bx - r;
          else if (m === right) x = bx + 1 + r;
          else if (m === up) y = by - r;
          else y = by + 1 + r;
          continue;
        }
        x = qx + (dx / d) * r;
        y = qy + (dy / d) * r;
      }
    }
  }
  return { x, y };
}
