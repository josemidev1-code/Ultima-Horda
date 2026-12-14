import { describe, expect, it, vi } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';
import { adelantarSimulacion } from '../src/sim/adelantar';
import { FIXED_DT } from '../src/net/session';

function partida() {
  const g = new Game(CONFIG, 417);
  g.addPlayer('local', 0);
  return g;
}

describe('R7 · avance inmediato por pasos normales', () => {
  it('coincide con 6000 pasos normales incluidos cambios de fase, daño y RNG', () => {
    const g = partida(), control = partida();
    for (let i=0; i<6000 && control.state.phase!=='derrota'; i++) control.step(FIXED_DT, {});
    const r = adelantarSimulacion(g, 100);
    expect(r.segundosAvanzados).toBeCloseTo(g.state.time, 8);
    expect(g.state).toEqual(control.state);
  });

  it('informa del avance parcial, permite reanudar y nunca inventa tiempo', () => {
    const g = partida(), control = partida();
    const partial = adelantarSimulacion(g, 4, () => g.state.time >= 1);
    expect(partial.motivo).toBe('presupuesto');
    expect(partial.pasos).toBeGreaterThan(0);
    expect(partial.pasos).toBeLessThan(240);
    const rest = adelantarSimulacion(g, (240 - partial.pasos) / 60);
    expect(rest.pasos + partial.pasos).toBe(240);
    adelantarSimulacion(control, 4);
    expect(g.state).toEqual(control.state);
  });

  it('no procesa fracciones de un paso, entradas no válidas ni partidas acabadas', () => {
    const g = partida();
    const spy = vi.spyOn(g, 'step');
    for (const n of [-1, NaN, Infinity, '2' as unknown as number]) expect(() => adelantarSimulacion(g,n)).toThrow();
    expect(adelantarSimulacion(g, 0).pasos).toBe(0);
    expect(adelantarSimulacion(g, 1/120).pasos).toBe(0);
    g.state.phase = 'victoria';
    expect(adelantarSimulacion(g, 10)).toMatchObject({pasos:0,segundosAvanzados:0,motivo:'fin',fase:'victoria'});
    expect(spy).not.toHaveBeenCalled();
  });

  it('una petición enorme no paraliza el navegador ni concede la victoria', () => {
    const g = partida();
    g.state.phaseTimer = 1e9;
    const r = adelantarSimulacion(g, Number.MAX_VALUE);
    expect(r.motivo).toBe('presupuesto');
    expect(r.pasos).toBeGreaterThan(0);
    expect(r.pasos).toBeLessThanOrEqual(36000);
    expect(r.fase).toBe('preparacion');
  });
});
