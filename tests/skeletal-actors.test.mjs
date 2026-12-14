import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { Group, MeshToonMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SkeletalActor, actorAssetUrl, actorClips } from '../src/render/skeletalActor';
const names=['comun','corredor','bruto','hinchado','operador-0','operador-1'];
async function asset(kind){
  const data=await readFile(new URL('../public/models/'+kind+'.glb',import.meta.url));
  return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
}
describe('reparto GLB creado con Blender',()=>{
  for(const name of names)it('carga '+name+' con una sola piel, once huesos y seis clips',async()=>{
    const gltf=await asset(name), skins=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});
    expect(gltf.parser.json.asset.generator).toContain('Blender');
    expect(skins.length).toBe(1);
    if(name==='bruto'||name==='hinchado')expect(skins[0].geometry.index.count/3).toBeLessThanOrEqual(4200);
    expect(skins[0].skeleton.bones.length).toBe(11);
    const weights=skins[0].geometry.getAttribute('skinWeight');
    expect(Array.from({length:weights.count},(_,i)=>weights.getY(i)).some(w=>w>.01)).toBe(true);
    expect(gltf.animations.map(a=>a.name).sort()).toEqual([...actorClips].sort());
    expect(gltf.animations.every(a=>a.duration>0&&a.tracks.some(t=>t.name.includes('ShinL')))).toBe(true);
  });
  it('comparte geometría, no huesos ni pesos del mezclador; funde y mantiene el cadáver',async()=>{
    const gltf=await asset('corredor'), a=new SkeletalActor('corredor',new Group(),new MeshToonMaterial(),[]),
      b=new SkeletalActor('corredor',new Group(),new MeshToonMaterial(),[]);
    a.bind(gltf);b.bind(gltf);
    const bone=a.mesh.skeleton.getBoneByName('ThighL'), second=b.mesh.skeleton.getBoneByName('ThighL');
    expect(a.mesh.geometry).toBe(b.mesh.geometry);expect(bone).not.toBe(second);
    const initial=second.quaternion.clone();
    a.play('Run');a.step(.05);expect(a.actions.Idle.getEffectiveWeight()).toBeGreaterThan(0);
    expect(a.actions.Run.getEffectiveWeight()).toBeGreaterThan(0);
    a.step(.13);expect(bone.quaternion.angleTo(initial)).toBeGreaterThan(.03);
    expect(second.quaternion.angleTo(initial)).toBeCloseTo(0,5);
    a.play('Die');for(let i=0;i<80;i++)a.step(1/60);
    const dead=bone.quaternion.clone();a.step(.08);
    expect(bone.quaternion.equals(dead)).toBe(true);expect(a.actions.Die.paused).toBe(true);
    a.dispose();expect(a.ready).toBe(false);expect(b.ready).toBe(true);
  });
  it('respeta la subruta de despliegue',()=>{
    expect(actorAssetUrl('bruto','/Ultima-Horda/')).toBe('/Ultima-Horda/models/bruto.glb');
    expect(actorAssetUrl('operador-1','./')).toBe('./models/operador-1.glb');
  });
});

describe('las entidades del juego gobiernan el mezclador real',()=>{
  it('un corredor cambia Run → Hit → Attack acompasado → Die sin mutar el estado',async()=>{
    const {makeZombie}=await import('../src/render/models');
    const {createZombieMotion,poseZombie,beginZombieFall}=await import('../src/render/zombieMotion');
    const z={id:4,kind:'corredor',x:0,y:0,hp:100,maxHp:100,attackCd:0,mode:'andar',slowed:false,slowTimer:0,heading:0};
    const r=makeZombie(z.kind,z.id), m=createZombieMotion(z);
    r.skin.bind(await asset(z.kind));
    for(let i=0;i<36;i++){r.group.position.x=z.x+=.035;poseZombie(r,m,z,1,1/60);}
    expect(r.skin.actions.Run.getEffectiveWeight()).toBeCloseTo(1);
    z.hp=78;poseZombie(r,m,z,1,1/60);
    expect(r.skin.actions.Hit.getEffectiveWeight()).toBeGreaterThan(0);
    z.mode='barricada';z.attackCd=.25;const snapshot=JSON.stringify(z);
    for(let i=0;i<36;i++)poseZombie(r,m,z,1,1/60);
    expect(r.skin.actions.Attack.time/r.skin.actions.Attack.getClip().duration).toBeCloseTo(.75);
    expect(JSON.stringify(z)).toBe(snapshot);
    const fall=beginZombieFall(r,z.kind,z.id);
    for(let i=0;i<115;i++)fall(1-i/115);
    expect(r.skin.actions.Die.paused).toBe(true);
    expect(r.skin.mesh.visible).toBe(true);
  });
  it('acopla el arma del compañero al esqueleto y anima únicamente su disparo confirmado',async()=>{
    const {makePlayer}=await import('../src/render/models');
    const a=makePlayer(1);a.skin.bind(await asset('operador-1'));
    expect(a.weapon.parent.name).toBe('ForearmL');
    expect(a.groundMark.visible).toBe(true);expect(a.face.visible).toBe(false);
    for(let i=0;i<30;i++)a.animate(1/60);
    expect(a.skin.actions.Attack.isRunning()).toBe(false);
    a.fire();a.animate(1/60);expect(a.skin.actions.Attack.getEffectiveWeight()).toBeGreaterThan(0);
    for(let i=0;i<55;i++)a.animate(1/60);
    expect(a.skin.actions.Idle.getEffectiveWeight()).toBeCloseTo(1);
  });
});
