import { expect, it } from 'vitest';
import type { ZombieKind } from '../src/config';
import { buildConfig } from '../src/maps';
import { FIXED_DT, LocalSession, buildCmd } from '../src/net/session';
import { crearCheckpoint, restaurarCheckpoint } from '../src/sim/checkpoint';
import { Game } from '../src/sim/game';

const cfg = buildConfig('emisora', 2);
const quieto = { mx: 0, my: 0, shoot: false, aim: 0 };
function contacto(kind: ZombieKind, patio = true) {
  const g = new Game({ ...cfg, patio });
  g.state.phase = 'oleada';
  const z = g.spawnZombie(kind, cfg.mapa.radio.x - cfg.zombis[kind].radio, 14.5);
  return { g, z };
}

it.each([
  ['comun', 18], ['corredor', 9], ['bruto', 33], ['lanzador', 21],
] as const)('%s avisa antes de cada golpe sin alterar el intervalo entre impactos', (kind, aviso) => {
  function golpes(patio: boolean) {
    const { g, z } = contacto(kind, patio);
    const ticks: number[] = [];
    let avisos = 0;
    for (let t = 0; t < 300 && ticks.length < 3; t++) {
      const antes = g.state.radioHp;
      g.step(FIXED_DT, {});
      if (z.windup) avisos++;
      if (antes !== g.state.radioHp) {
        expect(antes - g.state.radioHp).toBe(cfg.zombis[kind].danoRadio);
        expect(z.windup).toBeUndefined();
        expect(avisos).toBeGreaterThanOrEqual(patio ? aviso : 0);
        avisos = 0;
        ticks.push(t);
      }
    }
    expect(ticks).toHaveLength(3);
    return ticks;
  }
  const sinAviso = golpes(false);
  expect(sinAviso[0]).toBe(0);
  expect(golpes(true)).toEqual(sinAviso.map(t => t + aviso));
});

it('una baja en el último instante de la preparación impide el golpe', () => {
  const s = new LocalSession(cfg);
  s.send({ t: 'listo', slot: 0 });
  s.tick(FIXED_DT, quieto);
  const g = s.game;
  const z = g.spawnZombie('comun', 13.65, 14.5);
  z.hp = 1;
  for (let t = 0; t < 18; t++) s.tick(FIXED_DT, quieto);
  expect(z.windup?.remaining).toBeCloseTo(FIXED_DT);
  const p = g.state.players[0];
  const eventos = s.tick(FIXED_DT, { ...quieto, aim: Math.atan2(z.y-p.y, z.x-p.x), shoot: true });
  expect(eventos.some(e => e.t === 'muerte' && e.id === z.id)).toBe(true);
  expect(eventos.some(e => e.t === 'golpe')).toBe(false);
  expect(g.state.radioHp).toBe(g.state.radioMax);
  s.dispose();
});

it('alejarse de la radio cancela la intención y exige un aviso nuevo al volver', () => {
  const { g, z } = contacto('corredor');
  g.step(8 * FIXED_DT, {});
  const x = z.x;
  z.x -= 2;
  g.step(FIXED_DT, {});
  expect(z.windup).toBeUndefined();
  z.x = x;
  g.step(FIXED_DT, {});
  expect(z.windup).toEqual({ duration: .15, remaining: .15, target: -1 });
  expect(g.state.radioHp).toBe(g.state.radioMax);
});

it('el relevo conserva el instante exacto contra la barricada y rechaza objetivos o tiempos falsos', () => {
  const g = new Game(cfg);
  g.addPlayer('local', 0);
  for (let y = 10; y <= 17; y++) expect(g.apply(buildCmd(0, 'barricada', 20, y)).ok).toBe(true);
  g.state.phase = 'oleada';
  const z = g.spawnZombie('lanzador', 21.32, 13.5);
  g.step(15 * FIXED_DT, {});
  expect(z.windup?.target).toBe(g.map.idx(20, 13));
  const copia = restaurarCheckpoint(crearCheckpoint(g), cfg);
  for (const invalido of [{target: -1}, {remaining: -1}, {duration: 0.1}, {remaining: Infinity}]) {
    const f = crearCheckpoint(g);
    Object.assign(f.state.zombies[0].windup!, invalido);
    expect(() => restaurarCheckpoint(f, cfg)).toThrow();
  }
  for (const juego of [g, copia]) {
    juego.step(6 * FIXED_DT, {});
    expect(juego.pieceAt(20, 13)?.hp).toBe(120);
    juego.step(FIXED_DT, {});
    expect(juego.pieceAt(20, 13)?.hp).toBe(108);
  }
  expect(copia.state).toEqual(g.state);
});

it('el hinchado sigue reventando al contacto', () => {
  const { g } = contacto('hinchado');
  g.step(FIXED_DT, {});
  expect(g.state.events.some(e => e.t === 'revienta')).toBe(true);
  expect(g.state.radioHp).toBe(g.state.radioMax - cfg.zombis.hinchado.explota!.danoRadio);
});

it('un microempujón pausa la preparación, sin golpear fuera del alcance ni perder el relevo', () => {
  const { g, z } = contacto('comun');
  g.step(18 * FIXED_DT, {});
  const restante = z.windup!.remaining;
  // Dos centésimas fuera del contacto: aún debe volver a acercarse.
  z.x = cfg.mapa.radio.x - cfg.zombis.comun.radio - 0.17;
  const x = z.x;
  g.step(FIXED_DT, {});
  expect(z.x).toBeGreaterThan(x);
  expect(z.windup?.remaining).toBe(restante);
  expect(g.state.radioHp).toBe(g.state.radioMax);
  const copia = restaurarCheckpoint(crearCheckpoint(g), cfg);
  for (const juego of [g, copia]) juego.step(FIXED_DT, {});
  expect(copia.state).toEqual(g.state);
  expect(g.state.radioHp).toBe(g.state.radioMax - cfg.zombis.comun.danoRadio);
});

it('la presión de siete comunes contra la radio no reinicia cada gesto por separación', () => {
  const { g } = contacto('comun');
  const r = cfg.zombis.comun.radio;
  for (let i = 1; i < 7; i++) g.spawnZombie('comun', 16 + (2*i+1)*r, 13.5);
  g.state.zombies[0].x = 16 + r;
  g.state.zombies[0].y = 13.5;
  let reinicios = 0;
  for (let i = 0; i < 600 && g.state.radioHp > 0; i++) {
    const avisos = g.state.zombies.filter(z => z.windup);
    g.step(FIXED_DT, {});
    for (const z of avisos) if (!z.windup && z.attackCd === 0) reinicios++;
  }
  expect(reinicios).toBe(0);
  expect(g.state.zombies.every(z => z.attackCd > 0 || z.windup)).toBe(true);
});
