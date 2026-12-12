import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {ReboteDirector,configRebote} from '../src/dev/reboteDirector';
function crear(){
 const g=new Game(configRebote(),42);g.addPlayer('aa',0);g.addPlayer('bb',1);return new ReboteDirector(g,'norte');
}
const muro={t:'construir',kind:'barricada',cx:9,cy:8,slot:1} as const;
it('autoriza por identidad y slot, cualquiera compra y los dos deben estar listos',()=>{
 const d=crear();expect(d.orden('aa',muro).ok).toBe(false);expect(d.orden('bb',muro).ok).toBe(true);
 expect(d.comprarBobina('ausente')).toBe(false);expect(d.comprarBobina('bb')).toBe(true);expect(d.comprarBobina('aa')).toBe(false);
 d.orden('bb',{t:'listo',slot:1});d.paso({});expect(d.resultado).toBe('preparacion');
 d.orden('aa',{t:'listo',slot:0});d.paso({});expect(d.resultado).toBe('aproximacion');
});
it('la foto y el juego del mismo tick reanudan la partida con dos jugadores sin alias',()=>{
 const d=crear();d.orden('bb',muro);d.comprarBobina('aa');d.orden('aa',{t:'listo',slot:0});d.orden('bb',{t:'listo',slot:1});
 for(let i=0;i<99;i++)d.paso({});
 const f=d.foto(),g=new Game(configRebote(),42);g.setState(structuredClone(d.game.state));
 expect(()=>ReboteDirector.restaurar(g,{...f,tick:f.tick+1})).toThrow();
 const d2=ReboteDirector.restaurar(g,f);f.bobina!.x=999;expect(d2.bobina?.x).toBe(11);
 for(let i=0;i<60;i++){d.paso({});d2.paso({});}
 expect(d2.foto()).toEqual(d.foto());expect(d2.game.state).toEqual(d.game.state);expect(d.resultado).toBe('interceptado');
});
it('una orden no se puede atribuir a otro jugador ni continuar desde una fase inventada',()=>{
 const d=crear(),f=d.foto();expect(()=>ReboteDirector.restaurar(d.game,{...f,resultado:'escapado'})).toThrow();
 expect(d.orden('bb',{t:'listo',slot:0}).ok).toBe(false);expect(d.game.state.ready).toEqual([]);
});
