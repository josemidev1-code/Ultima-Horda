import { describe, expect, it } from 'vitest';
import { MAPAS, NIVELES, buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { CONFIG } from '../src/config';
import { playLong } from './bot';

describe('mapas y niveles', () => {
  for (const m of MAPAS) {
    it(`${m.nombre}: desde todas las entradas se llega a la radio y nada pisa las entradas`, () => {
      const g = new Game(buildConfig(m.id, 2), 1);
      expect(g.map.spawns.length).toBe(m.entradas.reduce((a, e) => a + e.hasta - e.desde + 1, 0));
      for (const kind of ['comun', 'corredor', 'bruto', 'hinchado'] as const) {
        const dist = g.flowFor(kind);
        for (const sp of g.map.spawns) expect(Number.isFinite(dist[g.map.idx(sp.x, sp.y)])).toBe(true);
      }
      // La ruta prevista desde cada puerta acaba junto a la radio.
      for (const gt of g.map.gates) {
        const route = g.predictRoute('comun', gt.x, gt.y);
        const end = route[route.length - 1];
        expect(Math.hypot(end.x + 0.5 - g.map.radioCenter.x, end.y + 0.5 - g.map.radioCenter.y)).toBeLessThan(2.2);
      }
      // Ni la radio ni los obstáculos tapan una puerta ni su zona de entrada.
      for (const sp of g.map.spawns) expect(g.map.staticBlocked(sp.x, sp.y)).toBe(false);
    });

    it(`${m.nombre}: sin construir se pierde pronto`, () => {
      const g = new Game(buildConfig(m.id, 2), 3);
      g.addPlayer('a', 0);
      const s = playLong(g, ['a'], [], 3, 900);
      expect(s.phase).toBe('derrota');
      expect(s.wave).toBeLessThanOrEqual(3);
    }, 30000);
  }

  it('los niveles cambian la dificultad', () => {
    const [f, n, p] = NIVELES.map((l) => buildConfig('emisora', l.n));
    expect(f.zombis.bruto.vida).toBeLessThan(n.zombis.bruto.vida);
    expect(p.zombis.bruto.vida).toBeGreaterThan(n.zombis.bruto.vida);
    expect(f.economia.chatarraInicial).toBeGreaterThan(p.economia.chatarraInicial);
    expect(p.oleadas.zombisPorOleada).toBeGreaterThan(f.oleadas.zombisPorOleada);
    // El mapa por defecto en nivel normal es exactamente la configuración base.
    expect(n).toEqual(CONFIG);
  });
});
