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
