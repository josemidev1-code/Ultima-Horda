import {CONFIG,type GameConfig} from '../../src/config';
import {Game} from '../../src/sim/game';
import type {PlayerInput} from '../../src/sim/types';

export type Opcion='municion'|'reparacion'|'chatarra';
const VALOR={cartuchos:6,cohetes:1,radio:80,chatarra:CONFIG.economia.bonusOleada} as const;
const TOPES={cartuchos:12,cohetes:2};
const cfg:GameConfig={...CONFIG,
  mapa:{...CONFIG.mapa,entradas:[{lado:'oeste',desde:10,hasta:10}],obstaculos:[]},
  economia:{...CONFIG.economia,chatarraInicial:0,bonusOleada:0},
  tiempos:{...CONFIG.tiempos,preparacionInicial:3600,entreOleadas:3600},
  armas:{...CONFIG.armas,
    escopeta:{...CONFIG.armas.escopeta,municionInicial:2,municionPorOleada:0},
    bazuca:{...CONFIG.armas.bazuca,municionInicial:0,municionPorOleada:0}},
  oleadas:{...CONFIG.oleadas,total:3,primeras:[
    {grupos:[{tipo:'comun',cantidad:2}],intervalo:1},
    {grupos:[{tipo:'comun',cantidad:2},{tipo:'corredor',cantidad:2}],intervalo:.7},
    {grupos:[{tipo:'comun',cantidad:2},{tipo:'bruto',cantidad:1},{tipo:'corredor',cantidad:2}],intervalo:.6},
  ]}};
export interface Guardia { game:Game; pendiente:number|null; ultimo:{oleada:number;opcion:Opcion|'cedida'}|null; arrancada:boolean }
export function crearGuardia():Guardia{
  const game=new Game(cfg,42);game.addPlayer('guardia',0);
  game.state.radioHp=game.state.radioMax-60; // puesto averiado al iniciar el escenario
  return {game,pendiente:null,ultimo:null,arrancada:false};
}
export function iniciarOleada(e:Guardia){
  if(e.arrancada||e.pendiente!==null||e.game.state.phase!=='preparacion')return false;
  e.arrancada=e.game.apply({t:'listo',slot:0}).ok;return e.arrancada;
}
export function avanzarGuardia(e:Guardia,input:PlayerInput){
  const g=e.game,s=g.state,antes=s.phase;
  if(!e.arrancada||antes==='derrota'||antes==='victoria')return;
  g.step(1/60,{guardia:input});
  if(antes==='oleada'&&s.phase==='preparacion'){
    e.pendiente=s.wave;e.arrancada=false;s.offer=null; // en este escenario solo se elige el alijo
  }
}
export function ganancias(e:Guardia){
  const s=e.game.state,a=s.players[0].ammo;
  return {cartuchos:Math.max(0,Math.min(VALOR.cartuchos,TOPES.cartuchos-a.escopeta)),
    cohetes:Math.max(0,Math.min(VALOR.cohetes,TOPES.cohetes-a.bazuca)),
    radio:Math.max(0,Math.min(VALOR.radio,s.radioMax-s.radioHp)),
    chatarra:s.scrap<PUESTOS.filter(c=>!e.game.pieceAt(c.x,c.y)).length*e.game.cfg.piezas.pinchos.coste?VALOR.chatarra:0};
}
export function cobrarAlijo(e:Guardia,oleada:number,opcion:Opcion){
  const s=e.game.state;
  if(!Number.isInteger(oleada)||e.pendiente!==oleada||s.wave!==oleada||s.phase!=='preparacion')return false;
  const g=ganancias(e),a=s.players[0].ammo;
  switch(opcion){
    case 'municion':if(!g.cartuchos&&!g.cohetes)return false;a.escopeta+=g.cartuchos;a.bazuca+=g.cohetes;break;
    case 'reparacion':if(!g.radio)return false;s.radioHp+=g.radio;break;
    case 'chatarra':if(!g.chatarra)return false;s.scrap+=g.chatarra;break;
    default:return false;
  }
  e.pendiente=null;e.ultimo={oleada,opcion};return true;
}
export const PUESTOS=[{x:6,y:10},{x:8,y:10}] as const;
export function montarPinchos(e:Guardia){
  if(e.pendiente!==null||e.arrancada||e.game.state.phase!=='preparacion')return false;
  const p=PUESTOS.find(c=>!e.game.pieceAt(c.x,c.y));
  return !!p&&e.game.apply({t:'construir',slot:0,kind:'pinchos',cx:p.x,cy:p.y}).ok;
}

// Sin canje disponible no se inventa una cuarta recompensa ni se bloquea la siguiente ronda.
export function cederSinBeneficio(e:Guardia,n:number){
  if(e.pendiente!==n||e.game.state.wave!==n||e.game.state.phase!=='preparacion')return false;
  const g=ganancias(e);if(g.cartuchos||g.cohetes||g.radio||g.chatarra)return false;
  e.pendiente=null;e.ultimo={oleada:n,opcion:'cedida'};return true;
}
