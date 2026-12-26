// Generador de oleadas: las tres primeras están hechas a mano; desde la 4 crecen solas.
import { FUERTE, type GameConfig, type WaveDef, type ZombieKind } from '../config';

/** Oleada n (0 = la primera). Determinista: el anfitrión y las pruebas obtienen lo mismo. */
function baseWave(cfg: GameConfig, n: number): WaveDef {
  const O = cfg.oleadas;
  if (n < O.primeras.length) return O.primeras[n];
  const k = n - O.primeras.length + 1; // 1, 2, 3...
  const total = Math.round(O.zombisBase + O.zombisPorOleada * k);
  const boss = (n + 1) % O.jefeCada === 0;
  // Reparto que va cambiando: menos comunes y más brutos según avanza la partida.
  const t = Math.min(1, k / 24);
  const share: Record<Exclude<ZombieKind,'lanzador'>, number> = {
    comun: 0.5 - 0.22 * t,
    corredor: 0.32 - 0.04 * t,
    bruto: 0.1 + 0.12 * t + (boss ? 0.12 : 0),
    hinchado: n + 1 >= O.hinchadosDesde ? 0.08 + 0.08 * t : 0,
  };
  const sum = Object.values(share).reduce((a, b) => a + b, 0);
  // Reparto por restos mayores: el redondeo individual cambiaba el total de la oleada.
  const quotas = (Object.keys(share) as (keyof typeof share)[]).map((tipo) => {
    const exact = total * share[tipo] / sum;
    return { tipo, cantidad: Math.floor(exact), resto: exact - Math.floor(exact) };
  });
  const remaining = total - quotas.reduce((count, q) => count + q.cantidad, 0);
  // El orden estable de ECMAScript resuelve empates sin introducir azar.
  for (const q of [...quotas].sort((a, b) => b.resto - a.resto).slice(0, remaining)) q.cantidad++;
  const grupos = quotas.filter(q => q.cantidad > 0).map(({ tipo, cantidad }) => ({ tipo, cantidad }));
  return { grupos, intervalo: waveInterval(cfg, n) };
}

/** Multiplicador de vida de los zombis en la oleada n. */
export function hpMultiplier(cfg: GameConfig, n: number) {
  if(cfg.fuerte)return 1+n*FUERTE.refuerzo;
  const k = Math.max(0, n - cfg.oleadas.primeras.length + 1);
  return 1 + cfg.oleadas.vidaExtraPorOleada * k;
}

export function isBossWave(cfg: GameConfig, n: number) {
  if(cfg.fuerte)return n===cfg.oleadas.total-1;
  return n >= cfg.oleadas.primeras.length && (n + 1) % cfg.oleadas.jefeCada === 0;
}

/** Separación entre apariciones. La simulación no recalcula el reparto al generar cada zombi. */
export function waveInterval(cfg: GameConfig, n: number): number {
  const o = cfg.oleadas;
  if (n < o.primeras.length) return o.primeras[n].intervalo;
  const k = n - o.primeras.length + 1;
  return Math.max(o.intervaloMinimo, o.intervaloBase * Math.pow(0.95, k)) * (isBossWave(cfg, n) ? 1.3 : 1);
}

const THREATS = {
  lanzador: { title:'Carga de lanzador', tip:'Un impacto durante el aviso corta el salto.' },
  comun: { title: 'Marea de comunes', tip: 'Concentra los pinchos en el paso estrecho.' },
  corredor: { title: 'Incursión veloz', tip: 'Cierra los huecos y ralentiza a los corredores.' },
  bruto: { title: 'Asedio de brutos', tip: 'Prepara una segunda línea detrás de las barricadas.' },
  hinchado: { title: 'Sabotaje explosivo', tip: 'Abate a los hinchados a distancia, antes de que alcancen las defensas.' },
} satisfies Record<ZombieKind, { title: string; tip: string }>;

function threat(cfg: GameConfig, n: number): ZombieKind {
  const o = cfg.oleadas;
  if (n < o.primeras.length) return n === 0 ? 'comun' : n === 1 ? 'corredor' : 'bruto';
  if (isBossWave(cfg, n)) return 'bruto';
  // Las rondas de asedio no consumen un turno de rotación.
  const bossesBefore = Math.floor(n / o.jefeCada) - Math.floor(o.primeras.length / o.jefeCada);
  const cycle = ['corredor', 'hinchado', 'comun'] as const;
  const role = cycle[(n - o.primeras.length - bossesBefore) % cycle.length];
  return role === 'hinchado' && n + 1 < o.hinchadosDesde ? 'comun' : role;
}

/** Índice de base cero y cantidad real de jugadores, no de huecos disponibles. */
export function waveBrief(cfg: GameConfig, waveIndex: number, players: number) {
  const groups = baseWave(cfg, waveIndex).grupos.map(({ tipo, cantidad }) => ({
    tipo,
    cantidad: players >= 2 ? Math.round(cantidad * cfg.economia.multiplicadorDosJugadores) : cantidad,
  }));
  const total = groups.reduce((s, g) => s + g.cantidad, 0);
  if(cfg.fuerte) {
    const [title,tip]=[
      ['Primer contacto','Mina en la puerta. Metralleta para los que pasen.'],
      ['A la carrera','Pon un freno antes de los pinchos.'],
      ['Puños de acero','Guarda cohetes para los brutos.'],
      ['Por los aires','Interrumpe al Lanzador antes del salto.'],
      ['El Farero','Un explosivo detiene su golpe al cargar.'],
    ][waveIndex] ?? ['Asedio','Protege el fuerte.'];
    return {title,tip,groups,total};
  }
  const role = threat(cfg, waveIndex);
  // El asedio ya tiene una cuota especial de brutos en baseWave; no duplicar ese aumento.
  if (waveIndex >= cfg.oleadas.primeras.length && !isBossWave(cfg, waveIndex)) {
    // Mover cuerpos ya presupuestados, sin adelantar especies ni borrar ninguna.
    const dest = groups.find(g => g.tipo === role);
    const donor = groups.find(g => g.tipo === (role === 'comun' ? 'corredor' : 'comun'));
    if (dest && donor) {
      const transfer = Math.min(donor.cantidad - 1, Math.max(1, Math.round(total * 0.06)));
      donor.cantidad -= transfer;
      dest.cantidad += transfer;
    }
  }
  if(cfg.patio && (waveIndex+1)%4===0){
    const comun=groups.find(g=>g.tipo==='comun');
    if(comun && comun.cantidad>1){comun.cantidad--;groups.push({tipo:'lanzador',cantidad:1});
      return {...THREATS.lanzador,groups,total};}
  }
  return { ...THREATS[role], groups, total };
}

export function waveDef(cfg: GameConfig, n: number): WaveDef {
  return { grupos: waveBrief(cfg, n, 1).groups, intervalo: waveInterval(cfg, n) };
}
