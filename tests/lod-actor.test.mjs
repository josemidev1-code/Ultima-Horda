import {expect,it,vi} from 'vitest';
import {readFile} from 'node:fs/promises';
import {Group,MeshToonMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SkeletalActor} from '../src/render/skeletalActor';
async function leer(url){
  const b=await readFile(new URL('../public/models/'+url+'.glb',import.meta.url));
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
it('el cambio de malla conserva material, huesos y reloj de ataque; al acercarse recupera el original',async()=>{
  const base=await leer('corredor'),low=await leer('lod/corredor');
  const fetchLOD=vi.spyOn(GLTFLoader.prototype,'loadAsync').mockResolvedValue(low);
  try{
    const actor=new SkeletalActor('corredor',new Group(),new MeshToonMaterial(),[]);actor.bind(base);
    const {mesh}=actor,original=mesh.geometry,material=mesh.material,huesos=mesh.skeleton;
    actor.play('Attack');actor.step(.06);const reloj=actor.actions.Attack.time;
    await actor.prepararLejana();actor.usarDistancia(12**2);
    expect(actor.detalleActivo).toBe('lejos');expect(mesh.geometry).not.toBe(original);
    expect(mesh.skeleton).toBe(huesos);expect(mesh.material).toBe(material);expect(actor.actions.Attack.time).toBe(reloj);
    actor.usarDistancia(7**2);expect(mesh.geometry).toBe(original);expect(actor.detalleActivo).toBe('cerca');
    expect(fetchLOD).toHaveBeenCalledTimes(1);actor.dispose();
  }finally{fetchLOD.mockRestore();}
});
