import { describe,expect,it } from 'vitest';
import { barrio as B, DIRS, distance, onRoad } from '../src/vallepino';
import { physics } from '../src/fisica/vallepino';
import { Channel } from '../src/net/onda';
import { BroadcastGame, dt, fresh, idle, slide, spawnRate, stepWalk, updatePresence } from '../src/sim/emision';

describe('Onda Brava · tiempo real y espacio',()=>{
  it('resuelve la misma carrera, salto, freno, giro y disparos a 15, 30, 60 y 144 FPS',()=>{
    function run(hz:number){
      const session=new Channel(slide,1,'',2905);
      for(let i=0;i<9*hz;i++){
        const second=Math.floor(i/hz);
        const input=idle(second<1?0:Math.PI/2);
        if(second===0){
          input.z=-1;input.boost=true;
          if(i===0)input.orders.push({a:'salto'});
        }
        if(i===2*hz)input.orders.push({a:'listo'});
        if(second>=2)input.fire=true;
        session.tick(input,1/hz);
      }
      const s=session.state,p=s.crew[0];
      expect(s.time).toBeCloseTo(9,8);
      expect(p.shoots).toBeGreaterThan(10);
      expect(p.z).toBeLessThan(-13);
      expect(p.yaw).toBeCloseTo(Math.PI/2,5);
      expect(p.run).toBe(0);
      expect(p.jump).toBe(0);
      session.close();
      return s;
    }
    const base=run(60);
    for(const hz of [15,30,144])expect(run(hz)).toEqual(base);
  });
  it('la diagonal no multiplica la velocidad y Mayús tiene el mismo efecto en cualquier dirección',()=>{
    for(const boost of [false,true]){
      const p=fresh().crew[0],start={...p};
      const d={...p};
      for(let i=0;i<18;i++){
        stepWalk(d,{...idle(),x:1,z:-1,boost},dt);
        stepWalk(p,{...idle(),z:-1,boost},dt);
      }
      expect(distance(d,start)).toBeCloseTo(distance(p,start),8);
      expect(distance(d,start)).toBeCloseTo(B.speed*(boost?1.42:1)*.3,8);
    }
  });
  it('a máxima velocidad no atraviesa los cuatro límites, tampoco por las esquinas',async()=>{
    const world=await physics();
    try{
      for(const move of [world.move,slide]){
        for(let lane=0;lane<4;lane++){
          const v=DIRS[lane];let p=onRoad(lane,45);
          for(let i=0;i<45;i++)p=move(p,v.x*12*dt,v.z*12*dt);
          const edge=Math.max(Math.abs(p.x),Math.abs(p.z));
          expect(edge).toBeLessThanOrEqual(B.half-B.body+.003);
          expect(edge).toBeGreaterThan(B.half-B.body-.04);
        }
        for(const x of [-1,1])for(const z of [-1,1]){
          let p={x:x*47.12,z:z*47.12};
          for(let i=0;i<30;i++)p=move(p,x*.14,z*.14);
          expect(Math.max(Math.abs(p.x),Math.abs(p.z))).toBeLessThanOrEqual(B.half-B.body+.003);
        }
      }
    }finally{world.dispose()}
  });
});

describe('Onda Brava · ritmo de los tríos',()=>{
  it('acelera solo cuando se despeja la calle y respeta el tiempo de estrella y el final',()=>{
    const s=fresh();
    s.phase='noche';s.era=12;s.spawned=3;s.pending=14;
    expect(spawnRate(s)).toBe(2);
    s.era=8;expect(spawnRate(s)).toBe(1);
    s.era=11;s.pending=6;expect(spawnRate(s)).toBe(1);
    s.era=22;expect(spawnRate(s)).toBe(2);
    s.spawned=5;expect(spawnRate(s)).toBe(1);
    s.spawned=30;s.round=2;s.pending=9;expect(spawnRate(s)).toBe(1);
    s.pending=12;s.hp=74;expect(spawnRate(s)).toBe(1);
  });
  it('intercala un respiro cuando ya atacan tres y la radio baja de 75%',()=>{
    const s=fresh(),g=new BroadcastGame(s);
    g.step([{...idle(),orders:[{a:'listo'}]}]);
    for(let i=0;i<200&&s.spawned<3;i++)g.step([]);
    expect(s.mobs).toHaveLength(3);
    expect(spawnRate(s)).toBe(1);
    s.hp=74;expect(spawnRate(s)).toBe(.6);
    const gap=s.gap;g.step([]);
    expect(gap-s.gap).toBeCloseTo(.6*dt,8);
    s.mobs.pop();expect(spawnRate(s)).toBe(1);
  });
  it('si se expulsa a cada enemigo al aparecer, queda tiempo para la estrella en las 72 configuraciones',()=>{
    for(const mode of [0,1,2])for(const round of [0,1,2])for(let players=1;players<=8;players++){
      const s=fresh(71,mode),g=new BroadcastGame(s);
      s.round=round;s.track=0;
      for(let i=1;i<players;i++)updatePresence(s,i,true);
      g.step(s.crew.map(()=>({...idle(),orders:[{a:'listo' as const}]})));
      const expected=s.pending;
      let frames=0,kings=0,star=0;
      while(s.phase==='noche'&&frames<120*60){
        g.step([]);frames++;
        kings+=s.mobs.filter(m=>m.type===3).length;
        if(s.starPad>=0)star++;
        for(const m of s.mobs)m.hp=0;
        g.fx.length=0;
      }
      expect(s.phase).toBe(round===2?'victoria':'mejora');
      expect(s.spawned).toBe(expected);
      expect(kings).toBe(round===2?1:0);
      expect(star).toBeGreaterThanOrEqual((B.starTime/dt)-1);
      expect(frames*dt).toBeGreaterThan(B.starStart+B.starTime);
    }
  });
});
