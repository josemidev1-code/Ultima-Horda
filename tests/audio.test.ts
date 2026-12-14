import { describe, expect, it } from 'vitest';
import { spatialPan, Sfx } from '../src/audio';

describe('mezcla del oyente', () => {
  const me = { x: 2, y: 3 };
  it('sitúa las fuentes con respecto a la derecha de la cámara', () => {
    expect(spatialPan({ x: 2, y: 13 }, me, 0)).toBeCloseTo(0.8);
    expect(spatialPan({ x: 2, y: 13 }, me, Math.PI)).toBeCloseTo(-0.8);
    expect(spatialPan({ x: 12, y: 3 }, me, 0)).toBe(0);
    expect(spatialPan(me, me, Math.PI)).toBe(0);
    expect(spatialPan(me, undefined, 0)).toBe(0);
  });
  it('mantiene el volumen al silenciar y limita valores inválidos', () => {
    const s = new Sfx();
    s.setVolume(0.25); s.toggleMute(); s.toggleMute();
    expect(s.volume).toBe(0.25);
    s.setVolume(2); expect(s.volume).toBe(1);
    s.setVolume(-1); expect(s.volume).toBe(0);
    s.setVolume(NaN); expect(s.volume).toBe(0);
  });
});
