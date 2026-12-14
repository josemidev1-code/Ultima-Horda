import { describe, expect, it } from 'vitest';
import { completarGrua, accesoUrgencias } from '../src/render/hitosDeMapa';

describe('hitos legibles detrás del límite norte',()=>{
  for(const [name,add] of [['grúa',completarGrua],['urgencias',accesoUrgencias]] as const){
    it(name+' usa las dos tintas existentes y no invade la zona jugable',()=>{
      let cajas=0,vigas=0,acentos=0,maxZ=-Infinity,minY=Infinity,top=-Infinity;
      add(16,-6,(_x,y,z,w,h,d,_c,lum)=>{
        expect(Math.min(w,h,d)).toBeGreaterThan(0);
        cajas++; if(lum)acentos++;
        maxZ=Math.max(maxZ,z+d/2);minY=Math.min(minY,y-h/2);top=Math.max(top,y+h/2);
      },(_x,y,z,_x2,y2,z2,g)=>{
        vigas++;maxZ=Math.max(maxZ,z+g/2,z2+g/2);
        minY=Math.min(minY,y-g/2,y2-g/2);top=Math.max(top,y+g/2,y2+g/2);
      });
      expect(acentos).toBeGreaterThan(0);expect(vigas).toBeGreaterThan(5);
      expect(cajas+vigas).toBeLessThanOrEqual(32);expect(maxZ).toBeLessThan(-2);
      expect(minY).toBeGreaterThanOrEqual(-.001);
      expect(top).toBeGreaterThan(name==='grúa'?9:3);
    });
  }
});
