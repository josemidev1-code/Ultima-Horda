import { describe, expect, it } from 'vitest';
import { normalizePreferences } from '../src/ui/preferences';

describe('preferencias de accesibilidad', () => {
  it('restaura los valores iniciales cuando los datos no son válidos', () => {
    expect(normalizePreferences({ sensitivity: NaN, volume: 'alto', reducedMotion: 1 }, true))
      .toEqual({ sensitivity: 1, volume: 1, reducedMotion: true });
  });
  it('limita los controles y permite silencio y movimiento reducido', () => {
    expect(normalizePreferences({ sensitivity: 4, volume: -1, reducedMotion: true }, false))
      .toEqual({ sensitivity: 2, volume: 0, reducedMotion: true });
  });
});
