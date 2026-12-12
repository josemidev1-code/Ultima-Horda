import {AmbientLight,Color,DirectionalLight,HemisphereLight,Mesh,MeshStandardMaterial,PerspectiveCamera,Scene,SRGBColorSpace,WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export async function mostrarReceptor(canvas:HTMLCanvasElement){
  const gl=new WebGLRenderer({canvas,antialias:true});
  gl.setPixelRatio(Math.min(2,devicePixelRatio));gl.outputColorSpace=SRGBColorSpace;
  const escena=new Scene();escena.background=new Color(0x162e38);
  const cam=new PerspectiveCamera(38,1,.025,5);
  cam.zoom=1.75;cam.position.set(.56,.39,.61);cam.lookAt(0,.06,-.13);
  escena.add(new AmbientLight(0xffedcd,.8),new HemisphereLight(0xe4faf5,0x557077,1.5));
  const sol=new DirectionalLight(0xffdb9e,3);sol.position.set(.4,1,.5);escena.add(sol);
  const model=await new GLTFLoader().loadAsync('/scripts/characters/propuestas/clavadora-eco/clavadora-eco.glb');
  escena.add(model.scene);
  const luz=(nombre:string)=>{
    const nodo=model.scene.getObjectByName(nombre);
    if(!(nodo instanceof Mesh)||!(nodo.material instanceof MeshStandardMaterial))throw Error('Falta el testigo '+nombre);
    nodo.material=nodo.material.clone();return nodo.material;
  };
  const marca=luz('TestigoMarca'), eco=luz('TestigoEco');
  function pintar(){gl.render(escena,cam);}
  function dimensionar(){
    const {width,height}=canvas.getBoundingClientRect();
    if(width<1||height<1)return;
    gl.setSize(width,height,false);cam.aspect=width/height;cam.updateProjectionMatrix();pintar();
  }
  new ResizeObserver(dimensionar).observe(canvas);
  let estado='';
  function senal(t:string){
    if(estado===t)return;estado=t;canvas.dataset.senal=t;
    marca.emissiveIntensity=t==='marca'?3.4:.07;eco.emissiveIntensity=t==='eco'?3.4:.07;
    pintar();
  }
  canvas.dataset.modelo='cargado';dimensionar();
  return {senal};
}
