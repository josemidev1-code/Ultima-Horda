import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeZombie } from '../src/render/models';
import { beginZombieFall, createZombieMotion, poseZombie } from '../src/render/zombieMotion';

async function actor(kind, hz, reduced) {
  const b = await readFile(new URL('../public/models/'+kind+'.glb', import.meta.url));
  const glb = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const z = { id:7, kind, x:0, y:0, hp:100, maxHp:100, attackCd:0, mode:'andar' };
  const r = makeZombie(kind,z.id), m = createZombieMotion(z);
  r.skin.bind(glb);
  const tick = (aviso) => poseZombie(r,m,z,1,1/hz,reduced,aviso,true);
  for(let i=0;i<hz;i++){r.group.position.x=z.x+=1/hz;tick();}
  const attack = r.skin.actions.Attack;
  return { z,r,tick,phase:()=>attack.time/attack.getClip().duration };
}

for(const [kind,duration] of [['comun',.3],['corredor',.15],['bruto',.55],['lanzador',.35]]) {
  it(kind+': prepara sin pegar, aguanta daño, golpea al reinicio y no repite sin aviso',async()=>{
    for(const hz of [30,120]){
      const {z,r,tick,phase}=await actor(kind,hz,hz===30);
      z.mode='radio';
      for(let i=0;i<duration*hz;i++){
        z.windup={duration,remaining:duration-i/hz,target:-1};
        if(i===2)z.hp-=10;
        tick();
        expect(phase()).toBeGreaterThanOrEqual(.22);
        expect(phase()).toBeLessThan(.90);
        expect(r.inner.position.x).toBeLessThanOrEqual(0);
      }
      expect(r.inner.position.x).toBeLessThan(-.035);
      delete z.windup;
      z.attackCd=1;
      tick();
      expect(phase()).toBeCloseTo(0);
      expect(r.inner.position.x).toBeGreaterThan(.07);
      z.attackCd=.25;
      tick();
      expect(phase()).toBeCloseTo(.22);
      r.skin.dispose();
    }
  });
}
it('una cancelación no envía al lanzador ni reinicia la caída al girar',async()=>{
  const {z,r,tick,phase}=await actor('lanzador',60,false);
  z.mode='barricada';
  z.windup={duration:.35,remaining:.1,target:9};
  tick(.5);
  expect(phase()).toBeCloseTo(.38);
  delete z.windup;
  z.mode='andar';
  tick();
  expect(r.inner.position.x).toBeLessThanOrEqual(0);
  const yaw=r.inner.rotation.y;
  beginZombieFall(r,z.kind,z.id)(1);
  expect(r.inner.rotation.y).toBeCloseTo(yaw);
  r.skin.dispose();
});
