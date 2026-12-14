import {expect,it} from 'vitest';
import {Euler,InstancedMesh,Matrix4,Quaternion,Vector3} from 'three';
import {BarrasZombis} from '../src/render/barrasZombis';

it('conserva altura, giro de cámara, posición suavizada y anchura incluso si crece el lote',()=>{
  const b=new BarrasZombis(1),pos=new Vector3(5,.25,7),q=new Quaternion().setFromEuler(new Euler(.2,.8,.1));
  b.agregar(pos,false,1,q);b.agregar(pos,true,.4,q);b.agregar(pos,false,.8,q);b.terminar();
  const mesh=b.grupo.children[0] as InstancedMesh;expect(b.grupo.children).toHaveLength(1);expect(mesh.count).toBe(2);
  const matrix=new Matrix4(),p=new Vector3(),s=new Vector3(),rot=new Quaternion();
  for(const [i,y,hp] of [[0,2.65,.4],[1,2.15,.8]]) {
    mesh.getMatrixAt(i,matrix);matrix.decompose(p,rot,s);
    expect(p.x).toBe(5);expect(p.z).toBe(7);expect(p.y).toBeCloseTo(y);expect(s.x).toBeCloseTo(hp);expect(rot.angleTo(q)).toBeLessThan(.001);
  }
  b.limpiar();b.agregar(pos,false,0,q);b.terminar();expect(mesh.count).toBe(0);expect(mesh.visible).toBe(false);
});
