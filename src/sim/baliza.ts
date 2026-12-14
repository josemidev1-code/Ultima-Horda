// Laboratorio de «Falso SOS». No mueve actores ni sustituye el objetivo de campaña.
// El host procesa balizas por id ascendente y pasa las reservas de otras acciones.
import type { YardMap } from './grid';
import type { ZombieState } from './types';

export const SOS = { alcance: 5, cupo: 3, duracionTicks: 90, hz: 60 } as const;
type Actor = Pick<ZombieState, 'id' | 'kind' | 'hp' | 'x' | 'y'>;
type Punto = { x: number; y: number };
export interface CampoSOS {
  mapa: YardMap;
  bloqueada(x: number, y: number): boolean; // defensas, incluida barricada
}
export interface BalizaSOS extends Punto {
  fase: 'lista' | 'pulso' | 'agotada';
  ticks: number;
  ids: number[];
}
export function nuevaBaliza(x:number,y:number): BalizaSOS {
  return {x,y,fase:'lista',ticks:0,ids:[]};
}
// El camino hacia la radio admite atravesar una barricada con penalización.
// El señuelo nunca la rompe: inundación cardinal limitada, con desempate fijo.
function rutas(c:CampoSOS,b:Punto) {
  const tabla = new Map<number,{pasos:number;siguiente:Punto}>();
  const libre=(x:number,y:number)=>Number.isInteger(x)&&Number.isInteger(y)&&
    c.mapa.inside(x,y)&&!c.mapa.staticBlocked(x,y)&&!c.bloqueada(x,y);
  if(!libre(b.x,b.y)) return tabla;
  const cola:Punto[]=[{x:b.x,y:b.y}];
  tabla.set(c.mapa.idx(b.x,b.y),{pasos:0,siguiente:cola[0]});
  for(let i=0;i<cola.length;i++){
    const p=cola[i], pasos=tabla.get(c.mapa.idx(p.x,p.y))!.pasos+1;
    if(pasos>SOS.alcance) continue;
    for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
      const x=p.x+dx,y=p.y+dy;
      if(!libre(x,y)) continue;
      const k=c.mapa.idx(x,y);
      if(!tabla.has(k)){tabla.set(k,{pasos,siguiente:p});cola.push({x,y});}
    }
  }
  return tabla;
}
function objetivo(c:CampoSOS,z:Actor,t:ReturnType<typeof rutas>,reservados:ReadonlySet<number>){
  const x=Math.floor(z.x),y=Math.floor(z.y);
  if(z.kind!=='comun'||z.hp<=0||reservados.has(z.id)||!c.mapa.inside(x,y)) return;
  return t.get(c.mapa.idx(x,y));
}
/** Un pulso vacío también gasta la única carga; no se rellenan bajas durante la emisión. */
export function emitirSOS(c:CampoSOS,b:BalizaSOS,zs:readonly Actor[],reservados:ReadonlySet<number>):BalizaSOS {
  if(b.fase!=='lista') return b;
  const t=rutas(c,b);
  if(!t.size) return b; // emplazamiento inválido, no hay pulso
  const ids=zs.flatMap(z=>{
    const ruta=objetivo(c,z,t,reservados);
    return ruta && ruta.pasos>0 ? [{id:z.id,pasos:ruta.pasos}] : [];
  }).sort((a,b)=>a.pasos-b.pasos||a.id-b.id).slice(0,SOS.cupo).map(v=>v.id);
  return {...b,fase:'pulso',ticks:0,ids};
}
/** Cada tick entrega, como máximo, una celda cardinal contigua por actor al
 * movimiento ordinario. La autoridad conserva colisiones y velocidad. Si ya
 * está en el señuelo, muere, se reserva o deja de haber ruta, recupera su IA. */
export function pasoSOS(c:CampoSOS,b:BalizaSOS,zs:readonly Actor[],reservados:ReadonlySet<number>) {
  const destinos:{id:number;celda:Punto}[]=[];
  if(b.fase!=='pulso') return {estado:b,destinos};
  const t=rutas(c,b);
  for(const id of b.ids){
    const z=zs.find(v=>v.id===id);
    const r=z&&objetivo(c,z,t,reservados);
    if(r&&r.pasos>0) destinos.push({id,celda:r.siguiente});
  }
  const ticks=b.ticks+1;
  const estado:BalizaSOS=ticks>=SOS.duracionTicks?{...b,fase:'agotada',ticks,ids:[]}:
    {...b,ticks,ids:destinos.map(d=>d.id)};
  return {estado,destinos};
}
