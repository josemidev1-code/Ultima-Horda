// Adaptador de LAB: alcance fijo partida/sala + dos identidades del fixture.
// El propietario y el Web Lock pertenecen a la pestaña, no al mensaje de compra.
import {Game} from '../../../src/sim/game.ts';
import {CONFIG} from '../../../src/config.ts';
import {crearCheckpoint,restaurarCheckpoint} from '../../../src/sim/checkpoint.ts';
import {abrirRegistro} from '../mandato/registro.mjs';

const sala='ABCDE', ids=['jugador-A','jugador-B'];
const entero=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const exacto=(o,ks)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const clk=(g,i)=>g.step(1/60,{[ids[0]]:{mx:i%120<60?1:-1,my:0,aim:(i%90)/30,shoot:i%10<3,weapon:'pistola'}});
function inicio(){
  const g=new Game(CONFIG,42173);ids.forEach((id,slot)=>g.addPlayer(id,slot));
  for(const slot of [0,1])g.apply({t:'listo',slot});
  for(let i=0;i<60;i++)clk(g,i);
  return g;
}
function validarOrden(q){
  return exacto(q,['n','cx','cy'])&&entero(q.n,1,0x7fffffff)&&entero(q.cx,0,CONFIG.mapa.ancho-1)&&entero(q.cy,0,CONFIG.mapa.alto-1);
}
function restaurar(p){
  if(!exacto(p,['v','juego','ultimos'])||p.v!==1||!Array.isArray(p.ultimos)||p.ultimos.length!==2)throw Error('Sobre inválido');
  const g=restaurarCheckpoint(p.juego,CONFIG);
  for(const [slot,r] of p.ultimos.entries()){
    if(!g.state.players.some(a=>a.slot===slot&&a.id===ids[slot]))throw Error('Identidad del fixture cambiada');
    if(r===null)continue;
    if(!exacto(r,['orden','ok','motivo','saldo'])||!validarOrden(r.orden)||typeof r.ok!=='boolean'||
      !(r.ok?r.motivo===null:['fase','fuera','ocupado','bloqueada','chatarra'].includes(r.motivo))||
      !entero(r.saldo,0,Number.MAX_SAFE_INTEGER))throw Error('Recibo inválido');
  }
  return g;
}
async function registroActual(dbname){
  const db=await new Promise((ok,no)=>{const r=indexedDB.open(dbname);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
  try{return await new Promise((ok,no)=>{const tx=db.transaction('mandatos','readonly'),r=tx.objectStore('mandatos').get(sala);
    tx.oncomplete=()=>ok(r.result);tx.onabort=()=>no(tx.error);});}finally{db.close();}
}
export async function conAutoridad(nombre,id,fn,partida='recibo-game-v1'){
  return navigator.locks.request(nombre,{ifAvailable:true},async lock=>{
    if(!lock)return {error:'ocupada'};
    const reg=await abrirRegistro(nombre);
    try{
      const cargar=async()=>{
        const r=await registroActual(nombre);
        if(!r||r.partida!==partida||r.propietario!==id)throw Error('Sin mandato');
        return r;
      };
      return await fn({
        iniciar:(suplente='doc-B')=>reg.iniciar(sala,partida,id,suplente,{v:1,juego:crearCheckpoint(inicio()),ultimos:[null,null]}),
        reclamar:async()=>{const r=await registroActual(nombre);return r?.partida===partida&&!!await reg.reclamar(r,id);},
        compra:async(emisor,q,corte)=>{
          const slot=ids.indexOf(emisor);if(slot<0||!validarOrden(q))return {error:'orden'};
          const r=await cargar(),p=r.punto,g=restaurar(p),prev=p.ultimos[slot],n=prev?.orden.n??0;
          if(q.n===n)return q.cx===prev.orden.cx&&q.cy===prev.orden.cy?{recibo:prev}:{error:'conflicto'};
          if(q.n!==n+1)return {error:'secuencia'};
          const aplicado=g.apply({t:'construir',kind:'barricada',slot,cx:q.cx,cy:q.cy});
          const recibo={orden:{n:q.n,cx:q.cx,cy:q.cy},ok:aplicado.ok,motivo:aplicado.reason??null,saldo:g.state.scrap};
          const ultimos=[...p.ultimos];ultimos[slot]=recibo;
          // Sin efecto externo: g es una copia local que no se muestra ni se publica.
          await corte?.('antes-de-commit');
          if(!await reg.confirmar(r,r.suplente,{v:1,juego:crearCheckpoint(g),ultimos}))return {error:'revision'};
          await corte?.('despues-de-commit'); // todavía no se ha devuelto un ACK a quien llamó
          return {recibo};
        },
        inspeccion:async(conReloj=false)=>{const r=await cargar(),g=restaurar(r.punto);return {rev:r.revision,epoca:r.epoca,saldo:g.state.scrap,
          piezas:Object.keys(g.state.pieces).length,recibos:r.punto.ultimos,anteriores:g.state.events.length,
          ...(conReloj?{fase:g.state.phase,tick:Math.round(g.state.time*60)}:{})};},
        comparar:async()=>{
          const g=restaurar((await cargar()).punto),ref=inicio();
          if(!ref.apply({t:'construir',kind:'barricada',slot:0,cx:5,cy:10}).ok)throw Error('Oráculo inválido');
          for(let i=60;i<360;i++){
            clk(g,i);clk(ref,i);
            if(JSON.stringify(crearCheckpoint(g))!==JSON.stringify(crearCheckpoint(ref))||
              JSON.stringify(g.state.events)!==JSON.stringify(ref.state.events))throw Error('Divergencia en tick '+(i+1));
          }
          return 300;
        },
      });
    }finally{reg.cerrar();}
  });
}
