import {expect,it} from 'vitest';
import {Mesh} from 'three';
import {makeWeapon} from '../src/render/models';
import {reservaDeCinta} from '../src/render/reservaDeCinta';

it('el distintivo FPS pasa de tres bandas a ! y × según las cargas confirmadas, y vuelve al reponer',()=>{
  const modelo=makeWeapon('bazuca'),otra=makeWeapon('bazuca'),cara=modelo.getObjectByName('distintivo-bazuca') as Mesh;
  const actualizar=reservaDeCinta(modelo),normal=cara.geometry,n=modelo.children.length;
  actualizar(4);actualizar(2);expect(cara.geometry).toBe(normal);
  actualizar(1);const ultima=cara.geometry;expect(ultima).not.toBe(normal);
  actualizar(0);const vacia=cara.geometry;expect(vacia).not.toBe(ultima);
  actualizar(0);expect(cara.geometry).toBe(vacia);
  actualizar(1);expect(cara.geometry).toBe(ultima);
  expect((otra.getObjectByName('distintivo-bazuca') as Mesh).geometry).toBe(normal);
  actualizar(7);expect(cara.geometry).toBe(normal);expect(modelo.children).toHaveLength(n);
});
