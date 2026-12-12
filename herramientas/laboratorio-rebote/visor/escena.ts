import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {muestra} from './ensayo';
import {REBOTE} from '../../../src/sim/rebote';
import type {Game} from '../../../src/sim/game';

export async function crearEscenaRebote(canvas:HTMLCanvasElement, jugable=false){
  const gl=new T.WebGLRenderer({canvas,antialias:true});
  gl.setPixelRatio(Math.min(2,devicePixelRatio));gl.outputColorSpace=T.SRGBColorSpace;
  const escena=new T.Scene();escena.background=new T.Color(0x152532);
  escena.add(new T.HemisphereLight(0xffefd4,0x697f99,2));
  const sol=new T.DirectionalLight(0xffe6c9,2.4);sol.position.set(1,6,3);escena.add(sol);
  function caja(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));o.position.set(x,y,z);escena.add(o);return o;
  }
  caja(9.4,-.14,8.4,6.1,.24,2.65,0x506671);
  for(const z of [8.14,8.86])caja(9.5,.4,z,.13,.8,.13,0x815b39);
  for(const y of [.24,.57])caja(9.5,y,8.5,.12,.17,.98,0xba8450);
  function aro(x:number,z:number,c:number){
    const m=new T.Mesh(new T.TorusGeometry(.36,.035,6,32),new T.MeshBasicMaterial({color:c}));m.rotation.x=-Math.PI/2;m.position.set(x,.04,z);escena.add(m);return m;
  }
  const carga=aro(8.01,8.01,0xffcb58), final=aro(10.5,8.5,0xa4beaa), bobina=aro(11.5,8.5,0x72e0fb);
  const loader=new GLTFLoader(),base='/scripts/characters/propuestas/rebotador/';
  const [alta,baja,corredor]=await Promise.all([loader.loadAsync(base+'rebotador.glb'),loader.loadAsync(base+'lod/rebotador.glb'),loader.loadAsync('/models/corredor.glb')]);
  const piel=(o:T.Object3D)=>{let mesh:T.SkinnedMesh|undefined;o.traverse(n=>{if((n as T.SkinnedMesh).isSkinnedMesh)mesh=n as T.SkinnedMesh;});if(!mesh)throw Error('Falta piel');return mesh;};
  const cuerpo=piel(alta.scene),cerca=cuerpo.geometry,lejos=piel(baja.scene).geometry;
  const atacante=alta.scene, pasajero=corredor.scene;escena.add(atacante,pasajero);
  const mix=new T.AnimationMixer(atacante);
  const ataque=mix.clipAction(alta.animations.find(c=>c.name==='Attack')!);
  ataque.setLoop(T.LoopOnce,1);ataque.clampWhenFinished=true;ataque.play();ataque.paused=true;
  const reposo=mix.clipAction(alta.animations.find(c=>c.name==='Idle')!);reposo.play();reposo.paused=true;
  const aviso=new T.Mesh(new T.OctahedronGeometry(.13),new T.MeshBasicMaterial({color:0xffc65f}));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  if(jugable){
    escena.fog=new T.Fog(0x152532,7,23);
    caja(8,-.25,8,64,.1,64,0x243b48);
    for(const z of [7.28,9.52]){
      caja(9.2,-.01,z,7,.035,.035,0x72a3a4);
      for(let x=6;x<13;x++)caja(x,0,z,.17,.025,.18,0xd7b16d);
    }
    // Postes más allá del campo útil: referencia de escala, no cobertura falsa.
    for(const z of [4.5,12.5]){
      caja(12.7,.68,z,.26,1.52,.26,0x4c8792);
      caja(12.7,1.49,z,.33,.15,.33,0xe68c47);
    }
    escena.add(aviso);
  }
  function dibujar(g:Game,cam:T.PerspectiveCamera,largo=false){
    const e=g.state.ensayoRebote!,a=e.arco,p=muestra(a),l=g.state.zombies.find(z=>z.id===a.lanzador);
    atacante.visible=!!l;if(l)atacante.position.set(l.x,0,l.y);atacante.rotation.y=jugable?Math.PI+.35:.35;
    aviso.visible=!!l&&a.fase==='aviso';
    if(l&&aviso.visible){
      aviso.position.set(l.x,1.81,l.y);aviso.rotation.y=reduce.matches?0:a.tick*.14;
      aviso.scale.setScalar(reduce.matches?1:.8+.65*a.tick/REBOTE.aviso);
    }
    const vivo=g.state.zombies.find(z=>z.id===a.pasajero);
    const fin=a.fase==='aterrizado'||a.fase==='cancelado';
    pasajero.visible=!!vivo;if(jugable)pasajero.rotation.y=Math.PI;
    pasajero.position.set(fin?(vivo?.x??p.x):p.x, p.altura,fin?(vivo?.y??p.z):p.z);
    ataque.enabled=p.attack!==null;reposo.enabled=p.attack===null;
    ataque.time=(p.attack??0)*ataque.getClip().duration;reposo.time=0;mix.update(0);
    carga.visible=a.fase==='aviso'||a.fase==='retorno';carga.scale.setScalar(a.fase==='aviso'?.65+.5*a.tick/REBOTE.aviso:1);
    carga.material.color.setHex(a.fase==='retorno'?0x71ddff:0xffcb58);
    final.material.color.setHex(a.fase==='aterrizado'?0x83ff9c:a.fase==='retorno'?0x71ddff:0x96a6a8);
    bobina.visible=!!e.bobina;bobina.material.color.setHex(e.bobina?.cargada?0x72e0fb:0x466775);
    cuerpo.geometry=largo?lejos:cerca;
    gl.render(escena,cam);
    return p;
  }
  function dimensionar(cam:T.PerspectiveCamera){
    const {width,height}=canvas.getBoundingClientRect();
    if(width<1||height<1)return;
    gl.setSize(width,height,false);cam.aspect=width/height;cam.updateProjectionMatrix();
  }
  return {dibujar,dimensionar};
}
