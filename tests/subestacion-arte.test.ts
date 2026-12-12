import { expect, it } from 'vitest';
import { Box3, Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import { CONFIG } from '../src/config';
import { crearAmbiente } from '../src/render/ambiente';

it('Subestación: el pórtico y el horizonte están fuera de la zona jugable y comparten dos lotes',()=>{
  const mundo=new Group();
  const mapa={...CONFIG.mapa,id:'subestacion',ancho:28,alto:18};
  const ambiente=crearAmbiente(mundo,mapa);
  const grupo=mundo.getObjectByName('ambiente:subestacion')!;
  const lotes=grupo.children.filter((o):o is InstancedMesh=>o instanceof InstancedMesh);
  expect(lotes.length).toBe(2);
  let piezasNorte=0;
  for(const lote of lotes) for(let i=0;i<lote.count;i++){
    const m=new Matrix4();
    lote.getMatrixAt(i,m);
    const b=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)).applyMatrix4(m);
    expect(b.max.x<0||b.min.x>mapa.ancho||b.max.z<0||b.min.z>mapa.alto).toBe(true);
    if(b.max.z<0){
      expect(b.max.z).toBeLessThan(-4);
      piezasNorte++;
    }
  }
  expect(piezasNorte).toBeGreaterThan(50);
  expect(piezasNorte).toBeLessThanOrEqual(90);
  ambiente.dispose();
  expect(mundo.children).toHaveLength(0);
});
