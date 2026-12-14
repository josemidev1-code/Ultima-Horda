import { describe, expect, it } from 'vitest';
import { pasoSintonia, sintoniaInicial, SINTONIA, type Emisor, type Receptor } from '../src/sim/desintonizador';
const z:Emisor={id:1,x:.5,y:.5,danoRecibido:0},t:Receptor={id:2,x:3.5,y:.5,operativa:true};
const libre=()=>false;
function lab(){
  let s=sintoniaInicial();
  return {get s(){return s;}, tick(n:number,zs=[z],ts=[t],muro:(x:number,y:number)=>boolean=libre){
    const r=pasoSintonia(s,n,zs,ts,muro);s=r.estado;return r.eventos;
  }};
}
describe('Desintonizador · laboratorio',()=>{
  it('prefiere la operativa visible más próxima, luego la identidad menor',()=>{
    const l=lab(),ts=[{...t,id:15,x:.5,y:2.5},{...t,id:10,x:2.5},{...t,id:3,x:1,operativa:false},t];
    expect(l.tick(0,[z],ts)[0].receptor).toBe(10);
    expect(lab().tick(0,[z],[{...t,x:7}])).toEqual([]);
  });
  it('no atraviesa muro ni grieta diagonal y no bloquea la casilla de la propia torreta',()=>{
    expect(lab().tick(0,[z],[t],x=>x===1)).toEqual([]);
    expect(lab().tick(0,[z],[{...t,y:3.5}],(x,y)=>x===0&&y===1)).toEqual([]);
    expect(lab().tick(0,[z],[t],x=>x===3)[0].tipo).toBe('aviso');
  });
  it.each(['dano','muro','lejos','inactiva','destruida','reemplazada','salto'])('interrumpe exposición por %s incluso justo antes del apagón',motivo=>{
    const l=lab();for(let i=0;i<90;i++) l.tick(i);
    const n=motivo==='salto'?91:90;
    const ts=motivo==='destruida'?[]:[{...t,id:motivo==='reemplazada'?22:t.id,operativa:motivo!=='inactiva'}];
    expect(l.tick(n,[{...z,x:motivo==='lejos'?-6:z.x,danoRecibido:motivo==='dano'?1:0}],ts,x=>motivo==='muro'&&x===2)[0].tipo).toBe('corte');
    expect(l.s.hasta.size).toBe(0);
    expect(l.tick(n+SINTONIA.reposo-1)).toEqual([]);expect(l.tick(n+SINTONIA.reposo)[0].tipo).toBe('aviso');
  });
  it('dos enemigos no suman tiempos; la torreta revive sola sin crear ni destruir piezas',()=>{
    const l=lab(),zs=[{...z,id:9},z],ts=[Object.freeze({...t})];
    expect(l.tick(0,zs,ts).map(e=>e.emisor)).toEqual([1,9]);
    for(let i=1;i<90;i++) expect(l.tick(i,zs,ts)).toEqual([]);
    expect(l.tick(90,zs,ts).map(e=>[e.tipo,e.emisor])).toEqual([['apagon',1],['corte',9]]);
    expect(l.tick(90,zs,ts)).toEqual([]);expect(l.s.hasta.get(2)).toBe(210);
    l.tick(209,zs,ts);expect(l.s.hasta.has(2)).toBe(true);
    l.tick(210,zs,ts);expect(l.s.hasta.has(2)).toBe(false);expect(ts[0].operativa).toBe(true);
  });
  it('un emisor muerto pierde el aviso; no hereda un apagón la torreta de reemplazo',()=>{
    const l=lab();l.tick(0);l.tick(1,[]);expect(l.s.canales.size).toBe(0);
    for(let i=2;i<=92;i++) l.tick(i);
    expect(l.s.hasta.has(2)).toBe(true);l.tick(93,[],[{...t,id:99}]);expect(l.s.hasta.size).toBe(0);
  });
});
