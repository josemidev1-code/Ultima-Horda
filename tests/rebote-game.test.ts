import { it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { CONFIG } from '../src/config';
import { poseRebote } from '../src/sim/rebote';
const cfg={...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}};
function escenario(bobina=false) {
  const g=new Game(cfg,42);g.state.phase='oleada';
  const l=g.spawnZombie('bruto',8.01,8.01), p=g.spawnZombie('corredor',8.5,8.5);
  g.state.pieces[g.map.idx(9,8)]={kind:'barricada',hp:10000,owner:0};
  expect(g.iniciarEnsayoRebote(l.id,1,0,bobina?{x:11,y:8}:undefined)).toBe(true);
  return {g,l,p};
}
const pasos=(g:Game,n:number)=>{for(let i=0;i<n;i++)g.step(1/60,{})};
it('Game reserva extremos, mantiene el pasajero fuera del suelo y lo libera un tick después',()=>{
  const {g,p,l}=escenario(); expect(g.canBuild('pinchos',8,8)).toBe('ocupado');expect(g.canBuild('pinchos',10,8)).toBe('ocupado');
  expect(g.iniciarEnsayoRebote(l.id,1,0)).toBe(false); p.attackCd=2;
  pasos(g,90);expect(p.attackCd).toBe(2); expect(p.x).toBe(9.5);expect(poseRebote(g.state.ensayoRebote!.arco).altura).toBeGreaterThan(1);
  pasos(g,18);expect(p.x).toBe(10.5); expect(p.attackCd).toBe(2);expect(g.state.ensayoRebote!.arco.fase).toBe('aterrizado');
  pasos(g,1);expect(p.attackCd).toBeLessThan(2);expect(g.canBuild('pinchos',10,8)).not.toBe('ocupado');
});
it('snapshot a medio vuelo y devolución por bobina se reproducen sin estado privado',()=>{
  const {g,p}=escenario(true);pasos(g,75);
  const copia=new Game(cfg,0);copia.setState(JSON.parse(JSON.stringify(g.state)));
  pasos(g,80);pasos(copia,80);expect(copia.state).toEqual(g.state);expect(g.state.ensayoRebote!.bobina?.cargada).toBe(false);
  expect(g.state.ensayoRebote!.arco.fase).toBe('cancelado');expect(p.hp).toBeGreaterThan(0);
  g.reset(42);expect(g.state.ensayoRebote).toBeUndefined();expect(g.state.zombies).toHaveLength(0);
});
it('durante la carga el daño al lanzador libera al pasajero sin gastar la bobina',()=>{
  const {g,l}=escenario(true);l.hp--;pasos(g,1);
  expect(g.state.ensayoRebote!.arco.fase).toBe('cancelado');expect(g.state.ensayoRebote!.bobina?.cargada).toBe(true);
});

it.each(['jugador','zombi'])('rechaza destino ocupado por %s antes del aviso',tipo=>{
  const g=new Game(cfg,42);g.state.phase='oleada';
  const l=g.spawnZombie('bruto',8.01,8.01);g.spawnZombie('corredor',8.5,8.5);
  g.state.pieces[g.map.idx(9,8)]={kind:'barricada',hp:10000,owner:0};
  if(tipo==='zombi')g.spawnZombie('comun',10.5,8.5);
  else {g.addPlayer('p',0);Object.assign(g.state.players[0],{x:10.5,y:8.5});}
  expect(g.iniciarEnsayoRebote(l.id,1,0)).toBe(false);
});
it('si aparece un intruso el último tick, vuelve sin aplicar pose terrestre en destino',()=>{
  const {g,p}=escenario();pasos(g,107);const antes=p.x;
  g.spawnZombie('comun',10.5,8.5);pasos(g,1);
  expect(g.state.ensayoRebote!.arco.fase).toBe('retorno');expect(p.x).toBe(antes);
  pasos(g,35);expect(g.state.ensayoRebote!.arco.fase).toBe('cancelado');expect(p.x).toBe(8.5);
});
it.each([8.5,10.5])('un jugador no puede entrar caminando al extremo %d durante el vuelo',x=>{
  const {g}=escenario();g.addPlayer('p',0);const a=g.state.players[0];Object.assign(a,{x,y:7.8});
  for(let i=0;i<100;i++) g.step(1/60,{p:{mx:0,my:1,aim:0,shoot:false}});
  expect(Math.hypot(a.x-x,a.y-8.5)).toBeGreaterThanOrEqual(cfg.jugador.radio+cfg.zombis.corredor.radio);
});
it('no inicia con el círculo del pasajero dentro de un obstáculo adyacente',()=>{
  const g=new Game({...cfg,mapa:{...cfg.mapa,obstaculos:[{x:7,y:8,ancho:1,alto:1}]}},42);
  g.state.phase='oleada';const l=g.spawnZombie('bruto',8.91,8.91);g.spawnZombie('corredor',8.08,8.4);
  g.state.pieces[g.map.idx(9,8)]={kind:'barricada',hp:10000,owner:0};
  expect(g.iniciarEnsayoRebote(l.id,1,0)).toBe(false);
});
