// Herramienta de diagnóstico local. Sin reloj, red, dibujo ni autoridad adicional en la simulación.
import type { Game } from './game';
import type { Phase } from './types';

const HZ = 60;
const MAX_PASOS = 600 * HZ;
const FIN = (fase: Phase) => fase === 'victoria' || fase === 'derrota';
export interface Avance {
  pasos: number;
  segundosAvanzados: number;
  fase: Phase;
  motivo: 'completo' | 'presupuesto' | 'fin';
}

/** Recorre pasos enteros; `ceder` permite al llamador poner un límite de CPU. No redondea hacia arriba. */
export function adelantarSimulacion(game: Game, segundos: number, ceder?: () => boolean): Avance {
  if (typeof segundos !== 'number' || !Number.isFinite(segundos) || segundos < 0)
    throw new RangeError('Indica una duración finita, en segundos, mayor o igual que cero.');
  const frames = segundos * HZ;
  // Corrige únicamente el error de representación de duraciones expresadas como pasos / 60.
  const objetivo = Math.floor(frames + 2 * Number.EPSILON * frames);
  const max = Math.min(objetivo, MAX_PASOS);
  let pasos = 0;
  while (pasos < max && !FIN(game.state.phase)) {
    if (pasos > 0 && ceder?.()) break;
    game.step(1 / HZ, {});
    pasos++;
  }
  return {
    pasos, segundosAvanzados: pasos / HZ, fase: game.state.phase,
    motivo: FIN(game.state.phase) ? 'fin' : pasos < objetivo ? 'presupuesto' : 'completo',
  };
}
