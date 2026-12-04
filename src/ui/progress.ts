// Progreso guardado en este navegador: mejor oleada y estrellas de cada mapa y nivel.
// ★ superar la oleada 10 · ★★ superar la 20 · ★★★ aguantar las 30.
// Un nivel se desbloquea con estrellas en el anterior del mismo mapa (Normal: 1, Pesadilla: 2).

const KEY = 'ultima-senal-progreso-v1';

export interface Record {
  best: number; // oleadas superadas
  win: boolean;
}

type Store = { [mapLevel: string]: Record };

function load(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
}
function save(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* sin almacenamiento: el progreso dura solo esta sesión */
  }
}

let store = load();
const k = (map: string, n: number) => `${map}:${n}`;

export const STAR_WAVES = [10, 20];

export function get(map: string, n: number): Record {
  return store[k(map, n)] ?? { best: 0, win: false };
}

export function stars(map: string, n: number) {
  const r = get(map, n);
  if (r.win) return 3;
  return STAR_WAVES.filter((w) => r.best >= w).length;
}

export const NEEDED = [0, 0, 1, 2]; // estrellas en el nivel anterior para desbloquear el nivel n

export function unlocked(map: string, n: number) {
  return n <= 1 || stars(map, n - 1) >= NEEDED[n];
}

/** Guarda un resultado. Devuelve las estrellas ganadas ahora y el nivel desbloqueado, si lo hay. */
export function record(map: string, n: number, waves: number, win: boolean) {
  const before = stars(map, n);
  const wasNext = unlocked(map, n + 1);
  const r = get(map, n);
  store = load();
  store[k(map, n)] = { best: Math.max(r.best, waves), win: r.win || win };
  save(store);
  const after = stars(map, n);
  return { gained: after - before, stars: after, unlockedNext: n < 3 && !wasNext && unlocked(map, n + 1) };
}

export function starText(n: number) {
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}
