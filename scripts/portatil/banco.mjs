import '/src/main.ts';
import { reproducirFoto } from './reproducir.mjs';
import foto from './muelle.json';

const indicador=document.querySelector('#banco');
try {
  const {metrics:m,state:s}=foto;
  if(m.map!=='muelle'||m.nivel!==2||m.seed!==3||m.tick!==1241||m.queueAtPeak!==82||
     s.zombies.length!==123||s.players.length!==2||Object.keys(s.pieces).length!==16)
    throw Error('La instantánea no coincide con Muelle / Normal / 3.');
  const filas=await reproducirFoto(foto,false,true);
  if(filas.some(f=>f.errorGL||f.glb!==125||f.lodRespaldo))throw Error('Replay incompleto o error WebGL.');
  const us=window.__us,r=us.renderer,local=s.players.find(p=>p.slot===0);
  // Solo esta pestaña de laboratorio: ninguna compra, disparo ni paso puede cambiar el pico.
  us.session.send=()=>{}; us.session.tick=()=>[];
  // Conserva exactamente la cámara del auditor aunque C cambie de vista o se mueva el ratón.
  const fijar=r.setFirstPerson.bind(r);
  r.setFirstPerson=()=>fijar(local.x,local.y,local.aim,0,false,true);
  us.setView('fps');
  indicador.textContent='Muelle · 123 zombis · tick 1241 congelado · C: cámara · F3: rendimiento';
  indicador.dataset.listo='si';
} catch(e) {
  indicador.textContent='Banco no válido: '+e.message;
  console.error(e);
}
