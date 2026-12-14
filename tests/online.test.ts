import { describe, expect, it } from 'vitest';
import { CONFIG, type GameConfig } from '../src/config';
import { buildConfig } from '../src/maps';
import { GuestSession } from '../src/net/guest';
import { HostSession } from '../src/net/host';
import { packState, unpackState } from '../src/net/protocol';
import { MemoryBus, MemoryTransport } from '../src/net/transport';
import type { PlayerInput } from '../src/sim/types';

const idle: PlayerInput = { mx: 0, my: 0, aim: 0, shoot: false };

async function room(cfg: GameConfig = CONFIG) {
  const bus = new MemoryBus();
  const ht = new MemoryTransport(bus);
  await ht.connect();
  const host = new HostSession(ht, 'TEST1', 'anfitrion', cfg);
  const joining = GuestSession.join(new MemoryTransport(bus), 'TEST1', 'invitado');
  // Entrega mensajes hasta que el invitado está dentro.
  for (let i = 0; i < 5; i++) {
    await Promise.resolve();
    bus.flush();
  }
  const guest = await joining;
  bus.flush();
  return { bus, host, guest };
}

describe('cooperativo por sala', () => {
  it('mantiene la fase de ataque cuantizada, incluso con fotos antiguas', async () => {
    const { host } = await room();
    host.game.state.zombies.push({ id: 8, kind: 'bruto', x: 3, y: 2, hp: 100, maxHp: 120, attackCd: 0.356, mode: 'radio', slowed: false, slowTimer: 0, heading: 1 });
    const packed = packState(host.game.state);
    expect(unpackState(packed).zombies[0].attackCd).toBe(0.36);
    packed.z[0].length = 9;
    expect(unpackState(packed).zombies[0].attackCd).toBe(0);
  });

  it('no repite efectos ni rebobina con fotos repetidas o tardías', async () => {
    const { host, guest, bus } = await room();
    const peer = bus.members[1];
    const s = packState(host.game.state);
    const shot = { t: 'disparo', slot: 1, weapon: 'pistola', x1: 1, y1: 1, x2: 2, y2: 2, hit: true };
    const snap = { seq: 10, s: { ...s, k: 7 }, e: [shot] };
    peer.deliver('foto', snap); peer.deliver('foto', snap);
    peer.deliver('foto', { seq: 9, s, e: [shot] });
    expect(guest.tick(0, idle)).toEqual([shot]);
    expect(guest.game.state.kills).toBe(7);
  });

  it('la sala de Patio negocia la variante y rechaza clientes sin el formato nuevo', async () => {
    const bus = new MemoryBus();
    const ht = new MemoryTransport(bus), viejo = new MemoryTransport(bus);
    await ht.connect(); await viejo.connect();
    const host = new HostSession(ht,'TEST1','anfitrion',buildConfig('emisora',1));
    let incompatible = '';
    viejo.on('incompatible',(m:{to:string})=>incompatible=m.to);
    viejo.send('hola',{from:'viejo'});
    bus.flush();bus.flush(); // solicitud y respuesta viajan en turnos distintos
    expect(incompatible).toBe('viejo');
    expect(host.hasGuest).toBe(false);
    viejo.close();
    const join = GuestSession.join(new MemoryTransport(bus),'TEST1','invitado');
    for(let i=0;i<5;i++){await Promise.resolve();bus.flush();}
    const guest=await join;
    expect(guest.game.cfg.patio).toBe(true);
    expect([guest.game.map.w,guest.game.map.h]).toEqual([30,30]);
    guest.dispose();bus.flush();host.dispose();
  });

  it('el invitado juega en el mapa y nivel que eligió el anfitrión', async () => {
    const { host, guest, bus } = await room(buildConfig('hospital', 3));
    host.tick(1 / 60, idle);
    bus.flush();
    expect(guest.game.cfg.mapa.id).toBe('hospital');
    expect(guest.game.cfg.nivel).toBe(3);
    expect(guest.game.map.w).toBe(30);
    expect(guest.game.map.h).toBe(30);
    expect(guest.game.state.players.length).toBe(2);
  });

  it('el invitado entra y aparecen los dos jugadores', async () => {
    const { host, guest, bus } = await room();
    host.tick(1 / 60, idle);
    bus.flush();
    expect(host.game.state.players.map((p) => p.slot).sort()).toEqual([0, 1]);
    expect(guest.game.state.players.length).toBe(2);
  });

  it('el arma que elige el invitado llega al anfitrión y dispara con ella', async () => {
    const { host, guest, bus } = await room();
    for (let i = 0; i < 40; i++) {
      guest.tick(1 / 30, { mx: 0, my: 0, aim: Math.PI, shoot: i > 20, weapon: 'bazuca' });
      host.tick(1 / 30, idle);
      bus.flush();
    }
    const gp = host.game.state.players.find((p) => p.slot === 1)!;
    expect(gp.weapon).toBe('bazuca');
    expect(gp.ammo.bazuca).toBeLessThan(CONFIG.armas.bazuca.municionInicial);
    expect(guest.game.state.players.find((p) => p.slot === 1)!.weapon).toBe('bazuca');
  });

  it('un tercero no puede entrar en una sala llena', async () => {
    const { bus } = await room();
    const third = GuestSession.join(new MemoryTransport(bus), 'TEST1', 'tercero');
    for (let i = 0; i < 5; i++) {
      await Promise.resolve();
      bus.flush();
    }
    await expect(third).rejects.toThrow('llena');
  });

  it('si los dos construyen en la misma casilla, solo se acepta una y se cobra una vez', async () => {
    const { host, guest, bus } = await room();
    const results: boolean[] = [];
    guest.onBuildResult = (ok) => results.push(ok);
    let hostOk: boolean | null = null;
    host.onBuildResult = (ok) => (hostOk = ok);
    const scrap = host.game.state.scrap;

    // Los dos "a la vez": la orden del invitado viaja por la red mientras el anfitrión construye.
    guest.send({ t: 'construir', slot: 1, kind: 'barricada', cx: 8, cy: 8 });
    host.send({ t: 'construir', slot: 0, kind: 'pinchos', cx: 8, cy: 8 });
    bus.flush(); // llega la orden del invitado al anfitrión
    bus.flush(); // llega el resultado al invitado

    expect(hostOk).toBe(true);
    expect(results).toEqual([false]);
    expect(Object.keys(host.game.state.pieces)).toHaveLength(1);
    expect(host.game.state.pieces[8 * CONFIG.mapa.ancho + 8].kind).toBe('pinchos');
    expect(host.game.state.scrap).toBe(scrap - CONFIG.piezas.pinchos.coste);

    // Y al revés: si la orden del invitado llega primero, gana el invitado.
    guest.send({ t: 'construir', slot: 1, kind: 'barricada', cx: 9, cy: 8 });
    bus.flush();
    host.send({ t: 'construir', slot: 0, kind: 'barricada', cx: 9, cy: 8 });
    bus.flush();
    expect(hostOk).toBe(false);
    expect(results).toEqual([false, true]);
    expect(host.game.state.pieces[8 * CONFIG.mapa.ancho + 9].owner).toBe(1);
    expect(host.game.state.scrap).toBe(scrap - CONFIG.piezas.pinchos.coste - CONFIG.piezas.barricada.coste);
  });

  it('los dos ven la misma partida y el mismo resultado', async () => {
    const { host, guest, bus } = await room();
    host.send({ t: 'listo', slot: 0 });
    let t = 0;
    // El invitado se mueve y construye; la partida corre en el anfitrión.
    guest.send({ t: 'construir', slot: 1, kind: 'ralentizador', cx: 5, cy: 10 });
    while (t < 400 && host.game.state.phase !== 'derrota' && host.game.state.phase !== 'victoria') {
      host.tick(1 / 30, idle);
      guest.tick(1 / 30, { mx: t < 1 ? 1 : 0, my: 0, aim: 0, shoot: false });
      bus.flush();
      t += 1 / 30;
    }
    // Una última foto para que el invitado tenga el estado final.
    host.tick(1 / 15, idle);
    bus.flush();
    const h = packState(host.game.state);
    const g = packState(guest.game.state);
    expect(g.ph).toBe(h.ph);
    expect(g.ph).toBe('derrota');
    expect(g.hp).toBe(h.hp);
    expect(g.k).toBe(h.k);
    expect(g.sc).toBe(h.sc);
    expect(g.c).toEqual(h.c);
    expect(g.z).toEqual(h.z);
    // El anfitrión movió al invitado según sus controles.
    const gp = host.game.state.players.find((p) => p.slot === 1)!;
    expect(gp.x).toBeGreaterThan(host.game.map.radioCenter.x + 2.5);
    expect(h.c.some((c) => c[3] === 1)).toBe(true);
  });
});
