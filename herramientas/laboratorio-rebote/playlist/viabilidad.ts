// Ensayo DEV sin cámara ni protocolo. Cada ejecución prueba una de las dos
// entradas del encuentro. La misma compra en el carril opuesto no cuenta.
import {CONFIG} from '../../../src/config';
import {Game} from '../../../src/sim/game';
export const CARRILES={norte:{y:8,corredorX:7.6,corredorY:8.1},sur:{y:12,corredorX:7.94,corredorY:12.88}} as const;
export type Carril=keyof typeof CARRILES;
export function prepararCarril(carril:Carril,barrera:Carril|null) {
  const g=new Game({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}},42);
  g.addPlayer('local',0);
  const compra=barrera===null?null:g.apply({t:'construir',slot:0,kind:'barricada',cx:9,cy:CARRILES[barrera].y});
  // Únicamente la fase y los spawns son guionizados. Las posiciones no se
  // sobrescriben después; acciones, colisiones y puntos de vida son los de Game.
  g.state.phase='oleada';
  const c=CARRILES[carril],l=g.spawnZombie('bruto',8.35,c.y+.08),p=g.spawnZombie('corredor',c.corredorX,c.corredorY);
  return {game:g,carril,compra,lanzador:l.id,pasajero:p.id,tick:0,inicio:null as number|null};
}
export function pasoCarril(e:ReturnType<typeof prepararCarril>) {
  e.game.step(1/60,{});e.tick++;
  if(e.inicio!==null||e.game.state.phase!=='oleada')return;
  const zs=e.game.state.zombies;
  const l=zs.find(z=>z.id===e.lanzador),p=zs.find(z=>z.id===e.pasajero);
  if(!l||!p||Math.floor(l.x)!==8||Math.floor(l.y)!==CARRILES[e.carril].y||
     Math.floor(l.x)!==Math.floor(p.x)||Math.floor(l.y)!==Math.floor(p.y))return;
  if(e.game.iniciarEnsayoRebote(l.id,1,0))e.inicio=e.tick;
}
