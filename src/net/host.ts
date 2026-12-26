import type { PhysicsFactory, PlayerPhysics } from '../fisica';
// Anfitrión: ejecuta las reglas (oleadas, zombis, daño, colocaciones) y envía la foto al invitado.
// Todas las órdenes de construir pasan por aquí, en orden, así que si los dos jugadores intentan
// construir en la misma casilla solo se acepta la primera y solo se cobra una vez.
import { Game } from '../sim/game';
import { crearCheckpoint } from '../sim/checkpoint';
import { EleccionRelevo, type Mandato } from './relevo';
import { CONFIG, type GameConfig } from '../config';
import type { BuildBlock, Command, GameEvent, PlayerInput, PlayerState } from '../sim/types';
import { FIXED_DT, type Session } from './session';
import { PATIO_WIRE, newPeerId, packState, SNAPSHOT_HZ, TIMEOUT_S, type MsgCmd, type MsgHello, type MsgInput, type MsgSnap, type MsgLobbyReady, type MsgAdios } from './protocol';
import type { Transport } from './transport';

import type {FabricaReto} from './protocol';
import type {Carril,ReboteDirector} from '../dev/reboteDirector';

export class HostSession implements Session {
  readonly game: Game;
  readonly mySlot = 0;
  readonly smooth = 1;
  onBuildResult?: (ok: boolean, reason?: BuildBlock) => void;
  onPeerChange?: (connected: boolean) => void;

  private director?:ReboteDirector;
  private fabrica?:FabricaReto;
  get modoReto(){return this.fabrica?.modo;}
  get carrilReto(){return this.director?.carril;}
  get fotoReto(){return this.director?.foto();}
  private extraReto(){return this.director && this.fabrica ? {reto:{modo:this.fabrica.modo,director:this.director.foto()}} : {};}
  comprarBobinaReto(carril?:Carril){
    if(!this.closed && !this.waiting && this.director?.comprarBobina(this.myId,carril)) this.sendSnapshot();
  }
  private physics?: PlayerPhysics;
  private closed=false;
  private mandato:Mandato;
  private acc = 0;
  private snapAcc = 0;
  private snapSeq = 0;
  private pending: GameEvent[] = [];
  private unsent: GameEvent[] = [];
  private reservado: PlayerState | null = null;
  private guestId: string | null = null;
  private guestInput: PlayerInput = { mx: 0, my: 0, aim: 0, shoot: false };
  private guestSeen = 0;
  private clock = 0;
  private waiting: boolean;
  private readySlots = new Set<number>();

  constructor(
    private transport: Transport,
    readonly room: string,
    readonly myId: string,
    cfg: GameConfig = CONFIG,
    settings?: PhysicsFactory | { lobby?: boolean; physics?: PhysicsFactory; reto?:{fabrica:FabricaReto;carril:Carril;restaurado?:ReboteDirector}; heredada?:{game:Game; mandato:Mandato; anterior:PlayerState} },
  ) {
    const options = typeof settings === 'function' ? { physics:settings } : settings;
    this.waiting = options?.lobby === true;
    this.game = options?.heredada?.game ?? new Game(cfg);
    this.mandato=options?.heredada?.mandato ?? {sala:this.room,partida:newPeerId(),epoca:0,anfitrion:this.myId,suplente:null};
    if(options?.heredada) this.reservado={...options.heredada.anterior,slot:1};
    this.physics = options?.physics?.(this.game);
    this.game.resolvePlayerMove = this.physics?.move;
    if (!options?.heredada) { this.game.reset(options?.reto?42:undefined); this.game.addPlayer(myId, 0); }

    if(options?.reto){
      const {fabrica,carril,restaurado}=options.reto;
      this.fabrica=fabrica;this.director=restaurado??fabrica.crear(this.game,carril);
      transport.on('reto-bobina',(m:{from:string;modo:string;carril:Carril})=>{
        if(this.closed||this.waiting||!m||m.from!==this.guestId||m.modo!==this.modoReto||
           (m.carril!=='norte'&&m.carril!=='sur'))return;
        if(this.director!.comprarBobina(m.from,m.carril))this.sendSnapshot();
      });
    }
    transport.on('hola', (m: MsgHello) => {
      if (this.closed || !m || typeof m.from!=='string' || !m.from || m.from.length>128 || m.from===this.myId) return;
      if(m.modo!==this.modoReto || (this.game.cfg.fuerte && m.fuerteWire!==1) || (this.game.cfg.patio && m.patioWire!==PATIO_WIRE)){transport.send('incompatible',{to:m.from});return;}
      if (this.guestId && this.guestId !== m.from) {
        transport.send('llena', { to: m.from });
        return;
      }
      const isNew = this.guestId !== m.from;
      this.guestId = m.from;
      this.guestSeen = this.clock;
      if (isNew && this.reservado?.id === m.from) {
        this.game.state.players.push({...this.reservado,slot:1});
      } else this.game.addPlayer(m.from, 1);
      if (isNew) this.reservado = null;
      this.mandato={...this.mandato,suplente:m.from};
      transport.send('bienvenida', { ...(this.director?{modo:this.modoReto,carril:this.carrilReto}:{}), mandato: this.mandato, to: m.from, slot: 1, mapa: this.game.cfg.mapa.id, nivel: this.game.cfg.nivel, patio:this.game.cfg.patio, ...(this.game.cfg.fuerte?{fuerte:true}:{}), lobby: this.waiting });
      if (isNew) this.onPeerChange?.(true);
      this.sendSnapshot();
    });
    transport.on('lobby-ready', (m: MsgLobbyReady) => {
      if (this.closed || m.modo!==this.modoReto || !this.waiting || m.from !== this.guestId || typeof m.ready !== 'boolean') return;
      this.guestSeen = this.clock;
      this.changeLobby(1, m.ready);
    });
    transport.on('entrada', (m: MsgInput) => {
      if (this.closed || m.modo!==this.modoReto || m.from !== this.guestId) return;
      this.guestSeen = this.clock;
      if (this.waiting) return;
      if(![m.mx,m.my,m.aim].every(Number.isFinite))return;
      this.guestInput = { mx: m.mx, my: m.my, aim: m.aim, shoot: m.shoot, weapon: m.weapon,
        ...(this.game.cfg.fuerte&&Number.isFinite(m.alcanceGranada)?{alcanceGranada:m.alcanceGranada}:{}) };
    });
    transport.on('orden', (m: MsgCmd) => {
      if (this.closed || m.modo!==this.modoReto || m.from !== this.guestId) return;
      this.guestSeen = this.clock;
      if (this.waiting) return;
      // El anfitrión no se fía del slot que manda el invitado.
      const cmd: Command = 'slot' in m.cmd ? ({ ...m.cmd, slot: 1 } as Command) : m.cmd;
      const r = this.applyCmd(cmd,m.from);
      transport.send('resultado', { to: m.from, req: m.req, ok: r.ok, reason: r.reason });
    });
    transport.on('adios', (m: MsgAdios) => {
      if (m.modo===this.modoReto && m.from === this.guestId) this.dropGuest();
    });
  }

  get lobby() {
    return this.waiting ? { room: this.room, ready: [...this.readySlots] } : null;
  }

  setLobbyReady(ready: boolean) {
    this.changeLobby(0, ready);
  }

  private changeLobby(slot: number, ready: boolean) {
    if (!this.waiting) return;
    if (ready) this.readySlots.add(slot);
    else this.readySlots.delete(slot);
    if (this.guestId && this.readySlots.has(0) && this.readySlots.has(1)) {
      this.waiting = false;
      this.readySlots.clear();
      this.acc = 0;
    }
    this.sendSnapshot();
  }

  get hasGuest() {
    return !!this.guestId;
  }

  private applyCmd(cmd: Command,id=this.myId) {
    const before = this.game.state.events.length;
    const resetting = cmd.t === 'reiniciar' && (this.game.state.phase === 'victoria' || this.game.state.phase === 'derrota');
    const r = this.director?this.director.orden(id,cmd):this.game.apply(cmd);
    if (r.ok && resetting) this.reservado = null;
    const evs = this.game.state.events.slice(before);
    this.pending.push(...evs);
    this.unsent.push(...evs);
    return r;
  }

  private dropGuest() {
    if (!this.guestId) return;
    const saliente=this.game.state.players.find(p=>p.id===this.guestId);
    this.reservado=saliente ? structuredClone(saliente) : null;
    this.game.removePlayer(this.guestId);
    this.game.state.ready = this.game.state.ready.filter(slot => slot !== 1);
    this.guestId = null;
    this.mandato={...this.mandato,suplente:null};
    this.readySlots.delete(1);
    this.guestInput = { mx:0,my:0,aim:0,shoot:false };
    this.sendSnapshot();
    this.onPeerChange?.(false);
  }

  tick(dt: number, input: PlayerInput) {
    if (this.closed) return [];
    this.clock += dt;
    if (this.guestId && this.clock - this.guestSeen > TIMEOUT_S) this.dropGuest();

    if (this.waiting) {
      this.snapAcc += dt;
      if (this.snapAcc >= 1 / SNAPSHOT_HZ) {
        this.snapAcc = 0;
        this.sendSnapshot();
      }
      return [];
    }

    const out = this.pending;
    this.pending = [];
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= FIXED_DT) {
      this.acc -= FIXED_DT;
      const inputs: Record<string, PlayerInput> = { [this.myId]: input };
      if (this.guestId) inputs[this.guestId] = this.guestInput;
      const events=this.director?this.director.paso(inputs):(this.game.step(FIXED_DT,inputs),this.game.state.events);
      out.push(...events);
      this.unsent.push(...events);
    }
    this.snapAcc += dt;
    if (this.snapAcc >= 1 / SNAPSHOT_HZ) {
      this.snapAcc = 0;
      this.sendSnapshot();
    }
    return out;
  }

  private sendSnapshot() {
    const {partida,epoca,anfitrion}=this.mandato;
    const msg: MsgSnap = { ...this.extraReto(), sello:{partida,epoca,anfitrion}, seq: ++this.snapSeq, s: packState(this.game.state), e: this.unsent, ...(this.waiting ? { lobby: [...this.readySlots] } : {}) };
    this.unsent = [];
    this.transport.send('foto', msg);
  }

  send(cmd: Command) {
    if (this.closed || this.waiting) return;
    const r = this.applyCmd(cmd);
    if (cmd.t === 'construir' || cmd.t === 'desmontar') this.onBuildResult?.(r.ok, r.reason);
  }

  status() {
    return this.guestId
      ? `Sala <span class="code">${this.room}</span><br/>Compañero conectado · eres el anfitrión`
      : `Sala <span class="code">${this.room}</span><br/>Comparte el código. Esperando compañero…`;
  }

  dispose() {
    if(this.closed) return;
    this.closed=true;
    const msg:MsgAdios={from:this.myId,...(this.modoReto?{modo:this.modoReto}:{})};
    if(this.guestId) {
      const eleccion=new EleccionRelevo(this.mandato);
      const marca={...this.mandato,secuencia:++this.snapSeq};
      if(eleccion.registrar(marca)) Object.assign(msg,{
        ...this.extraReto(),to:this.guestId,marca,checkpoint:crearCheckpoint(this.game),lobby:this.waiting,
      });
    }
    this.physics?.dispose();
    if(this.transport.despedir) this.transport.despedir('adios',msg);
    else {this.transport.send('adios',msg);this.transport.close();}
  }
}
