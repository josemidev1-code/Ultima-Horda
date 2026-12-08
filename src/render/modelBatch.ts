// Escultura procedural original. Un lote estático por pivote: compartir geometría
// entre copias no comparte materiales de daño ni transformaciones de animación.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type V = [number, number, number];
const zero: V = [0,0,0], up = new T.Vector3(0,1,0);
const cache = new Map<string,T.BufferGeometry>();
const diffuse = new T.MeshStandardMaterial({vertexColors:true, roughness:.74, metalness:.1, flatShading:true});
const luminous = new T.MeshBasicMaterial({vertexColors:true});

/** Unidades en coordenadas locales del pivote; todos los segmentos permanecen inertes. */
export class Sculpture {
  parts: T.BufferGeometry[]=[];
  shape(g:T.BufferGeometry, color:number, pos:V, size:V, rotation:V|T.Quaternion=zero) {
    const source=g.index ? g.toNonIndexed() : g;
    if(source!==g) g.dispose();
    source.deleteAttribute('uv');
    const q=rotation instanceof T.Quaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    source.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos),q,new T.Vector3(...size)));
    const n=source.getAttribute('position').count, colors=new Float32Array(n*3);
    const c=new T.Color(color);
    for(let i=0;i<n;i++) c.toArray(colors,3*i);
    source.setAttribute('color',new T.BufferAttribute(colors,3));
    this.parts.push(source);
  }
  box(c:number,pos:V,size:V,rot:V=zero) {this.shape(new T.BoxGeometry(),c,pos,size,rot);}
  oval(c:number,pos:V,size:V,rot:V=zero) {this.shape(new T.IcosahedronGeometry(.5,1),c,pos,size,rot);}
  cylinder(c:number,pos:V,rTop:number,rBottom:number,height:number,segments=8,rot:V=zero) {
    this.shape(new T.CylinderGeometry(rTop,rBottom,height,segments),c,pos,[1,1,1],rot);
  }
  beam(c:number,a:V,b:V,r:number,tip=r,sides=5) {
    const va=new T.Vector3(...a), delta=new T.Vector3(...b).sub(va);
    const mid=va.addScaledVector(delta,.5), len=delta.length();
    const q=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    this.shape(new T.CylinderGeometry(tip,r,len,sides),c,[mid.x,mid.y,mid.z],[1,1,1],q);
  }
  ring(c:number,pos:V,r:number,t:number) {
    this.shape(new T.TorusGeometry(r,t,5,20),c,pos,[1,1,1],[Math.PI/2,0,0]);
  }
}
export function batch(name:string, build:(s:Sculpture)=>void, overrides?:T.Material, glow=false) {
  let geo=cache.get(name);
  if(!geo){
    const s=new Sculpture(); build(s);
    geo=mergeGeometries(s.parts,false);
    for(const g of s.parts) g.dispose();
    geo.computeBoundingSphere(); cache.set(name,geo);
  }
  const mesh=new T.Mesh(geo,overrides ?? (glow ? luminous : diffuse));
  mesh.name=name; mesh.castShadow=!glow; mesh.receiveShadow=!glow;
  return mesh;
}
