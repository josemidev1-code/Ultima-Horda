// Generador de oleadas: las tres primeras están hechas a mano; desde la 4 crecen solas.
import type { GameConfig, WaveDef, ZombieKind } from '../config';

/** Oleada n (0 = la primera). Determinista: el anfitrión y las pruebas obtienen lo mismo. */
export function waveDef(cfg: GameConfig, n: number): WaveDef {
  const O = cfg.oleadas;
  if (n < O.primeras.length) return O.primeras[n];
  const k = n - O.primeras.length + 1; // 1, 2, 3...
  const total = Math.round(O.zombisBase + O.zombisPorOleada * k);
  const boss = (n + 1) % O.jefeCada === 0;
  // Reparto que va cambiando: menos comunes y más brutos según avanza la partida.
  const t = Math.min(1, k / 24);
  const share: Record<ZombieKind, number> = {
    comun: 0.5 - 0.22 * t,
    corredor: 0.32 - 0.04 * t,
    bruto: 0.1 + 0.12 * t + (boss ? 0.12 : 0),
    hinchado: n + 1 >= O.hinchadosDesde ? 0.08 + 0.08 * t : 0,
  };
  const sum = Object.values(share).reduce((a, b) => a + b, 0);
  const grupos = (Object.keys(share) as ZombieKind[])
    .map((tipo) => ({ tipo, cantidad: Math.round((total * share[tipo]) / sum) }))
    .filter((g) => g.cantidad > 0);
  const intervalo = Math.max(O.intervaloMinimo, O.intervaloBase * Math.pow(0.95, k)) * (boss ? 1.3 : 1);
  return { grupos, intervalo };
}

/** Multiplicador de vida de los zombis en la oleada n. */
export function hpMultiplier(cfg: GameConfig, n: number) {
  const k = Math.max(0, n - cfg.oleadas.primeras.length + 1);
  return 1 + cfg.oleadas.vidaExtraPorOleada * k;
}

export function isBossWave(cfg: GameConfig, n: number) {
  return n >= cfg.oleadas.primeras.length && (n + 1) % cfg.oleadas.jefeCada === 0;
}
