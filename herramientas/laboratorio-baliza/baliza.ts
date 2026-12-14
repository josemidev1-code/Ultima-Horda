import {avanzarBaliza,crearEnsayoBaliza,elegirBaliza,emitirBaliza,fotoBaliza,SITIOS} from './ensayo';
import {Cell} from '../../src/sim/grid';
import {SOS} from '../../src/sim/baliza';

const el=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const inicio=el<HTMLButtonElement>('iniciar'), pulso=el<HTMLButtonElement>('pulso'), repetir=el<HTMLButtonElement>('repetir');
const sitio=el<HTMLSelectElement>('sitio'), status=el('status'), reloj=el('tiempo');
const svg=<E extends SVGElement>(id:string)=>document.getElementById(id) as unknown as E;
const tablero=svg<SVGSVGElement>('mapa'), suelo=svg<SVGGElement>('suelo'), senal=svg<SVGGElement>('senal'), actores=svg<SVGGElement>('actores'), rastros=svg<SVGGElement>('rastros');
function elemento<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string|number>){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
  return n;
}
const segundos=(t:number)=>(t/SOS.hz).toLocaleString('es',{minimumFractionDigits:2,maximumFractionDigits:2})+' s';
function sinPulso(){
  const base=crearEnsayoBaliza();
  let s=fotoBaliza(base);
  for(let i=0;i<1200&&s.fase==='enCurso';i++)s=avanzarBaliza(base);
  return {comun:s.llegadaComun,bruto:s.llegadaBruto};
}
function abrir(){
  if(!import.meta.env.DEV)throw Error('Solo desarrollo');
  const referencia=sinPulso(), marcadores=new Map<number,SVGElement>();
  const huellas=new Map<number,{linea:SVGPolylineElement; puntos:string[]; tick:number}>();
  let e=crearEnsayoBaliza(), f=fotoBaliza(e), corre=false,acum=0,antes=performance.now(),faseAnterior='';
  const m=e.game.map;sitio.value=f.sitio;
  tablero.setAttribute('viewBox','0 0 '+m.w+' '+m.h);
  tablero.style.aspectRatio=m.w+'/'+m.h;
  function piso(){
    suelo.replaceChildren();
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const c=m.cells[m.idx(x,y)];
      const fill=c===Cell.Muro?'#476070':c===Cell.Obstaculo?'#6c5964':c===Cell.Radio?'#ca974f':(x+y)%2?'#203c49':'#1e3743';
      suelo.append(elemento('rect',{x,y,width:1,height:1,fill}));
    }
    const radio=elemento('text',{x:m.radioCenter.x,y:m.radioCenter.y+.19,fill:'#15232d','text-anchor':'middle','font-size':.73,'font-weight':750});
    radio.textContent='RADIO';suelo.append(radio);
    Object.entries(SITIOS).forEach(([id,p])=>{
      const texto=elemento('text',{x:p.x+.5,y:p.y+1.29,'text-anchor':'middle',fill:'#d5eddf','font-size':.61});
      texto.textContent=id==='cruce'?'CRUCE':'DESVÍO';
      suelo.append(elemento('rect',{x:p.x+.12,y:p.y+.12,width:.76,height:.76,rx:.12,fill:'none',stroke:'#c2decb','stroke-dasharray':'.14 .10','stroke-width':.065}),texto);
    });
  }
  function dibujar(){
    const b=f.baliza, estado=b.fase;
    const llave=b.x+','+b.y+':'+estado;
    if(llave!==faseAnterior){
      const x=b.x+.5,y=b.y+.5;
      const base=elemento('rect',{x:x-.35,y:y-.26,width:.70,height:.49,rx:.10,fill:estado==='agotada'?'#6a7480':'#59d1b3',stroke:'#122128','stroke-width':.08});
      const palos=estado==='pulso'?'M'+(x-.27)+','+(y-.15)+'l-.16,-.52 .36,.1 M '+(x+.22)+','+(y-.15)+'l.21,-.52 -.39,.1':
        estado==='lista'?'M'+x+','+(y-.15)+'v-.52l.35,.09 -.35,.13':'M'+(x-.24)+','+(y-.17)+'h.45';
      senal.replaceChildren(base,elemento('path',{d:palos,fill:'none',stroke:estado==='pulso'?'#ffe28d':'#d6eadc','stroke-width':.10,'stroke-linecap':'round','stroke-linejoin':'round'}));
      faseAnterior=llave;
    }
    for(const z of f.mundo.zombies){
      let n=marcadores.get(z.id);
      if(!n){
        n=z.kind==='comun'?elemento('circle',{r:.38,fill:'#97d989',stroke:'#142b37','stroke-width':.10}):
          elemento('path',{d:'M-.46,-.38 H.46 V.10 L0,.47 -.46,.10Z',fill:'#ffae78',stroke:'#182631','stroke-width':.09});
        marcadores.set(z.id,n);actores.append(n);
      }
      let r=huellas.get(z.id);
      if(!r){
        const linea=elemento('polyline',{fill:'none',stroke:z.kind==='comun'?'#9edb8e':'#ffb291','stroke-width':.10,
          'stroke-dasharray':z.kind==='comun'?'.20 .19':'.13 .28',opacity:.73});
        rastros.append(linea);r={linea,puntos:[],tick:-1};huellas.set(z.id,r);
      }
      if(f.tick===0&&r.tick>0){r.puntos=[];r.tick=-1;}
      if(f.tick>r.tick&&(f.tick%6===0||f.fase==='fin')){
        r.puntos.push(z.x.toFixed(2)+','+z.y.toFixed(2));r.tick=f.tick;
        r.linea.setAttribute('points',r.puntos.join(' '));
      }
      n.setAttribute('transform','translate('+z.x+' '+z.y+')');
      n.setAttribute('stroke',f.baliza.ids.includes(z.id)?'#fff0a7':'#142b37');
    }
    for(const [id,n] of marcadores)if(!f.mundo.zombies.some(z=>z.id===id)){n.remove();marcadores.delete(id);}
  }
  function mostrar(){
    dibujar();
    const t=segundos(f.tick);if(reloj.textContent!==t)reloj.textContent=t;
    tablero.dataset.tick=String(f.tick);tablero.dataset.fase=f.fase;tablero.dataset.pulso=f.baliza.fase;
    const fase=f.baliza.fase, diferencia=f.llegadaComun!==null&&referencia.comun!==null?f.llegadaComun-referencia.comun:null;
    const tiempos=(t:number|null,control:number|null)=>t===null?'Aún no ha llegado':segundos(t)+(control===null?'':' · sin pulso: '+segundos(control));
    const tc=el('tiempo-comun'),tb=el('tiempo-bruto'),nuevoTc=tiempos(f.llegadaComun,referencia.comun),nuevoTb=tiempos(f.llegadaBruto,referencia.bruto);
    if(tc.textContent!==nuevoTc)tc.textContent=nuevoTc;if(tb.textContent!==nuevoTb)tb.textContent=nuevoTb;
    const texto=f.fase==='fin'
      ? diferencia!==null&&diferencia>0?'El común tardó '+segundos(diferencia)+' más. La baliza no desvió al bruto.':'No ganaste tiempo frente al recorrido sin pulso.'
      : fase==='lista'?corre?'Emite al acercarse el común. El pulso alcanza hasta cinco celdas transitables.':'Elige dónde colocar la baliza y pulsa Iniciar marcha.'
      : f.objetivosAlEmitir.length?fase==='pulso'?'El falso SOS atrajo al común.':'Baliza agotada: el común vuelve a seguir su ruta.':'Pulso gastado sin atraer a nadie.';
    if(status.textContent!==texto)status.textContent=texto;
    inicio.disabled=corre||f.fase==='fin';sitio.disabled=corre||f.fase==='fin';pulso.disabled=!corre||fase!=='lista'||f.fase==='fin';
    repetir.disabled=!corre&&f.fase!=='fin';
  }
  sitio.onchange=()=>{elegirBaliza(e,sitio.value==='desvio'?'desvio':'cruce');f=fotoBaliza(e);mostrar();};
  inicio.onclick=()=>{corre=true;acum=0;mostrar();};
  pulso.onclick=()=>{if(corre){emitirBaliza(e);f=fotoBaliza(e);mostrar();}};
  repetir.onclick=()=>{e=crearEnsayoBaliza();corre=false;acum=0;f=fotoBaliza(e);sitio.value=f.sitio;mostrar();};
  piso();mostrar();
  function frame(t:number){
    const trans=Math.max(0,Math.min(.075,(t-antes)/1000));antes=t;
    if(corre&&f.fase==='enCurso'){
      acum+=trans;
      while(acum>=1/SOS.hz&&f.fase==='enCurso'){f=avanzarBaliza(e);acum-=1/SOS.hz;}
      if(f.fase!=='enCurso')corre=false;
      mostrar();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
try{abrir();}catch{status.textContent='El banco necesita el servidor Vite en desarrollo.';}
