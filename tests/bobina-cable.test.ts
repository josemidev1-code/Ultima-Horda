import { expect, it } from 'vitest';
import { Box3, Mesh, MeshBasicMaterial } from 'three';
import { makePiece } from '../src/render/models';

it('la bobina deja libre la casilla contigua y comparte sus dos lotes con el fantasma', () => {
  const coil = makePiece('ralentizador');
  const ghostMaterial = new MeshBasicMaterial();
  const ghost = makePiece('ralentizador', ghostMaterial);
  const bounds = new Box3().setFromObject(coil);
  expect(bounds.min.y).toBeGreaterThanOrEqual(0);
  expect(bounds.max.y).toBeLessThan(.42);
  for (const axis of ['x', 'z'] as const) {
    expect(Math.max(-bounds.min[axis], bounds.max[axis])).toBeLessThan(.47);
  }
  expect(coil.children).toHaveLength(2);
  let triangles = 0;
  for (const part of coil.children as Mesh[]) {
    const preview = ghost.getObjectByName(part.name) as Mesh;
    expect(preview.material).toBe(ghostMaterial);
    expect(preview.geometry).toBe(part.geometry);
    triangles += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3;
  }
  expect(triangles).toBeLessThanOrEqual(524);
  ghostMaterial.dispose();
});
