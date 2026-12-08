import {expect, it} from 'vitest';
import {Box3} from 'three';
import {MAPAS} from '../src/maps';
import {obstaculoVisual} from '../src/render/obstaculos';
for (const map of MAPAS) it(map.id + ': variedad dentro de las casillas bloqueadas',()=>{
  const keys=new Set<string>();
  map.obstaculos.forEach((rect,i)=>{
    const mesh=obstaculoVisual(map,i);
    keys.add(mesh.name.split(':')[1]);
    expect(mesh.children.length).toBe(0);
    const b=new Box3().setFromObject(mesh);
    expect(b.min.x).toBeGreaterThanOrEqual(rect.x); expect(b.max.x).toBeLessThanOrEqual(rect.x+rect.ancho);
    expect(b.min.z).toBeGreaterThanOrEqual(rect.y); expect(b.max.z).toBeLessThanOrEqual(rect.y+rect.alto);
    expect(b.min.y).toBeGreaterThanOrEqual(-.001); expect(b.max.y).toBeLessThan(1.7);
  });
  expect(keys.size).toBeGreaterThanOrEqual(2);
});
