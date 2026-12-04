import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';

function runZombie(g: Game, seconds: number) {
  const modes = new Set<string>();
  for (let t = 0; t < seconds; t += 1 / 30) {
    g.step(1 / 30, {});
    for (const z of g.state.zombies) modes.add(z.mode);
  }
  return modes;
}

function freshGame() {
  const g = new Game(CONFIG, 1);
  g.state.scrap = 100000;
  g.state.phaseTimer = 9999; // que no empiece la oleada sola
  return g;
}

describe('caminos', () => {
  it('un zombi sin obstáculos llega a la radio y la golpea', () => {
    const g = freshGame();
    g.spawnZombie('comun', 0.5, 10.5);
    const modes = runZombie(g, 20);
    expect(modes.has('radio')).toBe(true);
    expect(g.state.radioHp).toBeLessThan(CONFIG.radio.vida);
  });

  it('rodea una barricada si hay otro camino razonable', () => {
    const g = freshGame();
    // Muro corto de barricadas delante de la puerta oeste.
    for (let y = 8; y <= 13; y++) expect(g.apply({ t: 'construir', slot: 0, kind: 'barricada', cx: 5, cy: y }).ok).toBe(true);
    g.spawnZombie('comun', 0.5, 10.5);
    const modes = runZombie(g, 30);
    expect(modes.has('barricada')).toBe(false);
    expect(modes.has('radio')).toBe(true);
    expect(Object.keys(g.state.pieces).length).toBe(6);
  });

  it('ataca y rompe una barricada si el paso está cerrado', () => {
    const g = freshGame();
    // Anillo completo alrededor de la radio (14..15, 10..11).
    for (let y = 9; y <= 12; y++)
      for (let x = 13; x <= 16; x++) {
        if (x >= 14 && x <= 15 && y >= 10 && y <= 11) continue;
        expect(g.apply({ t: 'construir', slot: 0, kind: 'barricada', cx: x, cy: y }).ok).toBe(true);
      }
    const before = Object.keys(g.state.pieces).length;
    g.spawnZombie('comun', 0.5, 10.5);
    const modes = runZombie(g, 60);
    expect(modes.has('barricada')).toBe(true);
    expect(Object.keys(g.state.pieces).length).toBe(before - 1);
    expect(modes.has('radio')).toBe(true);
  });
});

describe('construcción', () => {
  it('solo cobra si la colocación se confirma y no permite dos piezas en la misma casilla', () => {
    const g = freshGame();
    g.state.scrap = 100;
    const a = g.apply({ t: 'construir', slot: 0, kind: 'barricada', cx: 6, cy: 6 });
    const b = g.apply({ t: 'construir', slot: 1, kind: 'pinchos', cx: 6, cy: 6 });
    expect(a.ok).toBe(true);
    expect(b).toEqual({ ok: false, reason: 'ocupado' });
    expect(g.state.scrap).toBe(100 - CONFIG.piezas.barricada.coste);
  });

  it('rechaza fuera de zona y sin chatarra', () => {
    const g = freshGame();
    g.state.scrap = 5;
    expect(g.canBuild('barricada', 1, 10)).toBe('fuera');
    expect(g.canBuild('barricada', 14, 10)).toBe('fuera'); // radio
    expect(g.canBuild('barricada', 6, 6)).toBe('chatarra');
    const scrap = g.state.scrap;
    expect(g.apply({ t: 'construir', slot: 0, kind: 'barricada', cx: 6, cy: 6 }).ok).toBe(false);
    expect(g.state.scrap).toBe(scrap);
  });
});
