/** Controles locales: nunca forman parte de la simulación ni del protocolo cooperativo. */
export interface Preferences {
  sensitivity: number;
  volume: number;
  reducedMotion: boolean;
}

const KEY = 'ultima-senal-ajustes-v1';
const bounded = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function normalizePreferences(raw: unknown, systemReduced: boolean): Preferences {
  const values = raw && typeof raw === 'object' ? raw as Partial<Preferences> : {};
  return {
    sensitivity: bounded(values.sensitivity, 0.4, 2, 1),
    volume: bounded(values.volume, 0, 1, 1),
    reducedMotion: typeof values.reducedMotion === 'boolean' ? values.reducedMotion : systemReduced,
  };
}

let cached: Readonly<Preferences> | undefined;
export function readPreferences(): Readonly<Preferences> {
  if (cached) return cached;
  const systemReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raw: unknown;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* sin almacenamiento */ }
  return cached = Object.freeze(normalizePreferences(raw, systemReduced));
}

export function updatePreferences(patch: Partial<Preferences>): Readonly<Preferences> {
  const previous = readPreferences();
  cached = Object.freeze(normalizePreferences({ ...previous, ...patch }, previous.reducedMotion));
  try { localStorage.setItem(KEY, JSON.stringify(cached)); } catch { /* se mantienen en esta sesión */ }
  return cached;
}
