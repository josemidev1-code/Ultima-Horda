import {expect,it} from 'vitest';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
const idle={mx:0,my:0,aim:0,shoot:false};
async function join(bus:MemoryBus,id:string){
  const t=new MemoryTransport(bus),pending=GuestSession.join(t,'ABCDE',id);
  for(let i=0;i<8;i++){await Promise.resolve();bus.flush();}
  return {t,g:await pending};
}
it('una foto de un gasto no es checkpoint: al desaparecer el host nadie hereda ni vuelve a aplicar el gasto',async()=>{
  const b=new MemoryBus(),ht=new MemoryTransport(b);await ht.connect();
  const h=new HostSession(ht,'ABCDE','A'),{g}=await join(b,'B');
  const before=h.game.state.scrap;
  const cell=h.game.map.buildable.findIndex((yes,i)=>!!yes && !h.game.canBuild('barricada',i%h.game.map.w,Math.floor(i/h.game.map.w)));
  expect(cell).toBeGreaterThan(-1);
  g.send({t:'construir',slot:1,kind:'barricada',cx:cell%h.game.map.w,cy:Math.floor(cell/h.game.map.w)});b.flush();
  h.tick(.1,idle);b.flush();
  const paid=before-h.game.cfg.piezas.barricada.coste;
  expect(g.game.state.scrap).toBe(paid);expect(g.game.state.pieces[cell]?.builderId).toBe('B');
  let lost=0,adopted=0;
  g.onLost=()=>lost++;g.onHandoff=()=>adopted++;
  ht.close(); // sin dispose() ni mensaje final de A
  for(let i=0;i<75;i++){g.tick(.1,idle);b.flush();}
  await Promise.resolve();
  expect(lost).toBe(1);expect(adopted).toBe(0);
  expect(g.mySlot).toBe(1);expect(g.game.state.scrap).toBe(paid);
  g.dispose();
});
it('si B deja de responder, se sustituye por C y A desaparece, ni la foto vieja ni la nueva conceden autoridad',async()=>{
  const b=new MemoryBus(),ht=new MemoryTransport(b);await ht.connect();
  const h=new HostSession(ht,'ABCDE','A'),B=await join(b,'B');B.t.close();
  for(let i=0;i<75;i++){h.tick(.1,idle);b.flush();}
  expect(h.hasGuest).toBe(false);const C=await join(b,'C');
  expect(B.g.game.state.players.some(p=>p.id==='B')).toBe(true);
  expect(C.g.game.state.players.map(p=>p.id)).toEqual(['A','C']);
  ht.close();
  for(const {g} of [B,C]){
    let lost=0,adopted=0;g.onLost=()=>lost++;g.onHandoff=()=>adopted++;
    g.tick(6.1,idle);await Promise.resolve();
    expect([lost,adopted,g.mySlot]).toEqual([1,0,1]);g.dispose();
  }
});
