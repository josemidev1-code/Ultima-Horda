import {BroadcastTransport} from '../../src/net/transport.ts';
import {conAutoridad} from '../../tests/browser/checkpoint-game/recibos.mjs';

const $=id=>document.getElementById(id);
const url=new URL(location.href),esB=url.searchParams.has('relevo');
const sala=esB?url.searchParams.get('relevo'):crypto.randomUUID();
const doc=crypto.randomUUID(),id='uh-puesto:'+sala;
const canal=new BroadcastTransport(id);
let ctx=null,soltar=null,suplente=null,foto=null,ocupado=false,iniciado=false,cerrado=false;
const texto=t=>{$('mensaje').textContent=t};
function pintar(){
 const soyTitular=!!ctx;
 $('rol').textContent='SALA '+sala.slice(0,6).toUpperCase()+' · PUESTO '+(esB?'B':'A')+' / '+(soyTitular?'AL MANDO':'SIN MANDO');
 if(foto){
   $('hud').textContent='Chatarra '+foto.saldo+' · Barricadas '+foto.piezas+' · Época '+foto.epoca;
   $('reloj').textContent='Fase guardada: '+foto.fase+' · Tick '+foto.tick+' (reloj detenido)';
   for(const [i,p] of ['oeste','este'].entries()){
     const hecha=foto.recibos[i]?.ok===true;
     $(p).classList.toggle('lleno',hecha);$(p).textContent=(i?'Este':'Oeste')+' · '+(hecha?'construida':'libre');
   }
 }
 $('comprar').disabled=!soyTitular||ocupado||!foto||!!foto.recibos[esB?1:0];
 $('ceder').disabled=esB||!soyTitular||ocupado||!foto?.recibos[0]?.ok;
 $('tomar').disabled=!esB||soyTitular||ocupado||!foto||foto.epoca!==0;
}
async function publicar(){const f=await ctx.inspeccion(true);if(cerrado)return;foto=f;pintar();canal.send('estado',{de:doc,para:suplente,foto:f});}
async function mando(adoptar){
 if(ocupado||ctx||cerrado)return;
 ocupado=true;pintar();
 try{
   const r=await conAutoridad(id,doc,async c=>{
     if(adoptar ? !await c.reclamar() : !await c.iniciar(suplente))return {error:'designacion'};
     ctx=c;
     const fin=new Promise(ok=>{soltar=ok});
     try{
       await publicar();ocupado=false;pintar();
       texto(adoptar?'Mando recuperado. Saldo y construcciones restaurados del registro.':'Puesto B enlazado. Construye en el oeste.');
       await fin;
     }finally{ctx=null;soltar=null;pintar()}
   },sala);
   if(r?.error)texto(r.error==='ocupada'?'Aún manda el puesto A. Espera su salida.':'Este documento no es el suplente designado.');
   else if(!cerrado)texto('Mando cedido. Ya no puedes construir desde este puesto.');
 }catch{texto('No se pudo acceder al registro local. No se ha confirmado la operación.')}
 finally{ocupado=false;pintar()}
}
async function construir(){
 if(!ctx||ocupado)return;ocupado=true;pintar();
 try{
   const slot=esB?1:0,orden={n:1,cx:5+slot,cy:10};
   const r=await ctx.compra(esB?'jugador-B':'jugador-A',orden);
   await publicar();texto(r.recibo?.ok?'Barricada confirmada por el juego.':'El juego no confirmó la construcción.');
 }catch{texto('Sin confirmación. Consulta el saldo antes de reintentar.')}
 finally{ocupado=false;pintar()}
}
async function inicio(){
 if(!/^[a-f0-9-]{36}$/i.test(sala)||!navigator.locks||!window.indexedDB)throw Error();
 await canal.connect();
 $('guia').textContent=esB?'Cuando A ceda o cierre su pestaña, toma el mando y levanta la barricada del este.':'Abre el segundo puesto. Cuando esté enlazado, construye la barricada del oeste y cede el mando.';
 canal.on('estado',m=>{
   if(m?.para!==doc||!m.foto||ctx||foto&&m.foto.rev<=foto.rev)return;
   if(suplente&&suplente!==m.de)return;
   suplente??=m.de;foto=m.foto;pintar();texto('Registro confirmado por el puesto '+(esB?'A.':'B.'));
 });
 if(!esB){
   const u=new URL(location.href);u.searchParams.set('relevo',sala);$('abrir').href=u.href;$('abrir').hidden=false;
   canal.on('presente',({de})=>{if(iniciado)return;iniciado=true;suplente=de;void mando(false)});
 }else{
   canal.send('presente',{de:doc});
 }
 $('comprar').onclick=construir;$('tomar').onclick=()=>void mando(true);
 $('ceder').onclick=()=>{if(!ocupado&&ctx&&foto?.recibos[0]?.ok){ocupado=true;pintar();soltar?.()}};
 pintar();
}
window.addEventListener('pagehide',()=>{cerrado=true;soltar?.();canal.close()},{once:true});
inicio().catch(()=>texto('Banco no disponible: usa localhost, un navegador compatible y un enlace de puesto válido.'));
