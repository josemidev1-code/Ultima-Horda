import {it,expect} from 'vitest';
import {Turno,AVISO,PRECIO} from '../herramientas/laboratorio-agujas/turno';
function jugar(modo:'esperar'|'cortar'|'baliza'){
 const t=new Turno(); if(modo==='baliza'){expect(t.montar()).toBe(true);expect(t.montar()).toBe(false);}
 for(let i=0;i<6000&&t.fase!=='fin';i++){
  if(modo==='cortar'&&t.fase==='aviso'&&t.reloj===AVISO-60){expect(t.cortar()).toBe(true);expect(t.cortar()).toBe(false);}
  t.paso();
  for(const z of t.game.state.zombies)expect(t.game.map.staticBlocked(Math.floor(z.x),Math.floor(z.y))).toBe(false);
 }
 expect(t.fase).toBe('fin');expect(t.montar()).toBe(false);return t;
}
it('una fijación o dos cortes tienen el mismo resultado sin regalar enemigos',()=>{
 const a=jugar('esperar'), b=jugar('baliza'), c=jugar('cortar');
 console.log('Primer contacto en ticks: directa',a.llegadas,'rodeo',b.llegadas);
 expect(a.salvados).toBe(0);expect(b.salvados).toBe(2); expect(c.llegadas).toEqual(b.llegadas);
 expect(c.saldo).toBe(PRECIO);expect(b.saldo).toBe(0);
});
it('rechaza corte temprano, compra tardía y uso durante recarga; reinicio limpio',()=>{
 const t=new Turno();expect(t.cortar()).toBe(false);
 while(t.fase==='aviso')t.paso();expect(t.montar()).toBe(false);
 while(t.fase==='marcha')t.paso();expect(t.fase).toBe('recarga');expect(t.cortar()).toBe(false);
 expect(new Turno().saldo).toBe(PRECIO);
});
