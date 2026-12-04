// Mapa estático del patio: muros, puertas, obstáculos, radio y zona construible.
import type { GameConfig } from '../config';

export const Cell = { Suelo: 0, Muro: 1, Obstaculo: 2, Radio: 3 } as const;
export type Cell = (typeof Cell)[keyof typeof Cell];

export class YardMap {
  readonly w: number;
  readonly h: number;
  readonly cells: Uint8Array;
  readonly buildable: Uint8Array;
  readonly spawns: { x: number; y: number; lado: 'oeste' | 'este' }[] = [];
  readonly radioCenter: { x: number; y: number };

  constructor(cfg: GameConfig) {
    const m = cfg.mapa;
    this.w = m.ancho;
    this.h = m.alto;
    this.cells = new Uint8Array(this.w * this.h);
    this.buildable = new Uint8Array(this.w * this.h);

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const border = x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1;
        const isGate = (x === 0 || x === this.w - 1) && m.puertas.includes(y);
        if (border && !isGate) this.cells[this.idx(x, y)] = Cell.Muro;
      }
    }
    for (const o of m.obstaculos) this.fill(o.x, o.y, o.ancho, o.alto, Cell.Obstaculo);
    const r = m.radio;
    this.fill(r.x, r.y, r.ancho, r.alto, Cell.Radio);
    this.radioCenter = { x: r.x + r.ancho / 2, y: r.y + r.alto / 2 };

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const inEntry = x < m.zonaEntrada || x >= this.w - m.zonaEntrada;
        if (!inEntry && this.cells[this.idx(x, y)] === Cell.Suelo) this.buildable[this.idx(x, y)] = 1;
      }
    }
    for (const y of m.puertas) {
      this.spawns.push({ x: 0, y, lado: 'oeste' });
      this.spawns.push({ x: this.w - 1, y, lado: 'este' });
    }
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
