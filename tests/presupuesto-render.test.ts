import {describe,it,expect} from 'vitest';
import {MuestraRender,teclaPanel,presupuesto} from '../src/render/metricas';
import {marcasRuta} from '../src/render/marcasRuta';
import * as T from 'three';
describe('métricas observadas y atajo F3',()=>{
  it('estima FPS por tiempo real; no convierte NaN, las pestañas pausadas ni un solo frame en 60 FPS',()=>{
    const m=new MuestraRender();expect(m.frame(10)).toBe(null);
    let fps:null|number=null;for(let i=1;i<=61;i++)fps=m.frame(10+i*1000/60);
    expect(fps).toBeCloseTo(60,.5);expect(m.frame(8010)).toBe(null);
  });
  it('muestra el límite inclusivo y consume solo F3 sin modificadores ni campos editables',()=>{
    expect(presupuesto(200,300000)).toBe(true);expect(presupuesto(201,200)).toBe(false);expect(presupuesto(1,300001)).toBe(false);
    const plain={code:'F3',repeat:false,ctrlKey:false,metaKey:false,shiftKey:false,altKey:false,defaultPrevented:false};
    expect(teclaPanel(plain,false)).toBe(true);expect(teclaPanel(plain,true)).toBe(false);expect(teclaPanel({...plain,ctrlKey:true},false)).toBe(false);
    expect(teclaPanel({...plain,code:'KeyF'},false)).toBe(false);
  });
  it('admite rutas largas en dos lotes, preservando la ubicación de cada ruptura',()=>{
    const segs=Array.from({length:100},(_,i)=>({x:i,y:2,breaks:i%3===0}));
    const m=marcasRuta([segs]);expect(m.children).toHaveLength(2);
    const [plain,broken]=m.children as T.InstancedMesh[];
    expect(plain.count+broken.count).toBe(100);expect(broken.count).toBe(34);
    const offset=new T.Matrix4(); broken.getMatrixAt(1,offset);
    expect(new T.Vector3().setFromMatrixPosition(offset).toArray()).toEqual([3.5,expect.closeTo(1.15),2.5]);
  });
});
