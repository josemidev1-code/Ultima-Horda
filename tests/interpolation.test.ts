import { expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';
import { SnapshotBuffer } from '../src/net/interpolation';

function frame(t: number, x: number) {
  const g = new Game(CONFIG, 1);
  g.addPlayer('host',0); g.addPlayer('me',1);
  const s = g.state;
  s.time=t; s.scrap=x;
  Object.assign(s.players[0],{x,y:x,aim:x<2?3.12:-3.12});
  s.players[1].x=x+20;
  const z = g.spawnZombie('comun',x/2,1);
  z.heading=s.players[0].aim;
  return s;
}
it('muestrea por tiempo del anfitrión ~100 ms atrás; no retrasa mi pose, la radio ni la economía', () => {
  const b = new SnapshotBuffer();
  const a=frame(5,1), c=frame(5.2,3);
  b.push(a,20); b.push(c,20.2);
  c.players[1].x=71; c.radioHp=31;
  const v=b.sample(c,'me',20.2);
  expect(v.players[0].x).toBeCloseTo(2);
  expect(Math.abs(v.players[0].aim)).toBeCloseTo(Math.PI);
  expect(v.players[1]).toBe(c.players[1]); expect(v.players[1].x).toBe(71);
  expect(v.zombies[0].x).toBeCloseTo(1); expect(v.radioHp).toBe(31); expect(v.scrap).toBe(3);
  expect(c.players[0].x).toBe(3); expect(a.players[0].x).toBe(1);
});
it('no extrapola, no retrocede por jitter ni interpola a través de un reinicio o un hueco largo', () => {
  const b=new SnapshotBuffer();
  const a=frame(0,0), c=frame(.1,1), d=frame(.11,1.1);
  b.push(a,0); b.push(c,.1);
  const before=b.sample(c,'me',.18).players[0].x;
  b.push(d,.18);
  expect(b.sample(d,'me',.18).players[0].x).toBeGreaterThanOrEqual(before);
  expect(b.sample(d,'me',2).players[0].x).toBe(1.1);
  const late=frame(2,50); b.push(late,2.1);
  expect(b.sample(late,'me',2.1).players[0].x).toBe(50);
  const reset=frame(0,3); b.push(reset,2.11);
  expect(b.sample(reset,'me',2.11).players[0].x).toBe(3);
});
it('no resucita bajas y no inventa la trayectoria de entidades recién aparecidas', () => {
  const b=new SnapshotBuffer(), a=frame(1,1), c=frame(1.14,3);
  const killed=a.zombies[0].id;
  c.zombies[0].id=killed+1;
  b.push(a,0); b.push(c,.14);
  expect(b.sample(c,'me',.14).zombies).toHaveLength(0);
  expect(b.sample(c,'me',1).zombies.map(z=>z.id)).toEqual([killed+1]);
});

it('un invitado operativo conserva la última foto para el juego y dibuja otra pose', async () => {
  const { MemoryBus, MemoryTransport } = await import('../src/net/transport');
  const { HostSession } = await import('../src/net/host');
  const { GuestSession } = await import('../src/net/guest');
  const { packState } = await import('../src/net/protocol');
  const bus = new MemoryBus(), ht = new MemoryTransport(bus), gt = new MemoryTransport(bus);
  await ht.connect();
  const host = new HostSession(ht,'R8','host',CONFIG);
  const joining = GuestSession.join(gt,'R8','me');
  for(let i=0;i<5;i++) {await Promise.resolve();bus.flush();}
  const guest = await joining;
  bus.flush();
  const a = frame(3,1), c = frame(3.2,3);
  gt.deliver('foto',{seq:40,s:packState(a),e:[]});
  guest.tick(.2,{mx:0,my:0,aim:0,shoot:false});
  gt.deliver('foto',{seq:41,s:packState(c),e:[]});
  gt.deliver('foto',{seq:39,s:packState(a),e:[]}); // tardía, no retrocede el reloj visual
  expect(guest.game.state.players[0].x).toBe(3);
  expect(guest.visualState().players[0].x).toBeCloseTo(2);
  expect(guest.visualState().zombies[0].x).toBeCloseTo(1);
  expect(guest.visualState().players[1]).toBe(guest.game.state.players[1]);
  guest.dispose(); host.dispose();
});
