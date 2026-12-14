import {Turno,AVISO,RELE,RECARGA} from './turno';
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let t=new Turno(), activo=false,acum=0, anterior=performance.now();
const btn=(id:string)=>el<HTMLButtonElement>(id);
let modelo:ReturnType<typeof import('./tablero3d').montarMaqueta>|undefined;
function plana(aviso='Vista 2D'){
 const m=modelo;modelo=undefined;m?.dispose();el('mapa3d').hidden=true;el('diagrama').removeAttribute('hidden');
 btn('vista').setAttribute('aria-pressed','false');el('vista-info').textContent=aviso;
}
btn('vista').onclick=async()=>{
 if(modelo){plana();return}
 const b=btn('vista');b.disabled=true;el('vista-info').textContent='Cargando maqueta…';
 try{
  const {montarMaqueta}=await import('./tablero3d');
  el('mapa3d').hidden=false;
  modelo=montarMaqueta(el('mapa3d'),()=>plana('WebGL no disponible. Sigues en 2D.'));
  el('diagrama').setAttribute('hidden','');b.setAttribute('aria-pressed','true');el('vista-info').textContent='Vista 3D · vías y señalero';pintar();
 }catch{el('mapa3d').replaceChildren();plana('WebGL no disponible. Sigues en 2D.')}finally{b.disabled=false}
};
window.addEventListener('pagehide',()=>plana());
function pintar(){
 modelo?.dibujar(t,activo);
 const aviso=t.fase==='aviso', ventana=aviso&&t.reloj>=AVISO-60;
 el('ronda').textContent='CONVOY '+t.convoy+'/2  ·  CHATARRA '+t.saldo+'  ·  RELÉS '+t.salvados+'/2';
 const texto=!activo?'Puesto en espera':aviso?t.baliza?'Baliza fijada · vía larga':t.cortado?'Orden cortada · vía larga':ventana?'¡Corta ahora!':'Amago · prepara el corte':t.fase==='marcha'?(t.game.ruta==='directa'?'Convoy en vía directa':'Convoy en vía larga'):t.fase==='recarga'?'Enfriando el conmutador':'Turno completo';
 if(el('estado').textContent!==texto)el('estado').textContent=texto;
 el<HTMLProgressElement>('barra').value=Math.min(1,t.reloj/(aviso?AVISO:t.fase==='recarga'?RECARGA:RELE));
 el('crono').textContent=t.fase==='fin'?'Primer contacto: '+t.llegadas.map(n=>(n/60).toFixed(2)+' s').join(' / '):aviso?'Cambio en '+((AVISO-t.reloj)/60).toFixed(1)+' s':t.fase==='recarga'?'Nuevo aviso en '+((RECARGA-t.reloj)/60).toFixed(1)+' s':'Carga del relé: '+Math.min(11,t.reloj/60).toFixed(1)+' / 11 s';
 btn('inicio').hidden=activo;btn('corte').disabled=!activo||!ventana||t.cortado||t.baliza;
 btn('baliza').disabled=!activo||!aviso||t.cortado||t.baliza;
 el('convoy').innerHTML=t.game.state.zombies.map(z=>'<circle cx="'+z.x*20+'" cy="'+z.y*20+'" r="7" stroke="#152329" stroke-width="3" fill="#c6e49c"/>').join('');
}
btn('inicio').onclick=()=>{activo=true;acum=0;pintar()};
btn('corte').onclick=()=>{t.cortar();pintar()};btn('baliza').onclick=()=>{t.montar();pintar()};
btn('reset').onclick=()=>{t=new Turno();activo=false;acum=0;pintar();btn('inicio').focus()};
window.addEventListener('keydown',e=>{if(e.repeat||!activo)return;if(e.code==='Space'&&document.activeElement!==btn('vista')){e.preventDefault();btn('corte').click()}if(e.code==='KeyB')btn('baliza').click()});
function frame(now:number){const dt=Math.min(.1,(now-anterior)/1000);anterior=now;if(activo&&!document.hidden&&t.fase!=='fin'){acum+=dt;while(acum>=1/60){acum-=1/60;t.paso()}pintar()}requestAnimationFrame(frame)}
pintar();requestAnimationFrame(frame);
