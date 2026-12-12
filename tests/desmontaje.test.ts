import {expect,it} from 'vitest';
import {CONFIG} from '../src/config';
import {Game} from '../src/sim/game';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
const idle={mx:0,my:0,aim:0,shoot:false};
function site(g:Game,slot:number) {
  const p=g.state.players.find(v=>v.slot===slot)!;
  for(let cy=0;cy<g.map.h;cy++) for(let cx=0;cx<g.map.w;cx++)
    if(Math.hypot(p.x-cx-.5,p.y-cy-.5)<5 && g.canBuild('barricada',cx,cy)===null) return {cx,cy};
  throw Error('Sin terreno para la prueba');
}
it('una barrera dañada devuelve una fracción y abre el paso una sola vez',()=>{
  const g=new Game();g.addPlayer('local',0);
  const c=site(g,0),slot=0,kind='barricada';
  expect(g.apply({t:'construir',slot,kind,...c}).ok).toBe(true);
  const piece=g.pieceAt(c.cx,c.cy),cost=g.cfg.piezas[kind].coste;
  piece.hp=g.pieceMaxHp(kind)*.7;
  const before=g.state.scrap, grid=g.state.gridVersion, path=g.flowFor('comun');
  expect(g.isBarricade(c.cx,c.cy)).toBe(true);
  expect(g.dismantleRefund(c.cx,c.cy)).toBe(Math.floor(cost*.5*.7));
  const cmd={t:'desmontar' as const,slot,...c};
  expect(g.apply(cmd)).toEqual({ok:true});
  expect(g.state.scrap).toBe(before+Math.floor(cost*.5*.7));expect(g.state.gridVersion).toBe(grid+1);
  expect(g.flowFor('comun')).not.toBe(path);expect(g.isBarricade(c.cx,c.cy)).toBe(false);
  expect(g.canBuild(kind,c.cx,c.cy)).toBeNull();expect(g.apply(cmd)).toEqual({ok:false,reason:'vacia'});
  expect(g.state.events.filter(e=>e.t==='desmontado')).toEqual([{t:'desmontado',slot,kind,cell:g.map.idx(c.cx,c.cy),refund:Math.floor(cost*.5*.7)}]);
});
it('rechaza fase, autor no acreditado, plaza inexistente y coordenadas inválidas o fuera de alcance sin cambiar la economía',()=>{
  const g=new Game();g.addPlayer('local',0);const c=site(g,0);
  g.apply({t:'construir',slot:0,kind:'pinchos',...c});
  const scrap=g.state.scrap, v=g.state.gridVersion, piece=g.pieceAt(c.cx,c.cy), me=g.state.players[0];
  const cmd={t:'desmontar' as const,slot:0,...c};
  g.state.phase='oleada';expect(g.apply(cmd).reason).toBe('fase');g.state.phase='preparacion';
  expect(g.apply({...cmd,slot:1}).reason).toBe('ajena');
  for(const cx of [NaN,Infinity,-1,c.cx+.5]) expect(g.apply({...cmd,cx}).reason).toBe('fuera');
  me.x=c.cx+.5+7.0001;me.y=c.cy+.5;expect(g.apply(cmd).reason).toBe('lejos');
  me.x=c.cx+.5+7;expect(g.canDismantle(0,c.cx,c.cy)).toBeNull();
  delete piece.builderId;expect(g.apply(cmd).reason).toBe('ajena');
  expect(g.state.scrap).toBe(scrap);expect(g.state.gridVersion).toBe(v);
});
async function join(bus:MemoryBus,id:string) {
  const pending=GuestSession.join(new MemoryTransport(bus),'ABCDE',id);
  for(let i=0;i<8;i++){await Promise.resolve();bus.flush();}
  const g=await pending;bus.flush();return g;
}
it('la autoridad identifica al constructor aunque haya sustitución de invitado, reingreso o relevo de anfitrión',async()=>{
  const bus=new MemoryBus(), t=new MemoryTransport(bus);await t.connect();
  const host=new HostSession(t,'ABCDE','A',CONFIG);const guest=await join(bus,'B');
  const c=site(host.game,1), cmd={t:'desmontar' as const,...c,slot:0};
  guest.send({t:'construir',kind:'barricada',...c,slot:0});bus.flush();host.tick(.1,idle);bus.flush();
  expect(host.game.canDismantle(0,c.cx,c.cy)).toBe('ajena');
  expect(guest.game.canDismantle(1,c.cx,c.cy)).toBeNull();guest.dispose();bus.flush();
  const other=await join(bus,'C');expect(other.game.canDismantle(1,c.cx,c.cy)).toBe('ajena');
  const before=host.game.state.scrap;other.send(cmd);bus.flush();expect(host.game.state.scrap).toBe(before);
  other.dispose();bus.flush();
  const back=await join(bus,'B');expect(back.game.canDismantle(1,c.cx,c.cy)).toBeNull();
  let next!:HostSession;back.onHandoff=take=>{next=take();back.dispose();};host.dispose();bus.flush();
  expect(next.game.pieceAt(c.cx,c.cy)).toMatchObject({owner:0,builderId:'B'});
  const old=await join(bus,'A');old.send(cmd);bus.flush();expect(next.game.state.scrap).toBe(before);
  const refund=next.game.dismantleRefund(c.cx,c.cy);next.send(cmd);next.send(cmd);next.tick(.1,idle);bus.flush();
  expect(next.game.state.scrap).toBe(before+refund);expect(old.game.state.scrap).toBe(before+refund);
  expect(old.game.pieceAt(c.cx,c.cy)).toBeUndefined();old.dispose();bus.flush();next.dispose();
});
