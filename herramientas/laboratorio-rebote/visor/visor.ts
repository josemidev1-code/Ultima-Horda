import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {iniciar,tick,muestra} from './ensayo';
import {REBOTE} from '../../../src/sim/rebote';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const status=$('status'), lectura=$('lectura'), modo=$<HTMLSelectElement>('modo'), play=$<HTMLButtonElement>('play'), shoot=$<HTMLButtonElement>('shoot'), step=$<HTMLButtonElement>('step'), zoom=$<HTMLButtonElement>('zoom');
async function abrir(){
  const gl=new T.WebGLRenderer({canvas:document.querySelector('canvas')!,antialias:true});
  gl.setPixelRatio(Math.min(2,devicePixelRatio));gl.outputColorSpace=T.SRGBColorSpace;
  const escena=new T.Scene();escena.background=new T.Color(0x152532);
  const cam=new T.PerspectiveCamera(40,16/9,.05,60);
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
  const texto={aviso:'Carga: el pasajero sigue en el suelo.',vuelo:'Vuelo: el pasajero ha despegado.',retorno:'Retorno: la bobina devuelve al pasajero.',aterrizado:'Aterrizaje confirmado al otro lado.',cancelado:'Cancelado: el pasajero está en origen.'};
  let g=iniciar(false),largo=false,corre=false,acum=0,antes=performance.now(),fase='';
  function dibujar(){
    const e=g.state.ensayoRebote!,a=e.arco,p=muestra(a),l=g.state.zombies.find(z=>z.id===a.lanzador)!;
    atacante.position.set(l.x,0,l.y);atacante.rotation.y=.35;pasajero.position.set(p.x,p.altura,p.z);
    ataque.enabled=p.attack!==null;reposo.enabled=p.attack===null;
    ataque.time=(p.attack??0)*ataque.getClip().duration;reposo.time=0;mix.update(0);
    carga.visible=a.fase==='aviso'||a.fase==='retorno';carga.scale.setScalar(a.fase==='aviso'?.65+.5*a.tick/REBOTE.aviso:1);
    carga.material.color.setHex(a.fase==='retorno'?0x71ddff:0xffcb58);
    final.material.color.setHex(a.fase==='aterrizado'?0x83ff9c:a.fase==='retorno'?0x71ddff:0x96a6a8);
    bobina.visible=!!e.bobina;bobina.material.color.setHex(e.bobina?.cargada?0x72e0fb:0x466775);
    if(fase!==a.fase){status.textContent=texto[a.fase];fase=a.fase;}
    const termina=a.fase==='aterrizado'||a.fase==='cancelado';if(termina)corre=false;
    play.disabled=step.disabled=termina;shoot.disabled=a.fase!=='aviso';play.textContent=corre?'Pausar':'Reproducir';
    lectura.textContent='Tick de fase: '+a.tick+' · Altura: '+p.altura.toFixed(2)+' · '+(largo?'Modelo lejano (936 triángulos)':'Modelo cercano (2.340 triángulos)');
    gl.domElement.dataset.fase=a.fase;gl.domElement.dataset.tick=String(a.tick);gl.domElement.dataset.altura=String(p.altura);gl.domElement.dataset.attack=String(p.attack);gl.domElement.dataset.pasajero=[p.x,p.z].join(',');
    cuerpo.geometry=largo?lejos:cerca;
    cam.position.set(largo?13.5:11.0,largo?7:3.05,largo?16:13.6);cam.lookAt(9.45,1.42,8.4);
    gl.render(escena,cam);
  }
  function reiniciar(){corre=false;acum=0;g=iniciar(modo.value==='bobina');fase='';dibujar();}
  modo.onchange=reiniciar;$('reset').onclick=reiniciar;step.onclick=()=>{corre=false;tick(g);dibujar();};shoot.onclick=()=>{tick(g,true);dibujar();};
  play.onclick=()=>{corre=!corre;acum=0;antes=performance.now();dibujar();};
  zoom.onclick=()=>{largo=!largo;zoom.setAttribute('aria-pressed',String(largo));dibujar();};
  const resize=()=>{const {width,height}=gl.domElement.getBoundingClientRect();gl.setSize(width,height,false);cam.aspect=width/height;cam.updateProjectionMatrix();dibujar();};
  new ResizeObserver(resize).observe(gl.domElement);resize();
  function frame(t:number){if(corre){acum+=Math.min(.1,(t-antes)/1000);while(acum>=1/60){tick(g);acum-=1/60;}dibujar();}antes=t;requestAnimationFrame(frame);}
  document.querySelector('fieldset')!.disabled=false;requestAnimationFrame(frame);
}
void abrir().catch(()=>{status.textContent='No se pudo cargar el visor WebGL. La mesa 2D sigue disponible.';});
