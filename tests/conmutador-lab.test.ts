import {expect,it} from 'vitest';
import {admiteCaida,avanzar,cerrarCaida,crearConmutador,LECTURA,SALIDAS,type Salida} from '../herramientas/laboratorio-conmutador/ensayo';

function jugar(cierre:Salida|null,tiro:'nada'|'acierto'|'fallo'='nada'){
 const e=crearConmutador();if(cierre){expect(cerrarCaida(e,cierre)).toBe(true);expect(cerrarCaida(e,cierre==='este'?'sur':'este')).toBe(false);}
 const ids=new Set<number>();let alto=0;
 for(let i=0;i<900&&e.llegada===null;i++){
   avanzar(e,e.tick===100&&tiro!=='nada'?{mx:0,my:0,aim:tiro==='acierto'?0:Math.PI,shoot:true}:undefined);
   for(const z of e.game.state.zombies)ids.add(z.id);
   alto=Math.max(alto,e.game.state.zombies.length);
 }
 expect(ids.size).toBe(2);expect(alto).toBe(2);return e;
}
it('una sola compra dirige al mismo pasajero al carril pegajoso y compra tiempo real',()=>{
 const sin=jugar(null),este=jugar('este'),sur=jugar('sur');
 expect([sin.salida,este.salida,sur.salida]).toEqual(['este','sur','este']);
 expect([sin.finArco,este.finArco,sur.finArco]).toEqual(['aterrizado','aterrizado','aterrizado']);
 expect([sin.llegada,este.llegada,sur.llegada]).toEqual([268,385,268]);
 expect([sin.game.state.scrap,este.game.state.scrap,sur.game.state.scrap]).toEqual([15,0,0]);
 expect(este.pasajero).toBe(sin.pasajero);expect(cerrarCaida(este,'sur')).toBe(false);
});
it('el impacto real corta el aviso; disparar al vacío no evita el transporte',()=>{
 const acierto=jugar(null,'acierto'),fallo=jugar(null,'fallo');
 expect(acierto.finArco).toBe('cancelado');expect(fallo.finArco).toBe('aterrizado');
 expect(acierto.game.state.scrap).toBe(15);expect([acierto.llegada,fallo.llegada]).toEqual([227,268]);
});
it('el selector excluye radio, muros y suelo no construible; si ambas salidas son ilegales no aparece un tercer blanco',()=>{
 const e=crearConmutador(),g=e.game;
 expect(admiteCaida(g.map,14,10)).toBe(false);expect(admiteCaida(g.map,0,0)).toBe(false);
 expect(admiteCaida(g.map,1,10)).toBe(false);expect(admiteCaida(g.map,-1,8)).toBe(false);
 for(const p of Object.values(SALIDAS))g.map.buildable[g.map.idx(p.x,p.y)]=0;
 for(let i=0;i<LECTURA;i++)avanzar(e);
 expect(e.finArco).toBe('sinSalida');expect(e.game.state.ensayoRebote).toBeUndefined();expect(g.state.zombies).toHaveLength(2);
});
