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

import { lobbyRows, lobbyStatus } from '../src/ui/lobby-panel';

describe('vestíbulo visible antes de la partida', () => {
  const base = { room: 'FAROL', map: 'Muelle', mySlot: 0, players: [{ slot: 0, ready: false }] };
  it('no inventa jugadores, lista de espera ni confirmación de inicio', () => {
    const rows = lobbyRows(base);
    expect(rows.map(p => [p.title, p.presence])).toEqual([['Anfitrión · Tú', 'No listo'], ['Invitado', 'Sin conectar']]);
    expect(lobbyStatus(base)).toMatch(/Comparte el código/);
  });
  it('distingue el estado de cada puesto incluso si llega en otro orden', () => {
    const state = { ...base, mySlot: 1, players: [{ slot: 1, ready: true, name: 'Luna' }, { slot: 0, ready: false, name: 'Sol' }] };
    expect(lobbyRows(state).map(p => [p.name, p.presence])).toEqual([['Sol', 'No listo'], ['Luna', 'Listo']]);
    expect(lobbyStatus(state)).toMatch(/anfitrión/i);
    const both = { ...state, players: state.players.map(p => ({ ...p, ready: true })) };
    expect(lobbyStatus(both)).toMatch(/Equipo listo/);
  });
  it('interpreta una desconexión a partir del nuevo estado sin conservar al invitado', () => {
    expect(lobbyRows({ ...base, players: [] }).every(p => p.presence === 'Sin conectar')).toBe(true);
    expect(lobbyStatus({ ...base, players: [] })).toMatch(/Conectando/);
  });
});
