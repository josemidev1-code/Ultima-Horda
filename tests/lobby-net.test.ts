import { describe, expect, it } from 'vitest';
import { HostSession } from '../src/net/host';
import { GuestSession } from '../src/net/guest';
import { MemoryBus, MemoryTransport } from '../src/net/transport';
import { CONFIG } from '../src/config';

const still = { mx:0,my:0,aim:0,shoot:false };
async function pair() {
  const b=new MemoryBus(), ht=new MemoryTransport(b);
  await ht.connect();
  const host=new HostSession(ht,'ABCDE','host',CONFIG,{lobby:true});
  const pending=GuestSession.join(new MemoryTransport(b),'ABCDE','guest');
  await Promise.resolve();
  b.flush();b.flush();
  const guest=await pending;
  return {host,guest,b};
}

describe('vestíbulo con autoridad',()=>{
  it('no arranca el reloj ni acepta un listo duplicado sin invitado',async()=>{
    const b=new MemoryBus(), ht=new MemoryTransport(b);await ht.connect();
    const host=new HostSession(ht,'ABCDE','host',CONFIG,{lobby:true});
    host.setLobbyReady(true);
    host.send({t:'listo',slot:0});
    host.tick(.12,still);
    expect(host.lobby?.ready).toEqual([0]);
    expect(host.game.state.time).toBe(0);
    expect(host.game.state.ready).toEqual([]);
  });
  it('ambos ven los listos y solo el anfitrión inicia la preparación',async()=>{
    const {host,guest,b}=await pair();
    expect(guest.lobby).not.toBeNull();
    guest.setLobbyReady(true);b.flush();b.flush();
    expect(host.lobby?.ready).toEqual([1]);
    expect(guest.lobby?.ready).toEqual([1]);
    host.tick(.12,still);b.flush();
    expect(host.game.state.time).toBe(0);
    host.setLobbyReady(true);b.flush();
    expect(host.lobby).toBeNull();
    expect(guest.lobby).toBeNull();
    host.tick(.12,still);b.flush();
    expect(host.game.state.phase).toBe('preparacion');
    expect(host.game.state.time).toBeGreaterThan(0);
    expect(guest.game.state.players).toHaveLength(2);
  });
  it('salir del vestíbulo borra el listo del invitado',async()=>{
    const {host,guest,b}=await pair();
    guest.setLobbyReady(true);b.flush();
    guest.dispose();b.flush();
    expect(host.lobby?.ready).toEqual([]);
    expect(host.game.state.players).toHaveLength(1);
  });
});
