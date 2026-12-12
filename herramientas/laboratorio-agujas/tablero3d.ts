import * as T from 'three';
import {crearSenalero} from './senalero';
import type {Turno} from './turno';

export function montarMaqueta(host:HTMLElement, perder:()=>void){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
  const canvas=renderer.domElement;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Maqueta de las vías y del Guardaagujas; los datos del turno se muestran debajo.');
  host.append(canvas);
  const scene=new T.Scene();scene.background=new T.Color(0x273c4d);
  const cam=new T.OrthographicCamera(-12,12,6,-6,.1,80);
  cam.position.set(13,16,24);cam.lookAt(8.7,0,6.1);
  scene.add(new T.HemisphereLight(0xffefd7,0x8292ae,2.1));
  const sol=new T.DirectionalLight(0xffdfae,2.5);sol.position.set(-5,12,6);scene.add(sol);
  // Todas las piezas de la mesa comparten geometrías/materiales, sin texturas externas.
  const cubo=new T.BoxGeometry(), tubo=new T.CylinderGeometry(.5,.5,1,8), bola=new T.IcosahedronGeometry(.5,0);
  const mats=new Map<number,T.MeshStandardMaterial>();
  function mat(c:number){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.87}));return mats.get(c)!}
  function pieza(x:number,y:number,z:number,w:number,h:number,l:number,c:number,geom:T.BufferGeometry=cubo,p:T.Object3D=scene){
    const m=new T.Mesh(geom,mat(c));m.position.set(x,y,z);m.scale.set(w,h,l);p.add(m);return m;
  }
  pieza(8.8,-.52,6,17.4,.74,8.8,0x203846);pieza(8.8,-.12,6,17.2,.22,8.6,0x9a8b71);
  for(const x of [1,16.6])for(const z of [2.4,9.5])pieza(x,-.45,z,.34,.86,.34,0xe49e59);
  function riel(x:number,z:number,a:number,b:number,color:number){
    const dx=a-x,dz=b-z,d=Math.hypot(dx,dz),ang=Math.atan2(dz,dx),nx=-dz/d,nz=dx/d;
    const rect=(cx:number,cy:number,cz:number,w:number,h:number,l:number,c:number)=>{const m=pieza(cx,cy,cz,w,h,l,c);m.rotation.y=-ang;};
    rect((x+a)/2,.003,(z+b)/2,d,.045,1.04,color);
    for(let i=.16;i<d;i+=.51)rect(x+dx*i/d,.06,z+dz*i/d,.13,.09,.91,0x554d49);
    for(const n of [-.27,.27])rect((x+a)/2+nx*n,.13,(z+b)/2+nz*n,d,.11,.08,0xebd2a7);
  }
  riel(.65,7.5,15.5,7.5,0xb8725c);riel(4.5,7.5,4.5,3.5,0x4c958c);riel(4.5,3.5,12.5,3.5,0x4c958c);riel(12.5,3.5,15.5,7.5,0x4c958c);
  // Banco industrial exactamente sobre el obstáculo lógico, sin tapar la ruta.
  pieza(8.5,.28,6,4.8,.56,1.65,0x476879);
  for(const x of [6.8,8.4,10]){pieza(x,.65,6,1.05,.22,1.36,0x344c61);for(const off of [-.27,0,.27])pieza(x+off,.8,6,.10,.24,1.04,0xb6b1a1);}
  pieza(15.65,.55,7.5,.74,1.1,.78,0xf2bc62);pieza(15.65,1.17,7.5,.96,.16,.96,0x334a56);
  pieza(15.65,1.55,7.5,.1,.76,.1,0x493937);pieza(15.65,1.92,7.5,.33,.32,.33,0xffcb71,bola);
  const senal=crearSenalero();scene.add(senal.objeto);senal.objeto.position.set(3.3,.12,5.75);senal.objeto.rotation.y=.27;senal.objeto.scale.setScalar(1.38);
  pieza(3.3,.035,5.75,1.65,.13,1.55,0x47535d);
  pieza(5,.81,8.55,.14,1.62,.14,0x3e4545);const bandera=pieza(5.33,1.61,8.55,.86,.27,.12,0xfa996b);
  const objetivo=pieza(4.5,.14,8.62,.54,.24,.54,0x56bdb1,tubo);
  const viajeros=Array.from({length:2},()=>{const p=new T.Group();scene.add(p);pieza(0,.41,0,.49,.5,.38,0x645c80,cubo,p);pieza(.02,.85,0,.65,.63,.64,0xa9d380,bola,p);pieza(.26,.9,.13,.11,.1,.09,0x4c3047,cubo,p);pieza(.26,.91,-.12,.11,.1,.09,0x4c3047,cubo,p);return p;});
  let last:Turno|undefined,activo=false;
  function dibujar(t:Turno,act:boolean){last=t;activo=act;
    const larga=t.baliza||t.cortado;
    bandera.rotation.z=larga?.65:-.16;bandera.material=mat(larga?0x66e0be:0xf28d66);
    objetivo.visible=t.baliza;
    senal.posar(!act?'espera':larga?'corte':t.fase==='aviso'?'aviso':t.fase==='marcha'?'marcha':'espera',t.reloj/60);
    viajeros.forEach((v,i)=>{const z=t.game.state.zombies[i];v.visible=!!z;if(z){v.position.set(z.x,.15,z.y);v.rotation.y=-z.heading;}});
    renderer.render(scene,cam);
  }
  function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h,half=Math.max(4.65,9.55/aspect);
    cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();renderer.setSize(w,h,false);if(last)dibujar(last,activo);}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  function contexto(e:Event){e.preventDefault();perder()}canvas.addEventListener('webglcontextlost',contexto);
  return {dibujar,dispose(){ro.disconnect();canvas.removeEventListener('webglcontextlost',contexto);senal.dispose();cubo.dispose();tubo.dispose();bola.dispose();for(const m of mats.values())m.dispose();renderer.dispose();if(!renderer.getContext().isContextLost())renderer.forceContextLoss();canvas.remove();}};
}
