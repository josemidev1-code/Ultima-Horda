import {expect,it} from 'vitest';
import {buildConfig,PATIO_CORRIMIENTO} from '../src/maps';
import {CONFIG} from '../src/config';
import {Game} from '../src/sim/game';
import {waveBrief} from '../src/sim/waves';
import {crearCheckpoint,restaurarCheckpoint} from '../src/sim/checkpoint';

const cfg=buildConfig('emisora',2);
const pasos=(g:Game,n:number)=>{for(let i=0;i<n;i++)g.step(1/60,{})};
function encuentro(){
 const g=new Game(cfg);g.state.phase='oleada';g.addPlayer('uno',0);
 expect(g.apply({t:'construir',kind:'barricada',slot:0,cx:9,cy:8+PATIO_CORRIMIENTO}).ok).toBe(true);
 const l=g.spawnZombie('lanzador',8.01,8.01+PATIO_CORRIMIENTO),p=g.spawnZombie('corredor',8.5,8.5+PATIO_CORRIMIENTO);return {g,l,p};
}
it('una sustitución, nunca un enemigo adicional, solo cada cuarta oleada de Patio en solo y cooperativo',()=>{
 for(const id of ['emisora','hospital','muelle','gasolinera'])for(const n of [1,2,3])for(const players of [1,2]){
  const c=buildConfig(id,n);
  for(let i=0;i<30;i++){
   const anterior=waveBrief({...c,patio:false},i,players),nuevo=waveBrief(c,i,players);
   if(id!=='emisora'||(i+1)%4!==0){expect(nuevo).toEqual(anterior);continue}
   expect(nuevo.total).toBe(anterior.total);
   expect(nuevo.groups.find(g=>g.tipo==='lanzador')?.cantidad).toBe(1);
   expect(nuevo.groups.find(g=>g.tipo==='comun')?.cantidad).toBe(anterior.groups.find(g=>g.tipo==='comun')!.cantidad-1);
  }
 }
 expect(CONFIG.patio).toBe(false);
});
it('la IA inicia y aterriza al pasajero existente, con replay determinista a mitad del vuelo',()=>{
 const {g,l,p}=encuentro();pasos(g,82);
 expect(l.lanzamientoUsado).toBe(true);expect(g.state.ensayoRebote?.arco).toMatchObject({fase:'vuelo',pasajero:p.id});
 const copia=restaurarCheckpoint(crearCheckpoint(g),cfg);pasos(g,26);pasos(copia,26);
 expect(g.state).toEqual(copia.state);expect(p.x).toBe(10.5);expect(g.state.zombies).toHaveLength(2);
 pasos(g,1);expect(g.state.ensayoRebote).toBeUndefined();
});
it('un impacto durante el aviso lo cancela, y una huella ocupada impide siquiera avisar',()=>{
 const {g,l,p}=encuentro();pasos(g,2);l.hp--;pasos(g,1);expect(g.state.ensayoRebote?.arco.fase).toBe('cancelado');
 expect(p.x).toBe(8.5);const z=encuentro();z.g.spawnZombie('comun',10.5,8.5+PATIO_CORRIMIENTO);pasos(z.g,1);
 expect(z.l.lanzamientoUsado).toBeUndefined();
});
it('la Baliza exige Patio y saldo; un pulso autoritativo cambia la marcha real de comunes, no la del bruto',()=>{
 const game=(activar:boolean)=>{
  const g=new Game(cfg);g.addPlayer('uno',0);g.state.phase='oleada';
  if(activar)expect(g.apply({t:'construir',slot:0,kind:'baliza',cx:6,cy:8+PATIO_CORRIMIENTO}).ok).toBe(true);
  g.spawnZombie('comun',6.5,10.5+PATIO_CORRIMIENTO);g.spawnZombie('bruto',3.5,12.5+PATIO_CORRIMIENTO);return g;
 };
 const g=game(true),base=game(false);expect(g.state.scrap).toBe(base.state.scrap-30);
 pasos(g,35);pasos(base,35);
 expect(g.state.zombies[0].y).toBeLessThan(base.state.zombies[0].y-.5);
 expect(g.state.zombies[1]).toEqual(base.state.zombies[1]);const f=crearCheckpoint(g);
 const c=restaurarCheckpoint(f,cfg);pasos(g,55);pasos(c,55);
 expect(g.state).toEqual(c.state);expect(g.pieceAt(6,8+PATIO_CORRIMIENTO)?.sos?.fase).toBe('agotada');
 const h=new Game(buildConfig('hospital',2));
 expect(h.canBuild('baliza',4,4)).toBe('bloqueada');expect(h.state.scrap).toBe(buildConfig('hospital',2).economia.chatarraInicial);
 g.state.scrap=0;expect(g.canBuild('baliza',5,9)).toBe('chatarra');
});
it('oleada 4 real: un Lanzador del generador avisa y salva una barricada sin introducir ni recolocar a ningún zombi',()=>{
 // Salto de capítulo únicamente. Cola, apariciones, marcha, elección y colocación son normales.
 const g=new Game(cfg,6);g.addPlayer('p',0);g.state.wave=3;
 for(let y=7;y<=14;y++)expect(g.apply({t:'construir',kind:'barricada',cx:20,cy:y+PATIO_CORRIMIENTO,slot:0}).ok).toBe(true);
 g.apply({t:'listo',slot:0});
 let aviso=false,vuelo=false,aterrizado=false;
 for(let i=0;i<60*15;i++){
   g.step(1/60,{});
   const a=g.state.ensayoRebote?.arco;
   if(a?.fase==='aviso')aviso=true;
   if(a?.fase==='vuelo')vuelo=true;
   if(a?.fase==='aterrizado'){
     expect(a.destino).toEqual({x:19.5,y:7.5+PATIO_CORRIMIENTO});
     expect(g.state.zombies.find(z=>z.id===a.pasajero)?.x).toBe(a.destino.x);
     aterrizado=true;break;
   }
 }
 expect([aviso,vuelo,aterrizado]).toEqual([true,true,true]);
});
it('el relevo de otros mapas no admite una Baliza ni un Lanzador que sus reglas no producen',()=>{
 const c=buildConfig('hospital',2),g=new Game(c),f=crearCheckpoint(g);
 f.state.spawnQueue.push('lanzador');expect(()=>restaurarCheckpoint(f,c)).toThrow();
 f.state.spawnQueue=[];f.state.pieces[g.map.idx(5,5)]={kind:'baliza',hp:1,owner:0};
 expect(()=>restaurarCheckpoint(f,c)).toThrow();
});
