import { beforeAll, describe, expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { loadPhysics, type PhysicsFactory } from '../src/fisica';
import { LocalSession, FIXED_DT } from '../src/net/session';
import { GuestSession } from '../src/net/guest';
import { HostSession } from '../src/net/host';
import { MemoryBus, MemoryTransport } from '../src/net/transport';
import { CONFIG } from '../src/config';

let factory: PhysicsFactory;
beforeAll(async () => { factory = await loadPhysics(); });
describe('R13 · controlador Rapier WASM autoritativo', () => {
  it('detiene una cápsula rápida en la radio y desliza por su pared', () => {
    const g = new Game(), w = factory(g);
    const r = g.cfg.mapa.radio, z = r.y + r.alto / 2;
    const a = w.move(r.x - 3, z, 20, 0);
    expect(a.x).toBeLessThanOrEqual(r.x - g.cfg.jugador.radio + 0.001);
    expect(a.x).toBeGreaterThan(r.x - 0.4);
    const b = w.move(a.x, z, 0.4, 0.5);
    expect(b.y - z).toBeGreaterThan(0.45);
    expect(b.x).toBeLessThan(r.x - 0.31);
    w.dispose();
  });
  it('rechaza salir por puertas y cruzar obstáculos estáticos', () => {
    const g = new Game(), w = factory(g), r = g.cfg.mapa.obstaculos[0];
    const hit = w.move(r.x - 0.8, r.y + 0.5, 2, 0);
    expect(hit.x).toBeCloseTo(r.x - g.cfg.jugador.radio, 1);
    const gate = g.map.spawns.find(p => p.lado === 'oeste')!;
    const out = w.move(1.5, gate.y + 0.5, -12, 0);
    expect(out.x).toBeCloseTo(g.cfg.jugador.radio, 1);
    w.dispose();
  });
  it('añade y elimina barricadas, también tras reinicio con la misma versión; pinchos no bloquean', () => {
    const g = new Game(), w = factory(g), x = 5, y = 5;
    const idx = g.map.idx(x,y);
    const place = (kind: 'barricada' | 'pinchos') => { g.state.pieces[idx] = {kind,hp:100,owner:0}; g.state.gridVersion++; };
    place('barricada');
    expect(w.move(x-1,y+0.5,2,0).x).toBeCloseTo(x-g.cfg.jugador.radio,1);
    delete g.state.pieces[idx]; g.state.gridVersion++;
    expect(w.move(x-1,y+0.5,2,0).x).toBeCloseTo(x+1);
    g.reset(); place('pinchos');
    expect(w.move(x-1,y+0.5,2,0).x).toBeCloseTo(x+1);
    place('barricada'); expect(w.move(x-1,y+0.5,2,0).x).toBeLessThan(x);
    g.reset(); g.state.gridVersion=2;
    expect(w.move(x-1,y+0.5,2,0).x).toBeCloseTo(x+1);
    w.dispose(); w.dispose();
  });
  it('local y anfitrión resuelven igual y publican la posición resuelta', () => {
    const bus = new MemoryBus(), ht = new MemoryTransport(bus), gt = new MemoryTransport(bus);
    void ht.connect(); void gt.connect();
    const local = new LocalSession(CONFIG, factory), host = new HostSession(ht,'R13AA','host',CONFIG,factory);
    let snapX = NaN;
    gt.on('foto', (m: import('../src/net/protocol').MsgSnap) => { snapX = m.s.p.find(p=>p[0] === 'host')![2]; });
    const input={mx:1,my:0,aim:0,shoot:false}, radio=CONFIG.mapa.radio;
    for(const s of [local,host]) Object.assign(s.game.state.players[0],{x:radio.x-1,y:radio.y+.5});
    for(let i=0;i<60;i++){local.tick(FIXED_DT,input); host.tick(FIXED_DT,input);}
    expect(local.game.state.players[0].x).toBeCloseTo(radio.x-CONFIG.jugador.radio,1);
    expect(host.game.state.players[0].x).toEqual(local.game.state.players[0].x);
    bus.flush(); expect(snapX).toBeCloseTo(local.game.state.players[0].x,2);
    local.dispose(); host.dispose(); gt.close();
  });
  it('el invitado predice sin WASM y reconcilia con la cápsula que mueve el anfitrión', async () => {
    const bus = new MemoryBus(), ht = new MemoryTransport(bus); await ht.connect();
    const host = new HostSession(ht,'R13AA','host',CONFIG,factory);
    const joining = GuestSession.join(new MemoryTransport(bus),'R13AA','peer');
    for(let i=0;i<5;i++){ await Promise.resolve(); bus.flush(); }
    const guest = await joining, radio = CONFIG.mapa.radio;
    expect(guest.game.resolvePlayerMove).toBeUndefined();
    const target = host.game.state.players.find(p=>p.id === 'peer')!;
    Object.assign(target,{x:radio.x-1,y:radio.y+.5});
    for(let i=0;i<100;i++){
      guest.tick(FIXED_DT,{mx:1,my:0,aim:0,shoot:false});
      host.tick(FIXED_DT,{mx:0,my:0,aim:0,shoot:false}); bus.flush();
    }
    const prediction = guest.game.state.players.find(p=>p.id === 'peer')!;
    expect(target.x).toBeCloseTo(radio.x-CONFIG.jugador.radio,1);
    expect(Math.abs(prediction.x-target.x)).toBeLessThan(0.02);
    guest.dispose(); host.dispose();
  });
});
