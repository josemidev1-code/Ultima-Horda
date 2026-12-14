import { expect,it } from 'vitest';
import { detalleLejano } from '../src/render/skeletalActor';
import { sombrasDeHorda } from '../src/render/sombrasDeHorda';
it('conserva el detalle cercano y no oscila en la banda de transición',()=>{
  expect(detalleLejano(7**2,true)).toBe(false);expect(detalleLejano(9**2,true)).toBe(true);
  expect(detalleLejano(9**2,false)).toBe(false);expect(detalleLejano(11**2,false)).toBe(true);
});
it('mantiene sombras prioritarias en una horda de más de cien sin usar la altura de la táctica',()=>{
  const z=Array.from({length:123},(_,id)=>({id,x:id,y:0}));
  const casters=sombrasDeHorda(z,z[0],z[122],()=>false)!;
  expect(casters.size).toBe(4);expect(casters.has(0)).toBe(true);expect(casters.has(122)).toBe(true);
});
