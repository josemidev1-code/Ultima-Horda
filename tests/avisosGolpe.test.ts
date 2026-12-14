import { expect, it } from 'vitest';
import { Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { AvisosGolpe } from '../src/render/avisosGolpe';

const origen = new Vector3(3,.5,7);
const camara = new Quaternion().setFromEuler(new Euler(-1,.8,0,'YXZ'));

function leer(a: AvisosGolpe, i: number) {
  const matriz = new Matrix4();
  (a.grupo.children[0] as InstancedMesh).getMatrixAt(i,matriz);
  return matriz;
}

it('encuadra la barra en coordenadas de cámara, sin cruzarla ni tapar la cara', () => {
  for (const q of [new Quaternion(),camara]) {
    const a = new AvisosGolpe();
    for (const bruto of [false,true]) {
      let anterior = Infinity;
      for (const t of [0,.5,1]) {
        a.limpiar();
        a.agregar(origen,bruto,t,q,false);
        a.terminar();
        const centro = origen.clone();
        centro.y += bruto ? 2.4 : 1.9;
        const inv = q.clone().invert();
        const izq = new Vector3().applyMatrix4(leer(a,0)).sub(centro).applyQuaternion(inv);
        const der = new Vector3().applyMatrix4(leer(a,1)).sub(centro).applyQuaternion(inv);
        expect(izq.x).toBeCloseTo(-der.x);
        expect(der.x).toBeGreaterThan(.35);
        expect(der.x).toBeLessThan(anterior);
        expect(der.y).toBeCloseTo(0);
        expect(der.z).toBeCloseTo(0);
        anterior = der.x;
      }
    }
  }
});

it('mantiene la señal quieta con movimiento reducido y la retira al cancelar', () => {
  const a = new AvisosGolpe();
  for (const t of [0,1]) a.agregar(origen,false,t,camara,true);
  a.terminar();
  expect(leer(a,0)).toEqual(leer(a,2));
  expect(leer(a,1)).toEqual(leer(a,3));
  expect(a.grupo.children[0].visible).toBe(true);
  a.limpiar();
  a.agregar(origen,false,NaN,camara,false);
  a.terminar();
  expect(a.grupo.children[0].visible).toBe(false);
});

it('conserva el primer aviso al crecer y un solo lote con oclusión para 123 amenazas', () => {
  const a = new AvisosGolpe();
  a.agregar(origen,true,.8,camara,false);
  const primer = leer(a,0);
  for (let i=1;i<123;i++) a.agregar(origen,false,.2,camara,false);
  a.terminar();
  expect(a.grupo.children).toHaveLength(1);
  expect(leer(a,0)).toEqual(primer);
  expect(a.grupo.children[0]).toMatchObject({count:246,visible:true,material:{depthTest:true}});
});
