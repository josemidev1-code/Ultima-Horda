// Recompensa del equipo, decidida solo por Game durante la preparación del Patio.
import type { GameState } from './types';

export type AlijoId = 'municion' | 'soldadura' | 'chatarra';
export type OpcionAlijo = { id: 'municion'; escopeta: number; bazuca: number }
  | { id: 'soldadura' | 'chatarra'; value: number };
export interface AlijoPatio { wave: number; options: OpcionAlijo[]; chosen?: AlijoId }

export function opcionesAlijo(s: Pick<GameState, 'players' | 'radioHp' | 'radioMax'>): OpcionAlijo[] {
  const options: OpcionAlijo[] = [];
  if (s.players.some(p => p.ammo.escopeta <= 16 || p.ammo.bazuca <= 4))
    options.push({ id: 'municion', escopeta: 4, bazuca: 1 });
  const reparacion = Math.min(60, Math.floor(s.radioMax - s.radioHp));
  if (reparacion > 0) options.push({ id: 'soldadura', value: reparacion });
  options.push({ id: 'chatarra', value: 12 });
  return options;
}

/** Tanto snapshots como relevos reciben datos externos; acepta solo nuestro contrato finito. */
export function alijoValido(value: unknown, wave: number, phase: string): value is AlijoPatio {
  if (!value || typeof value !== 'object' || phase !== 'preparacion' || wave < 1) return false;
  const a = value as AlijoPatio;
  const ids = new Set<AlijoId>();
  if (a.wave !== wave || !Array.isArray(a.options) || !a.options.length || a.options.length > 3) return false;
  for (const o of a.options) {
    if (!o || typeof o !== 'object' || ids.has(o.id)) return false;
    if (o.id === 'municion') {
      if (o.escopeta !== 4 || o.bazuca !== 1) return false;
    } else if (o.id === 'soldadura') {
      if (!Number.isInteger(o.value) || o.value < 1 || o.value > 60) return false;
    } else if (o.id !== 'chatarra' || o.value !== 12) return false;
    ids.add(o.id);
  }
  return ids.has('chatarra') && (a.chosen === undefined || ids.has(a.chosen));
}
