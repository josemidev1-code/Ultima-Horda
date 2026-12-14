import * as T from 'three';
type Particula={x:number;y:number;z:number;vx:number;vy:number;vz:number;vida:number;color:number};
/** Cubitos de impacto (sin efectos de juego): misma trayectoria y color, un draw y sin mallas por chispa. */
export class ParticulasImpacto {
  readonly mesh:T.InstancedMesh<T.BoxGeometry,T.MeshBasicMaterial>;
  private datos:Particula[]=[];
  private cursor=0;
  private alpha:T.InstancedBufferAttribute;
  private matrix=new T.Matrix4();
  private tinta=new T.Color();
  constructor(private readonly max=512){
    const box=new T.BoxGeometry(.08,.08,.08);
    this.alpha=new T.InstancedBufferAttribute(new Float32Array(max),1).setUsage(T.DynamicDrawUsage);
    box.setAttribute('opacidadImpacto',this.alpha);
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float opacidadImpacto;\nvarying float vOpacidadImpacto;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vOpacidadImpacto=opacidadImpacto;');
      shader.fragmentShader='varying float vOpacidadImpacto;\n'+
        shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=vOpacidadImpacto;');
    };
    this.mesh=new T.InstancedMesh(box,mat,max);this.mesh.name='fragmentos-de-impacto';
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.setColorAt(0,this.tinta);this.mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=false;this.mesh.count=0;this.mesh.visible=false;
  }
  emitir(x:number,y:number,z:number,color:number,n:number,power:number){
    for(let i=0;i<n;i++){
      const p={x,y,z,color,vida:.6,vx:(Math.random()-.5)*4*power,vy:Math.random()*4*power,vz:(Math.random()-.5)*4*power};
      if(this.datos.length<this.max)this.datos.push(p);
      else {this.datos[this.cursor%this.max]=p;this.cursor++;}
    }
  }
  avanzar(dt:number){
    let out=0;
    for(const p of this.datos){
      p.vida-=dt;if(p.vida<=0)continue;
      p.vy-=12*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      if(p.y<.04){p.y=.04;p.vx=p.vy=p.vz=0;}
      this.datos[out]=p;
      this.mesh.setMatrixAt(out,this.matrix.makeTranslation(p.x,p.y,p.z));
      this.mesh.setColorAt(out,this.tinta.setHex(p.color));
      this.alpha.setX(out,Math.min(1,p.vida/.3));out++;
    }
    this.datos.length=out;this.mesh.count=out;this.mesh.visible=out>0;
    if(out){this.mesh.instanceMatrix.needsUpdate=this.mesh.instanceColor!.needsUpdate=this.alpha.needsUpdate=true;}
  }
  limpiar(){this.datos.length=0;this.cursor=0;this.mesh.count=0;this.mesh.visible=false;}
}
