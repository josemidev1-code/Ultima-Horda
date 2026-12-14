import {expect,it} from 'vitest';
import {sombrasDeHorda} from '../src/render/sombrasDeHorda';
const a=Array.from({length:64},(_,i)=>({id:i,x:i,y:0}));
it('preserva todas las sombras normales y las de ambos focos si hay horda',()=>{
  expect(sombrasDeHorda(a.slice(0,32),a[0],a[63],()=>false)).toBeNull();
  expect(sombrasDeHorda(a.slice(0,33),a[0],a[63],()=>false)?.size).toBe(31);
  const ids=sombrasDeHorda(a,a[0],a[63],()=>false)!;
  expect(ids.size).toBe(24);expect(ids.has(0)).toBe(true);expect(ids.has(63)).toBe(true);expect(ids.has(32)).toBe(false);
});
