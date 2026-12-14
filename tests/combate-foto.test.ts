import { expect,it } from 'vitest';
import { buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { packState,unpackState } from '../src/net/protocol';

it('el invitado recibe preparación y confirmación de daño del Patio sin inventarlas',()=>{
  const g=new Game(buildConfig('emisora',2));
  g.addPlayer('host',0);
  const c=g.map.radioCenter;
  const z=g.spawnZombie('bruto',c.x,c.y+1.37);
  g.state.phase='oleada';
  g.step(1/60,{});
  const snapshot=()=>JSON.parse(JSON.stringify(packState(g.state)));
  const w=unpackState(snapshot(),g).zombies[0].windup;
  expect(w).toMatchObject({duration:.55,target:-1});
  expect(w?.remaining).toBeGreaterThan(0);
  expect(unpackState(snapshot(),new Game(buildConfig('hospital',2))).zombies[0].windup).toBeUndefined();
  const invalid=snapshot();
  invalid.z[0][10][0]=200;
  expect(unpackState(invalid,g).zombies[0].windup).toBeUndefined();
  const hp=g.state.radioHp;
  for(let i=0;i<60&&g.state.radioHp===hp;i++)g.step(1/60,{});
  expect(g.state.radioHp).toBeLessThan(hp);
  expect(z.windup).toBeUndefined();
  expect(unpackState(snapshot(),g).zombies[0].windup).toBeUndefined();
});
