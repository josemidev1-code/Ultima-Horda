// Exclusivo del encuentro DEV. Nunca obtiene una entidad por proximidad.
import { AnimationMixer, Group, LoopOnce, type AnimationAction, type Material, type Mesh, type SkinnedMesh } from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import modeloUrl from '../../scripts/characters/propuestas/rebotador/rebotador.glb?url';
import { REBOTE } from '../sim/rebote';
import type { GameState } from '../sim/types';

const clips=['Idle','Walk','Attack','Hit'] as const;
type Clip=typeof clips[number];
export type AnclaLanzador=(id:number)=>Group|undefined;

function liberar(glb:GLTF) {
  glb.scene.removeFromParent();
  // El GLB original, de propiedad exclusiva de este ensayo, no lleva texturas.
  const geos=new Set<Mesh['geometry']>(), mats=new Set<Material>();
  const rigs=new Set<SkinnedMesh['skeleton']>();
  glb.scene.traverse(n=>{
    const mesh=n as SkinnedMesh;
    if(!mesh.isMesh)return;
    geos.add(mesh.geometry);
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])mats.add(m);
    if(mesh.isSkinnedMesh)rigs.add(mesh.skeleton);
  });
  rigs.forEach(s=>s.dispose());geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
}

/** El bruto original sigue como respaldo mientras se carga/valida el GLB. */
export class ModeloLanzador {
  private modelo?:GLTF;
  private mixer?:AnimationMixer;
  private actions?:Record<Clip,AnimationAction>;
  private active?:Clip;
  private previo?:{id:number;hp:number;fase?:string};
  private impacto=-Infinity;
  private muerto=false;
  private pendiente=false;
  private ancla?:Group;
  private visibleAntes=true;
  private readonly pivote=new Group();

  constructor(private readonly buscar:AnclaLanzador,
    private readonly cargar=()=>new GLTFLoader().loadAsync(modeloUrl)) {
    this.pivote.name='ensayo-rebotador-original';
    void this.preparar();
  }

  private async preparar(){
    this.pendiente=true;
    try{
      const data=await this.cargar();
      if(this.muerto){liberar(data);return;}
      this.modelo=data;
      let skin=false;
      data.scene.traverse(n=>{const mesh=n as SkinnedMesh;if(mesh.isSkinnedMesh){skin=true;mesh.receiveShadow=mesh.castShadow=true;}});
      if(!skin||!clips.every(c=>data.animations.some(a=>a.name===c&&a.duration>0)))
        throw new Error('Modelo incompleto');
      const mixer=this.mixer=new AnimationMixer(data.scene);
      this.actions=Object.fromEntries(clips.map(c=>[c,mixer.clipAction(data.animations.find(a=>a.name===c)!)])) as Record<Clip,AnimationAction>;
      for(const c of ['Attack','Hit'] as const){this.actions[c].setLoop(LoopOnce,1);this.actions[c].clampWhenFinished=true;}
      this.pivote.add(data.scene);
    }catch{
      // Fallar una sola vez: no spamear cargas ni ocultar la presentación ordinaria.
      this.actions=undefined;this.soltar();
      if(this.modelo){liberar(this.modelo);this.modelo=undefined;}
    }
  }

  private soltar(){
    if(this.ancla)this.ancla.visible=this.visibleAntes;
    this.ancla=undefined;this.pivote.removeFromParent();
  }

  update(state:GameState, idPrevio?:number){
    if(this.muerto)return;
    const arco=state.ensayoRebote?.arco,id=arco?.lanzador??idPrevio;
    const z=id===undefined?undefined:state.zombies.find(v=>v.id===id&&v.hp>0);
    const ancla=z?this.buscar(z.id):undefined;
    if(!ancla?.parent||!z){this.previo=undefined;this.impacto=-Infinity;this.soltar();return;}
    if(this.previo?.id===z.id&&this.previo.fase==='aviso'&&arco?.fase==='cancelado'&&z.hp<this.previo.hp)this.impacto=state.time;
    this.previo={id:z.id,hp:z.hp,fase:arco?.fase};
    if(!this.pendiente)void this.preparar();
    if(!this.actions||!this.mixer)return;
    if(this.ancla!==ancla){
      this.soltar();this.ancla=ancla;this.visibleAntes=ancla.visible;ancla.parent.add(this.pivote);
    }
    this.pivote.position.copy(ancla.position);
    this.pivote.scale.copy(ancla.scale);
    this.pivote.quaternion.copy(ancla.quaternion);
    let clip:Clip='Idle', t=state.time;
    if(!arco){clip=z.mode==='andar'?'Walk':'Idle';}
    else if(arco.fase==='aviso'||arco.fase==='vuelo'||arco.fase==='retorno'){
      // El modelo mira +X. El grupo padre ya aplica el heading real del cuerpo.
      const yaw=-Math.atan2(arco.destino.y-arco.origen.y,arco.destino.x-arco.origen.x);
      this.pivote.rotation.y=yaw-ancla.parent.rotation.y;
      // El lanzamiento sólo culmina cuando el host ha pasado efectivamente a vuelo.
      if(arco.fase==='aviso'){clip='Attack';t=.64*arco.tick/REBOTE.aviso;}
      else if(arco.fase==='vuelo'){clip='Attack';t=.82+.17*Math.min(1,arco.tick/10);}
      else{clip='Idle';}
    }
    if(arco?.fase==='cancelado'&&state.time-this.impacto<.24){clip='Hit';t=Math.min(.99,.23+(state.time-this.impacto)/.32);}
    if(this.active!==clip){
      if(this.active)this.actions[this.active].stop();
      this.actions[clip].reset().play();this.active=clip;
    }
    const a=this.actions[clip], duration=a.getClip().duration;
    a.time=(clip==='Attack'||clip==='Hit')?t*duration:((t%duration)+duration)%duration;
    this.mixer.update(0);
    // El sustituto ya está en la pose correcta. No hay un cuadro de doble cuerpo.
    this.pivote.visible=this.visibleAntes;ancla.visible=false;
  }

  dispose(){
    if(this.muerto)return;
    this.muerto=true;this.soltar();
    if(this.modelo){this.mixer?.stopAllAction();this.mixer?.uncacheRoot(this.modelo.scene);liberar(this.modelo);}
    this.modelo=undefined;this.actions=undefined;this.mixer=undefined;
  }
}
