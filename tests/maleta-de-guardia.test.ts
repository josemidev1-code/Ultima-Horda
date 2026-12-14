import { expect,it } from 'vitest';
import { Box3,Mesh } from 'three';
import { maletaDeGuardia } from '../src/render/maletaDeGuardia';
import { makeWeapon } from '../src/render/models';
it('conserva morro y dos lotes del accesorio FPS; táctica no usa la carcasa local',()=>{
  const a=maletaDeGuardia(),b=maletaDeGuardia(),t=makeWeapon('escopeta');
  expect(a.children).toHaveLength(2); expect(t.children).toHaveLength(2);
  expect(t.getObjectByName('fps-maleta-ii-marcas')).toBeUndefined();
  for(const c of a.children){expect(c.castShadow).toBe(false);expect((b.getObjectByName(c.name) as Mesh).geometry).toBe((c as Mesh).geometry);}
  expect(new Box3().setFromObject(a).min.z).toBeCloseTo(new Box3().setFromObject(t).min.z,3);
  const aabb=new Box3().setFromObject(a);expect(aabb.min.x).toBeLessThan(-.115);
});
