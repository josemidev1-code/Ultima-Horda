// Mapa estático del patio: muros, puertas, obstáculos, radio y zona construible.
import type { GameConfig, Lado } from '../config';

export const Cell = { Suelo: 0, Muro: 1, Obstaculo: 2, Radio: 3 } as const;
export type Cell = (typeof Cell)[keyof typeof Cell];

export class YardMap {
  readonly w: number;
  readonly h: number;
  readonly cells: Uint8Array;
  readonly buildable: Uint8Array;
  readonly spawns: { x: number; y: number; lado: Lado }[] = [];
  /** Casilla central de cada entrada (para la ruta prevista y las luces). */
  readonly gates: { x: number; y: number; lado: Lado }[] = [];
  readonly radioCenter: { x: number; y: number };

  constructor(cfg: GameConfig) {
    const m = cfg.mapa;
    this.w = m.ancho;
    this.h = m.alto;
    this.cells = new Uint8Array(this.w * this.h);
    this.buildable = new Uint8Array(this.w * this.h);

    // Casillas de cada entrada en el borde.
    const gateCells: { x: number; y: number; lado: Lado }[][] = m.entradas.map((e) => {
      const out: { x: number; y: number; lado: Lado }[] = [];
      for (let i = e.desde; i <= e.hasta; i++) {
        if (e.lado === 'oeste') out.push({ x: 0, y: i, lado: e.lado });
        else if (e.lado === 'este') out.push({ x: this.w - 1, y: i, lado: e.lado });
        else if (e.lado === 'norte') out.push({ x: i, y: 0, lado: e.lado });
        else out.push({ x: i, y: this.h - 1, lado: e.lado });
      }
      return out;
    });
    const isGate = new Set(gateCells.flat().map((c) => this.idx(c.x, c.y)));
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const border = x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1;
        if (border && !isGate.has(this.idx(x, y))) this.cells[this.idx(x, y)] = Cell.Muro;
      }
    }
    for (const o of m.obstaculos) this.fill(o.x, o.y, o.ancho, o.alto, Cell.Obstaculo);
    const r = m.radio;
    this.fill(r.x, r.y, r.ancho, r.alto, Cell.Radio);
    this.radioCenter = { x: r.x + r.ancho / 2, y: r.y + r.alto / 2 };

    // Zona de entrada: franja junto a cada lado que tiene puerta.
    const sides = new Set(m.entradas.map((e) => e.lado));
    const ze = m.zonaEntrada;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const inEntry =
          (sides.has('oeste') && x < ze) ||
          (sides.has('este') && x >= this.w - ze) ||
          (sides.has('norte') && y < ze) ||
          (sides.has('sur') && y >= this.h - ze);
        if (!inEntry && this.cells[this.idx(x, y)] === Cell.Suelo) this.buildable[this.idx(x, y)] = 1;
      }
    }
    // Intercaladas (una casilla de cada puerta por turno), en el orden de m.entradas.
    const most = Math.max(...gateCells.map((c) => c.length));
    for (let i = 0; i < most; i++) for (const cells of gateCells) if (cells[i]) this.spawns.push(cells[i]);
    for (const cells of gateCells) this.gates.push(cells[Math.floor(cells.length / 2)]);
  }

  private fill(x0: number, y0: number, w: number, h: number, v: Cell) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.cells[this.idx(x, y)] = v;
  }

  idx(x: number, y: number) {
    return y * this.w + x;
  }
  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  /** Bloqueado por algo fijo (muro, obstáculo, radio). */
  staticBlocked(x: number, y: number) {
    if (!this.inside(x, y)) return true;
    return this.cells[this.idx(x, y)] !== Cell.Suelo;
  }
  isRadio(x: number, y: number) {
    return this.inside(x, y) && this.cells[this.idx(x, y)] === Cell.Radio;
  }
}
