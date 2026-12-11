import {Game} from '../../../src/sim/game.ts';
import {CONFIG} from '../../../src/config.ts';
import {crearCheckpoint,restaurarCheckpoint} from '../../../src/sim/checkpoint.ts';
import {abrirRegistro} from '../mandato/registro.mjs';
export const tickCorte=60;
const identidad='jugador-fixture';
const orden=(g,cmd)=>{if(!g.apply(cmd).ok)throw Error('Orden de fixture rechazada: '+cmd.t);};
function construir(g){
  for(let cy=1;cy<g.map.h-1;cy++)for(let cx=1;cx<g.map.w-1;cx++){
    if(g.canBuild('barricada',cx,cy)===null){
      orden(g,{t:'construir',kind:'barricada',slot:0,cx,cy});return g.map.idx(cx,cy);
    }
  }
  throw Error('Sin celda construible');
}
function paso(g,i){
  g.step(1/60,{[identidad]:{mx:i%120<60?1:-1,my:0,aim:(i%90)/30,shoot:i%10<3,weapon:'pistola'}});
}
// La referencia no lee IndexedDB, checkpoint ni ningún objeto de la partida restaurada.
function origen(){const g=new Game(CONFIG,42173);g.addPlayer(identidad,0);return g;}
function nueva(g=origen()){
  const celda=construir(g);orden(g,{t:'listo',slot:0});
  for(let i=0;i<tickCorte;i++)paso(g,i);
  return {g,celda};
}
export async function guardar(nombre,propietario='doc-a',inicial='doc-b',suplente=inicial){
  const g=origen(),reg=await abrirRegistro(nombre);
  try{
    const base=await reg.iniciar('ABCDE','partida-1',propietario,inicial,crearCheckpoint(g));
    if(!base)throw Error('Registro preexistente');
    const {celda}=nueva(g);
    if(g.state.phase!=='oleada'||g.state.spawnQueue.length===0||g.state.zombies.length===0)throw Error('Fixture sin oleada activa');
    const confirmado=crearCheckpoint(g);
    const actual=await reg.confirmar(base,suplente,confirmado);
    if(!actual)throw Error('Checkpoint no confirmado');
    const saldo=g.state.scrap,extra=construir(g);
    const sello=({sala,partida,propietario,epoca,revision})=>({sala,partida,propietario,epoca,revision});
    return {celda,extra,saldo,provisional:g.state.scrap,cola:g.state.spawnQueue.length,base:sello(base),actual:sello(actual)};
  }finally{reg.cerrar();}
}
export async function leerDesdeDisco(nombre){
  const db=await new Promise((ok,no)=>{const q=indexedDB.open(nombre,1);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
  try{return await new Promise((ok,no)=>{
    const tx=db.transaction('mandatos','readonly'),q=tx.objectStore('mandatos').get('ABCDE');
    tx.oncomplete=()=>ok(q.result?.punto);tx.onabort=()=>no(tx.error);
  });}finally{db.close();}
}
export async function continuar(nombre,extra){
  return continuarPunto(await leerDesdeDisco(nombre),extra);
}
export function continuarPunto(cp,extra){
  const recuperada=restaurarCheckpoint(cp,CONFIG),{g:referencia,celda}=nueva();
  const comparar=(i,incluirEventos)=>{
    const a=crearCheckpoint(recuperada),b=crearCheckpoint(referencia);
    for(const k of Object.keys(b.state)){
      if(JSON.stringify(a.state[k])!==JSON.stringify(b.state[k]))throw Error('Primera divergencia: '+i+' '+k);
    }
    if(incluirEventos && JSON.stringify(recuperada.state.events)!==JSON.stringify(referencia.state.events))throw Error('Eventos divergentes en '+i);
  };
  comparar(tickCorte,false);
  const inicio={celda,propietario:recuperada.state.pieces[celda]?.builderId,saldo:recuperada.state.scrap,
    sinProvisional:!recuperada.state.pieces[extra],sinEventosPrevios:recuperada.state.events.length===0,rng:recuperada.state.rng};
  for(let i=tickCorte;i<tickCorte+300;i++){paso(recuperada,i);paso(referencia,i);comparar(i+1,true);}
  return {...inicio,pasos:300,rngFinal:recuperada.state.rng};
}
