// Reglas de partida, sin Three.js ni DOM. Se usan igual en local y en el anfitrión online.
import { CONFIG, type GameConfig, type PieceKind, type ZombieKind } from '../config';
import { YardMap } from './grid';
import { computeFlowField, diagonalFree, DIRS, INF } from './pathing';
import type { BuildBlock, Command, GameState, PlayerInput, ZombieState } from './types';

function rand(state: GameState) {
  // mulberry32: aleatorio reproducible guardado en el propio estado.
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class Game {
  readonly cfg: GameConfig;
  readonly map: YardMap;
  state!: GameState;
  private flow = new Map<ZombieKind, { version: number; dist: Float64Array }>();

  constructor(cfg: GameConfig = CONFIG, seed = 12345) {
    this.cfg = cfg;
    this.map = new YardMap(cfg);
    this.reset(seed);
  }

  reset(seed = (Math.random() * 1e9) | 0) {
    const prevPlayers = this.state?.players.map((p) => ({ id: p.id, slot: p.slot })) ?? [];
    this.state = {
      time: 0,
      phase: 'preparacion',
      phaseTimer: this.cfg.tiempos.preparacionInicial,
      wave: 0,
      scrap: this.cfg.economia.chatarraInicial,
      radioHp: this.cfg.radio.vida,
      players: [],
      zombies: [],
      pieces: {},
      spawnQueue: [],
      spawnTimer: 0,
      nextZombieId: 1,
      rng: seed | 0,
      kills: 0,
      gridVersion: 0,
      events: [],
    };
    this.flow.clear();
    for (const p of prevPlayers) this.addPlayer(p.id, p.slot);
  }

  /** Sustituye el estado entero (lo usa el invitado al recibir la foto del anfitrión). */
  setState(next: GameState) {
    if (next.time < this.state.time || next.gridVersion < this.state.gridVersion) this.flow.clear();
    this.state = next;
  }

  addPlayer(id: string, slot: number) {
    if (this.state.players.some((p) => p.id === id)) return;
    const c = this.map.radioCenter;
    this.state.players.push({ id, slot, x: c.x + (slot === 0 ? -2 : 2), y: c.y + 2.5, aim: 0, cooldown: 0 });
  }

  removePlayer(id: string) {
    this.state.players = this.state.players.filter((p) => p.id !== id);
  }

  // ---------- Construcción ----------

  pieceAt(cx: number, cy: number) {
    return this.state.pieces[this.map.idx(cx, cy)];
  }

  isBarricade = (cx: number, cy: number) => {
    if (!this.map.inside(cx, cy)) return false;
    return this.state.pieces[this.map.idx(cx, cy)]?.kind === 'barricada';
  };

  /** Devuelve null si se puede construir, o el motivo por el que no. */
  canBuild(kind: PieceKind, cx: number, cy: number): BuildBlock | null {
    const s = this.state;
    if (s.phase !== 'preparacion' && s.phase !== 'oleada') return 'fase';
    if (!this.map.inside(cx, cy) || !this.map.buildable[this.map.idx(cx, cy)]) return 'fuera';
    if (this.pieceAt(cx, cy)) return 'ocupado';
    if (kind === 'barricada') {
      for (const p of s.players) if (circleHitsCell(p.x, p.y, this.cfg.jugador.radio, cx, cy)) return 'ocupado';
      for (const z of s.zombies) if (circleHitsCell(z.x, z.y, this.cfg.zombis[z.kind].radio, cx, cy)) return 'ocupado';
    }
    if (s.scrap < this.cfg.piezas[kind].coste) return 'chatarra';
    return null;
  }

  apply(cmd: Command): { ok: boolean; reason?: BuildBlock } {
    const s = this.state;
    switch (cmd.t) {
      case 'construir': {
        const reason = this.canBuild(cmd.kind, cmd.cx, cmd.cy);
        if (reason) return { ok: false, reason };
        const st = this.cfg.piezas[cmd.kind];
        // Solo se cobra aquí, cuando la colocación se confirma.
        s.scrap -= st.coste;
        const cell = this.map.idx(cmd.cx, cmd.cy);
        s.pieces[cell] = { kind: cmd.kind, hp: st.vida, owner: cmd.slot };
        if (st.bloquea) s.gridVersion++;
        s.events.push({ t: 'construido', cell, kind: cmd.kind, slot: cmd.slot });
        return { ok: true };
      }
      case 'listo':
        if (s.phase === 'preparacion') s.phaseTimer = Math.min(s.phaseTimer, 0.01);
        return { ok: true };
      case 'reiniciar':
        if (s.phase === 'victoria' || s.phase === 'derrota') this.reset();
        return { ok: true };
    }
  }

  // ---------- Caminos ----------

  flowFor(kind: ZombieKind) {
    const cached = this.flow.get(kind);
    if (cached && cached.version === this.state.gridVersion) return cached.dist;
    const dist = computeFlowField(this.map, this.isBarricade, this.cfg.zombis[kind].costeRomper);
    this.flow.set(kind, { version: this.state.gridVersion, dist });
    return dist;
  }

  /** Siguiente casilla que tomaría un zombi de ese tipo desde (cx, cy). */
  nextCell(kind: ZombieKind, cx: number, cy: number): { x: number; y: number; barricade: boolean } | null {
    const dist = this.flowFor(kind);
    const pen = this.cfg.zombis[kind].costeRomper;
    let best: { x: number; y: number; barricade: boolean } | null = null;
    let bestCost = INF;
    for (const [dx, dy, len] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (this.map.staticBlocked(nx, ny)) continue;
      if (!diagonalFree(this.map, this.isBarricade, cx, cy, dx, dy)) continue;
      const b = this.isBarricade(nx, ny);
      const c = len + (b ? pen : 0) + dist[this.map.idx(nx, ny)];
      if (c < bestCost) {
        bestCost = c;
        best = { x: nx, y: ny, barricade: b };
      }
    }
    return best;
  }

  /** Ruta prevista para un zombi desde una casilla (para dibujarla en pantalla). */
  predictRoute(kind: ZombieKind, sx: number, sy: number) {
    const out: { x: number; y: number; breaks: boolean }[] = [];
    const dist = this.flowFor(kind);
    let x = sx;
    let y = sy;
    const pen = this.cfg.zombis[kind].costeRomper;
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const b = this.isBarricade(x, y);
      const idx = this.map.idx(x, y);
      if (seen.has(idx)) break;
      seen.add(idx);
      out.push({ x, y, breaks: b });
      if (dist[idx] - (b ? pen : 0) <= 0) break;
      const n = this.nextCell(kind, x, y);
      if (!n) break;
      x = n.x;
      y = n.y;
    }
    return out;
  }

  // ---------- Simulación ----------

  step(dt: number, inputs: Record<string, PlayerInput | undefined>) {
    const s = this.state;
    s.events = [];
    s.time += dt;
    if (s.phase === 'victoria' || s.phase === 'derrota') {
      this.movePlayers(dt, inputs, false);
      return;
    }

    if (s.phase === 'preparacion') {
      s.phaseTimer -= dt;
      if (s.phaseTimer <= 0) this.startWave();
    } else if (s.phase === 'oleada') {
      this.spawnTick(dt);
    }

    this.movePlayers(dt, inputs, true);
    this.updateZombies(dt);

    if (s.radioHp <= 0) {
      s.radioHp = 0;
      s.phase = 'derrota';
      s.events.push({ t: 'fin', victoria: false });
      return;
    }

    if (s.phase === 'oleada' && s.spawnQueue.length === 0 && s.zombies.length === 0) {
      if (s.wave >= this.cfg.oleadas.length - 1) {
        s.phase = 'victoria';
        s.events.push({ t: 'fin', victoria: true });
      } else {
        s.wave++;
        s.scrap += this.cfg.economia.bonusOleada;
        s.phase = 'preparacion';
        s.phaseTimer = this.cfg.tiempos.entreOleadas;
      }
    }
  }

  private startWave() {
    const s = this.state;
    const def = this.cfg.oleadas[s.wave];
    // Mezcla los grupos para que lleguen intercalados.
    const queue: ZombieKind[] = [];
    // Más zombis si juegan dos personas.
    const mult = s.players.length >= 2 ? this.cfg.economia.multiplicadorDosJugadores : 1;
    for (const g of def.grupos) for (let i = 0; i < Math.round(g.cantidad * mult); i++) queue.push(g.tipo);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(rand(s) * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    s.spawnQueue = queue;
    s.spawnTimer = 0;
    s.phase = 'oleada';
    s.phaseTimer = 0;
    s.events.push({ t: 'oleada', n: s.wave + 1 });
  }

  private spawnTick(dt: number) {
    const s = this.state;
    s.spawnTimer -= dt;
    while (s.spawnTimer <= 0 && s.spawnQueue.length > 0) {
      const kind = s.spawnQueue.shift()!;
      const sp = this.map.spawns[Math.floor(rand(s) * this.map.spawns.length)];
      this.spawnZombie(kind, sp.x + 0.5, sp.y + 0.5);
      const mult = s.players.length >= 2 ? this.cfg.economia.multiplicadorDosJugadores : 1;
      s.spawnTimer += this.cfg.oleadas[s.wave].intervalo / mult;
    }
  }

  spawnZombie(kind: ZombieKind, x: number, y: number) {
    const s = this.state;
    const z: ZombieState = {
      id: s.nextZombieId++,
      kind,
      x,
      y,
      hp: this.cfg.zombis[kind].vida,
      attackCd: 0,
      mode: 'andar',
      slowed: false,
      slowTimer: 0,
      heading: 0,
    };
    s.zombies.push(z);
    return z;
  }

  private blockedForMovers = (cx: number, cy: number) => this.map.staticBlocked(cx, cy) || this.isBarricade(cx, cy);

  private movePlayers(dt: number, inputs: Record<string, PlayerInput | undefined>, canShoot: boolean) {
    const P = this.cfg.jugador;
    for (const p of this.state.players) {
      const inp = inputs[p.id];
      p.cooldown = Math.max(0, p.cooldown - dt);
      if (!inp) continue;
      const len = Math.hypot(inp.mx, inp.my);
      if (len > 0.01) {
        p.x += (inp.mx / len) * P.velocidad * dt;
        p.y += (inp.my / len) * P.velocidad * dt;
      }
      const r = resolveCircle(p.x, p.y, P.radio, this.blockedForMovers);
      p.x = r.x;
      p.y = r.y;
      p.aim = inp.aim;
      if (canShoot && inp.shoot && p.cooldown <= 0) {
        p.cooldown = P.cadencia;
        this.shoot(p.slot, p.x, p.y, p.aim);
      }
    }
  }

  private shoot(slot: number, x: number, y: number, aim: number) {
    const s = this.state;
    const P = this.cfg.jugador;
    const dx = Math.cos(aim);
    const dy = Math.sin(aim);
    // Distancia hasta el primer muro u obstáculo (las balas pasan por encima de barricadas).
    let maxT = P.alcance;
    for (let t = 0.3; t < P.alcance; t += 0.1) {
      if (this.map.staticBlocked(Math.floor(x + dx * t), Math.floor(y + dy * t))) {
        maxT = t;
        break;
      }
    }
    let hit: ZombieState | null = null;
    let hitT = maxT;
    for (const z of s.zombies) {
      const r = this.cfg.zombis[z.kind].radio + 0.12;
      const fx = z.x - x;
      const fy = z.y - y;
      const proj = fx * dx + fy * dy;
      if (proj < 0) continue;
      const perp2 = fx * fx + fy * fy - proj * proj;
      if (perp2 > r * r) continue;
      const t = proj - Math.sqrt(r * r - perp2);
      if (t < hitT) {
        hitT = t;
        hit = z;
      }
    }
    if (hit) hit.hp -= P.dano;
    s.events.push({ t: 'disparo', slot, x1: x, y1: y, x2: x + dx * hitT, y2: y + dy * hitT, hit: !!hit });
  }

  private updateZombies(dt: number) {
    const s = this.state;
    const map = this.map;
    for (const z of s.zombies) {
      const st = this.cfg.zombis[z.kind];
      const cx = Math.floor(z.x);
      const cy = Math.floor(z.y);
      z.attackCd = Math.max(0, z.attackCd - dt);

      // Trampas en la casilla actual.
      const piece = map.inside(cx, cy) ? s.pieces[map.idx(cx, cy)] : undefined;
      if (piece?.kind === 'ralentizador') z.slowTimer = this.cfg.piezas.ralentizador.duracionLento;
      else z.slowTimer = Math.max(0, z.slowTimer - dt);
      z.slowed = z.slowTimer > 0;
      if (piece?.kind === 'pinchos') z.hp -= this.cfg.piezas.pinchos.danoPorSegundo * dt;
      const speed = st.velocidad * (z.slowed ? this.cfg.piezas.ralentizador.factorVelocidad : 1);

      let tx: number;
      let ty: number;
      z.mode = 'andar';
      // ¿Toca la radio?
      const r = this.cfg.mapa.radio;
      const dRadio = distToRect(z.x, z.y, r.x, r.y, r.ancho, r.alto);
      if (dRadio < st.radio + 0.15) {
        z.mode = 'radio';
        tx = map.radioCenter.x;
        ty = map.radioCenter.y;
        if (z.attackCd <= 0) {
          z.attackCd = st.cadenciaGolpe;
          s.radioHp -= st.danoRadio;
          s.events.push({ t: 'golpe', target: 'radio', x: z.x, y: z.y });
        }
      } else {
        const here = map.inside(cx, cy) ? this.flowFor(z.kind)[map.idx(cx, cy)] : INF;
        // En una casilla pegada a la radio: ir directo a por ella.
        const next = here === 0 ? null : this.nextCell(z.kind, cx, cy);
        if (!next) {
          tx = map.radioCenter.x;
          ty = map.radioCenter.y;
        } else {
          tx = next.x + 0.5;
          ty = next.y + 0.5;
          if (next.barricade && distToRect(z.x, z.y, next.x, next.y, 1, 1) < st.radio + 0.15) {
            z.mode = 'barricada';
            if (z.attackCd <= 0) {
              z.attackCd = st.cadenciaGolpe;
              const cell = map.idx(next.x, next.y);
              const b = s.pieces[cell];
              b.hp -= st.danoBarricada;
              s.events.push({ t: 'golpe', target: 'barricada', x: tx, y: ty });
              if (b.hp <= 0) {
                delete s.pieces[cell];
                s.gridVersion++;
                s.events.push({ t: 'roto', cell });
              }
            }
          }
        }
      }

      const dx = tx - z.x;
      const dy = ty - z.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001) {
        z.heading = Math.atan2(dy, dx);
        if (z.mode === 'andar') {
          const stepLen = Math.min(d, speed * dt);
          z.x += (dx / d) * stepLen;
          z.y += (dy / d) * stepLen;
        }
      }
    }

    // Separación entre zombis para que no se apilen.
    const zs = s.zombies;
    for (let i = 0; i < zs.length; i++) {
      for (let j = i + 1; j < zs.length; j++) {
        const a = zs[i];
        const b = zs[j];
        const ra = this.cfg.zombis[a.kind].radio;
        const rb = this.cfg.zombis[b.kind].radio;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = (ra + rb) * 0.9;
        if (d < min && d > 1e-4) {
          const push = (min - d) / 2;
          const wa = rb / (ra + rb); // el grande empuja más
          a.x -= (dx / d) * push * wa * 2;
          a.y -= (dy / d) * push * wa * 2;
          b.x += (dx / d) * push * (1 - wa) * 2;
          b.y += (dy / d) * push * (1 - wa) * 2;
        }
      }
    }
    for (const z of zs) {
      const r = resolveCircle(z.x, z.y, this.cfg.zombis[z.kind].radio, this.blockedForMovers);
      z.x = r.x;
      z.y = r.y;
    }

    // Muertes.
    const alive: ZombieState[] = [];
    for (const z of zs) {
      if (z.hp <= 0) {
        s.scrap += this.cfg.zombis[z.kind].recompensa;
        s.kills++;
        s.events.push({ t: 'muerte', id: z.id, kind: z.kind, x: z.x, y: z.y });
      } else alive.push(z);
    }
    s.zombies = alive;
  }
}

// ---------- Geometría ----------

export function distToRect(px: number, py: number, rx: number, ry: number, rw: number, rh: number) {
  const qx = Math.max(rx, Math.min(px, rx + rw));
  const qy = Math.max(ry, Math.min(py, ry + rh));
  return Math.hypot(px - qx, py - qy);
}

function circleHitsCell(x: number, y: number, r: number, cx: number, cy: number) {
  return distToRect(x, y, cx, cy, 1, 1) < r;
}

/** Empuja un círculo fuera de las casillas bloqueadas que lo rodean. */
export function resolveCircle(x: number, y: number, r: number, blocked: (cx: number, cy: number) => boolean) {
  for (let iter = 0; iter < 3; iter++) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const bx = cx + ox;
        const by = cy + oy;
        if (!blocked(bx, by)) continue;
        const qx = Math.max(bx, Math.min(x, bx + 1));
        const qy = Math.max(by, Math.min(y, by + 1));
        let dx = x - qx;
        let dy = y - qy;
        let d = Math.hypot(dx, dy);
        if (d >= r) continue;
        if (d < 1e-6) {
          // Centro dentro de la casilla: sal por el lado más cercano.
          const left = x - bx;
          const right = bx + 1 - x;
          const up = y - by;
          const down = by + 1 - y;
          const m = Math.min(left, right, up, down);
          if (m === left) x = bx - r;
          else if (m === right) x = bx + 1 + r;
          else if (m === up) y = by - r;
          else y = by + 1 + r;
          continue;
        }
        x = qx + (dx / d) * r;
        y = qy + (dy / d) * r;
      }
    }
  }
  return { x, y };
}
