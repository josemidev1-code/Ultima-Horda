import {avanzarEco,crearEco,fotoEco,type FotoEco} from './ensayo';

const el=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const inicio=el<HTMLButtonElement>('iniciar'), repetir=el<HTMLButtonElement>('repetir'), ritmo=el<HTMLSelectElement>('ritmo');
const disparadores=['izq','centro','der'].map(id=>el<HTMLButtonElement>(id));
const status=el('status'), cartuchos=el('cartuchos');
const marcasMunicion=document.querySelectorAll<HTMLElement>('.municion i');
function montar(){
  if(!import.meta.env.DEV)throw Error('Solo se puede usar con Vite en desarrollo.');
  let ensayo=crearEco(), foto=fotoEco(ensayo), jugando=false, apuntar:number|null=null, nota='';
  let acum=0,antes=performance.now(), descarga:number|null=null;
  const ordenar=(f:FotoEco)=>[...f.mundo.zombies].sort((a,b)=>a.y-b.y||a.id-b.id);
  let blancos=ordenar(foto);
  let receptor:Awaited<ReturnType<typeof import('./receptor').mostrarReceptor>>|undefined;
  const ficha=el<HTMLElement>('ficha-modelo'), lienzo=el<HTMLCanvasElement>('receptor');
  void import('./receptor').then(async modulo=>{
    // La prueba de puntería sigue funcionando si WebGL o el activo no están disponibles.
    ficha.hidden=false;receptor=await modulo.mostrarReceptor(lienzo);
    ensenar();
  }).catch(()=>{ficha.hidden=true;});
  const nombre=(id:number|null)=>id===blancos[0]?.id?'izquierdo':id===blancos[1]?.id?'derecho':'';
  function empezar(){
    ensayo=crearEco();foto=fotoEco(ensayo);blancos=ordenar(foto);
    jugando=true;acum=0;apuntar=null;nota='Busca un blanco. No repartas los cartuchos.';descarga=null;
    ensenar();
  }
  function listo(){
    const p=foto.mundo.players[0];
    return jugando&&foto.fase==='enCurso'&&foto.cartuchos>0&&(p?.cooldown??0)<=0&&apuntar===null;
  }
  function disparar(indice:number){
    if(!listo())return;
    apuntar=indice;
  }
  function mira(indice:number){
    const p=foto.mundo.players[0];
    const id=indice===0?blancos[0]?.id:indice===2?blancos[1]?.id:undefined;
    const blanco=foto.mundo.zombies.find(z=>z.id===id);
    return blanco?Math.atan2(blanco.y-p.y,blanco.x-p.x):0;
  }
  function ensenar(){
    const cuantos=foto.cartuchos;
    const contador=cuantos+' / 2';
    if(cartuchos.textContent!==contador)cartuchos.textContent=contador;
    marcasMunicion.forEach((m,i)=>{
      const disponible=String(i<cuantos);
      if(m.dataset.disponible!==disponible)m.dataset.disponible=disponible;
    });
    disparadores.forEach((b,i)=>{
      b.disabled=!jugando||foto.fase!=='enCurso';
      const espera=String(!listo());
      if(b.getAttribute('aria-disabled')!==espera)b.setAttribute('aria-disabled',espera);
      const objetivo=i===0?blancos[0]:i===2?blancos[1]:null;
      if(!objetivo)return;
      const marca=foto.eco.marcas.find(m=>m.objetivo===objetivo.id), completa=descarga===objetivo.id;
      b.dataset.marca=completa?'cerrada':marca?'abierta':'ninguna';
      const pie=b.querySelector('small')!;
      const texto=completa?'Descarga confirmada':marca?'Marca · '+Math.max(0,(marca.vence-foto.eco.tick)/60).toFixed(1)+' s':'Sin marca';
      if(pie.textContent!==texto)pie.textContent=texto;
    });
    receptor?.senal(descarga!==null?'eco':foto.eco.marcas.length?'marca':'apagado');
    inicio.disabled=jugando;repetir.disabled=!jugando;
    const texto=foto.fase==='descarga'?'¡Descarga! Los dos impactos confirmados llegaron al mismo blanco.':
      foto.fase==='sinDescarga'?(nota+' Sin descarga. Pulsa Repetir para cargar dos cartuchos.'):
      jugando?nota:'Pulsa Iniciar para cargar la clavadora.';
    if(status.textContent!==texto)status.textContent=texto;
  }
  inicio.onclick=repetir.onclick=empezar;
  disparadores.forEach((b,i)=>b.onclick=()=>disparar(i));
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement)return;
    const i=['1','2','3'].indexOf(e.key);if(i>=0){e.preventDefault();disparar(i);}
  });
  function frame(t:number){
    const dt=Math.max(0,Math.min(.075,(t-antes)/1000));antes=t;
    if(jugando&&foto.fase==='enCurso'){
      acum+=dt*Number(ritmo.value);
      while(acum>=1/60&&foto.fase==='enCurso'){
        const tiro=apuntar;apuntar=null;
        foto=avanzarEco(ensayo,{mx:0,my:0,aim:tiro===null?0:mira(tiro),shoot:tiro!==null});
        for(const ev of foto.eventos){
          if(ev.tipo==='fallo')nota='El disparo pasó sin acertar.';
          if(ev.tipo==='marca')nota='Blanco '+nombre(ev.objetivo)+' marcado. Repite sobre ese blanco antes de que se borre.';
          if(ev.tipo==='caducidad')nota='Se borró la marca del blanco '+nombre(ev.objetivo)+'.';
          if(ev.tipo==='descarga')descarga=ev.objetivo;
        }
        acum-=1/60;
      }
    }
    ensenar();
    requestAnimationFrame(frame);
  }
  ensenar();requestAnimationFrame(frame);
}
try{montar();}catch{status.textContent='El banco necesita el servidor Vite en desarrollo.';}
