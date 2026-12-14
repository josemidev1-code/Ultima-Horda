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
it('muelle: solo la carga alta gira hacia su eje largo sin alterar su Box3',()=>{
  const base=MAPAS.find(m=>m.id==='muelle')!;
  const rect={x:4,y:3,ancho:2,alto:9},map={...base,obstaculos:[rect]};
  const mesh=obstaculoVisual(map,0),antes=mesh.clone();
  antes.rotation.set(0,0,0);antes.scale.set(rect.ancho,1,rect.alto);antes.position.set(5,0,7.5);
  const a=new Box3().setFromObject(antes,true),b=new Box3().setFromObject(mesh,true);
  expect(mesh.rotation.y).toBeCloseTo(Math.PI/2);
  expect(a.min.distanceTo(b.min)).toBeLessThan(1e-8);expect(a.max.distanceTo(b.max)).toBeLessThan(1e-8);
  expect(obstaculoVisual({...map,obstaculos:[{...rect,ancho:9,alto:2}]},0).rotation.y).toBe(0);
  expect(obstaculoVisual({...map,id:'hospital'},0).rotation.y).toBe(0);
});
