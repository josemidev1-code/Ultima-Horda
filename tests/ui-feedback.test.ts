import { describe, expect, it } from 'vitest';
import { normalizePreferences } from '../src/ui/preferences';

describe('preferencias de accesibilidad', () => {
  it('restaura los valores iniciales cuando los datos no son válidos', () => {
    expect(normalizePreferences({ sensitivity: NaN, volume: 'alto', reducedMotion: 1 }, true))
      .toEqual({ sensitivity: 1, volume: 1, fov: 72, reducedMotion: true });
  });
  it('mantiene FOV vertical compatible al migrar y respeta los extremos seguros', () => {
    expect(normalizePreferences({ fov: 0 }, false).fov).toBe(55);
    expect(normalizePreferences({ fov: 135 }, false).fov).toBe(100);
    expect(normalizePreferences({ fov: 85 }, false).fov).toBe(85);
    expect(normalizePreferences({ fov: '80' }, false).fov).toBe(72);
  });
  it('limita los controles y permite silencio y movimiento reducido', () => {
    expect(normalizePreferences({ sensitivity: 4, volume: -1, reducedMotion: true }, false))
      .toEqual({ sensitivity: 2, volume: 0, fov: 72, reducedMotion: true });
  });
});

import { equipmentLine, teammateLine } from '../src/ui/feedback';
import { CONFIG } from '../src/config';

describe('información táctica', () => {
  const pos = { x: 0, y: 0, aim: Math.PI / 2 };
  it('orienta según la mirada del jugador, no según la pantalla', () => {
    expect(teammateLine(pos, { x: 3, y: 0 })).toBe('Izquierda · 3 casillas');
    expect(teammateLine(pos, { x: 0, y: 5 })).toBe('Delante · 5 casillas');
    expect(teammateLine(pos, pos)).toBe('A tu lado');
  });
  it('distingue coste, déficit y bloqueo sin inventar munición o vida', () => {
    const cost = CONFIG.piezas.barricada.coste;
    expect(equipmentLine(CONFIG, 'barricada', cost - 3, {}, undefined)).toContain('Faltan 3');
    expect(equipmentLine(CONFIG, 'barricada', cost, {}, undefined)).toContain('Clic para colocar');
    expect(equipmentLine(CONFIG, 'torreta', 999, {}, undefined)).toContain('Desbloquea');
    expect(equipmentLine(CONFIG, 'pistola', 0, {}, { pistola: -1, escopeta: 0, bazuca: 0 })).toContain('∞');
    expect(equipmentLine(CONFIG, 'bazuca', 0, {}, { pistola: -1, escopeta: 0, bazuca: 0 })).toContain('Sin munición');
  });
});
