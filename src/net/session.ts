import type { PhysicsFactory, PlayerPhysics } from '../fisica';
// Una "sesión" decide quién ejecuta las reglas. En local y como anfitrión las ejecuta este
// navegador; como invitado solo se muestra lo que manda el anfitrión.
import { CONFIG, type GameConfig, type PieceKind } from '../config';
import { Game } from '../sim/game';
import type { BuildBlock, Command, GameEvent, GameState, PlayerInput } from '../sim/types';

export const FIXED_DT = 1 / 60;

export interface Session {
  readonly game: Game;
  readonly myId: string;
  readonly mySlot: number;
  /** Suavizado del render (1 = sin interpolar). */
  readonly smooth: number;
  /** Solo para dibujar: jamás usar como fuente de reglas, HUD u órdenes. */
  visualState?(): GameState;
  readonly lobby?: { room: string; ready: readonly number[] } | null;
  setLobbyReady?(ready: boolean): void;
  tick(dt: number, input: PlayerInput): GameEvent[];
  send(cmd: Command): void;
  /** Mensaje de estado de red para la interfaz (null en local). */
  status(): string | null;
  onBuildResult?: (ok: boolean, reason?: BuildBlock) => void;
  dispose(): void;
}

export class LocalSession implements Session {
  readonly game: Game;
  readonly myId = 'local';
  readonly mySlot = 0;
  readonly smooth = 1;
  onBuildResult?: (ok: boolean, reason?: BuildBlock) => void;
  private physics?: PlayerPhysics;
  private acc = 0;
  private pending: GameEvent[] = [];

  constructor(cfg: GameConfig = CONFIG, physics?: PhysicsFactory) {
    this.game = new Game(cfg);
    this.physics = physics?.(this.game);
    this.game.resolvePlayerMove = this.physics?.move;
    this.game.reset();
    this.game.addPlayer(this.myId, 0);
  }

  tick(dt: number, input: PlayerInput) {
    const out: GameEvent[] = this.pending;
    this.pending = [];
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= FIXED_DT) {
      this.acc -= FIXED_DT;
      this.game.step(FIXED_DT, { [this.myId]: input });
      out.push(...this.game.state.events);
    }
    return out;
  }

  send(cmd: Command) {
    const before = this.game.state.events.length;
    const r = this.game.apply(cmd);
    this.pending.push(...this.game.state.events.slice(before));
    if (cmd.t === 'construir' || cmd.t === 'desmontar') this.onBuildResult?.(r.ok, r.reason);
  }

  status() {
    return null;
  }

  dispose() { this.physics?.dispose(); }
}

export function buildCmd(slot: number, kind: PieceKind, cx: number, cy: number): Command {
  return { t: 'construir', slot, kind, cx, cy };
}
