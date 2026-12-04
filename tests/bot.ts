// Jugador automático para las pruebas: dispara al zombi visible más cercano con algo de error
// de puntería y, si no ve ninguno, camina hacia el más cercano.
import type { Game } from '../src/sim/game';
import type { PieceKind } from '../src/config';
import type { PlayerInput } from '../src/sim/types';

function lineOfSight(g: Game, x: number, y: number, tx: number, ty: number) {
  const d = Math.hypot(tx - x, ty - y);
  for (let t = 0.3; t < d; t += 0.1) if (g.map.staticBlocked(Math.floor(x + ((tx - x) * t) / d), Math.floor(y + ((ty - y) * t) / d))) return false;
  return true;
}

export function makeBot(seed = 1) {
  let r = seed;
  return (g: Game, id: string): PlayerInput => {
    const p = g.state.players.find((q) => q.id === id)!;
    let target = null as null | { x: number; y: number };
    let nearest = null as null | { x: number; y: number };
    let bd = Infinity;
    let nd = Infinity;
    for (const z of g.state.zombies) {
      const d = Math.hypot(z.x - p.x, z.y - p.y);
      if (d < nd) (nd = d), (nearest = z);
      if (d < bd && d < g.cfg.armas.pistola.alcance && lineOfSight(g, p.x, p.y, z.x, z.y)) (bd = d), (target = z);
    }
    r = (r * 16807) % 2147483647;
    const err = (r / 2147483647 - 0.5) * 0.12;
    if (target) return { mx: 0, my: 0, aim: Math.atan2(target.y - p.y, target.x - p.x) + err, shoot: true };
    if (nearest) return { mx: nearest.x - p.x, my: nearest.y - p.y, aim: 0, shoot: false };
    return { mx: 0, my: 0, aim: 0, shoot: false };
  };
}

/** Defensa de ejemplo: barricadas que cierran los bordes de cada puerta y empujan a los zombis
 *  a un pasillo central lleno de ralentizadores y pinchos. */
export const EMBUDO: [PieceKind, number, number][] = [];
for (const [gx, dir] of [
  [3, 1],
  [26, -1],
] as const) {
  for (const y of [8, 9, 12, 13]) EMBUDO.push(['barricada', gx, y]);
  for (let i = 0; i < 8; i++) {
    const x = gx + dir * i;
    const kind: PieceKind = i % 3 === 0 ? 'ralentizador' : 'pinchos';
    for (const y of [10, 11]) EMBUDO.push([kind, x, y]);
  }
}

/** Juega hasta el final. Intenta construir el plan cada fotograma (solo se cobra lo que se coloca). */
export function playOut(g: Game, ids: string[], plan: [PieceKind, number, number][] = [], seed = 1, maxSeconds = 900) {
  const bot = makeBot(seed);
  const DT = 1 / 60;
  for (let t = 0; t < maxSeconds; t += DT) {
    for (const [kind, cx, cy] of plan) g.apply({ t: 'construir', slot: 0, kind, cx, cy });
    if (g.state.phase === 'preparacion') g.apply({ t: 'listo' });
    const inputs: Record<string, PlayerInput> = {};
    for (const id of ids) inputs[id] = bot(g, id);
    g.step(DT, inputs);
    if (g.state.phase === 'victoria' || g.state.phase === 'derrota') break;
  }
  return g.state;
}
