import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';
import type { PlayerInput } from '../src/sim/types';

const DT = 1 / 60;
function setup() {
  const g = new Game(CONFIG, 1);
  g.state.phaseTimer = 999;
  g.addPlayer('a', 0);
  const p = g.state.players[0];
  p.x = 6.5;
  p.y = 18.5;
  return { g, p };
}
const fire = (weapon: PlayerInput['weapon']): PlayerInput => ({ mx: 0, my: 0, aim: 0, shoot: true, weapon });

describe('armas', () => {
  it('la escopeta reparte perdigones en abanico y gasta un cartucho por disparo', () => {
    const { g, p } = setup();
    const a = g.spawnZombie('comun', 9.5, 18.5);
    const b = g.spawnZombie('comun', 9.5, 19.5);
    g.step(DT, { a: fire('escopeta') }); // cambia de arma (tarda un poco)
    for (let i = 0; i < 20; i++) g.step(DT, { a: fire('escopeta') });
    expect(p.ammo.escopeta).toBe(CONFIG.armas.escopeta.municionInicial - 1);
    expect(a.hp).toBeLessThan(CONFIG.zombis.comun.vida);
    expect(b.hp).toBeLessThan(CONFIG.zombis.comun.vida);
  });

  it('el cohete de la bazuca viaja y explota dañando a todos los de alrededor', () => {
    const { g, p } = setup();
    const z = [g.spawnZombie('bruto', 14.5, 18.5), g.spawnZombie('comun', 15.5, 17.8), g.spawnZombie('comun', 15.2, 19.3)];
    const lejos = g.spawnZombie('comun', 20.5, 15.5);
    let sawRocket = false;
    let boom = false;
    for (let i = 0; i < 90; i++) {
      g.step(DT, { a: fire('bazuca') });
      if (g.state.rockets.length) sawRocket = true;
      if (g.state.events.some((e) => e.t === 'explosion')) boom = true;
    }
    expect(sawRocket).toBe(true);
    expect(boom).toBe(true);
    expect(p.ammo.bazuca).toBeLessThan(CONFIG.armas.bazuca.municionInicial);
    for (const q of z) expect(q.hp).toBeLessThan(CONFIG.zombis[q.kind].vida);
    expect(lejos.hp).toBe(CONFIG.zombis.comun.vida);
  });

  it('sin munición no dispara y avisa; al superar una oleada se recarga', () => {
    const { g, p } = setup();
    p.ammo.bazuca = 0;
    p.weapon = 'bazuca';
    g.step(DT, { a: fire('bazuca') });
    expect(g.state.rockets.length).toBe(0);
    expect(g.state.events.some((e) => e.t === 'sinMunicion')).toBe(true);
    g.state.phase = 'oleada';
    g.state.spawnQueue = [];
    g.state.zombies = [];
    g.step(DT, {});
    expect(g.state.phase).toBe('preparacion');
    expect(p.ammo.bazuca).toBe(CONFIG.armas.bazuca.municionPorOleada);
  });
});
