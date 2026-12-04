import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';

const DT = 1 / 60;
function cleared(g: Game) {
  g.state.phase = 'oleada';
  g.state.spawnQueue = [];
  g.state.zombies = [];
  g.step(DT, {});
}

describe('preparación y mejoras', () => {
  it('la oleada no empieza hasta que los dos jugadores están listos (o se acaba el tiempo)', () => {
    const g = new Game(CONFIG, 1);
    g.addPlayer('a', 0);
    g.addPlayer('b', 1);
    expect(g.state.phaseTimer).toBe(CONFIG.tiempos.preparacionInicial);
    g.apply({ t: 'listo', slot: 0 });
    g.step(DT, {});
    expect(g.state.phase).toBe('preparacion');
    g.apply({ t: 'listo', slot: 1 });
    g.step(DT, {});
    expect(g.state.phase).toBe('oleada');
  });

  it('al superar una oleada se ofrecen 3 mejoras distintas y el equipo elige una', () => {
    const g = new Game(CONFIG, 1);
    g.addPlayer('a', 0);
    cleared(g);
    const offer = g.state.offer!;
    expect(offer).toHaveLength(3);
    expect(new Set(offer).size).toBe(3);
    expect(g.apply({ t: 'mejora', slot: 0, id: offer[1] }).ok).toBe(true);
    expect(g.state.upgrades[offer[1]]).toBe(1);
    expect(g.state.offer).toBeNull();
    // No se puede elegir otra.
    expect(g.apply({ t: 'mejora', slot: 0, id: offer[0] }).ok).toBe(false);
  });

  it('si nadie elige, al empezar la oleada se aplica la primera', () => {
    const g = new Game(CONFIG, 1);
    g.addPlayer('a', 0);
    cleared(g);
    const first = g.state.offer![0];
    g.apply({ t: 'listo', slot: 0 });
    g.step(DT, {});
    expect(g.state.upgrades[first]).toBe(1);
  });

  it('las mejoras cambian las reglas: barricadas, radio y pinchos', () => {
    const g = new Game(CONFIG, 1);
    g.state.scrap = 999;
    g.apply({ t: 'construir', slot: 0, kind: 'barricada', cx: 6, cy: 6 });
    const cell = 6 * CONFIG.mapa.ancho + 6;
    g.state.offer = ['barricadas', 'antena', 'pinchos'];
    g.apply({ t: 'mejora', slot: 0, id: 'barricadas' });
    expect(g.state.pieces[cell].hp).toBe(Math.round(CONFIG.piezas.barricada.vida * 1.4));
    g.state.offer = ['antena'];
    g.apply({ t: 'mejora', slot: 0, id: 'antena' });
    expect(g.state.radioMax).toBe(CONFIG.radio.vida + 100);
    expect(g.spikeDps()).toBe(CONFIG.piezas.pinchos.danoPorSegundo);
  });

  it('la torreta está bloqueada hasta elegir su mejora, y luego dispara sola', () => {
    const g = new Game(CONFIG, 1);
    g.state.phaseTimer = 999;
    g.state.scrap = 999;
    expect(g.canBuild('torreta', 8, 16)).toBe('bloqueada');
    g.state.offer = ['torreta'];
    g.apply({ t: 'mejora', slot: 0, id: 'torreta' });
    expect(g.apply({ t: 'construir', slot: 0, kind: "torreta", cx: 12, cy: 16 }).ok).toBe(true);
    const z = g.spawnZombie("comun", 15.5, 16.5);
    for (let i = 0; i < 60; i++) g.step(DT, {});
    expect(z.hp).toBeLessThan(z.maxHp);
  });

  it('el hinchado revienta contra una barricada y la daña mucho', () => {
    const g = new Game(CONFIG, 1);
    g.state.phaseTimer = 999;
    g.state.scrap = 9999;
    // Anillo cerrado: tendrá que ir a por una barricada.
    for (let y = 9; y <= 12; y++)
      for (let x = 13; x <= 16; x++) if (!(x >= 14 && x <= 15 && y >= 10 && y <= 11)) g.apply({ t: 'construir', slot: 0, kind: 'barricada', cx: x, cy: y });
    const before = Object.keys(g.state.pieces).length;
    g.spawnZombie('hinchado', 8.5, 10.5);
    let boom = false;
    for (let i = 0; i < 60 * 15 && !boom; i++) {
      g.step(DT, {});
      boom = g.state.events.some((e) => e.t === 'revienta');
    }
    expect(boom).toBe(true);
    expect(g.state.zombies.length).toBe(0);
    expect(g.state.kills).toBe(0); // reventó solo: no da chatarra
    const hurt = Object.values(g.state.pieces).filter((p) => p.hp < CONFIG.piezas.barricada.vida).length;
    expect(hurt + (before - Object.keys(g.state.pieces).length)).toBeGreaterThan(0);
  });
});
