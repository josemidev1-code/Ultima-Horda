import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { makePlayer, makeZombie, makeRadio, makePiece } from '../src/render/models';
import type { ZombieKind } from '../src/config';

const colors = (mesh: Mesh) => {
  const values = mesh.geometry.getAttribute('color');
  return new Set(Array.from({ length: values.count }, (_, i) =>
    [values.getX(i), values.getY(i), values.getZ(i)].join(',')));
};

const kinds: ZombieKind[] = ['comun', 'corredor', 'bruto', 'hinchado'];
describe('modelos legibles a distancia', () => {
  it('operadores con equipamiento y colores propios agrupado por estación del cuerpo, arma aparte', () => {
    const a = makePlayer(0), b = makePlayer(1);
    expect(a.getObjectByName('arma')).toBeDefined();
    for (const actor of [a, b]) {
      const equipment = actor.getObjectByName('operador-equipado') as Mesh;
      const signal = actor.getObjectByName('identificacion-del-operador') as Mesh;
      expect(colors(equipment).size).toBeGreaterThanOrEqual(10);
      expect(colors(signal).size).toBeGreaterThanOrEqual(2);
      expect(new Box3().setFromObject(actor).getSize(new Vector3()).y).toBeLessThan(1.7);
      let meshes=0; actor.traverse(o=>{if(o instanceof Mesh) meshes++});
      expect(meshes).toBe(8);
    }
    expect(colors(a.getObjectByName('operador-equipado') as Mesh)).not.toEqual(colors(b.getObjectByName('operador-equipado') as Mesh));
  });
  for (const kind of kinds) it(kind + ' integra cara y extremidades en los pivotes existentes', () => {
    const a = makeZombie(kind, 1), b = makeZombie(kind, 2);
    const face = a.head.getObjectByName('rostro-' + kind) as Mesh;
    expect(colors(face).size).toBeGreaterThanOrEqual(4);
    expect(face.geometry).toBe((b.head.getObjectByName('rostro-' + kind) as Mesh).geometry);
    for (const p of [a.armL, a.armR, a.legL, a.legR]) expect(p.children).toHaveLength(1);
    expect(a.mats[0]).not.toBe(b.mats[0]);
  });
  it('emisora y defensas conservan lotes y anclajes con superficies diferenciadas', () => {
    expect(colors(makeRadio().group.getObjectByName('consola-y-caseta') as Mesh).size).toBeGreaterThanOrEqual(17);
    expect(colors(makePiece('barricada').children[0] as Mesh).size).toBeGreaterThanOrEqual(8);
    expect(colors(makePiece('pinchos').children[0] as Mesh).size).toBeGreaterThanOrEqual(7);
  });
});
