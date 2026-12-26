// Un solo recurso GLB por silueta. SkeletonUtils duplica el esqueleto, no la
// geometría. Cada actor tiene su propio mezclador, reloj de acción y pose.
import { AnimationMixer, LoopOnce, LoopRepeat, type BufferGeometry, type AnimationAction, type Group, type Material, type Object3D, type SkinnedMesh } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { ZombieKind } from '../config';

export const actorClips=['Idle','Walk','Run','Attack','Hit','Die'] as const;
type Clip=(typeof actorClips)[number];
type Enemigo=ZombieKind|'farero';
export type ActorAsset=Enemigo|'operador-0'|'operador-1';
const sources=new Map<ActorAsset,Promise<GLTF>>();
export const actorAssetUrl=(name:ActorAsset,base=import.meta.env.BASE_URL)=>base+'models/'+name+'.glb';

function source(name:ActorAsset){
  let pending=sources.get(name);
  if(!pending){
    pending=import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader().loadAsync(actorAssetUrl(name)));
    sources.set(name,pending);
  }
  return pending;
}
// Dos umbrales en unidades del patio: evita parpadeos sobre la frontera y siempre
// recupera el original en cuanto el actor vuelve al primer plano.
export function detalleLejano(distancia2:number, eraLejano:boolean):boolean {
  return distancia2>(eraLejano?8*8:10*10);
}
const geometriaLejana=new Map<Enemigo,Promise<BufferGeometry|null>>();
function fuenteLejana(tipo:Enemigo) {
  let carga=geometriaLejana.get(tipo);
  if(!carga){
    carga=import('three/addons/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
      const glb=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'models/lod/'+tipo+'.glb');
      let geo:BufferGeometry|null=null;
      glb.scene.traverse(n=>{if((n as SkinnedMesh).isSkinnedMesh)geo=(n as SkinnedMesh).geometry;});
      return geo;
    }).catch(()=>null);
    geometriaLejana.set(tipo,carga);
  }
  return carga;
}
export class SkeletalActor {
  ready=false;
  mesh!:SkinnedMesh;
  actions!:Record<Clip,AnimationAction>;
  private instance?:Object3D;
  private mixer?:AnimationMixer;
  private active:Clip='Idle';
  private retired=false;
  private geometriaCerca?:BufferGeometry;
  private geometriaLejos?:BufferGeometry|null;
  private pidioLejana=false;
  private lejos=false;
  /** También permite al replay esperar la carga real antes de leer renderer.info. */
  async prepararLejana():Promise<boolean>{
    if(this.name==='operador-0'||this.name==='operador-1')return false;
    this.pidioLejana=true;
    const geo=await fuenteLejana(this.name);
    if(!this.retired){
      this.geometriaLejos=geo;
      if(geo&&this.lejos&&this.ready)this.mesh.geometry=geo;
    }
    return !!geo;
  }
  get detalleActivo(): 'cerca'|'lejos'|'respaldo' {
    if(!this.lejos)return 'cerca';
    return this.geometriaLejos&&this.mesh?.geometry===this.geometriaLejos?'lejos':'respaldo';
  }
  usarDistancia(d2:number){
    if(!this.ready||this.name==='operador-0'||this.name==='operador-1')return;
    this.lejos=detalleLejano(d2,this.lejos);
    if(this.lejos&&!this.pidioLejana)void this.prepararLejana();
    this.mesh.geometry=this.lejos&&this.geometriaLejos?this.geometriaLejos:this.geometriaCerca!;
  }
  constructor(readonly name:ActorAsset,private parent:Group,private material:Material,private originals:Object3D[],
    private equipment?:Object3D) {}
  /** Sin red en tests/SSR; el modelo procedural es visible hasta que la piel está completa. */
  load() {
    if(typeof window==='undefined')return;
    void source(this.name).then(model=>this.bind(model)).catch(()=>{/* la escultura original sigue jugable */});
  }
  bind(model:GLTF) {
    if(this.ready||this.retired)return;
    const instance=clone(model.scene);
    let mesh:SkinnedMesh|undefined;
    instance.traverse(n=>{if((n as SkinnedMesh).isSkinnedMesh)mesh=n as SkinnedMesh;});
    if(!mesh||!actorClips.every(name=>model.animations.some(c=>c.name===name)))return;
    this.instance=instance;this.mesh=mesh;this.geometriaCerca=mesh.geometry;mesh.material=this.material;mesh.castShadow=mesh.receiveShadow=true;
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    mesh.boundingSphere=mesh.geometry.boundingSphere!.clone();
    // Una sola esfera conservadora evita recalcular vértices por pose y no corta brazos o caídas.
    mesh.boundingSphere.radius*=2.0;
    this.parent.add(instance);
    if(this.equipment){
      const grip=mesh.skeleton.getBoneByName('ForearmL');
      if(grip)grip.attach(this.equipment);
    }
    const mixer=this.mixer=new AnimationMixer(instance);
    this.actions={} as Record<Clip,AnimationAction>;
    for(const name of actorClips){
      const action=mixer.clipAction(model.animations.find(c=>c.name===name)!);
      const once=name==='Hit'||name==='Die';
      action.setLoop(once?LoopOnce:LoopRepeat,once?1:Infinity);action.clampWhenFinished=once;
      this.actions[name]=action;
    }
    this.actions.Idle.play();mixer.update(0);
    for(const obj of this.originals)obj.visible=false;
    this.ready=true;
  }
  /** phase sólo para lecturas autoritativas (p. ej. attackCd), nunca para decidir impactos. */
  play(name:Clip,rate=1,phase?:number,reduced=false){
    if(!this.ready||this.active==='Die')return;
    const current=this.actions[name];
    if(this.active!==name){
      const previous=this.actions[this.active];
      const fade=name==='Hit'?.045:name==='Die'?.12:.16;
      // Un tercer cambio rápido no debe dejar acciones antiguas sumando peso indefinidamente.
      for(const other of actorClips)if(other!==name&&other!==this.active)this.actions[other].stop();
      current.reset().play().crossFadeFrom(previous,fade,false);
      this.active=name;
    }
    current.weight=reduced && name!=='Die' ? (name==='Idle'?.25:.67) : 1;
    current.timeScale=phase===undefined?rate:0;
    if(phase!==undefined)current.time=Math.min(.99999,Math.max(0,phase))*current.getClip().duration;
  }
  step(dt:number){this.mixer?.update(Math.max(0,Math.min(.15,dt)));}
  dispose(){
    this.retired=true;this.ready=false;
    if(this.instance&&this.mixer){
      this.mixer.stopAllAction();this.mixer.uncacheRoot(this.instance);
      this.mesh.skeleton.dispose();this.instance.removeFromParent();
      this.instance=undefined;this.mixer=undefined;
    }
  }
}
