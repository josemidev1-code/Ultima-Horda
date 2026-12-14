import { expect, test } from 'vitest';
import { CONFIG } from '../src/config';
import { MAPAS } from '../src/maps';
import { obstaculoVisual } from '../src/render/obstaculos';

test.each([0,3])('equipo %i: respeta patín, altura y caché del Patio clásico',i=>{
  const anterior=obstaculoVisual(CONFIG.mapa,i).geometry;
  const g=obstaculoVisual(MAPAS[0],i).geometry;
  expect(g).not.toBe(anterior);
  expect(obstaculoVisual(MAPAS[0],i).geometry).toBe(g);
  anterior.computeBoundingBox(); g.computeBoundingBox();
  for(const extremo of ['min','max'] as const) {
    for(const eje of ['x','z'] as const)
      expect(g.boundingBox![extremo][eje]).toBeCloseTo(anterior.boundingBox![extremo][eje],5);
  }
  expect(g.boundingBox!.max.y).toBeLessThanOrEqual(anterior.boundingBox!.max.y+.00001);
  expect(g.getAttribute('position').count/3).toBeLessThan(1100);
});
