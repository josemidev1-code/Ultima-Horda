import * as T from 'three';
type Punto={x:number;y:number;breaks:boolean};
const dot=new T.CircleGeometry(.08,8),broken=new T.RingGeometry(.3,.42,4);
const okM=new T.MeshBasicMaterial({color:0xff5a4a,transparent:true,opacity:.55});
const brM=new T.MeshBasicMaterial({color:0xffd02a,transparent:true,opacity:.95});
/** Dos lotes como máximo, sin mover ni cambiar los puntos calculados por la simulación. */
export function marcasRuta(rutas:Punto[][]){
  const g=new T.Group(), pts=rutas.flat(), n=pts.reduce((a,p)=>a+Number(p.breaks),0);
  const a=new T.InstancedMesh(dot,okM,pts.length-n), b=new T.InstancedMesh(broken,brM,n);
  const matrix=new T.Matrix4().makeRotationX(-Math.PI/2);let i=0,j=0;
  for(const p of pts){
    matrix.setPosition(p.x+.5,p.breaks?1.15:.04,p.y+.5);
    if(p.breaks)b.setMatrixAt(j++,matrix);else a.setMatrixAt(i++,matrix);
  }
  for(const mesh of [a,b])if(mesh.count){mesh.computeBoundingSphere();g.add(mesh);}
  return g;
}
export function liberarMarcas(g:T.Group){for(const m of g.children)if(m instanceof T.InstancedMesh)m.dispose();g.clear();}
