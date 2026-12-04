import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';
import { EMBUDO, makeBot, playOut } from './bot';

const DT = 1 / 60;
const SEEDS = [1, 2, 3, 4];

describe('partida completa', () => {
  it('sin defensa ni disparos, la radio cae (derrota)', () => {
    const s = playOut(new Game(CONFIG, 7), []);
    expect(s.phase).toBe('derrota');
    expect(s.radioHp).toBe(0);
  });

  it('construir cambia el resultado: un jugador solo dispara y pierde; con un embudo de trampas gana', () => {
    for (const seed of SEEDS) {
      const solo = new Game(CONFIG, seed);
      solo.addPlayer('a', 0);
      expect(playOut(solo, ['a'], [], seed).phase).toBe('derrota');

      const conDefensa = new Game(CONFIG, seed);
      conDefensa.addPlayer('a', 0);
      const s = playOut(conDefensa, ['a'], EMBUDO, seed);
      expect(s.phase).toBe('victoria');
      expect(s.wave).toBe(CONFIG.oleadas.length - 1);
    }
  });

  it('en cooperativo también hace falta construir', () => {
    for (const seed of SEEDS) {
      const g = new Game(CONFIG, seed);
      g.addPlayer('a', 0);
      g.addPlayer('b', 1);
      expect(playOut(g, ['a', 'b'], [], seed).phase).toBe('derrota');
      const h = new Game(CONFIG, seed);
      h.addPlayer('a', 0);
      h.addPlayer('b', 1);
      expect(playOut(h, ['a', 'b'], EMBUDO, seed).phase).toBe('victoria');
    }
  });

  it('las oleadas traen los tipos pedidos: común en la 1, corredor en la 2, bruto en la 3', () => {
    const g = new Game(CONFIG, 3);
    const seen: string[][] = [[], [], []];
    g.addPlayer('a', 0);
    const bot = makeBot();
    for (let t = 0; t < 900; t += DT) {
      for (const [kind, cx, cy] of EMBUDO) g.apply({ t: 'construir', slot: 0, kind, cx, cy });
      if (g.state.phase === 'preparacion') g.apply({ t: 'listo' });
      g.step(DT, { a: bot(g, 'a') });
      for (const z of g.state.zombies) if (!seen[g.state.wave].includes(z.kind)) seen[g.state.wave].push(z.kind);
      if (g.state.phase === 'victoria' || g.state.phase === 'derrota') break;
    }
    expect(seen[0].sort()).toEqual(['comun']);
    expect(seen[1]).toContain('corredor');
    expect(seen[1]).not.toContain('bruto');
    expect(seen[2]).toContain('bruto');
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
