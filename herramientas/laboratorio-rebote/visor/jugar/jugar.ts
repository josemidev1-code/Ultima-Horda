import {PerspectiveCamera} from 'three';
import {crearEscenaRebote} from '../escena';
import {crearControles} from './controles';
import {crearEncuentro,avanzarEncuentro,type ModoEncuentro,type ResultadoEncuentro} from './encuentro';

const get=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const canvas=get<HTMLCanvasElement>('vista'), campo=get('campo'), fase=get('fase'), equipo=get('equipo'), resultado=get('resultado');
const inicio=get<HTMLButtonElement>('iniciar'), repetir=get<HTMLButtonElement>('reintentar'), modo=get<HTMLSelectElement>('modo');
const textos:Record<Exclude<ResultadoEncuentro,'enCurso'>,string>={
  interrumpido:'¡Interrumpido! Alcanzaste al Rebotador antes del despegue.',
  interceptado:'¡Interceptado! La bobina devolvió al corredor al punto de origen.',
  escapado:'El corredor cruzó la barricada. Prueba otro ángulo o prepara la bobina.',
  fallido:'Intento fallido. Reinicia para volver a probar.',
};
const señales={aviso:'Cargando salto',vuelo:'Corredor en el aire',retorno:'Bobina activa · Retorno',aterrizado:'Aterrizó',cancelado:'Salto cancelado'};

async function abrir(){
  if(!import.meta.env.DEV)throw Error('El campo solo está disponible en desarrollo.');
  const escena=await crearEscenaRebote(canvas,true), cam=new PerspectiveCamera(65,16/9,.05,60);
  const control=crearControles(canvas);
  const nuevo=()=>crearEncuentro(modo.value as ModoEncuentro);
  let e=nuevo(),pedido=false,anterior=0,acum=0,confirmadoHasta=0,disparoHasta=0;
  let cuerpoStatus='',pendienteDisparo=false,redibujar=true;
  function preparar(){
    control.soltar();e=nuevo();pedido=false;acum=0;confirmadoHasta=0;disparoHasta=0;pendienteDisparo=false;redibujar=true;
    control.orientar(.32,-.24);
  }
  function capturar(){
    pedido=true;control.capturar();
  }
  inicio.onclick=capturar;
  repetir.onclick=()=>{preparar();capturar();};
  modo.onchange=preparar;
  new ResizeObserver(()=>{escena.dimensionar(cam);redibujar=true;}).observe(canvas);
  escena.dimensionar(cam);preparar();

  function frame(t:number){
    const trans=Math.max(0,Math.min(.075,(t-(anterior||t))/1000));anterior=t;
    const terminal=e.resultado!=='enCurso';
    const {entrada,mirando,reiniciar,pausa,pitch}=control.leer(trans,terminal);
    if(reiniciar){preparar();inicio.focus();}
    if(pausa)control.soltar();
    const activo=pedido&&mirando&&!pausa&&e.resultado==='enCurso';
    if(activo){
      acum+=trans;pendienteDisparo ||= entrada.shoot&&Math.abs(pitch)<=.38;
      while(acum>=1/60&&e.resultado==='enCurso'){
        // La campaña resuelve los rayos sobre el plano del suelo. En este reto,
        // apuntar al cielo o a los pies no puede confirmar un impacto.
        avanzarEncuentro(e,{...entrada,shoot:pendienteDisparo||(entrada.shoot&&Math.abs(pitch)<=.38)});
        pendienteDisparo=false;
        const evento=e.game.state.events.find(ev=>ev.t==='disparo'&&ev.slot===0);
        if(evento?.t==='disparo'){disparoHasta=t+95;if(evento.hit)confirmadoHasta=t+155;}
        acum-=1/60;
      }
      if(e.resultado!=='enCurso')control.soltar();
    }else {acum=0;pendienteDisparo=false;}
    const p=e.game.state.players[0];
    control.camara(cam,p);
    const estado=e.game.state.ensayoRebote;
    if(estado){
      if(activo||redibujar){escena.dibujar(e.game,cam);redibujar=false;}
      if(fase.dataset.fase!==estado.arco.fase){
        fase.textContent=señales[estado.arco.fase];fase.dataset.fase=estado.arco.fase;
      }
      const nombre=e.modo==='disparo'?'Pistola':estado.bobina?.cargada?'Bobina lista':'Bobina gastada';
      if(equipo.textContent!==nombre)equipo.textContent=nombre;
      canvas.dataset.fase=estado.arco.fase;
      canvas.dataset.tick=String(estado.arco.tick);
    }
    const terminado=e.resultado!=='enCurso';
    const mensaje=terminado?textos[e.resultado as Exclude<ResultadoEncuentro,'enCurso'>]:activo
      ? '¡En juego! Apunta al arnés del Rebotador o espera a que actúe la bobina.'
      : pedido?'Pausa. Pulsa Reanudar para capturar el ratón.':'Pulsa Empezar. La carga no corre hasta que se capture el ratón.';
    if(mensaje!==cuerpoStatus){resultado.textContent=mensaje;cuerpoStatus=mensaje;}
    campo.dataset.activo=String(activo&&!terminado);
    campo.dataset.disparo=String(t<disparoHasta);
    campo.dataset.acierto=String(t<confirmadoHasta);
    canvas.dataset.resultado=e.resultado;
    canvas.dataset.posicion=p.x.toFixed(3)+','+p.y.toFixed(3);
    inicio.textContent=pedido?'Reanudar':'Empezar';
    inicio.disabled=activo||terminado;modo.disabled=pedido&&!terminado;repetir.disabled=!terminado;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
void abrir().catch(()=>{
  resultado.textContent='El campo necesita Vite en desarrollo y WebGL. Puedes volver al banco 3D.';
});
