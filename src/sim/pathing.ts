// Campo de distancias hacia la radio (Dijkstra) con coste extra por barricada.
// Cada tipo de zombi tiene su propio campo porque acepta un coste de romper distinto:
// si rodear cuesta más casillas que "costeRomper", el camino más barato atraviesa la barricada
// y el zombi la golpea hasta romperla. Si hay rodeo razonable, la esquiva.
import type { YardMap } from './grid';

export const INF = 1e9;
const SQRT2 = Math.SQRT2;

export const DIRS: readonly [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, 1, SQRT2],
  [-1, -1, SQRT2],
];

/** Comprueba si se puede ir en diagonal sin cortar esquinas de muros o barricadas. */
export function diagonalFree(map: YardMap, blocked: (x: number, y: number) => boolean, x: number, y: number, dx: number, dy: number) {
  if (dx === 0 || dy === 0) return true;
  return !blocked(x + dx, y) && !blocked(x, y + dy) && !map.staticBlocked(x + dx, y) && !map.staticBlocked(x, y + dy);
}

/**
 * Calcula dist[c] = coste mínimo para que un zombi en la casilla c llegue a tocar la radio.
 * isBarricade(x,y) indica casillas con barricada (atravesables con penalización).
 */
export function computeFlowField(map: YardMap, isBarricade: (x: number, y: number) => boolean, penalty: number): Float64Array {
  const n = map.w * map.h;
  const dist = new Float64Array(n).fill(INF);
  // Cola de prioridad sencilla (montículo binario).
  const heap: number[] = [];
  const hd: number[] = [];
  const push = (i: number, d: number) => {
    heap.push(i);
    hd.push(d);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (hd[p] <= hd[k]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      [hd[p], hd[k]] = [hd[k], hd[p]];
      k = p;
    }
  };
  const pop = (): [number, number] => {
    const top: [number, number] = [heap[0], hd[0]];
    const li = heap.pop()!;
    const ld = hd.pop()!;
    if (heap.length > 0) {
      heap[0] = li;
      hd[0] = ld;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && hd[l] < hd[m]) m = l;
        if (r < heap.length && hd[r] < hd[m]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        [hd[m], hd[k]] = [hd[k], hd[m]];
        k = m;
      }
    }
    return top;
  };

  // Objetivo: casillas libres pegadas a la radio (desde ahí se golpea).
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      if (map.staticBlocked(x, y)) continue;
      let touches = false;
      for (const [dx, dy] of DIRS) if (map.isRadio(x + dx, y + dy)) touches = true;
      if (touches) {
        const i = map.idx(x, y);
        dist[i] = 0;
        push(i, 0);
      }
    }
  }

  while (heap.length) {
    const [u, du] = pop();
    if (du > dist[u]) continue;
    const ux = u % map.w;
    const uy = (u / map.w) | 0;
    // Vecinos n desde los que un zombi entraría en u.
    for (const [dx, dy, len] of DIRS) {
      const nx = ux + dx;
      const ny = uy + dy;
      if (map.staticBlocked(nx, ny)) continue;
      if (!diagonalFree(map, isBarricade, nx, ny, -dx, -dy)) continue;
      const ni = map.idx(nx, ny);
      // Coste de moverse de n a u: longitud + penalización si u es barricada.
      const extra = isBarricade(ux, uy) ? penalty : 0;
      const nd = du + len + extra;
      if (nd < dist[ni]) {
        dist[ni] = nd;
        push(ni, nd);
      }
    }
  }
  return dist;
}
