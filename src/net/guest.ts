// Invitado: no decide nada. Envía sus controles y órdenes y dibuja la foto del anfitrión.
// Solo predice su propio movimiento para que el control no se sienta con retraso.
import { restaurarCheckpoint } from '../sim/checkpoint';
import { HostSession } from './host';
import { EleccionRelevo } from './relevo';
import type { PhysicsFactory } from '../fisica';
import type {Carril,FotoDirector} from '../dev/reboteDirector';
import type { MsgAdios,FabricaReto } from './protocol';
import { SnapshotBuffer } from './interpolation';
import { Game, resolveCircle } from '../sim/game';
import { buildConfig, configFuerte } from '../maps';
import type { BuildBlock, Command, GameEvent, PlayerInput } from '../sim/types';
import type { Session } from './session';
import { PATIO_WIRE, INPUT_HZ, TIMEOUT_S, unpackState, type MsgCmdResult, type MsgSnap, type MsgWelcome } from './protocol';
import type { Transport } from './transport';

export type JoinError = 'llena' | 'no-encontrada';

export class GuestSession implements Session {
  game = new Game();
  private carril?:Carril;
  private foto?:FotoDirector;
  get modoReto(){return this.fabrica?.modo;}
  private get etiqueta(){return this.fabrica?{modo:this.fabrica.modo}:{};}
  get carrilReto(){return this.carril;}
  get fotoReto(){return this.foto?structuredClone(this.foto):undefined;}
  comprarBobinaReto(carril=this.carril){
    if(!this.closed&&!this.retiring&&!this.lost&&!this.lobbyReady&&this.fabrica&&carril)
      this.transport.send('reto-bobina',{from:this.myId,modo:this.fabrica.modo,carril});
  }
  private welcomed = false;
  private lobbyReady: number[] | null = null;
  readonly mySlot = 1;
  readonly smooth = 1; // las poses remotas ya están interpoladas entre dos fotos
  private readonly poses = new SnapshotBuffer();
  onBuildResult?: (ok: boolean, reason?: BuildBlock) => void;
  onLost?: () => void;
  /** El UI puede cargar Rapier antes de activar la nueva autoridad. take() sólo puede consumirse una vez. */
  onHandoff?: (take:(physics?:PhysicsFactory)=>HostSession)=>void;
  private eleccion:EleccionRelevo|null=null;
  private retiring=false;
  private adopted=false;
  private closed=false;

  private events: GameEvent[] = [];
  private req = 1;
  private inputAcc = 0;
  private lastSnap = 0;
  private lastSeq = -1;
  private clock = 0;
  private pred: { x: number; y: number } | null = null;
  private lost = false;

  private rosterConfirmed = false;

  private constructor(
    private transport: Transport,
    readonly room: string,
    readonly myId: string,
    private fabrica?:FabricaReto,
  ) {
    this.game.state.players = [];
    transport.on('foto', (m: MsgSnap) => {
      if (!this.welcomed || this.retiring || this.closed) return;
      const autoridad=this.eleccion?.actual;
      if (autoridad && (m.sello || autoridad.epoca>0) &&
          (m.sello?.partida!==autoridad.partida || m.sello.epoca!==autoridad.epoca || m.sello.anfitrion!==autoridad.anfitrion)) return;
      if(this.fabrica ? m.reto?.modo!==this.modoReto || m.reto?.director?.carril!==this.carril || !m.sello || !Number.isSafeInteger(m.seq) : m.reto!==undefined) return;
      if(m.seq!==undefined && m.seq<=this.lastSeq)return;
      const next = unpackState(m.s,this.game);
      if(this.fabrica && m.reto){
        if(!this.fabrica.vistaValida(next,m.reto.director))return;
        this.foto=structuredClone(m.reto.director);
      }
      if (m.seq !== undefined) this.lastSeq = m.seq;
      this.lastSnap = this.clock;
      this.lobbyReady = Array.isArray(m.lobby) ? m.lobby.filter(slot => slot === 0 || slot === 1) : null;
      // Reconciliar la posición predicha con la del anfitrión.
      const srv = next.players.find((p) => p.id === this.myId);
      // El anfitrión sigue emitiendo fotos de la sala tras liberar una plaza.
      // Recibirlas no significa que el invitado conserve su conexión de subida.
      if (autoridad && m.sello) {
        if (!srv && this.rosterConfirmed) { this.loseHost(); return; }
        if (srv) this.rosterConfirmed=true;
      }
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
      if (!this.retiring && !this.closed && m.to === this.myId) this.onBuildResult?.(m.ok, m.reason);
    });
    transport.on('adios', (m:MsgAdios) => this.recibirDespedida(m));
  }

  private recibirDespedida(m:MsgAdios) {
    if(this.retiring || this.closed || !this.welcomed || !m || m.modo!==this.modoReto || m.from===this.myId) return;
    const guard=this.eleccion;
    if(guard && m.from!==guard.actual.anfitrion) return;
    if(!guard || !this.onHandoff || m.to!==this.myId || !m.marca || !m.checkpoint) { this.loseHost(); return; }
    try {
      if(typeof m.lobby!=='boolean') throw Error('Vestíbulo inválido');
      const game=restaurarCheckpoint(m.checkpoint,this.game.cfg);
      if(this.fabrica ? !m.reto || m.reto.modo!==this.modoReto || m.reto.director?.carril!==this.carril : m.reto!==undefined)
        throw Error('Relevo incompatible');
      const reto=this.fabrica && m.reto && this.carril ? {fabrica:this.fabrica,carril:this.carril,restaurado:this.fabrica.restaurar(game,m.reto.director)} : undefined;
      const survivor=game.state.players.find(p=>p.id===this.myId && p.slot===1);
      const anterior=game.state.players.find(p=>p.id===m.from && p.slot===0);
      if(!survivor || !anterior || !guard.registrar(m.marca) || !guard.promover(this.myId)) throw Error('Relevo inválido');
      // La autoridad siempre ocupa el slot 0: conservar el inventario propio y reasignar autorías históricas.
      survivor.slot=0;
      game.state.players=[survivor];
      game.state.ready=game.state.ready.includes(1)?[0]:[];
      for(const piece of Object.values(game.state.pieces)) piece.owner=1-piece.owner;
      for(const rocket of game.state.rockets) rocket.slot=1-rocket.slot;
      this.retiring=true; this.poses.clear();
      this.onHandoff(physics=>{
        if(this.adopted || this.closed) throw Error('El relevo ya no está disponible.');
        const host=new HostSession(this.transport,this.room,this.myId,game.cfg,{
          lobby:m.lobby,physics,reto,heredada:{game,mandato:guard.actual,anterior},
        });
        this.adopted=true;
        return host;
      });
    } catch { this.loseHost(); }
  }

  /** Se une a una sala. Reintenta el saludo hasta que el anfitrión responde. */
  static async join(transport: Transport, room: string, myId: string,fabrica?:FabricaReto): Promise<GuestSession> {
    await transport.connect();
    const g = new GuestSession(transport, room, myId,fabrica);
    await new Promise<void>((resolve, reject) => {
      let done = false;
      transport.on('bienvenida', (m: MsgWelcome) => {
        if (m.to !== myId || done) return;
        done = true;
        clearInterval(timer);
        if(m.modo!==fabrica?.modo || (fabrica && ((m.carril!=='norte' && m.carril!=='sur') || m.mandato?.suplente!==myId || m.mandato?.sala!==room))){reject(Error('incompatible'));return;}
        if(fabrica){g.game=new Game(fabrica.config());g.carril=m.carril;}
        else if (m.mapa) {
          // Un host con variante desactivada conserva el plano base, no solo el catálogo.
          const cfg = m.fuerte===true ? configFuerte(m.mapa,m.nivel??1) : buildConfig(m.mapa, m.nivel ?? 2, m.patio === true);
          g.game = new Game(cfg);
        }
        g.game.state.players = [];
        g.lobbyReady = m.lobby ? [] : null;
        if(m.mandato && m.mandato.sala===room && m.mandato.suplente===myId) g.eleccion=new EleccionRelevo(m.mandato);
        g.welcomed = true;
        g.lastSnap = g.clock;
        resolve();
      });
      transport.on('incompatible',(m:{to:string})=>{if(!done && m.to===myId){done=true;clearInterval(timer);reject(Error('incompatible'));}});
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
        transport.send('hola', { from: myId,fuerteWire:1,patioWire:PATIO_WIRE,...(fabrica?{modo:fabrica.modo}:{}) });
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
    if (this.lobbyReady) this.transport.send('lobby-ready', { ...this.etiqueta,from:this.myId, ready });
  }

  private loseHost() {
    if (this.lost) return;
    this.lost = true;
    this.onLost?.();
  }

  tick(dt: number, input: PlayerInput) {
    if(this.retiring || this.closed || this.lost) return [];
    this.clock += dt;
    if (this.clock - this.lastSnap > TIMEOUT_S) {
      // main termina de pintar este frame usando la sesión actual. Salir después,
      // sin enviar otra entrada ni entregar eventos de un enlace ya vencido.
      this.lost=true;
      queueMicrotask(()=>{ if (!this.closed && !this.retiring) this.onLost?.(); });
      return [];
    }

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
      this.transport.send('entrada', { ...this.etiqueta,from: this.myId, ...input });
    }
    const out = this.events;
    this.events = [];
    return out;
  }

  visualState() { return this.poses.sample(this.game.state,this.myId,this.clock); }

  send(cmd: Command) {
    if(this.retiring || this.closed) return;
    this.transport.send('orden', { ...this.etiqueta,from: this.myId, req: this.req++, cmd });
  }

  status() {
    return `Sala <span class="code">${this.room}</span><br/>Conectado · el anfitrión dirige la partida`;
  }

  dispose() {
    if(this.closed || this.adopted) return;
    this.closed=true;
    this.transport.send('adios', {...this.etiqueta,from:this.myId});
    this.transport.close();
  }
}
