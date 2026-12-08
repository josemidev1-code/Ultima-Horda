import {expect,it} from 'vitest';
import * as T from 'three';
import { LotesDefensas } from '../src/render/lotesDefensas';
import { makePiece } from '../src/render/models';
it('conserva pivotes, sombras, barras ocultas y altas/bajas sin ocultar el siguiente miembro',()=>{
  const rig=new LotesDefensas();
  const a=makePiece('torreta'),b=makePiece('torreta');
  const head=b.getObjectByName('cabeza')!;b.position.set(6,0,9);head.rotation.y=.72;
  rig.registrar(a);rig.registrar(b);rig.refrescar();
  const bs=rig.grupo.children as T.InstancedMesh[];
  expect(bs.map(o=>o.count)).toEqual([2,2]);
  const m=new T.Matrix4();bs[1].getMatrixAt(1,m);
  expect(m.elements.every((v,i)=>Math.abs(v-head.children[0].matrixWorld.elements[i])<.0001)).toBe(true);
  expect(bs[0].castShadow).toBe(true);
  head.visible=false;rig.refrescar();expect(bs[1].count).toBe(1);
  rig.olvidar(a);rig.refrescar();expect(bs[0].count).toBe(1);expect(bs[1].visible).toBe(false);
  rig.limpiar();expect(rig.grupo.children).toHaveLength(0);
});
