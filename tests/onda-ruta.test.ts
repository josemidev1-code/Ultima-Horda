import {describe, expect, it} from 'vitest';
import {homes,cases,local,distance} from '../src/vallepino';
import {routeToBox} from '../src/ui/onda/ruta';

describe('Onda Brava · sigue el disco hasta entrar en casa',()=>{
  it.each(homes)('la distancia desciende sin saltos al cruzar el umbral de $name',h=>{
    let last=Infinity;
    for(let i=0;i<101;i++){
      const p=local(h,h.yaw,0,h.d/2+7-i*.1);
      const q=routeToBox(p,h.id);
      expect(q.meters).toBe(Math.ceil(distance(p,cases[h.id])));
      expect(q.meters).toBeLessThanOrEqual(last);
      if(i>=70)expect(q.at).toBe(cases[h.id]);
      if(i===32)expect(q.enter).toBe(true);
      last=q.meters;
    }
  });
  it('guía hacia la puerta a quien llega por el lateral',()=>{
    for(const h of homes){
      const p=local(h,h.yaw,3.3,h.d/2+1.6);
      const q=routeToBox(p,h.id);
      expect(q.enter).toBe(true);
      expect(q.at).toEqual(local(h,h.yaw,0,h.d/2));
    }
  });
});
