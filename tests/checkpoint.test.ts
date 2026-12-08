import { expect, it } from 'vitest';
import { buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { crearCheckpoint, restaurarCheckpoint } from '../src/sim/checkpoint';
import { packState } from '../src/net/protocol';
const DT = 1/60;
const inputs = (i: number) => ({
  a: { mx: Math.cos(i*.03), my: Math.sin(i*.03), aim: i*.02, shoot: i%5===0, weapon:'escopeta' as const },
  b: { mx:0,my:0,aim:0,shoot:i%10===0,weapon:'pistola' as const },
});
function defend() {
  const g = new Game(buildConfig('gasolinera',2), 145);
  g.addPlayer('a',0); g.addPlayer('b',1);
  g.apply({t:'construir',slot:0,kind:'pinchos',cx:14,cy:13});
  g.apply({t:'listo',slot:0}); g.apply({t:'listo',slot:1});
  for(let i=0;i<190;i++) g.step(DT,inputs(i));
  const rocket = {a:{mx:0,my:0,aim:Math.PI/2,shoot:true,weapon:'bazuca' as const}};
  // Armar la bazuca y esperar a que su cadencia deje salir el proyectil de verdad.
  for(let i=0;i<120 && !g.state.rockets.length;i++) g.step(DT,rocket);
  return g;
}
it('una autoridad nueva recorre los mismos pasos después de transporte JSON en plena oleada',()=>{
  const g=defend();
  expect(g.state.spawnQueue.length).toBeGreaterThan(0);
  expect(g.state.zombies.length).toBeGreaterThan(0);
  expect(g.state.rockets.length).toBeGreaterThan(0);
  expect(g.state.players[0].cooldown).toBeGreaterThan(0);
  const c=crearCheckpoint(g);
  const h=restaurarCheckpoint(JSON.parse(JSON.stringify(c)),g.cfg);
  expect(h.state).toEqual({...g.state,events:[]});
  for(let i=0;i<3600;i++) {
    g.step(DT,inputs(i)); h.step(DT,inputs(i));
    if(i%60===0) expect(h.state).toEqual(g.state);
  }
  expect(h.state).toEqual(g.state);
});
it('las mejoras, la oferta pendiente y los listos sobreviven sin compartir referencias',()=>{
  const g=defend();
  g.state.phase='preparacion';g.state.offer=['torreta','calibre','botas'];g.state.upgrades={calibre:1};g.state.ready=[1];
  const c=crearCheckpoint(g); const h=restaurarCheckpoint(c,g.cfg);
  expect(h.state.offer).toEqual(['torreta','calibre','botas']);
  h.apply({t:'mejora',slot:0,id:'torreta'});
  expect(h.state.upgrades.torreta).toBe(1); expect(g.state.upgrades.torreta).toBeUndefined();
  expect(g.state.offer).toEqual(c.state.offer);
});
it('rechaza la foto de dibujo, versión incompatible, configuración distinta y datos imposibles',()=>{
  const g=defend(),c=crearCheckpoint(g);
  expect(()=>restaurarCheckpoint(packState(g.state),g.cfg)).toThrow();
  expect(()=>restaurarCheckpoint({...c,version:99},g.cfg)).toThrow();
  expect(()=>restaurarCheckpoint(c,buildConfig('hospital',2))).toThrow();
  const cfg=structuredClone(g.cfg);cfg.armas.pistola.dano+=1;
  expect(()=>restaurarCheckpoint(c,cfg)).toThrow();
  for(const partial of [{rng:NaN},{rng:0.1},{spawnQueue:['nada']},{spawnQueue:Array(5000).fill('comun')},{players:[{slot:0}]},{pieces:{'x':{kind:'pinchos'}}}]) {
    expect(()=>restaurarCheckpoint({...c,state:{...c.state,...partial}},g.cfg)).toThrow();
  }
});
