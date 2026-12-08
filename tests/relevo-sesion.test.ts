import {expect,it} from 'vitest';
import {CONFIG} from '../src/config';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
const idle={mx:0,my:0,aim:0,shoot:false};
async function join(bus:MemoryBus,id:string) {
  const connecting=GuestSession.join(new MemoryTransport(bus),'ABCDE',id);
  for(let i=0;i<8;i++){await Promise.resolve();bus.flush();}
  const session=await connecting; bus.flush(); return session;
}
async function room(lobby=false) {
  const bus=new MemoryBus(), t=new MemoryTransport(bus); await t.connect();
  const host=new HostSession(t,'ABCDE','a',CONFIG,{lobby});
  return {bus,host,guest:await join(bus,'b')};
}
it('tras una salida voluntaria se hereda una vez la partida exacta y el antiguo anfitrión puede volver por código',async()=>{
  const {bus,host,guest}=await room();
  host.send({t:'listo',slot:0});guest.send({t:'listo',slot:1});bus.flush();
  for(let i=0;i<150;i++){host.tick(1/60,idle);guest.tick(1/60,idle);bus.flush();}
  const before=structuredClone(host.game.state);
  expect(before.phase).toBe('oleada'); expect(before.spawnQueue.length).toBeGreaterThan(0);
  let next:HostSession|undefined, calls=0;
  guest.onHandoff=take=>{next=take(); calls++;guest.dispose();};
  host.dispose();host.dispose();bus.flush();bus.flush();
  expect(calls).toBe(1);expect(next).toBeDefined();
  const authority=next!;
  expect(authority.game.state).toMatchObject({time:before.time,wave:before.wave,rng:before.rng,spawnQueue:before.spawnQueue,radioHp:before.radioHp});
  expect(authority.game.state.players).toEqual([{...before.players[1],slot:0}]);
  authority.tick(1/60,idle);expect(authority.game.state.time).toBeGreaterThan(before.time);
  const former=await join(bus,'a');
  expect(former.mySlot).toBe(1);expect(authority.game.state.players.find(p=>p.id==='a')?.ammo).toEqual(before.players[0].ammo);
  authority.game.state.phase='derrota';authority.send({t:'reiniciar'});authority.tick(.1,idle);bus.flush();
  expect(former.game.state.phase).toBe('preparacion');expect(former.game.state.wave).toBe(0);
  former.dispose();bus.flush();authority.dispose();
});
it('un abandono en el vestíbulo no salta la espera ni reutiliza el listo de otro jugador',async()=>{
  const {bus,host,guest}=await room(true);host.setLobbyReady(true);
  let next:HostSession|undefined;guest.onHandoff=take=>{next=take();guest.dispose();};
  host.dispose();bus.flush();bus.flush();
  expect(next!.lobby?.ready).toEqual([]);const rejoined=await join(bus,'a');
  next!.setLobbyReady(true);rejoined.setLobbyReady(true);bus.flush();
  expect(next!.lobby).toBeNull();rejoined.dispose();bus.flush();next!.dispose();
});
