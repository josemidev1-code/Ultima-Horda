import {expect,it} from 'vitest';
import { ParticulasImpacto } from '../src/render/particulasImpacto';
it('conserva ráfagas simultáneas en una malla y limpia al reiniciar o expirar',()=>{
  const p=new ParticulasImpacto(64);
  p.emitir(1,2,3,0xf2ba78,16,1);
  p.emitir(5,1,7,0x446982,12,.5);
  p.avanzar(1/60);
  expect(p.mesh.count).toBe(28);expect(p.mesh.visible).toBe(true);
  p.emitir(0,0,0,0xffffff,120,1);p.avanzar(.01);expect(p.mesh.count).toBe(64);
  p.avanzar(.61);expect(p.mesh.visible).toBe(false);expect(p.mesh.count).toBe(0);
  p.emitir(0,2,0,0xffffff,1,1);p.limpiar();expect(p.mesh.count).toBe(0);
});
