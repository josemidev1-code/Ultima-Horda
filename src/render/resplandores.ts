import * as T from 'three';
import type {MapDef} from '../config';

/** Halos recortados por profundidad. Una sola pasada para puertas y silueta lejana. */
export function resplandores(m:MapDef,root:T.Group) {
  const pos:number[]=[],tintas:number[]=[],sizes:number[]=[];
  function luz(x:number,y:number,z:number,r:number,c:number){
    pos.push(x,y,z); sizes.push(r); tintas.push(...new T.Color(c).toArray());
  }
  if(m.id==='emisora'){
    luz(0,11.87,.29,2.4,0xff351a);
    for(const d of [-1,1]){
      luz(d*2.12,5.4,1.66,1.3,0xff4a29);
      luz(d*1.3,8.85,1.2,1.55,0xff4322);
      luz(d*3.35,1.86,2.38,4,0xff8a31);
    }
  }else if(m.id==='gasolinera'){
    luz(11,8.3,2.78,6.6,0xff871e);
    for(let i=-3;i<=3;i++)luz(i*2.35,5.29,4.35,3.8,0xff9b28);
  }else if(m.id==='muelle'){
    for(const x of [-1,4,8])luz(x,7.23,2,2.6,0xffbe56);
    luz(-7.91,8.72,3.62,4,0xffaf3d);
  }else if(m.id==='hospital'){
    luz(0,6.6,3.74,7.8,0x21ffb1);
    luz(0,2.49,4.06,5.3,0xff9430);
    luz(-6.37,2.63,5.34,2.8,0x338aff);
    for(const d of [-1,1])luz(d*3,3.07,4.65,4.6,0x23ffa3);
  }
  root.updateMatrixWorld(true);
  for(const e of m.entradas)for(const d of [-1,1]){
    const a=(e.desde+e.hasta+1)*.5+d*4.47;
    const px=e.lado==='oeste'?-.14:e.lado==='este'?m.ancho+.14:a;
    const pz=e.lado==='norte'?-.14:e.lado==='sur'?m.alto+.14:a;
    const v=root.worldToLocal(new T.Vector3(px,4.37,pz));
    luz(v.x,v.y,v.z,2.1,0xffac41);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('tinta',new T.Float32BufferAttribute(tintas,3));
  geo.setAttribute('tam',new T.Float32BufferAttribute(sizes,1));
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{alto:{value:700}},
    vertexShader:`
      attribute float tam;
      attribute vec3 tinta;
      varying vec3 colorLuz;
      uniform float alto;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(alto*tam*projectionMatrix[1][1]*.5/max(1.,-mv.z),1.,200.);
        colorLuz=tinta;
      }`,
    fragmentShader:`
      varying vec3 colorLuz;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float halo=pow(max(1.-d,0.),3.);
        gl_FragColor=vec4(colorLuz,.54*halo);
        #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(geo,mat);
  const size=new T.Vector2();
  points.onBeforeRender=r=>{mat.uniforms.alto.value=r.getDrawingBufferSize(size).y};
  geo.addEventListener('dispose',()=>mat.dispose());
  return points;
}