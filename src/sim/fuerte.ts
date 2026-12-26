import { FUERTE as F, type GameConfig, type Lado, type MapDef, type UpgradeId } from '../config';
import type { GameState, PlayerState, ZombieState } from './types';
import type { YardMap } from './grid';

export interface Granada {
  id:number; x:number; y:number; tx:number; ty:number; restante:number; vuelo:number;
}
/** Estado serializable de una ronda. Los tiempos se miden en segundos de simulación. */
export interface EstadoFuerte {
  granadas:Granada[];
  racha:number; mejor:number; margen:number; premios:number;
  jefe:number; carga:number; aturdido:number; reposo:number;
  interrumpido:number; estallidos:number;
}
export function nuevoFuerte():EstadoFuerte {
  return {granadas:[],racha:0,mejor:0,margen:0,premios:0,jefe:0,carga:0,aturdido:0,reposo:0,interrumpido:0,estallidos:0};
}

export const ORDEN_FUERTE=['metralleta','escopeta','bazuca','granada','mina','barricada','pinchos','ralentizador','torreta'] as const;
export const TECLAS_FUERTE=['1','2','3','g','f','4','5','6','7'] as const;
export const MURO_INICIAL='@fortin';
export function murallas(m:MapDef){
  const c=m.radio.x+1, d=m.radio.y+1;
  const cells:{x:number;y:number}[]=[];
  for(const a of [-5,4]) for(const b of [-4,-3,-2,1,2,3]){
    cells.push({x:c+a,y:d+b},{x:c+b,y:d+a});
  }
  return cells;
}
export function montarFuerte(cfg:GameConfig,s:GameState){
  s.fuerte=nuevoFuerte();
  s.upgrades.torreta=1;
  for (const {x,y} of murallas(cfg.mapa)){
    s.pieces[y*cfg.mapa.ancho+x]={kind:'barricada',hp:cfg.piezas.barricada.vida,owner:0,builderId:MURO_INICIAL};
  }
  s.gridVersion++;
}

export const SOLO_FUERTE:UpgradeId[]=['racimo','escarcha','perforante'];
const grupos:UpgradeId[][]=[
  ['calibre','gatillo','perforante','cartuchera'],
  ['barricadas','pinchos','ralentizador','escarcha','torretaPlus'],
  ['racimo','antena','reparacion','chatarrero','botas'],
];
/** Una alternativa por estilo. Las cartas se barajan en el anfitrión. */
export function elegirCartas(pool:UpgradeId[], azar:()=>number){
  const out:UpgradeId[]=[];
  for(const familia of grupos){
    const disponibles=familia.filter(id=>pool.includes(id));
    if(disponibles.length)out.push(disponibles[Math.floor(azar()*disponibles.length)]);
  }
  for(const id of pool)if(out.length<3&&!out.includes(id))out.push(id);
  return out;
}

/** Oleadas por ráfagas. El radar y la simulación comparten la misma entrada. */
export function frente(m:MapDef,wave:number,n:number,total:number):Lado {
  const puertas=m.entradas;
  const primer=m.id==='gasolinera'?2:0;
  if(wave===0)return puertas[primer].lado;
  const bloque=wave===1?Math.max(3,Math.floor(total/3)):wave===2?6:5;
  return puertas[(primer+wave+Math.floor(n/bloque))%puertas.length].lado;
}
export function prepararJefe(s:GameState){
  const index=s.spawnQueue.indexOf('bruto');
  if(index<0)return;
  // El primer bruto de la final se convierte en el Farero. No hay un cuerpo adicional.
  const avanzadilla=s.spawnQueue.filter(k=>k!=='bruto').slice(0,5);
  for(const k of avanzadilla)s.spawnQueue.splice(s.spawnQueue.indexOf(k),1);
  s.spawnQueue.splice(s.spawnQueue.indexOf('bruto'),1);
  s.spawnQueue.unshift(...avanzadilla,'bruto');
}
export function esJefe(cfg:GameConfig,s:GameState,z:ZombieState){
  const h=s.fuerte;
  if(!h||h.jefe!==0||s.wave!==cfg.oleadas.total-1||z.kind!=='bruto')return;
  h.jefe=z.id;
  z.hp=z.maxHp=Math.round(F.vidaJefe*(s.players.length>1?1+F.bonoDuo:1)*cfg.zombis.bruto.vida/320);
  s.events.push({t:'jefe',estado:'llega',x:z.x,y:z.y});
}
export function cargar(s:GameState,p:PlayerState){
  if(!s.fuerte||p.recarga||p.ammo.metralleta>=F.mag||p.weapon!=='metralleta'||
     (s.phase!=='preparacion'&&s.phase!=='oleada'))return false;
  p.recarga=F.recarga;
  s.events.push({t:'recarga',slot:p.slot,fin:false});
  return true;
}
export function pasoCarga(s:GameState,p:PlayerState,dt:number){
  if(!p.recarga)return;
  p.recarga=Math.max(0,p.recarga-dt);
  if(p.recarga<1e-8){
    p.recarga=0;p.ammo.metralleta=F.mag;
    s.events.push({t:'recarga',slot:p.slot,fin:true});
  }
}
type XY={x:number;y:number};
export function objetivoGranada(map:YardMap,origen:XY,aim:number,dist:number|undefined,alcance:number){
  const pedido=dist!==undefined&&Number.isFinite(dist)?dist:8;
  const rango=Math.max(F.alcanceMinimo,Math.min(alcance,pedido));
  const dx=Math.cos(aim),dy=Math.sin(aim);
  let d=0;
  // Sobrevuela empalizadas bajas, se detiene antes de torres, núcleo y edificios.
  for(let i=1;i<=Math.ceil(rango*10);i++){
    const a=Math.min(i*.1,rango);
    const x=origen.x+dx*a,y=origen.y+dy*a;
    if(map.staticBlocked(Math.floor(x),Math.floor(y)))break;
    d=a;
  }
  return {tx:origen.x+dx*d,ty:origen.y+dy*d,vuelo:Math.max(F.vueloMinimo,d/F.velocidadGranada)};
}
export function trayectoria(g:Granada,t:number) {
  return {x:g.x+(g.tx-g.x)*t, y:g.y+(g.ty-g.y)*t, altura:1.26*(1-t)+.18+4*t*(1-t)*(1.08+g.vuelo*.9)};
}
export function lanzarGranada(map:YardMap,cfg:GameConfig,s:GameState,p:PlayerState,dist?:number){
  const d=objetivoGranada(map,p,p.aim,dist,cfg.armas.granada.alcance);
  s.fuerte!.granadas.push({id:s.nextZombieId++,x:p.x,y:p.y,...d,restante:d.vuelo});
  s.events.push({t:'disparo',slot:p.slot,weapon:'granada',x1:p.x,y1:p.y,x2:d.tx,y2:d.ty,hit:false});
}
export function interrumpir(s:GameState,z:ZombieState){
  const h=s.fuerte;
  if(!h||z.id!==h.jefe||h.carga<=0||z.hp<=0)return;
  h.aturdido=F.aturdido;h.carga=0;h.reposo=F.reposoJefe;h.interrumpido++;
  s.events.push({t:'jefe',estado:'aturdido',x:z.x,y:z.y});
}
export function radioMina(cfg:GameConfig){return F.radioMina+(cfg.mapa.id==='gasolinera'?F.bonusGasolinera:0)}
function explosion(s:GameState,origen:'granada'|'mina'|'racimo',x:number,y:number,r:number,dano:number) {
  let impactos=0;
  for(const z of s.zombies){
    if(z.hp<=0)continue;
    const d=Math.hypot(z.x-x,z.y-y);
    if(d>r)continue;
    impactos++;
    z.hp-=dano*(1-.45*d/r);
    if(origen==='mina'&&s.upgrades.escarcha)z.slowTimer=Math.max(F.congelar,z.slowTimer);
    interrumpir(s,z);
  }
  s.events.push({t:'explosivo',origen,x,y,r,impactos});
}
export function pasoExplosivos(cfg:GameConfig,s:GameState,dt:number){
  const h=s.fuerte!;
  const bonus=1+(s.upgrades.calibre??0)*.20;
  const a=cfg.armas.granada;
  for(let i=h.granadas.length-1;i>=0;i--){
    const g=h.granadas[i]; g.restante-=dt;
    if(g.restante>1e-8)continue;
    h.granadas.splice(i,1);
    explosion(s,'granada',g.tx,g.ty,a.radioExplosion,a.dano*bonus);
    if(s.upgrades.racimo) for(let j=0;j<3;j++){
      const giro=j*Math.PI*2/3;
      explosion(s,'racimo',g.tx+Math.cos(giro)*1.95,g.ty+Math.sin(giro)*1.95,1.7,F.racimo*bonus);
    }
  }
  for(const key in s.pieces){
    const cell=Number(key), b=s.pieces[cell];if(b.kind!=='mina')continue;
    const x=cell%cfg.mapa.ancho+.5,y=Math.floor(cell/cfg.mapa.ancho)+.5;
    b.cd=Math.max(0,(b.cd??0)-dt);
    if(b.cd>1e-8)continue;
    if(b.aim===1){
      delete s.pieces[cell]; h.estallidos++;
      explosion(s,'mina',x,y,radioMina(cfg),F.danoMina);
    }else if(s.zombies.some(z=>z.hp>0&&Math.hypot(z.x-x,z.y-y)<=F.sensor)){
      b.aim=1;b.cd=F.retardo;s.events.push({t:'minaArmada',x,y});
    }
  }
}
/** El jefe anuncia el golpe y se queda quieto. Cualquier explosivo del equipo lo cancela a tiempo. */
export function pasoJefe(cfg:GameConfig,s:GameState,dt:number){
  const h=s.fuerte!;
  if(h.jefe<=0)return;
  const z=s.zombies.find(q=>q.id===h.jefe);
  if(!z||z.hp<=0)return;
  if(h.aturdido>0){h.aturdido=Math.max(0,h.aturdido-dt);return}
  if(h.reposo>0){h.reposo=Math.max(0,h.reposo-dt);return}
  const x=z.x,y=z.y, a=cfg.mapa.ancho,r=cfg.mapa.radio;
  const dCentro=Math.hypot(Math.max(0,r.x-x,x-r.x-r.ancho),Math.max(0,r.y-y,y-r.y-r.alto));
  const cerca=(cell:number)=>Math.hypot(cell%a+.5-x,Math.floor(cell/a)+.5-y);
  if(h.carga<=0){
    if(dCentro>F.radioJefe-.25&&!Object.keys(s.pieces).some(k=>cfg.piezas[s.pieces[Number(k)].kind].bloquea&&cerca(Number(k))<=F.radioJefe-.4))return;
    h.carga=F.cargaJefe;
    z.mode='andar';delete z.windup;
    s.events.push({t:'jefe',estado:'carga',x,y});return;
  }
  h.carga=Math.max(0,h.carga-dt);
  if(h.carga>0)return;
  h.reposo=F.reposoJefe;
  if(dCentro<=F.radioJefe)s.radioHp-=F.golpeJefe;
  for(const key in s.pieces){
    const cell=Number(key),pc=s.pieces[cell];
    if(!cfg.piezas[pc.kind].bloquea||cerca(cell)>F.radioJefe)continue;
    pc.hp-=F.fuerzaJefe;
    if(pc.hp<=0){delete s.pieces[cell];s.gridVersion++;s.events.push({t:'roto',cell})}
  }
  s.events.push({t:'explosivo',origen:'farero',x,y,r:F.radioJefe,impactos:0});
}

export function cerrarPaso(s:GameState,nuevas:number,dt:number){
  const h=s.fuerte!;
  if(h.jefe>0){
    const z=s.events.find(e=>e.t==='muerte'&&e.id===h.jefe);
    if(z?.t==='muerte'){
      h.jefe=-1; h.carga=h.aturdido=h.reposo=0;
      s.events.push({t:'jefe',estado:'cae',x:z.x,y:z.y});
    }
  }
  h.margen=Math.max(0,h.margen-dt);
  if(h.margen<=0)h.racha=0;
  if(nuevas<1)return;
  const anterior=h.racha;
  h.racha+=nuevas;h.mejor=Math.max(h.mejor,h.racha);
  h.margen=F.intervaloRacha;
  const lotes=Math.floor(h.racha/F.valorRacha)-Math.floor(anterior/F.valorRacha);
  if(lotes>0){
    h.premios+=lotes;
    s.scrap+=F.premioRacha*lotes;
    for(const p of s.players)p.ammo.granada+=lotes;
    s.events.push({t:'racha',cantidad:lotes});
  }
}
