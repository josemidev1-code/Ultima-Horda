import * as T from 'three';
type Lote={mesh:T.InstancedMesh; siguientes:number; sucio:boolean};
type Miembro={parte:T.Mesh; lote:Lote};
/** Los pivotes continúan recibiendo la animación original, pero solo los lotes llegan a WebGL. */
export class LotesDefensas {
  readonly grupo=new T.Group();
  private miembros=new Map<T.Group,Miembro[]>();
  private lotes=new Map<string,Lote>();
  private crear(p:T.Mesh,cap:number){
    const mesh=new T.InstancedMesh(p.geometry,p.material,cap);
    mesh.castShadow=p.castShadow;mesh.receiveShadow=p.receiveShadow;mesh.renderOrder=p.renderOrder;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.visible=false;
    this.grupo.add(mesh);return mesh;
  }
  registrar(raiz:T.Group){
    if(this.miembros.has(raiz))return;
    const partes:Miembro[]=[];
    raiz.traverse(p=>{
      if(!(p instanceof T.Mesh)||Array.isArray(p.material))return;
      const clave=[p.geometry.uuid,p.material.uuid,p.castShadow,p.receiveShadow,p.renderOrder].join(':');
      let lote=this.lotes.get(clave);
      if(!lote){lote={mesh:this.crear(p,4),siguientes:0,sucio:true};this.lotes.set(clave,lote);}
      partes.push({parte:p,lote});
    });
    this.miembros.set(raiz,partes);
  }
  olvidar(raiz:T.Group){this.miembros.delete(raiz);}
  refrescar(){
    for(const lote of this.lotes.values()){lote.siguientes=0;lote.sucio=false;}
    for(const [raiz,partes] of this.miembros){
      raiz.updateMatrixWorld(true);
      for(const {parte,lote} of partes){
        let activo=true;for(let p:T.Object3D|null=parte;p;p=p.parent)if(!p.visible){activo=false;break;}
        if(!activo)continue;
        const i=lote.siguientes++;
        if(i>=lote.mesh.instanceMatrix.count){
          const old=lote.mesh,next=this.crear(parte,i*2);
          next.instanceMatrix.array.set(old.instanceMatrix.array);this.grupo.remove(old);old.dispose();lote.mesh=next;lote.sucio=true;
        }
        const mat=parte.matrixWorld.elements,arr=lote.mesh.instanceMatrix.array;
        for(let k=0;k<16;k++)if(Math.abs(arr[i*16+k]-mat[k])>.000001){
          lote.mesh.setMatrixAt(i,parte.matrixWorld);lote.sucio=true;break;
        }
      }
    }
    for(const lote of this.lotes.values()){
      const mesh=lote.mesh, n=lote.siguientes;mesh.visible=n>0;
      if(mesh.count!==n)lote.sucio=true;
      mesh.count=n;
      if(lote.sucio&&n){mesh.instanceMatrix.needsUpdate=true; mesh.computeBoundingSphere();}
    }
  }
  limpiar(){
    for(const l of this.lotes.values())l.mesh.dispose();
    this.grupo.clear(); this.miembros.clear(); this.lotes.clear();
  }
}
