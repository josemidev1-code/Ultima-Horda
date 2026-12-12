import {describe,it,expect} from 'vitest';
import {EstelasDeEmisora} from '../src/render/estelasDeEmisora';
const a={x:0,y:1,z:0}, b={x:10,y:1,z:0};
describe('Estelas confirmadas',()=>{
  it('pistola: un trazo que acaba en el destino real; escopeta: dos marcas en su rayo',()=>{
    const e=new EstelasDeEmisora();e.trazar('pistola',a,b,false);e.trazar('escopeta',a,b,false);
    expect(e.mesh.geometry.drawRange.count).toBe(6);
    const pos=e.mesh.geometry.getAttribute('position');
    expect(pos.getX(1)).toBe(10);expect(pos.getX(2)).toBeLessThan(pos.getX(3));expect(pos.getX(3)).toBeLessThan(pos.getX(4));
    for(let i=0;i<6;i++)expect(pos.getZ(i)).toBe(0);
  });
  it('reduce el abanico y la onda; expiración independiente y reutilización',()=>{
    const e=new EstelasDeEmisora();e.trazar('escopeta',a,b,true);e.onda(a,1,0,true);
    expect(e.mesh.geometry.drawRange.count).toBe(10);e.avanzar(.16);expect(e.mesh.geometry.drawRange.count).toBe(8);
    e.avanzar(.05);expect(e.mesh.visible).toBe(false);e.onda(a,1,0,false);expect(e.mesh.geometry.drawRange.count).toBe(16);
  });
  it('un solo lote con tope, sin crecer en ráfagas; se limpia al salir',()=>{
    const e=new EstelasDeEmisora();
    for(let i=0;i<1000;i++)e.onda(a,0,1,false);
    expect(e.mesh.geometry.drawRange.count).toBe(192);e.limpiar();expect(e.mesh.geometry.drawRange.count).toBe(0);
  });
});
