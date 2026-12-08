import { describe, expect, it } from 'vitest';
import { fieldState, pausePanel } from '../src/ui/session-panels';

describe('pantallas de misión', () => {
  it('no presenta como pausa global la interrupción de un único jugador en red', () => {
    expect(pausePanel(false)).toContain('El tiempo de la partida está detenido');
    expect(pausePanel(true)).toContain('La partida sigue en curso');
    expect(pausePanel(true)).toContain('Reanudar controles');
    expect(pausePanel(false)).toContain('Reanudar partida');
  });
  it('expone mejora sin convertir una elección de cartas en un bloqueo del reloj', () => {
    expect(fieldState('preparacion', false)).toBe('preparacion');
    expect(fieldState('preparacion', true)).toBe('mejora');
    expect(fieldState('oleada', true)).toBe('oleada');
    expect(fieldState('victoria', false)).toBe('victoria');
    expect(fieldState('derrota', false)).toBe('derrota');
  });
});
