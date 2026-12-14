import {expect,it} from 'vitest';
import {Mesh,MeshBasicMaterial} from 'three';
import {makePiece,poseBaliza} from '../src/render/models';
it('la baliza abre sus flechas, las repliega y comparte la geometría del fantasma',()=>{
 const g=makePiece('baliza'),m=new MeshBasicMaterial(),f=makePiece('baliza',m);
 const bandera=g.getObjectByName('bandera-derecha')!;
 const ang=bandera.rotation.z;poseBaliza(g,'pulso');expect(bandera.rotation.z).toBeLessThan(ang);
 const pulso=bandera.rotation.z;poseBaliza(g,'agotada');expect(bandera.rotation.z).toBeLessThan(pulso);
 poseBaliza(g);expect(bandera.rotation.z).toBe(ang);
 let lotes=0;f.traverse(o=>{if(o instanceof Mesh){lotes++;expect(o.material).toBe(m);expect((g.getObjectByName(o.name) as Mesh).geometry).toBe(o.geometry);}});
 expect(lotes).toBe(3);m.dispose();
});
