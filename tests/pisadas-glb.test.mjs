import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeZombie } from '../src/render/models';
import { createZombieMotion, poseZombie } from '../src/render/zombieMotion';

async function asset(kind){
  const b=await readFile(new URL('../public/models/'+kind+'.glb',import.meta.url));
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const delta=1/60;
function caminante(id,kind='comun',reducido=false){
  const z={id,kind,x:0,y:0,hp:100,maxHp:100,attackCd:0,mode:'andar',slowed:false,slowTimer:0,heading:0};
  const r=makeZombie(kind,id),m=createZombieMotion(z);
  return {r,z,m, paso(dx){z.x+=dx;r.group.position.x=z.x;poseZombie(r,m,z,1,delta,reducido);}};
}
const fase=a=>a.time/a.getClip().duration;
for(const [kind,clip] of [['comun','Walk'],['corredor','Run']]){
  it(kind+': GLB tardío hereda pie, bloqueo no patina y golpe no reinicia el paso',async()=>{
    const a=caminante(17,kind), b=caminante(18,kind);
    const glb=await asset(kind);
    for(let i=0;i<42;i++){a.paso(.033);b.paso(.033);}
    a.r.skin.bind(glb);b.r.skin.bind(glb);a.paso(.033);b.paso(.033);
    const act=a.r.skin.actions[clip],f=fase(act);
    expect(f).toBeCloseTo(a.m.phase/(2*Math.PI)%1,5);
    expect(Math.abs(f-fase(b.r.skin.actions[clip]))).toBeGreaterThan(.20);
    a.paso(0);expect(fase(act)).toBe(f);
    a.z.hp-=12;a.paso(.033);expect(a.r.skin.actions.Hit.getEffectiveWeight()).toBeGreaterThan(0);
    for(let i=0;i<55;i++)a.paso(.033);
    expect(act.getEffectiveWeight()).toBeCloseTo(1);
    expect(fase(act)).toBeCloseTo(a.m.phase/(2*Math.PI)%1,5);
    a.r.skin.dispose();b.r.skin.dispose();
  });
}
it('menor movimiento reduce amplitud, no acelera el clip ni el ataque',async()=>{
  const glb=await asset('comun'), a=caminante(12), b=caminante(12,'comun',true);
  for(const x of [a,b])x.r.skin.bind(glb);
  for(let i=0;i<60;i++){a.paso(.025);b.paso(.025);}
  expect(fase(a.r.skin.actions.Walk)).toBeCloseTo(fase(b.r.skin.actions.Walk),6);
  expect(b.r.skin.actions.Walk.getEffectiveWeight()).toBeLessThan(a.r.skin.actions.Walk.getEffectiveWeight());
  for(const x of [a,b]){x.z.mode='radio';x.z.attackCd=.25;x.paso(0);expect(fase(x.r.skin.actions.Attack)).toBeCloseTo(.75);x.r.skin.dispose();}
});
