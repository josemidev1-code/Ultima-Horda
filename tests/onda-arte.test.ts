import {describe,expect,it} from 'vitest';
import {Art} from '../src/render/onda/taller';
import {operator,offBeat} from '../src/render/onda/reparto';

describe('Onda Brava · modelos',()=>{
  it('solo reúne vértices contiguos cuando coinciden color, normal y hueso',()=>{
    const a=new Art(true);
    a.tile(0,0,0,2,2,'#ff1111');
    a.bone=1;
    a.tile(0,0,0,2,2,'#ff1111');
    a.tile(0,0,0,2,2,'#1122ff');
    a.tri([-1,0,-1],[1,0,1],[-1,0,1],'#1122ff',[0,-1,0]);
    const g=a.geometry();
    expect(g.index?.count).toBe(21);
    expect(a.length).toBe(7);
    expect(g.attributes.position.count).toBe(15);
    const raw=g.toNonIndexed();
    const ink=raw.getAttribute('ink'),skin=raw.getAttribute('skinIndex'),normal=raw.getAttribute('normal');
    expect([skin.getX(0),skin.getX(6),skin.getX(12)]).toEqual([0,1,1]);
    expect([ink.getX(0),ink.getZ(12)]).toEqual([1,1]);
    expect([normal.getY(0),normal.getY(18)]).toEqual([1,-1]);
    raw.dispose();g.dispose();
  });
  it('mantiene la escala y el esqueleto y abarata todos los personajes lejanos',()=>{
    function check(make:(far:boolean)=>ReturnType<typeof operator>,bones:number){
      const large=make(false),small=make(true);
      expect(small.index!.count).toBeLessThan(large.index!.count*.8);
      for(const g of [large,small]){
        const count=g.attributes.position.count;
        expect(g.index!.count%3).toBe(0);
        expect(g.index!.array.every(v=>Number.isInteger(v)&&v>=0&&v<count)).toBe(true);
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
        expect(g.attributes.skinIndex.array.every(v=>v>=0&&v<bones)).toBe(true);
        expect(g.attributes.skinWeight.array.every((v,i)=>v===(i%4?0:255))).toBe(true);
        expect(count).toBeLessThan(g.index!.count);
        g.computeBoundingBox();
      }
      const a=large.boundingBox!,b=small.boundingBox!;
      expect(Math.abs(a.min.y-b.min.y)).toBeLessThan(.08);
      expect(Math.abs(a.max.y-b.max.y)).toBeLessThan(.08);
      small.dispose();large.dispose();
    }
    for(let i=0;i<8;i++)check(far=>operator(i,i%4,far),13);
    for(let i=0;i<4;i++)check(far=>offBeat(i,far),10);
  });
});
