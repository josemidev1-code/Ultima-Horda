import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';
import { hpMultiplier, waveDef } from '../src/sim/waves';
import { EMBUDO, EXPANSION, playLong, playOut } from './bot';

const DT = 1 / 60;

describe('partida completa', () => {
  it('sin defensa ni disparos, la radio cae (derrota)', () => {
    const s = playOut(new Game(CONFIG, 7), []);
    expect(s.phase).toBe('derrota');
    expect(s.radioHp).toBe(0);
  });

  it('construir cambia el resultado: solo disparando se cae pronto; con embudo y torretas se llega mucho más lejos', () => {
    for (const seed of [1, 2, 3]) {
      const solo = new Game(CONFIG, seed);
      solo.addPlayer('a', 0);
      const s0 = playLong(solo, ['a'], [], seed);
      expect(s0.phase).toBe('derrota');
      expect(s0.wave).toBeLessThan(3);

      const embudo = new Game(CONFIG, seed);
      embudo.addPlayer('a', 0);
      const s1 = playLong(embudo, ['a'], EMBUDO, seed);
      expect(s1.wave).toBeGreaterThanOrEqual(8);

      const base = new Game(CONFIG, seed);
      base.addPlayer('a', 0);
      const s2 = playLong(base, ['a'], EXPANSION, seed);
      expect(s2.wave).toBeGreaterThanOrEqual(20);
      expect(s2.wave).toBeGreaterThan(s1.wave + 8);
    }
  }, 120000);

  it('en cooperativo también hace falta construir', () => {
    for (const seed of [1, 2]) {
      const g = new Game(CONFIG, seed);
      g.addPlayer('a', 0);
      g.addPlayer('b', 1);
      expect(playLong(g, ['a', 'b'], [], seed).wave).toBeLessThanOrEqual(3);
      const h = new Game(CONFIG, seed);
      h.addPlayer('a', 0);
      h.addPlayer('b', 1);
      expect(playLong(h, ['a', 'b'], EXPANSION, seed).wave).toBeGreaterThanOrEqual(18);
    }
  }, 120000);

  it('las oleadas presentan a cada zombi: común en la 1, corredor en la 2, bruto en la 3, hinchado desde la 5', () => {
    const kinds = (n: number) => waveDef(CONFIG, n).grupos.map((g) => g.tipo);
    expect(kinds(0)).toEqual(['comun']);
    expect(kinds(1)).toContain('corredor');
    expect(kinds(1)).not.toContain('bruto');
    expect(kinds(2)).toContain('bruto');
    expect(kinds(3)).not.toContain('hinchado');
    expect(kinds(4)).toContain('hinchado');
    // Cada vez más zombis y más duros.
    const count = (n: number) => waveDef(CONFIG, n).grupos.reduce((a, g) => a + g.cantidad, 0);
    expect(count(29)).toBeGreaterThan(count(10) * 1.5);
    expect(hpMultiplier(CONFIG, 29)).toBeGreaterThan(hpMultiplier(CONFIG, 10));
  });

  it('se gana al superar la oleada 30', () => {
    const g = new Game(CONFIG, 1);
    g.state.wave = CONFIG.oleadas.total - 2;
    g.state.phase = 'oleada';
    g.step(DT, {});
    expect(g.state.phase).toBe('preparacion');
    expect(g.state.wave).toBe(CONFIG.oleadas.total - 1);
    g.state.phase = 'oleada';
    g.step(DT, {});
    expect(g.state.phase).toBe('victoria');
  });

  it('el reinicio deja la partida como al principio y conserva a los jugadores', () => {
    const g = new Game(CONFIG, 7);
    g.addPlayer('a', 0);
    g.addPlayer('b', 1);
    playOut(g, []);
    expect(g.state.phase).toBe('derrota');
    g.apply({ t: 'reiniciar' });
    expect(g.state.phase).toBe('preparacion');
    expect(g.state.radioHp).toBe(CONFIG.radio.vida);
    expect(g.state.scrap).toBe(CONFIG.economia.chatarraInicial);
    expect(g.state.zombies.length).toBe(0);
    expect(Object.keys(g.state.pieces).length).toBe(0);
    expect(g.state.players.map((p) => p.id).sort()).toEqual(['a', 'b']);
  });

  it('no se reinicia a mitad de partida', () => {
    const g = new Game(CONFIG, 7);
    g.state.scrap = 33;
    g.apply({ t: 'reiniciar' });
    expect(g.state.scrap).toBe(33);
  });

  it('los pinchos dañan y el ralentizador frena', () => {
    const g = new Game(CONFIG, 1);
    g.state.phaseTimer = 999;
    g.state.scrap = 999;
    g.apply({ t: 'construir', slot: 0, kind: 'ralentizador', cx: 5, cy: 10 });
    g.apply({ t: 'construir', slot: 0, kind: 'pinchos', cx: 5, cy: 11 });
    const a = g.spawnZombie('comun', 5.5, 10.5);
    const b = g.spawnZombie('comun', 5.5, 11.5);
    const c = g.spawnZombie('comun', 5.5, 13.5);
    const ax = a.x;
    const cx = c.x;
    for (let i = 0; i < 20; i++) g.step(DT, {});
    expect(a.slowed).toBe(true);
    expect(Math.hypot(a.x - ax, a.y - 10.5)).toBeLessThan(Math.hypot(c.x - cx, c.y - 13.5));
    expect(b.hp).toBeLessThan(CONFIG.zombis.comun.vida);
  });

  it('el disparo hace daño al zombi apuntado y da chatarra al matarlo', () => {
    const g = new Game(CONFIG, 1);
    g.state.phaseTimer = 999;
    g.addPlayer('a', 0);
    const p = g.state.players[0];
    p.x = 10.5;
    p.y = 18.5;
    const z = g.spawnZombie('corredor', 14.5, 18.5);
    const scrap = g.state.scrap;
    for (let i = 0; i < 120 && g.state.zombies.length; i++) g.step(DT, { a: { mx: 0, my: 0, aim: Math.atan2(z.y - p.y, z.x - p.x), shoot: true } });
    expect(g.state.zombies.length).toBe(0);
    expect(g.state.scrap).toBe(scrap + CONFIG.zombis.corredor.recompensa);
  });
});
