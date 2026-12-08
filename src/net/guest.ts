// Invitado: no decide nada. Envía sus controles y órdenes y dibuja la foto del anfitrión.
// Solo predice su propio movimiento para que el control no se sienta con retraso.
import { SnapshotBuffer } from './interpolation';
import { Game, resolveCircle } from '../sim/game';
import { buildConfig } from '../maps';
import type { BuildBlock, Command, GameEvent, PlayerInput } from '../sim/types';
import type { Session } from './session';
import { INPUT_HZ, TIMEOUT_S, unpackState, type MsgCmdResult, type MsgSnap, type MsgWelcome } from './protocol';
import type { Transport } from './transport';

export type JoinError = 'llena' | 'no-encontrada';

export class GuestSession implements Session {
  game = new Game();
  private welcomed = false;
  private lobbyReady: number[] | null = null;
  readonly mySlot = 1;
  readonly smooth = 1; // las poses remotas ya están interpoladas entre dos fotos
  private readonly poses = new SnapshotBuffer();
  onBuildResult?: (ok: boolean, reason?: BuildBlock) => void;
  onLost?: () => void;

  private events: GameEvent[] = [];
  private req = 1;
  private inputAcc = 0;
  private lastSnap = 0;
  private lastSeq = -1;
  private clock = 0;
  private pred: { x: number; y: number } | null = null;
  private lost = false;

  private constructor(
    private transport: Transport,
    readonly room: string,
    readonly myId: string,
  ) {
    this.game.state.players = [];
    transport.on('foto', (m: MsgSnap) => {
      if (!this.welcomed) return;
      if (m.seq !== undefined) {
        if (m.seq <= this.lastSeq) return;
        this.lastSeq = m.seq;
      }
      this.lastSnap = this.clock;
      this.lobbyReady = Array.isArray(m.lobby) ? m.lobby.filter(slot => slot === 0 || slot === 1) : null;
      const next = unpackState(m.s);
      // Reconciliar la posición predicha con la del anfitrión.
      const srv = next.players.find((p) => p.id === this.myId);
      if (srv) {
        if (!this.pred || Math.hypot(srv.x - this.pred.x, srv.y - this.pred.y) > 1.5) this.pred = { x: srv.x, y: srv.y };
        else {
          this.pred.x += (srv.x - this.pred.x) * 0.15;
          this.pred.y += (srv.y - this.pred.y) * 0.15;
        }
      }
      this.poses.push(next, this.clock);
      this.game.setState(next);
      this.events.push(...m.e);
    });
    transport.on('resultado', (m: MsgCmdResult) => {
      if (m.to === this.myId) this.onBuildResult?.(m.ok, m.reason);
    });
    transport.on('adios', () => this.loseHost());
  }

  /** Se une a una sala. Reintenta el saludo hasta que el anfitrión responde. */
  static async join(transport: Transport, room: string, myId: string): Promise<GuestSession> {
    await transport.connect();
    const g = new GuestSession(transport, room, myId);
    await new Promise<void>((resolve, reject) => {
      let done = false;
      transport.on('bienvenida', (m: MsgWelcome) => {
        if (m.to !== myId || done) return;
        done = true;
        clearInterval(timer);
        if (m.mapa) g.game = new Game(buildConfig(m.mapa, m.nivel ?? 2));
        g.game.state.players = [];
        g.lobbyReady = m.lobby ? [] : null;
        g.welcomed = true;
        g.lastSnap = g.clock;
        resolve();
      });
      transport.on('llena', (m: { to: string }) => {
        if (m.to !== myId || done) return;
        done = true;
        clearInterval(timer);
        reject(new Error('llena'));
      });
      let tries = 0;
      const hello = () => {
        if (++tries > 8) {
          done = true;
          clearInterval(timer);
          reject(new Error('no-encontrada'));
          return;
        }
        transport.send('hola', { from: myId });
      };
      const timer = setInterval(hello, 700);
      hello();
    }).catch((e) => {
      transport.close();
      throw e;
    });
    return g;
  }

  get lobby() {
    return this.lobbyReady ? { room: this.room, ready: this.lobbyReady } : null;
  }

  setLobbyReady(ready: boolean) {
    if (this.lobbyReady) this.transport.send('lobby-ready', { from:this.myId, ready });
  }

  private loseHost() {
    if (this.lost) return;
    this.lost = true;
    this.onLost?.();
  }

  tick(dt: number, input: PlayerInput) {
    this.clock += dt;
    if (this.clock - this.lastSnap > TIMEOUT_S) this.loseHost();

    // Predicción local de mi movimiento.
    const me = this.game.state.players.find((p) => p.id === this.myId);
    if (me && this.pred) {
      const len = Math.hypot(input.mx, input.my);
      if (len > 0.01) {
        this.pred.x += (input.mx / len) * this.game.cfg.jugador.velocidad * dt;
        this.pred.y += (input.my / len) * this.game.cfg.jugador.velocidad * dt;
      }
      const r = resolveCircle(this.pred.x, this.pred.y, this.game.cfg.jugador.radio, (cx, cy) => this.game.map.staticBlocked(cx, cy) || this.game.isBarricade(cx, cy));
      this.pred = r;
      me.x = r.x;
      me.y = r.y;
      me.aim = input.aim;
    }

    this.inputAcc += dt;
    if (this.inputAcc >= 1 / INPUT_HZ) {
      this.inputAcc = 0;
      this.transport.send('entrada', { from: this.myId, ...input });
    }
    const out = this.events;
    this.events = [];
    return out;
  }

  visualState() { return this.poses.sample(this.game.state,this.myId,this.clock); }

  send(cmd: Command) {
    this.transport.send('orden', { from: this.myId, req: this.req++, cmd });
  }

  status() {
    return `Sala <span class="code">${this.room}</span><br/>Conectado · el anfitrión dirige la partida`;
  }

  dispose() {
    this.transport.send('adios', { from: this.myId });
    this.transport.close();
  }
}
