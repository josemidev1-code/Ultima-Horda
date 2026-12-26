// Sonido sintetizado con WebAudio: no hay archivos de audio, todo se genera con osciladores y ruido.
// Los sonidos del mundo bajan de volumen con la distancia al jugador local.
import type { GameEvent, GameState } from './sim/types';
import type { WeaponKind } from './config';
import { BandaDeGuardia } from './musica';

type Pos = { x: number; y: number };

/** Eje derecho en el suelo del mapa; el oyente conserva una imagen estéreo suave. */
export function spatialPan(at: Pos, me: Pos | undefined, yaw: number) {
  if (!me) return 0;
  const dx = at.x - me.x, dy = at.y - me.y;
  if (dx === 0 && dy === 0) return 0;
  return 0.8 * (dy * Math.cos(yaw) - dx * Math.sin(yaw)) / Math.max(1, Math.hypot(dx, dy));
}

export class Sfx {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private banda?: BandaDeGuardia;
  private buses: StereoPannerNode[] = [];
  private output!: AudioNode;
  private level = 1;
  private musicLevel = 1;
  get volume() { return this.level; }

  setVolume(value: number) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(1, value));
    if (next === this.level) return;
    this.level = next;
    this.applyVolume();
    if (!next) this.banda?.actualizar(null);
  }

  setMusicVolume(value: number) {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(1, value));
    if (next === this.musicLevel) return;
    this.musicLevel = next;
    this.banda?.ajustarVolumen(next);
    if (!next) this.banda?.actualizar(null);
  }

  private applyVolume() {
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.level * 0.55, this.ctx.currentTime, 0.015);
  }
  private noise!: AudioBuffer;
  private groanTimer = 2;
  private lastHit = 0;
  muted = false;

  /** El navegador solo deja crear audio tras un gesto del usuario. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.level * 0.55;
    this.output = this.master;
    this.banda = new BandaDeGuardia(this.ctx, this.master, this.musicLevel);
    // Cinco buses fijos para toda la horda: no se crean nodos de panorama por impacto.
    if (this.ctx.createStereoPanner) {
      for (const pan of [-0.8, -0.4, 0, 0.4, 0.8]) {
        const bus = this.ctx.createStereoPanner();
        bus.pan.value = pan;
        bus.connect(this.master);
        this.buses.push(bus);
      }
    }
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyVolume();
    if (this.muted) this.banda?.actualizar(null);
    return this.muted;
  }

  musica(fase: GameState['phase'] | null) {
    if (this.ctx?.state === 'running' && !this.muted && this.level && this.musicLevel && (fase === 'preparacion' || fase === 'oleada')) {
      this.banda?.actualizar(fase);
    } else this.banda?.actualizar(null);
  }

  // ---------- Piezas básicas ----------

  private env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private burst(vol: number, decay: number, filter: BiquadFilterType, freq: number, q = 1, delay = 0, sweepTo?: number) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + decay);
    f.Q.value = q;
    const g = c.createGain();
    this.env(g, t, vol, 0.004, decay);
    src.connect(f).connect(g).connect(this.output);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.05);
  }

  private tone(vol: number, type: OscillatorType, f1: number, f2: number, dur: number, delay = 0, attack = 0.005) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    const g = c.createGain();
    this.env(g, t, vol, attack, dur);
    o.connect(g).connect(this.output);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
  }

  private att(at: Pos, me: Pos | undefined) {
    if (!me) return 0.6;
    const d = Math.hypot(at.x - me.x, at.y - me.y);
    return Math.max(0.08, 1 / (1 + d * 0.18));
  }

  // ---------- Sonidos del juego ----------

  shot(w: WeaponKind, v: number) {
    if(w==='metralleta'){
      // Ataque breve: la siguiente bala nunca tapa la confirmación de impacto.
      this.burst(.39*v,.069,'bandpass',2240,.8,0,870);
      this.tone(.31*v,'triangle',217+Math.random()*22,56,.082);
      this.burst(.105*v,.027,'highpass',3240,1,.039);
    }else if(w==='granada'){
      this.burst(.25*v,.175,'bandpass',985,.75,0,282);
      this.tone(.14*v,'triangle',1085,820,.045);
      this.tone(.09*v,'sine',1750,1319,.08,.037);
    }else if (w === 'pistola') {
      this.burst(0.5 * v, 0.09, 'bandpass', 2200, 0.8);
      this.tone(0.25 * v, 'square', 320, 90, 0.06);
    } else if (w === 'escopeta') {
      this.burst(0.9 * v, 0.28, 'lowpass', 3200, 0.7, 0, 400);
      this.tone(0.4 * v, 'sawtooth', 140, 40, 0.18);
      // Recarga de corredera.
      this.burst(0.18 * v, 0.03, 'highpass', 3000, 1, 0.38);
      this.burst(0.18 * v, 0.03, 'highpass', 2500, 1, 0.5);
    } else {
      this.burst(0.5 * v, 0.5, 'bandpass', 900, 0.6, 0, 200);
      this.tone(0.2 * v, 'sawtooth', 220, 60, 0.4);
    }
  }

  explosion(v: number, toxic = false) {
    this.burst(1.2 * v, 1.1, 'lowpass', 1600, 0.6, 0, 80);
    this.tone(0.7 * v, 'sine', toxic ? 90 : 70, 28, 0.7);
    if (toxic) this.burst(0.4 * v, 0.5, 'bandpass', 600, 3, 0.05, 200); // chapoteo
  }

  hit(v: number, propio = false) {
    const now = performance.now();
    if (now - this.lastHit < 40) return;
    this.lastHit = now;
    this.burst(0.25 * v, 0.06, 'bandpass', 700, 2);
    // Clic de confirmación corto y discreto, solo para impacto directo local confirmado.
    if(propio) this.tone(.10*v,'triangle',760,530,.038);
  }

  groan(v: number, deep: boolean) {
    const c = this.ctx!;
    const t = c.currentTime;
    const base = (deep ? 55 : 95) * (0.85 + Math.random() * 0.3);
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * 1.25, t + 0.35);
    o.frequency.linearRampToValueAtTime(base * 0.8, t + 1.0);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(deep ? 380 : 650, t);
    f.frequency.linearRampToValueAtTime(deep ? 260 : 420, t + 1);
    f.Q.value = 4;
    const lfo = c.createOscillator();
    lfo.frequency.value = 7 + Math.random() * 5;
    const lg = c.createGain();
    lg.gain.value = base * 0.08;
    lfo.connect(lg).connect(o.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22 * v, t + 0.15);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.05);
    o.connect(f).connect(g).connect(this.output);
    o.start(t);
    lfo.start(t);
    o.stop(t + 1.1);
    lfo.stop(t + 1.1);
  }

  /** Reproduce lo que haya pasado en este fotograma. */
  handle(events: GameEvent[], st: GameState, mySlot: number, me: Pos | undefined, dt: number, yaw = st.players.find((p) => p.slot === mySlot)?.aim ?? 0) {
    if (!this.ctx || this.muted || !this.level) return;
    const place = (at?: Pos) => {
      const pan = at ? spatialPan(at, me, yaw) : 0;
      this.output = this.buses[Math.round(pan / 0.4) + 2] ?? this.master;
    };
    let prioridadMusical = 0;
    for (const ev of events) {
      place(); // Los avisos y los sonidos del jugador local se oyen en el centro.
      switch (ev.t) {
        case 'disparo':
          if (ev.slot === mySlot) prioridadMusical = Math.max(prioridadMusical, 0.17);
          if (ev.slot !== mySlot) place({ x: ev.x1, y: ev.y1 });
          this.shot(ev.weapon, ev.slot === mySlot ? 1 : this.att({ x: ev.x1, y: ev.y1 }, me) * 0.7);
          if (ev.hit) {
            const target = { x: ev.x2, y: ev.y2 };
            place(target);
            this.hit(this.att(target, me),ev.slot===mySlot);
          }
          break;
        case 'torreta':
          place({ x: ev.x1, y: ev.y1 });
          this.burst(0.25 * this.att({ x: ev.x1, y: ev.y1 }, me), 0.05, 'highpass', 1800, 1);
          this.tone(0.12 * this.att({ x: ev.x1, y: ev.y1 }, me), 'square', 900, 300, 0.04);
          break;
        case 'recarga':
          if(ev.slot===mySlot){
            this.burst(.24,.062,'highpass',ev.fin?3300:1980);
            this.burst(.19,.043,'bandpass',ev.fin?1480:840,1,.051);
            this.tone(.12,'triangle',ev.fin?510:280,ev.fin?887:146,.084,.013);
          }
          break;
        case 'minaArmada':
          place(ev);
          for(let i=0;i<2;i++)this.tone(.17*this.att(ev,me),'sine',880+i*220,880+i*220,.11,i*.085);
          break;
        case 'explosivo':
          prioridadMusical=Math.max(prioridadMusical,.37);
          place(ev);
          if(ev.origen==='racimo')this.burst(.4*this.att(ev,me),.38,'lowpass',1180,.7,0,200);
          else{
            this.explosion(this.att(ev,me)*(ev.origen==='farero'?1.2:.81));
            if(ev.origen==='mina')this.tone(.21*this.att(ev,me),'sawtooth',495,77,.18);
          }
          break;
        case 'racha':
          [659,830,988,1318].forEach((n,i)=>this.tone(.18,'triangle',n*.95,n,.21,i*.056));
          break;
        case 'jefe':
          prioridadMusical=Math.max(prioridadMusical,1.1);place(ev);
          if(ev.estado==='llega'){
            this.tone(.27,'sawtooth',91,77,.94,0,.18);
            this.tone(.21,'sawtooth',135,116,1.13,.05,.22);
          }else if(ev.estado==='carga'){
            // El aviso se reconoce incluso de espaldas al Farero.
            [294,392,523].forEach((n,i)=>this.tone(.3,'triangle',n,n*1.17,.23,i*.205));
          }else if(ev.estado==='aturdido'){
            this.burst(.3,.25,'highpass',1800);
            this.tone(.32,'triangle',1110,286,.42);
          }else this.tone(.39,'sawtooth',102,36,.67);
          break;
        case 'explosion':
          prioridadMusical = Math.max(prioridadMusical, 0.40);
          place(ev);
          this.explosion(this.att(ev, me));
          break;
        case 'revienta':
          place(ev);
          this.explosion(this.att(ev, me) * 0.8, true);
          break;
        case 'muerte':
          place(ev);
          if (Math.random() < 0.6) this.groan(this.att(ev, me) * 0.8, ev.kind === 'bruto');
          this.burst(0.3 * this.att(ev, me), 0.2, 'lowpass', 500, 1, 0.1); // cae al suelo
          break;
        case 'golpe':
          if (ev.target === 'radio') {
            prioridadMusical = Math.max(prioridadMusical, 0.45);
            this.tone(0.3, 'square', 1200, 600, 0.08);
            this.burst(0.35, 0.12, 'bandpass', 1400, 3);
          } else {
            place(ev);
            this.burst(0.4 * this.att(ev, me), 0.12, 'bandpass', 380, 2.5);
          }
          break;
        case 'roto':
          this.burst(0.7, 0.45, 'lowpass', 1200, 0.8, 0, 150);
          this.burst(0.3, 0.2, 'bandpass', 300, 3, 0.08);
          break;
        case 'construido':
          if (ev.slot === mySlot) {
            this.burst(0.35, 0.05, 'bandpass', 1200, 2);
            this.burst(0.3, 0.05, 'bandpass', 900, 2, 0.09);
          }
          break;
        case 'oleada':
          prioridadMusical = Math.max(prioridadMusical, ev.jefe ? 1.8 : 1.2);
          // Sirena: grave y larga en las hordas.
          for (let i = 0; i < (ev.jefe ? 3 : 2); i++) {
            this.tone(0.22, 'sawtooth', 220, ev.jefe ? 160 : 330, 0.55, i * 0.6, 0.15);
            this.tone(0.14, 'triangle', 110, ev.jefe ? 80 : 165, 0.55, i * 0.6, 0.15);
          }
          break;
        case 'avisoLanzador':
          prioridadMusical = Math.max(prioridadMusical,.38);
          place(ev);
          this.tone(.26*this.att(ev,me),'triangle',245,405,.16);
          this.tone(.22*this.att(ev,me),'triangle',405,530,.16,.17);
          break;
        case 'alijo':
          [659, 988].forEach((f,i)=>this.tone(0.13,'sine',f,f,.13,i*.085));
          break;
        case 'mejora':
          [523, 659, 784, 1046].forEach((f, i) => this.tone(0.16, 'triangle', f, f, 0.18, i * 0.07));
          break;
        case 'sinMunicion':
          if (ev.slot === mySlot) this.tone(0.2, 'square', 300, 280, 0.04);
          break;
        case 'fin':
          this.banda?.actualizar(null);
          if (ev.victoria) [392, 523, 659, 784].forEach((f, i) => this.tone(0.2, 'triangle', f, f, 0.5, i * 0.18));
          else [330, 262, 196, 131].forEach((f, i) => this.tone(0.22, 'sawtooth', f, f * 0.97, 0.5, i * 0.25));
          break;
      }
    }
    if (prioridadMusical) this.banda?.cede(prioridadMusical);
    // Gemidos de fondo mientras hay zombis cerca.
    if (st.phase === 'oleada' && st.zombies.length) {
      this.groanTimer -= dt;
      if (this.groanTimer <= 0) {
        this.groanTimer = 0.8 + Math.random() * 2.2;
        const z = st.zombies[Math.floor(Math.random() * st.zombies.length)];
        place(z);
        this.groan(this.att(z, me) * 0.7, z.kind === 'bruto');
      }
    }
  }
}
