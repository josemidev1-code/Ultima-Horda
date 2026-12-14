// Devuelve exclusivamente estado de laboratorio válido para el plano local de confianza.
import { REBOTE, poseRebote, type Rebote } from './rebote';
import type { GameConfig } from '../config';
import type { YardMap } from './grid';
import type { GameState, ZombieState } from './types';
type Ensayo=NonNullable<GameState['ensayoRebote']>;
type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>v!==null && typeof v==='object' && !Array.isArray(v);
const keys=(v:unknown,ks:string[]):v is Obj=>obj(v) && Object.keys(v).length===ks.length && ks.every(k=>Object.hasOwn(v,k));
const number=(v:unknown):v is number=>typeof v==='number' && Number.isFinite(v);
const integer=(v:unknown,min:number,max:number):v is number=>number(v) && Number.isInteger(v) && v>=min && v<=max;
export function ensayoValido(v:unknown,{map,cfg}:{map:YardMap;cfg:GameConfig},phase:GameState['phase'],zombies:readonly Pick<ZombieState,'id'|'kind'|'x'|'y'>[],poseError:number,maxId=0x7fffffff):v is Ensayo {
  if(!keys(v,['arco','vidaLanzador','bobina']) || !number(v.vidaLanzador) || Math.abs(v.vidaLanzador)>1e12) return false;
  const a=v.arco;
  if(!keys(a,['fase','tick','origen','destino','lanzador','pasajero']) ||
    !integer(a.lanzador,1,maxId) || !integer(a.pasajero,1,maxId) || a.lanzador===a.pasajero) return false;
  const f=a.fase;
  if(f!=='aviso' && f!=='vuelo' && f!=='retorno' && f!=='aterrizado' && f!=='cancelado') return false;
  if(!integer(a.tick, f==='aterrizado'?REBOTE.vuelo:f==='retorno'?1:0,
    f==='aterrizado'?REBOTE.vuelo:f==='aviso'||f==='cancelado'?REBOTE.aviso-1:REBOTE.vuelo-1)) return false;
  const point=(p:unknown):p is {x:number;y:number}=>keys(p,['x','y']) && number(p.x) && number(p.y) &&
    p.x>=1 && p.x<map.w-1 && p.y>=1 && p.y<map.h-1 && !map.staticBlocked(Math.floor(p.x),Math.floor(p.y));
  const o=a.origen,d=a.destino;
  if(!point(o)||!point(d)||d.x%1!==.5||d.y%1!==.5) return false;
  const x=Math.floor(o.x),y=Math.floor(o.y),dx=Math.floor(d.x)-x,dy=Math.floor(d.y)-y;
  if(!((Math.abs(dx)===2 && dy===0)||(Math.abs(dy)===2 && dx===0)) || map.staticBlocked(x+dx/2,y+dy/2)) return false;
  const l=zombies.find(z=>z.id===a.lanzador),p=zombies.find(z=>z.id===a.pasajero);
  if((l && l.kind!==(cfg.patio?'lanzador':'bruto')) || (p && p.kind!=='comun' && p.kind!=='corredor') || (!l && f==='aviso') ||
    (!p && f!=='cancelado' && f!=='aterrizado')) return false;
  if(p && (f==='aviso' || f==='vuelo' || f==='retorno')){
    if(phase!=='oleada') return false;
    // Los extremos del arco no se cuantizan en la red. Igual que en Game,
    // solo el solapamiento real del círculo y la casilla estática invalida la reserva.
    const r=cfg.zombis[p.kind].radio;
    for(const q of [o,d])
      for(let cy=Math.floor(q.y-r);cy<=Math.floor(q.y+r);cy++)
        for(let cx=Math.floor(q.x-r);cx<=Math.floor(q.x+r);cx++){
          if(!map.staticBlocked(cx,cy)) continue;
          const dx=Math.max(cx-q.x,0,q.x-cx-1),dy=Math.max(cy-q.y,0,q.y-cy-1);
          if(Math.hypot(dx,dy)<r) return false;
        }
    const pose=poseRebote({fase:f,tick:a.tick,origen:o,destino:d,lanzador:a.lanzador,pasajero:a.pasajero} satisfies Rebote);
    // Las posiciones del cuerpo se redondean a centésimas solo en la foto visual.
    if(!number(p.x) || !number(p.y) || Math.abs(p.x-pose.x)>poseError || Math.abs(p.y-pose.y)>poseError) return false;
  }
  const b=v.bobina;
  if(b===null) return true;
  if(cfg.patio)return false; // la bobina antiaérea es exclusiva del ensayo DEV
  return keys(b,['id','x','y','cargada']) && integer(b.id,0,map.w*map.h-1) && number(b.x) && number(b.y) &&
    b.x===b.id%map.w+.5 && b.y===Math.floor(b.id/map.w)+.5 && !!map.buildable[b.id] && typeof b.cargada==='boolean'
    && !(b.cargada===false && (f==='aviso'||f==='vuelo'||f==='aterrizado'));
}
