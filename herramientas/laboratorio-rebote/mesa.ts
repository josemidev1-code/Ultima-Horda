import { CONFIG } from '../../src/config';
import { YardMap } from '../../src/sim/grid';
import { prepararRebote, pasoRebote, poseRebote, REBOTE, type Rebote } from '../../src/sim/rebote';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const start=el<HTMLButtonElement>('start'), hit=el<HTMLButtonElement>('hit'), arm=el<HTMLButtonElement>('arm');
const speed=el<HTMLSelectElement>('speed'), log=el('log'), status=el('status');
const actor=document.querySelector<SVGCircleElement>('#actor')!, arc=document.querySelector<SVGPathElement>('#arc')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const campo={mapa:new YardMap({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}}),barricada:(x:number,y:number)=>x===5&&y===4,ocupado:()=>false};
const pax={id:3,kind:'corredor' as const,hp:5,x:4.3,y:4.5}, lanzador={id:7,x:4.3,y:4.5}, bobina={id:1,x:7.5,y:4.5};
let estado:Rebote|null=null, cargada=false, gastada=false, disparo=false, frame=0, last=0, budget=0;
function decir(msg:string){status.textContent=msg;const li=document.createElement('li');li.textContent=msg;log.append(li)}
const screenX=(x:number)=>128+(x-pax.x)*48;
function dibujar(r:Rebote){
  let p=poseRebote(r);
  // Tres posiciones discretas para vuelo/retorno en modo de movimiento reducido.
  if(reduced.matches&&(r.fase==='vuelo'||r.fase==='retorno'))p=poseRebote({...r,tick:Math.round(r.tick/(REBOTE.vuelo/2))*(REBOTE.vuelo/2)});
  actor.setAttribute('cx',String(screenX(p.x)));actor.setAttribute('cy',String(142-p.altura*48));
}
function paso(){
  const anterior=estado!;
  const salida=pasoRebote(anterior,campo,true,true,cargada?[bobina]:[],disparo);
  const impacto=disparo;disparo=false;estado=salida.estado;
  if(salida.consume!==null){cargada=false;gastada=true;decir('Intercepción confirmada: bobina gastada. El corredor vuelve por el arco.')}
  else if(estado.fase!==anterior.fase){
    if(estado.fase==='vuelo')decir('En vuelo: el corredor cruza la barrera.');
    if(estado.fase==='aterrizado')decir('Aterrizaje: el corredor ha pasado la barrera.');
    if(estado.fase==='cancelado')decir(impacto?'Disparo confirmado: carga interrumpida. El corredor no salió.': 'Retorno completado: el corredor está en el origen.');
  }
  dibujar(estado);controles();
}
function controles(){
  const f=estado?.fase;hit.disabled=f!=='aviso'||disparo;
  arm.disabled=(f!=='aviso'&&f!=='vuelo')||cargada||gastada;
  arm.textContent=gastada?'Bobina gastada':cargada?'Bobina cargada':'Activar bobina';
}
function avanzar(time:number){
  if(!estado)return;
  budget+=Math.min(100,time-last)*Number(speed.value);last=time;
  while(budget>=1000/REBOTE.hz&&estado.fase!=='aterrizado'&&estado.fase!=='cancelado'){budget-=1000/REBOTE.hz;paso()}
  if(estado.fase!=='aterrizado'&&estado.fase!=='cancelado')frame=requestAnimationFrame(avanzar);
}
start.onclick=()=>{
  cancelAnimationFrame(frame);log.replaceChildren();cargada=gastada=disparo=false;
  estado=prepararRebote(campo,lanzador,[pax],1,0,new Set());
  if(!estado){decir('El simulador no permite iniciar este salto.');controles();return}
  const r=estado;arc.setAttribute('d',Array.from({length:REBOTE.vuelo+1},(_,tick)=>{
    const p=poseRebote({...r,fase:'vuelo',tick});return (tick?'L':'M')+screenX(p.x)+' '+(142-p.altura*48);
  }).join(' '));
  dibujar(r);controles();decir('Aviso: el Rebotador prepara al corredor. Puedes disparar ahora.');
  start.textContent='Reiniciar ensayo';last=performance.now();budget=0;frame=requestAnimationFrame(avanzar);
};
hit.onclick=()=>{if(estado?.fase==='aviso'){disparo=true;controles()}};
arm.onclick=()=>{if(!arm.disabled){cargada=true;controles();decir('Bobina cargada. Todavía no ha interceptado nada.')}};
