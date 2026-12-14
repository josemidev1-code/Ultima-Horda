import { describe, expect, it } from 'vitest';
import { buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { packState, unpackState } from '../src/net/protocol';
import { crearCheckpoint, restaurarCheckpoint } from '../src/sim/checkpoint';

function victoriaOleada(mapa = 'emisora') {
  const g = new Game(buildConfig(mapa, 1));
  g.addPlayer('host', 0);
  g.addPlayer('invitado', 1);
  g.state.phase = 'oleada';
  g.state.radioHp -= 80;
  g.state.players[0].ammo.escopeta = 0;
  g.state.players[0].ammo.bazuca = 0;
  g.step(1/60, {});
  return g;
}

describe('Alijo de guardia del Patio', () => {
  it('solo aparece tras ganar y no aparece en otros mapas', () => {
    const g = new Game(buildConfig('emisora', 1));
    expect(g.state.alijo).toBeUndefined();
    g.state.phase = 'oleada';
    g.state.radioHp = 0;
    g.step(1/60, {});
    expect(g.state.phase).toBe('derrota');
    expect(g.state.alijo).toBeUndefined();
    for (const id of ['gasolinera','muelle','hospital']) expect(victoriaOleada(id).state.alijo).toBeUndefined();
  });

  it('solo acepta la orden del host y recompensa al equipo una vez', () => {
    const g = victoriaOleada();
    const [host,guest] = g.state.players;
    const reserves = [host.ammo.escopeta,host.ammo.bazuca,guest.ammo.escopeta,guest.ammo.bazuca];
    const cmd = { t:'alijo', slot:0, wave:1, id:'municion' } as const;
    expect(g.state.alijo?.wave).toBe(1);
    expect(g.apply({...cmd,slot:1}).ok).toBe(false);
    expect(g.apply({...cmd,wave:2}).ok).toBe(false);
    expect(g.apply(cmd).ok).toBe(true);
    expect(g.apply({...cmd,id:'chatarra'}).ok).toBe(false);
    expect([host.ammo.escopeta,host.ammo.bazuca,guest.ammo.escopeta,guest.ammo.bazuca]).toEqual(reserves.map((x,i)=>x+(i%2===0?4:1)));
    expect(unpackState(packState(g.state),g).alijo?.chosen).toBe('municion');
    expect(restaurarCheckpoint(crearCheckpoint(g),g.cfg).apply(cmd).ok).toBe(false);
    g.state.phaseTimer=0;
    g.step(1/60, {});
    expect(g.state.alijo).toBeUndefined();
  });

  it('manda clase y fase visual del equipo de Patio sin enviar objetivos de la baliza', () => {
    const g = victoriaOleada();
    const cell = g.map.idx(8,8);
    g.state.pieces[cell] = {kind:'baliza',hp:1,owner:0,sos:{x:8,y:8,fase:'pulso',ticks:30,ids:[1]}};
    const z = g.spawnZombie('lanzador',8.01,8.01);
    const s = unpackState(JSON.parse(JSON.stringify(packState(g.state))),g);
    expect(s.zombies.find(v=>v.id===z.id)?.kind).toBe('lanzador');
    expect(s.pieces[cell]).toMatchObject({kind:'baliza',sos:{fase:'pulso',ids:[]}});
    expect(s.alijo?.wave).toBe(1);
  });

  it('ofrece la reparación realizable y rechaza una opción invalidada por una mejora', () => {
    const g = victoriaOleada();
    const cmd = {t:'alijo',slot:0,wave:1,id:'soldadura'} as const;
    const hp = g.state.radioHp;
    expect(g.apply(cmd).ok).toBe(true);
    expect(g.state.radioHp).toBe(hp+60);
    const other = victoriaOleada();
    other.state.offer = ['reparacion'];
    expect(other.apply({t:'mejora',slot:1,id:'reparacion'}).ok).toBe(true);
    expect(other.state.alijo?.options.some(o=>o.id==='soldadura')).toBe(false);
    expect(other.apply(cmd).ok).toBe(false);
  });
});
