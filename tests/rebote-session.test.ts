import {expect,it} from 'vitest';
import {ReboteSession,COSTE_BOBINA} from '../src/dev/reboteSession';
import {CONFIG} from '../src/config';
const quieto={mx:0,my:0,aim:0,shoot:false};
const paso=(s:ReboteSession,n=1)=>{for(let i=0;i<n;i++)s.tick(1/60,quieto);};
const muro=(s:ReboteSession,y:number)=>s.send({t:'construir',slot:0,kind:'barricada',cx:9,cy:y});
const listo=(s:ReboteSession)=>s.send({t:'listo',slot:0});
it.each(['norte','sur'] as const)('compra, inicia por listo y recupera el pasajero con una sola bobina en %s',c=>{
 const s=new ReboteSession(c),y=c==='norte'?8:12;muro(s,y);
 expect(s.game.pieceAt(9,y)?.builderId).toBe('local');expect(s.comprarBobina()).toBe(true);expect(s.comprarBobina()).toBe(false);
 expect(s.game.state.scrap).toBe(CONFIG.economia.chatarraInicial-CONFIG.piezas.barricada.coste-COSTE_BOBINA);
 paso(s,10);expect(s.game.state.zombies).toHaveLength(0);listo(s);paso(s);
 expect(s.game.state.zombies).toHaveLength(2); expect(s.resultado).toBe('aproximacion');
 const fases=new Set<string>();for(let i=0;i<220;i++){paso(s);fases.add(s.resultado);}
 expect(fases).toEqual(new Set(['aproximacion','aviso','vuelo','retorno','interceptado']));
 expect(s.terminado).toBe(true);s.dispose();
});
it('faltar o escoger mal separa sin ocasión de fuga',()=>{
 for(const y of [0,8,12]){
  const s=new ReboteSession();if(y)muro(s,y);s.comprarBobina('sur');listo(s);paso(s,230);
  expect(s.resultado).toBe(y===8?'escapado':'sinOcasion');
 }
});
it('impactar realmente al lanzador en aviso interrumpe; disparar al vacío no',()=>{
 for(const acertar of [false,true]){
  const s=new ReboteSession();muro(s,8);listo(s);paso(s,21);expect(s.resultado).toBe('aviso');
  const p=s.game.state.players[0],l=s.game.state.zombies[0];
  const aim=Math.atan2(l.y-p.y,l.x-p.x)+(acertar?0:Math.PI);
  const ev=s.tick(1/60,{...quieto,aim,shoot:true});expect(ev.some(v=>v.t==='disparo')).toBe(true);
  paso(s,150);expect(s.resultado).toBe(acertar?'interrumpido':'escapado');
 }
});
