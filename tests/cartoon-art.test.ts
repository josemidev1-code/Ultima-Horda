import { describe, expect, it } from 'vitest';
import { Mesh, MeshToonMaterial, NearestFilter } from 'three';
import { MAPAS } from '../src/maps';
import { makePlayer, makeZombie, makePiece, makeRadio } from '../src/render/models';
import { cartoonRamp } from '../src/render/cartoon';

describe('dirección cartoon', () => {
  it('comparte cuatro bandas nítidas sin cargar texturas ajenas', () => {
    expect(cartoonRamp.image.width).toBe(4);
    expect(cartoonRamp.minFilter).toBe(NearestFilter);
    expect(cartoonRamp.magFilter).toBe(NearestFilter);
    expect(cartoonRamp.generateMipmaps).toBe(false);
  });
  it('aplica cel shading al equipo y escenas sin duplicar lotes de mallas', () => {
    const models = [
      makePlayer(0).getObjectByName('operador-equipado'),
      makePiece('barricada').children[0],
      makeRadio().group.getObjectByName('consola-y-caseta'),
    ] as Mesh[];
    for (const mesh of models) {
      expect(mesh.material).toBeInstanceOf(MeshToonMaterial);
      expect((mesh.material as MeshToonMaterial).gradientMap).toBe(cartoonRamp);
    }
    const a=makeZombie('corredor', 1), b=makeZombie('corredor', 2);
    expect(a.mats[0]).not.toBe(b.mats[0]);
    expect(a.mats[0].gradientMap).toBe(b.mats[0].gradientMap);
    expect(a.head.scale.x).toBeGreaterThan(1.05);
  });
  it('retiene una paleta distinta para cada mapa', () => {
    expect(MAPAS.length).toBe(4);
    expect(new Set(MAPAS.map(m=>m.tema.cielo)).size).toBe(4);
    expect(new Set(MAPAS.map(m=>m.tema.suelo)).size).toBe(4);
  });
});
