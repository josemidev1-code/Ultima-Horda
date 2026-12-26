import {describe,it,expect} from 'vitest';
import { BroadcastGame, fresh, idle, updatePresence } from '../src/sim/emision';
import { barrio as B, pads } from '../src/vallepino';
import { choice, measure, type Reading } from '../src/render/onda/prueba';

function night(people=1){
  const s=fresh(71),g=new BroadcastGame(s);
  for(let i=1;i<people;i++)updatePresence(s,i,true);
  g.step(s.crew.map(()=>({...idle(),orders:[{a:'listo'}]})));
  for(let i=0;i<60*B.starStart+2;i++)g.step([]);
  expect(s.phase).toBe('noche');
  expect(s.starPad).toBeGreaterThanOrEqual(4);
  expect(s.starPad).toBeLessThan(8);
  expect(g.fx.filter(e=>e.kind==='estrella')).toHaveLength(1);
  return {s,g,pad:pads[s.starPad]};
}

describe('Onda Brava · la estrella de la calle',()=>{
  it('pasa solo al pisarla y deja seguir disparando',()=>{
    const {s,g,pad}=night();
    Object.assign(s.crew[0],{x:pad.x+B.starRadius+.04,z:pad.z});
    g.step([]);expect(s.stars).toBe(0);
    Object.assign(s.crew[0],pad);g.step([]);
    expect(s).toMatchObject({stars:1,starPad:-2,starLeft:0,score:500,hp:100});
    expect(s.mobs.length).toBeGreaterThan(0);
    expect(s.mobs.every(m=>m.stun>1&&m.kick>8)).toBe(true);
    g.step([{...idle(),fire:true}]);
    expect(s.crew[0].shoots).toBe(1);
    for(let i=0;i<120;i++)g.step([]);
    expect(s.bis).toBe(0);expect(s.stars).toBe(1);
    expect(g.fx.filter(e=>e.kind==='bis')).toHaveLength(1);
  });
  it('dos corredores y un compañero en la plaza solo obtienen un premio compartido',()=>{
    const {s,g,pad}=night(3);
    Object.assign(s.crew[1],pad);Object.assign(s.crew[2],pad);
    g.step([]);
    expect(s).toMatchObject({score:800,stars:1,duos:1});
    expect(g.fx.filter(e=>e.kind==='bis')).toHaveLength(1);
    expect(g.fx.find(e=>e.kind==='bis')).toMatchObject({amount:800,id:1,txt:B.aliases[0]});
    for(let i=0;i<18;i++)g.step([]);
    expect(s.score).toBe(800);
  });
  it('no bonifica a quien ha salido ni vuelve a aparecer tras caducar',()=>{
    const {s,g,pad}=night(2);
    updatePresence(s,1,false);Object.assign(s.crew[1],pad);
    for(let i=0;i<60*B.starTime+4;i++)g.step([]);
    expect(s.starPad).toBe(-2);
    Object.assign(s.crew[0],pad);g.step([]);
    expect(s.stars).toBe(0);expect(s.score).toBe(0);expect(s.phase).toBe('noche');
  });
  it('conserva el resultado al llegar el día y ofrece otra oportunidad la noche siguiente',()=>{
    const {s,g,pad}=night();
    Object.assign(s.crew[0],pad);g.step([]);
    s.track=0;s.mobs=[];s.pending=0;g.step([]);
    expect(s.phase).toBe('mejora');
    g.step([{...idle(),orders:[{a:'elegir',v:1}]}]);
    expect(s).toMatchObject({phase:'dia',stars:1,starPad:-1,bis:0});
    Object.assign(s.crew[0],{x:-.92,z:-5.15});
    g.step([{...idle(),orders:[{a:'listo'}]}]);
    for(let i=0;i<60*B.starStart+2;i++)g.step([]);
    expect(s.starPad).toBeGreaterThanOrEqual(4);
  });
});

describe('Prueba local de rendimiento',()=>{
  it('calcula los FPS de todo el intervalo y el percentil 95, incluso con un tirón',()=>{
    expect(measure([...Array(19).fill(10),110])).toEqual({fps:67,slow:10});
    expect(measure([...Array(18).fill(10),50,170])).toEqual({fps:50,slow:50});
  });
  it('solo recomienda calidades probadas y tiene en cuenta los picos lentos',()=>{
    const a:Reading={quality:'aula',fps:60,slow:17,width:960,height:540,calls:112,triangles:182000};
    expect(choice([a,{...a,quality:'alta'}])).toBe('alta');
    expect(choice([a,{...a,quality:'alta',slow:38}])).toBe('aula');
    expect(choice([{...a,fps:24},{...a,quality:'ahorro',fps:38}])).toBe('ahorro');
  });
});
