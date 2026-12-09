// Ensayo aislado. Host a 60 Hz. La entrada es un disparo confirmado por la
// simulación (nunca clic/sonido local); emitir una secuencia por disparo real.
// La salida es intención: el movimiento ordinario sigue resolviendo colisiones.
import type { WeaponKind } from '../config';
import type { YardMap } from './grid';

export const SORDINA={hz:60,aviso:36,carrera:36,expuesta:48,enfriamiento:120,
  alcance:7,tramo:2,velocidad:1.75,danoExpuesta:1.35} as const;
type Punto={x:number;y:number};
type Fase='escucha'|'aviso'|'carrera'|'expuesta'|'enfriamiento';
export interface EstadoSordina {
  fase:Fase; ticks:number; ultimoDisparo:number; origen:Punto; dx:number; dy:number;
}
export interface DisparoPesado extends Punto { secuencia:number; arma:WeaponKind }
export interface CampoSordina {mapa:YardMap;bloqueada(x:number,y:number):boolean}
export const nuevaSordina=():EstadoSordina=>({fase:'escucha',ticks:0,ultimoDisparo:-1,origen:{x:0,y:0},dx:0,dy:0});
function libre(c:CampoSordina,x:number,y:number){
  return c.mapa.inside(x,y)&&!c.mapa.staticBlocked(x,y)&&!c.bloqueada(x,y);
}
// Oído de suelo local: cuatro vecinos, no a través de una habitación sellada.
function oye(c:CampoSordina,p:Punto,d:Punto){
  const x=Math.floor(p.x),y=Math.floor(p.y),tx=Math.floor(d.x),ty=Math.floor(d.y);
  if(!libre(c,x,y)||!libre(c,tx,ty)||Math.abs(tx-x)+Math.abs(ty-y)>SORDINA.alcance)return false;
  const cola=[[x,y,0]],vistos=new Set([c.mapa.idx(x,y)]);
  for(let i=0;i<cola.length;i++){
    const [a,b,n]=cola[i];if(a===tx&&b===ty)return true;
    if(n===SORDINA.alcance)continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const u=a+dx,v=b+dy,k=c.mapa.idx(u,v);
      if(libre(c,u,v)&&!vistos.has(k)){vistos.add(k);cola.push([u,v,n+1]);}
    }
  }
  return false;
}
function despejado(c:CampoSordina,p:Punto,dx:number,dy:number,longitud:number,radio:number){
  // Barrido del disco contra rectángulos de celdas, sin muestrear ni cortar esquinas.
  const x2=p.x+dx*longitud,y2=p.y+dy*longitud;
  const xmin=Math.min(p.x,x2),xmax=Math.max(p.x,x2),ymin=Math.min(p.y,y2),ymax=Math.max(p.y,y2);
  for(let y=Math.floor(ymin-radio);y<=Math.floor(ymax+radio);y++)
    for(let x=Math.floor(xmin-radio);x<=Math.floor(xmax+radio);x++){
      const ax=Math.max(0,x-xmax,xmin-x-1),ay=Math.max(0,y-ymax,ymin-y-1);
      if(!libre(c,x,y)&&ax*ax+ay*ay<radio*radio)return false;
    }
  return true;
}
/** Devuelve la intención para este tick y el estado del siguiente. El límite
 * distanciaMax es obligatorio al integrar: min(velocidadNormal*factor/60, distanciaMax).
 * En escucha/enfriamiento movimiento 'normal' delega en la IA habitual. */
export function pasoSordina(e:EstadoSordina,c:CampoSordina,p:Punto,radio:number,d?:DisparoPesado){
  let s={...e};
  if(d&&Number.isSafeInteger(d.secuencia)&&d.secuencia>s.ultimoDisparo){
    s.ultimoDisparo=d.secuencia; // no almacenar ruidos que ocurrieron durante enfriamiento
    if(s.fase==='escucha'&&d.arma!=='pistola'&&oye(c,p,d)){
      const ax=d.x-p.x,ay=d.y-p.y;
      const dx=Math.abs(ax)>=Math.abs(ay)?Math.sign(ax):0,dy=dx?0:Math.sign(ay);
      if((dx||dy)&&despejado(c,p,dx,dy,SORDINA.tramo,radio))
        s={...s,fase:'aviso',ticks:0,origen:{x:p.x,y:p.y},dx,dy};
    }
  }
  const recorrido=(p.x-s.origen.x)*s.dx+(p.y-s.origen.y)*s.dy;
  const restante=Math.min(SORDINA.tramo,Math.max(0,SORDINA.tramo-recorrido));
  if(s.fase==='carrera'&&(restante<1e-6||!despejado(c,p,s.dx,s.dy,restante,radio)))s={...s,fase:'expuesta',ticks:0};
  const fase=s.fase;
  const movimiento=fase==='carrera'?'carrera':fase==='escucha'||fase==='enfriamiento'?'normal':'quieto';
  const intencion={fase,movimiento,dx:s.dx,dy:s.dy,velocidad:fase==='carrera'?SORDINA.velocidad:movimiento==='normal'?1:0,
    distanciaMax:fase==='carrera'?restante:0,multiplicadorDano:fase==='expuesta'?SORDINA.danoExpuesta:1};
  if(fase!=='escucha'){
    s.ticks++;
    const siguiente:Fase=fase==='aviso'?'carrera':fase==='carrera'?'expuesta':fase==='expuesta'?'enfriamiento':'escucha';
    if(s.ticks===SORDINA[fase]){s.fase=siguiente;s.ticks=0;}
  }
  return {estado:s,intencion};
}
