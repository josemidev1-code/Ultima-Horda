// Laboratorio de decisión, sin registrar especies, eventos ni redes de campaña.
import {CONFIG} from '../../src/config';
import {Game} from '../../src/sim/game';
import type {PlayerInput} from '../../src/sim/types';
import type {YardMap} from '../../src/sim/grid';

export const SALIDAS={este:{x:10,y:8,dx:1,dy:0},sur:{x:8,y:10,dx:0,dy:1}} as const;
export type Salida=keyof typeof SALIDAS;
export const LECTURA=90;
const quieto:PlayerInput={mx:0,my:0,aim:0,shoot:false};
export function admiteCaida(m:YardMap,x:number,y:number){
  return Number.isInteger(x)&&Number.isInteger(y)&&m.inside(x,y)&&!!m.buildable[m.idx(x,y)]&&!m.staticBlocked(x,y);
}
export function crearConmutador(){
  const coste=CONFIG.piezas.barricada.coste;
  const g=new Game({...CONFIG,economia:{...CONFIG.economia,chatarraInicial:3*coste+CONFIG.piezas.ralentizador.coste}},42);
  g.addPlayer('local',0);
  Object.assign(g.state.players[0],{x:6.5,y:8.01,aim:0}); // Punto inicial del tirador de ensayo.
  for(const [cx,cy] of [[9,8],[8,9]]){
    const r=g.apply({t:'construir',slot:0,kind:'barricada',cx,cy});if(!r.ok)throw Error('Falta el parapeto de ensayo');
  }
  // El ramal secundario desemboca en una defensa de suelo preexistente.
  if(!g.apply({t:'construir',slot:0,kind:'ralentizador',cx:9,cy:10}).ok)throw Error('Falta el terreno pegajoso');
  return {game:g,tick:0,salida:null as Salida|null,pasajero:0,lanzador:0,
    llegada:null as number|null,finArco:null as 'cancelado'|'aterrizado'|'sinSalida'|null};
}
export type Ensayo=ReturnType<typeof crearConmutador>;
export function cerrarCaida(e:Ensayo,lado:Salida){
  if(e.tick>=LECTURA)return false;
  const {x:cx,y:cy}=SALIDAS[lado];
  return e.game.apply({t:'construir',slot:0,kind:'barricada',cx,cy}).ok;
}
// El pulso de antena anuncia primero las dos posibles salidas del siguiente
// grupo. Tras aparecer juntos, Game valida cuerpos y suelo y controla todo el arco.
export function avanzar(e:Ensayo,input:PlayerInput=quieto){
  if(e.llegada!==null||e.finArco==='sinSalida'||e.game.state.phase==='derrota')return;
  const g=e.game;e.tick++;
  if(e.tick===LECTURA){
    g.state.phase='oleada';const l=g.spawnZombie('bruto',8.01,8.01),p=g.spawnZombie('corredor',8.5,8.5);
    e.lanzador=l.id;e.pasajero=p.id;
    for(const lado of ['este','sur'] as const){
      const o=SALIDAS[lado];if(admiteCaida(g.map,o.x,o.y)&&g.iniciarEnsayoRebote(l.id,o.dx,o.dy)){
        e.salida=lado;break;
      }
    }
    if(!e.salida){e.finArco='sinSalida';return;}
  }
  g.step(1/60,{local:input});
  const f=g.state.ensayoRebote?.arco.fase;
  if(f==='aterrizado'||f==='cancelado')e.finArco=f;
  if(g.state.zombies.some(z=>z.id===e.pasajero&&z.mode==='radio'))e.llegada=e.tick;
}
