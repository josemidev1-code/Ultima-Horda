import * as T from 'three';
import {iniciar,tick} from './ensayo';
import {crearEscenaRebote} from './escena';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const status=$('status'), lectura=$('lectura'), modo=$<HTMLSelectElement>('modo'), play=$<HTMLButtonElement>('play'), shoot=$<HTMLButtonElement>('shoot'), step=$<HTMLButtonElement>('step'), zoom=$<HTMLButtonElement>('zoom');
async function abrir(){
  const canvas=document.querySelector('canvas')!;
  const escena=await crearEscenaRebote(canvas);
  const cam=new T.PerspectiveCamera(40,16/9,.05,60);
  const texto={aviso:'Carga: el pasajero sigue en el suelo.',vuelo:'Vuelo: el pasajero ha despegado.',retorno:'Retorno: la bobina devuelve al pasajero.',aterrizado:'Aterrizaje confirmado al otro lado.',cancelado:'Cancelado: el pasajero está en origen.'};
  let g=iniciar(false),largo=false,corre=false,acum=0,antes=performance.now(),fase='';
  function dibujar(){
    const a=g.state.ensayoRebote!.arco;
    cam.position.set(largo?13.5:11.0,largo?7:3.05,largo?16:13.6);cam.lookAt(9.45,1.42,8.4);
    const p=escena.dibujar(g,cam,largo);
    if(fase!==a.fase){status.textContent=texto[a.fase];fase=a.fase;}
    const termina=a.fase==='aterrizado'||a.fase==='cancelado';if(termina)corre=false;
    play.disabled=step.disabled=termina;shoot.disabled=a.fase!=='aviso';play.textContent=corre?'Pausar':'Reproducir';
    lectura.textContent='Tick de fase: '+a.tick+' · Altura: '+p.altura.toFixed(2)+' · '+(largo?'Modelo lejano (936 triángulos)':'Modelo cercano (2.340 triángulos)');
    canvas.dataset.fase=a.fase;canvas.dataset.tick=String(a.tick);canvas.dataset.altura=String(p.altura);canvas.dataset.attack=String(p.attack);canvas.dataset.pasajero=[p.x,p.z].join(',');

  }
  function reiniciar(){corre=false;acum=0;g=iniciar(modo.value==='bobina');fase='';dibujar();}
  modo.onchange=reiniciar;$('reset').onclick=reiniciar;step.onclick=()=>{corre=false;tick(g);dibujar();};shoot.onclick=()=>{tick(g,true);dibujar();};
  play.onclick=()=>{corre=!corre;acum=0;antes=performance.now();dibujar();};
  zoom.onclick=()=>{largo=!largo;zoom.setAttribute('aria-pressed',String(largo));dibujar();};
  const resize=()=>{escena.dimensionar(cam);dibujar();};
  new ResizeObserver(resize).observe(canvas);resize();
  function frame(t:number){if(corre){acum+=Math.min(.1,(t-antes)/1000);while(acum>=1/60){tick(g);acum-=1/60;}dibujar();}antes=t;requestAnimationFrame(frame);}
  document.querySelector('fieldset')!.disabled=false;requestAnimationFrame(frame);
}
void abrir().catch(()=>{status.textContent='No se pudo cargar el visor WebGL. La mesa 2D sigue disponible.';});
