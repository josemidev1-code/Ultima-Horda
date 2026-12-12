import { describe, expect, it } from 'vitest';
import { MAPAS, buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { FirstClickGate, openingHeading, buildAim, BUILD_REACH, OPENING_PITCH } from '../src/ui/survivalFps';

describe('inicio FPS y construcción', () => {
  it('mantener el clic que captura no dispara ni construye, también en modo de ratón libre', () => {
    const gate = new FirstClickGate();
    expect(gate.read(true, false, 1, true, true)).toEqual({ capture: true, clicked: false, held: false });
    expect(gate.read(true, true, 1, false, true).held).toBe(false);
    expect(gate.read(true, true, 1, false, false).held).toBe(false);
    expect(gate.read(true, true, 2, true, true)).toEqual({ capture: false, clicked: true, held: true });
  });
  it('la táctica admite el primer clic y nunca intenta capturar', () => {
    expect(new FirstClickGate().read(false, false, 3, true, true)).toEqual({ capture: false, clicked: true, held: true });
  });
  it('distingue horizonte, distancia, bloqueo y colocación sin inventar casillas', () => {
    const me = { x: 2, y: 1 }, max = { x: 2 + BUILD_REACH, y: 1 };
    expect(buildAim(null, me).state).toBe('no-ground');
    expect(buildAim(max, undefined).state).toBe('waiting');
    expect(buildAim(max, me).state).toBe('target');
    expect(buildAim({x:max.x + 0.001,y:1}, me).state).toBe('too-far');
  });
  for (const map of MAPAS) for (const slot of [0, 1]) {
    it(`mira hacia una entrada del mapa ${map.id} desde el puesto ${slot+1}`, () => {
      const game = new Game(buildConfig(map.id,1));
      game.addPlayer('jugador',slot);
      const me = game.state.players[0];
      const yaw = openingHeading(game.map, me);
      expect(game.map.gates.some(g => Math.abs(yaw - Math.atan2(g.y + .5 - me.y, g.x + .5 - me.x)) < 1e-8)).toBe(true);
      const range = 1.55 / Math.tan(-OPENING_PITCH);
      expect(range).toBeLessThan(BUILD_REACH);
    });
  }
});
