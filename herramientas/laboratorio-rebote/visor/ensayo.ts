import { Game } from '../../../src/sim/game';
import type { PlayerInput } from '../../../src/sim/types';
import { CONFIG } from '../../../src/config';
import { poseRebote, REBOTE, type Rebote } from '../../../src/sim/rebote';

export function iniciar(bobina:boolean){
  const g=new Game({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}},42);
  g.state.phase='oleada';g.addPlayer('observador',0);
  Object.assign(g.state.players[0],{x:6.5,y:8.01});
  const l=g.spawnZombie('bruto',8.01,8.01);
  g.spawnZombie('corredor',8.5,8.5);
  g.state.pieces[g.map.idx(9,8)]={kind:'barricada',hp:10000,owner:0};
  if(!g.iniciarEnsayoRebote(l.id,1,0,bobina?{x:11,y:8}:undefined))throw Error('No se pudo preparar el ensayo.');
  return g;
}
export function pasoConInput(g:Game,input?:PlayerInput){
  g.step(1/REBOTE.hz,input?{observador:input}:{});
}
export function tick(g:Game,disparo=false){
  const arco=g.state.ensayoRebote!.arco;
  if(arco.fase==='cancelado'||arco.fase==='aterrizado')return;
  pasoConInput(g,disparo?{mx:0,my:0,aim:0,shoot:true}:undefined);
}
export function muestra(arco:Rebote){
  const {x,y,altura}=poseRebote(arco);
  // El clip dura un segundo. Ambos hitos se muestrean desde los ticks ya confirmados.
  const attack=arco.fase==='aviso'?.6*arco.tick/REBOTE.aviso:
    arco.fase==='vuelo'?Math.min(1,.64+arco.tick/REBOTE.vuelo*.7):null;
  return {x,z:y,altura,attack};
}
