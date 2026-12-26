import {profileName,choice,warmup,duration,type Trial} from '../../render/onda/prueba';
import {btn,num,panel,tile} from './menu';

export function trying(){
  return '<section class="pcTop">'+tile('back','close','Cancelar la prueba')+
    '<div>Prueba gráfica <b id="benchMode"></b><span>8 personajes y 14 zombis · Esc para salir</span></div></section>'+
    '<div class="pcBottom"><b id="benchRate"></b><div><i id="benchBar"></i></div></div>';
}
export function live(b:Trial){
  const progress=(b.samples.length+Math.min(1,b.elapsed/(warmup+duration)))/2;
  const set=(id:string,v:string)=>{const el=document.getElementById(id)!;if(el.textContent!==v)el.textContent=v};
  set('benchMode',' · '+(b.samples.length+1)+'/2 · '+profileName[b.quality]);
  set('benchRate',b.rate?b.rate+' FPS':'Preparando…');
  document.getElementById('benchBar')!.style.transform='scaleX('+progress+')';
}
export const asText=(b:Trial)=>['Onda Brava · Prueba gráfica local · 8 personajes y 14 zombis',
  ...b.samples.map(r=>[profileName[r.quality],r.width+' × '+r.height,r.fps+' FPS','p95 de '+r.slow+' ms',
    r.calls+' llamadas',r.triangles+' triángulos'].join(' · ')),'Recomendación · '+profileName[choice(b.samples)]].join('\n');
export function report(b:Trial){
  const mode=choice(b.samples),r=b.samples.find(d=>d.quality===mode)!;
  const tip=r.fps<30?'Va justo. Prueba con una ventana más pequeña y cierra otras pestañas.':
    r.fps<55?'Prueba una noche de juego con este ajuste.':'La escena de prueba se mueve con fluidez.';
  return panel('<div class="top">'+tile('back','back','Volver a ajustes')+'<h2>Tu PC en Vallepino</h2></div>'+
    '<p class="intro">8 personajes, 14 zombis y 8 defensas. La prueba mide los gráficos en esta ventana, sin conexión a una sala.</p>'+
    '<div class="readings">'+b.samples.map(v=>'<section class="'+(v.quality===mode?'picked':'')+'">'+
      '<h3>'+profileName[v.quality]+'</h3><span>'+v.width+' × '+v.height+'</span><strong>'+v.fps+' FPS</strong>'+
      '<span>p95 de '+v.slow.toLocaleString('es-ES')+' ms</span><span>'+v.calls+' llamadas</span><span>'+num(v.triangles)+' triángulos</span></section>').join('')+'</div>'+
    '<p class="intro">'+tip+'</p>'+btn('applyQuality','check','Usar '+profileName[mode])+
    '<div class="trialActions"><button data-do="bench">Repetir</button><button data-do="copyBench">Copiar resultados</button></div>'+
    '<textarea id="copyStats" readonly aria-label="Resultados de la prueba" hidden></textarea>','pcResult');
}
