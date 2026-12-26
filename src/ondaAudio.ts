import type { Air, Cue, Phase } from './sim/emision';
import type { Settings } from './ui/onda/menu';

type Screen = Phase | 'menu';
const records = ['desafinados','escarcha','fiesta'] as const;
type Song = 'vallepino' | typeof records[number];
const recordIndex = (track:number) => track===1 || track===2 ? track : 0;
const jingles = [
  [293.66,440,587.33,880],
  [659.26,987.77,783.99,1318.51],
  [349.23,440,523.25,783.99]
];
type Loop = {
  source: MediaElementAudioSourceNode;
  fader: GainNode;
  pausedAt?: number;
  refused: boolean;
};
type Timbre = 'sine' | 'triangle' | 'aire';
const clamp = (x:number) => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;

/** La vista mira a -Z y gira hacia +X. Una señal lejana conserva su dirección. */
export function mezclaEnCalle(at: {x:number; z:number}, ear: {x:number; z:number; yaw:number}) {
  const x = at.x - ear.x, z = at.z - ear.z;
  const distance = Math.hypot(x, z);
  const right = x * Math.cos(ear.yaw) + z * Math.sin(ear.yaw);
  const pan = right / Math.max(1, distance);
  return { distance, bus: Math.round(clamp((pan + 1) / 2) * 8), level: 1 / (1 + distance * .078) };
}

/** Una emisora por página. El navegador sólo pide el Ogg seleccionado y lo
 * decodifica a medida que suena, sin almacenar canciones completas en PCM. */
export class OndaAudio {
  private ctx?: AudioContext;
  private disposed = false;
  private master!: GainNode;
  private music!: GainNode;
  private effects!: GainNode;
  private buses: AudioNode[] = [];
  private noise!: AudioBuffer;
  private songs = new Map<Song, Loop>();
  private voices = new Set<AudioScheduledSourceNode>();
  private charging = new Set<AudioScheduledSourceNode>();
  private until = new Map<string, number>();
  private phase: Screen = 'menu';
  private paused = false;
  private hidden = false;
  private audible = false;
  private level = -1;
  private score = -1;
  private track = -1;
  private playing?: Song;
  private live?: Song;
  private revision = 0;
  private missing = new Set<Song>();
  private shots = 0;

  constructor(private cfg: Settings) {}

  /** Invocar desde clic, tecla o toque. Un navegador sin Web Audio conserva el juego. */
  unlock(): void {
    if (this.disposed || this.hidden || !this.cfg.sound || typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext({ latencyHint: 'interactive' });
        this.wire(this.ctx);
      } catch {
        this.dispose();
        return;
      }
    }
    const ctx = this.ctx;
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
    const loop = this.playing && this.songs.get(this.playing);
    if (loop?.refused) {
      loop.refused = false;
      this.playing = undefined;
    }
    this.sync(this.phase, this.paused, this.hidden, this.track);
  }

  private wire(ctx: AudioContext) {
    this.master = ctx.createGain();
    this.music = ctx.createGain();
    this.effects = ctx.createGain();
    this.music.connect(this.master);
    this.effects.connect(this.master);
    this.master.gain.value = this.music.gain.value = this.effects.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 7;
    limiter.ratio.value = 8;
    limiter.attack.value = .004;
    limiter.release.value = .17;
    this.master.connect(limiter).connect(ctx.destination);
    // Nueve posiciones reutilizables para todos los atacantes y jugadores.
    for (let i=0; i<9; i++) {
      if (!ctx.createStereoPanner || i === 4) {
        this.buses.push(this.effects);
        continue;
      }
      const bus = ctx.createStereoPanner();
      bus.pan.value = (i - 4) * .2;
      bus.connect(this.effects);
      this.buses.push(bus);
    }
    this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .32), ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let r = 986;
    for (let i=0; i<data.length; ++i) {
      r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
      data[i] = r / 2147483648 - 1;
    }
  }

  private loop(song: Song, ctx: AudioContext) {
    const existing = this.songs.get(song);
    if (existing) return existing;
    const element = new Audio();
    element.loop = true;
    element.preload = 'none';
    element.src = import.meta.env.BASE_URL + 'onda/' + song + '.ogg';
    const source = ctx.createMediaElementSource(element);
    const fader = ctx.createGain();
    fader.gain.value = 0;
    source.connect(fader).connect(this.music);
    const loop: Loop = { source, fader, refused: false };
    this.songs.set(song,loop);
    return loop;
  }

  /** La pista saliente sigue sonando hasta que el navegador confirme que la
   * nueva se reproduce. Una entrega tardía o un cambio de pestaña invalidan
   * cualquier promesa de reproducción anterior. */
  private tune(ctx:AudioContext,name?:Song) {
    this.playing=name;
    const token=++this.revision;
    for(const [song,loop] of this.songs){
      if(name && (song===name || song===this.live))continue;
      loop.pausedAt=undefined;
      loop.source.mediaElement.pause();
      loop.fader.gain.cancelScheduledValues(ctx.currentTime);
      loop.fader.gain.setValueAtTime(0,ctx.currentTime);
    }
    if(!name){this.live=undefined;return}
    try {
      const loop=this.loop(name,ctx),element=loop.source.mediaElement;
      loop.pausedAt=undefined;
      if(name===this.live && !element.paused)return;
      const fade=()=>{
        if(this.disposed || token!==this.revision)return;
        const now=ctx.currentTime;
        const quick=this.live && this.live!=='vallepino' && name!=='vallepino';
        this.live=name;
        for(const [song,part] of this.songs){
          const current=song===name;
          if(!current && part.source.mediaElement.paused)continue;
          const gain=part.fader.gain;
          gain.cancelScheduledValues(now);
          gain.setTargetAtTime(current?1:0,now,quick?.095:current?.17:.135);
          part.pausedAt=current?undefined:now+(quick?.52:.84);
        }
      };
      if(!element.paused && element.readyState>=2)fade();
      else void element.play().then(fade,error=>{
        if(this.disposed || token!==this.revision)return;
        loop.refused=error?.name==='NotAllowedError';
        if(!loop.refused && (name==='escarcha'||name==='fiesta')){
          this.missing.add(name);
          this.tune(ctx,'desafinados');
        }
      });
    } catch { /* La música es opcional, los efectos tienen su propio bus. */ }
  }

  sync(phase:Screen, paused:boolean, hidden:boolean, track=-1): void {
    this.track = track;
    if((phase!=='noche'||paused)&&this.charging.size)this.silenceCharge();
    this.phase = phase;
    this.paused = paused;
    this.hidden = hidden;
    const ctx = this.ctx;
    if (this.disposed || !ctx) return;
    const now = ctx.currentTime;
    const on = this.cfg.sound && !hidden;
    if (on !== this.audible) {
      this.audible = on;
      this.master.gain.cancelScheduledValues(now);
      if (on) this.master.gain.setTargetAtTime(.90,now,.011);
      else {
        this.master.gain.setValueAtTime(0,now);
        this.cut();
      }
    }
    const fx = clamp(this.cfg.effects);
    const level = clamp(this.cfg.music) * (paused ? .21 : phase==='victoria' ? .4 : phase==='derrota' ? .25 : 1);
    if (this.score !== level) {
      this.score = level;
      this.music.gain.setTargetAtTime(.83 * level, now, .052);
    }
    if (this.level !== fx) {
      this.level = fx;
      this.effects.gain.setTargetAtTime(fx, now, .012);
    }
    const selected = phase==='noche' ? records[recordIndex(track)] : 'vallepino';
    const name = on && level > 0 ? (this.missing.has(selected) ? 'desafinados' : selected) : undefined;
    if (this.playing !== name) this.tune(ctx,name);
    for (const loop of this.songs.values()) {
      if (loop.pausedAt !== undefined && now >= loop.pausedAt) {
        loop.pausedAt = undefined;
        loop.source.mediaElement.pause();
      }
    }
  }

  /** 14 voces de ambiente, 7 para avisos y recompensas. Las últimas 5
   * admiten el ataque y acierto propios junto con el dúo de una llamada. */
  private note(start:number, end:number, duration:number, gain:number, wave:Timbre,
    bus=4, after=0, priority:boolean|'local'=false, warning=false) {
    const ctx=this.ctx;
    const limit=priority==='local'?26:priority?21:14;
    if (!ctx || !this.audible || this.level<=0 || this.voices.size>=limit) return;
    const t = ctx.currentTime + after;
    const env = ctx.createGain();
    const target = this.buses[bus] ?? this.effects;
    let src: AudioScheduledSourceNode;
    let filter: BiquadFilterNode | undefined;
    if (wave==='aire') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noise;
      filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.24;
      filter.frequency.setValueAtTime(start,t);
      filter.frequency.exponentialRampToValueAtTime(end,t+duration);
      noise.connect(filter).connect(env);
      src = noise;
    } else {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(start,t);
      osc.frequency.exponentialRampToValueAtTime(end,t+duration*.87);
      osc.connect(env);
      src = osc;
    }
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(gain,t+Math.min(.011,duration*.08));
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    env.connect(target);
    this.voices.add(src);
    if(warning)this.charging.add(src);
    src.onended = () => {
      this.voices.delete(src);
      if(warning)this.charging.delete(src);
      src.disconnect();
      filter?.disconnect();
      env.disconnect();
    };
    src.start(t);
    src.stop(t+duration+.006);
  }

  private allow(kind:string, delay:number) {
    const now = this.ctx?.currentTime ?? 0;
    if (now < (this.until.get(kind) ?? -1)) return false;
    this.until.set(kind,now+delay);
    return true;
  }

  private remaining(kind:string) {
    return Math.max(0,(this.until.get(kind)??0)-(this.ctx?.currentTime??0));
  }

  click():void {
    if (!this.audible || !this.cfg.sound || !this.allow('ui',.044)) return;
    this.note(415,263,.064,.14,'triangle',4,0,true);
    this.note(852,923,.067,.078,'sine',4,.027,true);
  }

  private chord(tones:number[], spacing:number, gain:number, bus=4, after=0) {
    tones.forEach((f,i)=>this.note(f, f*1.004, .29, gain, 'triangle',bus,after+i*spacing,true));
  }

  private impact(){
    // Un chasquido central por disparo confirmado. Los daños encadenados,
    // las trampas propias y los rebotes no generan falsos aciertos.
    if(this.allow('impacto',.063))this.note(912,421,.093,.132,'triangle',4,.026,'local');
  }

  private beat(track:number) {
    // Un acento corto identifica cada poder sin tapar la canción del equipo.
    if(track===1){
      this.note(1550,3920,.245,.11,'aire',4,0,true);
      jingles[1].slice(0,3).forEach((f,i)=>this.note(f,f*1.014,.344,.108,'sine',4,i*.062,true));
    }else if(track===2){
      this.note(116,174,.256,.17,'triangle',4,0,true);
      this.note(440,349,.129,.124,'triangle',4,.074,true);
      this.note(523,659,.153,.127,'triangle',4,.191,true);
    }else{
      this.note(187,68,.298,.192,'sine',4,0,true);
      this.note(293,440,.124,.144,'triangle',4,.052,true);
      this.note(440,587,.149,.124,'triangle',4,.158,true);
    }
  }

  private silenceCharge(){
    for(const src of this.charging){
      src.stop();
      this.voices.delete(src);
    }
    this.charging.clear();
  }

  private fanfare(phase:string) {
    switch(phase){
      case 'noche':
        this.note(205,61,.64,.27,'sine',4,0,true);
        this.chord([293.66,349.23,440,587.33],.09,.19);
        break;
      case 'mejora': this.chord([370,440,587,740,880],.078,.168); break;
      case 'dia': this.chord([293.66,440,587],.083,.16); break;
      case 'victoria':
        this.chord([293.66,370,440,587,740,880,1175],.115,.186);
        this.note(220,293.66,.86,.29,'sine',4,0,true);
        break;
      case 'derrota':
        this.chord([440,392,349.23,293.66],.154,.18);
        this.note(281,71,.71,.25,'sine',4,0,true);
        break;
    }
  }
  send(e:Cue,s:Air,id:number):void {
    const ear=s.crew[id];
    if (!ear || !this.audible || !this.cfg.sound || this.level<=0 || this.paused && e.kind!=='fase') return;
    if (!Number.isFinite(e.x)||!Number.isFinite(e.z)) return;
    const {bus,distance,level} = mezclaEnCalle(e,ear);
    const mine=e.id===id;
    const where=mine ? 4 : bus;
    const loud=mine ? 1 : level;
    switch(e.kind){
      case 'estrella': {
        if(!this.allow('estrella',1.2))break;
        // Tres campanadas suaves sitúan la plataforma incluso desde la plaza.
        const gain=.094+.068*level;
        this.note(523.25,527,.258,gain,'sine',bus,0,true);
        this.note(783.99,787,.294,gain*.91,'sine',bus,.087,true);
        this.note(1046.5,1042,.354,gain*.68,'sine',bus,.197,true);
        break;
      }
      case 'bis': {
        if(!this.allow('bis',1.22))break;
        const target=mezclaEnCalle({x:e.tx,z:e.tz},ear);
        const reply=Number.isFinite(target.bus)?target.bus:4;
        const duo=e.amount>=800,gain=.119+.053*loud;
        // Breve llamada y respuesta. El pase entre dos termina en armonía.
        this.note(196,98,.29,.184,'sine',where,0,true);
        this.note(392,523,.171,gain,'triangle',where,.016,true);
        this.note(659,784,.203,gain,'sine',Math.round((where+reply)*.5),.136,true);
        this.note(784,784,.246,.143,'triangle',reply,.351,true);
        this.note(1046.5,1046.5,.356,.153,'sine',reply,.479,true);
        if(duo)this.note(659.25,659.25,.354,.128,'sine',reply,.479,true);
        break;
      }
      case 'vinilo': {
        if((!mine&&distance>25)||!this.allow('vinilo',.24))break;
        const tune=jingles[recordIndex(e.amount)];
        const after=Math.max(this.remaining('caja'),this.remaining('estreno'));
        this.note(580,2564,.173,.154*loud,'aire',where,after,mine);
        this.note(tune[0],tune[1],.159,.169*loud,'triangle',where,after+.02,mine);
        this.note(tune[2],tune[2]*1.009,.222,.153*loud,'sine',where,after+.109,mine);
        break;
      }
      case 'pase': {
        if(!Number.isFinite(e.tx)||!Number.isFinite(e.tz))break;
        const target=mezclaEnCalle({x:e.tx,z:e.tz},ear);
        if((!mine&&Math.min(distance,target.distance)>24)||!this.allow('pase',.223))break;
        const power=Math.max(loud,target.level);
        const local=mine||target.distance<2;
        this.note(2210,685,.18,.176*power,'aire',where,0,local);
        this.note(370,880,.182,.142*power,'sine',Math.round((where+target.bus)*.5),.036,local);
        this.note(988,740,.166,.169*power,'triangle',target.bus,.153,local);
        break;
      }
      case 'temazo':
        if(this.allow('temazo',.64)){
          // Pase y entrega llegan en el mismo paso de simulación.
          const after=this.remaining('pase');
          this.note(238,76,.406,.219,'sine',4,after,true);
          this.chord(jingles[recordIndex(e.amount)],.078,.17,4,after);
        }
        break;
      case 'ritmo':
        if(this.allow('ritmo',.88))this.beat(e.amount);
        break;
      case 'ruido':
        if(this.allow('ruido',.65)){
          this.silenceCharge();
          this.note(137,413,.97,.185,'triangle',bus,0,true,true);
          this.note(478,1940,.271,.196,'aire',bus,0,true,true);
          this.note(294,369,.28,.156,'triangle',4,.226,true,true);
          this.note(392,466,.323,.162,'triangle',4,.509,true,true);
          if(s.noise>1.54){
            this.note(466,523,.224,.128,'sine',bus,s.noise*.49,false,true);
            this.note(523,659,.254,.144,'sine',bus,s.noise-.56,false,true);
          }
        }
        break;
      case 'corte':
        this.silenceCharge();
        if(this.allow('corte',.47)){
          this.note(1688,213,.129,.183,'aire',bus,0,true);
          this.chord([392,587,784,1175],.066,.169);
        }
        break;
      // Las ráfagas lejanas nunca compiten con la pista de disparo propia.
      case 'disco': {
        if (e.id<0 || (!mine && distance>21) || !this.allow(mine?'misDiscos':'suDisco',mine?.063:.115)) break;
        const f=[607,574,633,597][this.shots++%4];
        this.note(f,123,.164,loud*(mine?.198:.077),'triangle',where,0,mine?'local':false);
        if(mine&&e.amount>0)this.impact();
        if (mine) this.note(3180,840,.097,.126,'aire');
        break;
      }
      case 'bajo': {
        if (e.id<0 || (!mine && distance>26) || !this.allow(mine?'miBajo':'otroBajo',mine?.25:.19)) break;
        const power=mine?1:level*.43;
        // El segundo armónico hace legible el golpe en altavoces de portátil.
        this.note(159,47,.497,.32*power,'sine',where,0,mine?'local':false);
        if(mine&&e.amount>0)this.impact();
        this.note(315,105,.306,.245*power,'triangle',where,0,mine);
        this.note(1150,159,.239,.277*power,'aire',where,0,mine);
        break;
      }
      case 'rayo': {
        if (e.id<0 || (!mine && distance>24) || !this.allow(mine?'miRayo':'otroRayo',mine?.15:.19)) break;
        const power=mine?1:level*.39;
        this.note(312,1507,.157,.18*power,'triangle',where,0,mine?'local':false);
        if(mine&&e.amount>0)this.impact();
        this.note(3487,612,.182,.171*power,'aire',where,.028,mine);
        this.note(1442,246,.215,.142*power,'sine',where,.074,mine);
        break;
      }
      case 'nueva':
        if((mine||e.id<0)&&this.allow('estreno',.33)){
          this.note(146,440,.47,.194,'sine',4,0,true);
          this.chord([440,587,740,880,1175],.083,.171);
        }
        break;
      case 'pop': {
        if ((!mine && distance>24) || !this.allow(mine?'miPop':'pop',mine?.083:.16)) break;
        const f=[440,494,587,659,740,880][Math.min(5,Math.max(0,Math.floor(s.chain)-1))]??440;
        this.note(f*.48,f*1.72,.133,(mine?.154:.087)*loud,'sine',bus,.045,mine);
        if(mine)this.note(741,124,.188,.107,'aire',bus,.062);
        if(e.y===3) this.chord([147,220,294,440],.085,.141);
        break;
      }
      case 'salto':
        if (mine && this.allow('salto',.33)){
          this.note(260,1432,.194,.162,'aire');
          this.note(155,421,.215,.132,'sine');
        }
        break;
      case 'rebote':
        if (this.allow('rebote',.16)){
          this.note(138,746,.28,.29*level,'triangle',bus);
          this.note(708,357,.17,.176*level,'sine',bus,.129);
        }
        break;
      case 'espuma':
        if (this.allow('espuma',.19)){
          this.note(1897,432,.291,.189*level,'aire',bus);
          for(let i=0;i<3;i++) this.note(198+114*i,477+156*i,.107,.167*level,'sine',bus,.04+i*.049);
        }
        break;
      case 'torreta':
        if(distance<18 && this.allow('torreta',.19)) this.note(438,132,.173,.124*level,'sine',bus);
        break;
      case 'alarma':
        if(this.allow('bocina',.36)){
          for(const [freq,wait] of [[315,0],[434,.151]]) {
            this.note(freq,freq*.889,.285,.246*loud,'triangle',bus,wait,mine);
            this.note(freq*1.5,freq*1.326,.188,.119*loud,'triangle',bus,wait);
          }
        }
        break;
      case 'pulso':
        if(this.allow('pulso',.49)){
          this.note(173,46,.71,.357,'sine',4,0,true);
          this.note(512,2407,.301,.218,'aire',4,0,true);
          this.note(147,1175,.615,.23,'triangle',4,.027,true);
          this.chord([294,440,587],.095,.128);
        }
        break;
      case 'cofre':
        if(this.allow('caja',.176)){
          this.note(1581,390,.098,.166*loud,'aire',where);
          this.chord([587,740,880,1175],.059,mine?.146:.077,where);
        }
        break;
      case 'obra':
      case 'vender':
        if(this.allow('obra',.145)){
          this.note(176,65,.164,.236*loud,'sine',where);
          this.note(2285,196,.147,.283*loud,'aire',where);
          this.chord(e.kind==='obra'?[440,659]:[659,440],.068,.137*loud,where);
        }
        break;
      case 'radio':
        if(this.allow('antena',s.hp<25?.23:.39)){
          this.note(180,82,.35,.292,'triangle',bus,0,true);
          this.note(1572,210,.137,.231,'aire',bus,0,true);
          if(s.hp<25)this.note(698,587,.239,.116,'triangle',4,.086,true);
        }
        break;
      case 'aviso':
        if(mine&&this.allow('aviso',.37))this.note(267,202,.166,.133,'triangle',4,0,true);
        break;
      case 'ok':
        if(mine)this.click();
        else if(e.id<0&&this.allow('pila',.38))this.note(740,988,.193,.111,'sine',4);
        break;
      case 'vuelve':
        if(mine)this.chord([880,587,440,294],.053,.174);
        break;
      case 'cura':
        if(this.allow('cura',.32))this.chord([392,494,587],.069,.148,bus);
        break;
      case 'marca': {
        if(e.receiver==null){
          if(this.allow('marca',.42))this.chord([988,740],.087,.138,bus);
          break;
        }
        if((!mine&&e.receiver!==id)||!this.allow('respuesta',.44))break;
        // «¡Te cubro!» resuelve la llamada descendente en re mayor. Si
        // llegan juntas, se escucha primero la marca y después el dúo.
        const after=Math.max(0,this.remaining('marca')-.28);
        const other=s.crew[mine?e.receiver:e.id]??e;
        const side=Math.round((mezclaEnCalle(other,ear).bus+4)/2);
        this.note(587.33,588,.193,.111,'sine',mine?4:side,after,'local');
        this.note(739.99,741,.27,.09,'triangle',mine?4:side,after+.083,'local');
        this.note(880,881,.269,.102,'sine',mine?side:4,after+.083,'local');
        break;
      }
      case 'duo':
        if(this.allow('duo',.36))this.chord([740,988],.068,.126,where);
        break;
      case 'entrada': {
        const boss=e.txt.startsWith('¡');
        if(boss || this.allow('entrada',1.72)){
          this.note(boss?123:246,boss?59:126,boss?.78:.275,boss?.28:.123,'triangle',bus,0,boss);
          if(boss)this.note(196,112,.49,.179,'sine',bus,.173,true);
        }
        break;
      }
      case 'cuenta':
        if(e.amount>0 && (e.amount<=3||e.amount===10||e.amount===5) && this.allow('cuenta',.5)){
          this.note(e.amount<=3?880:587,654,.138,.145,'sine',4,0,true);
        }
        break;
      case 'fase': this.fanfare(e.txt); break;
    }
  }

  private cut(){
    for(const src of this.voices)src.stop();
    this.voices.clear();
    this.charging.clear();
    this.until.clear();
  }

  dispose(): void {
    if(this.disposed)return;
    this.disposed=true;
    this.audible=false;
    this.cut();
    for(const {source,fader} of this.songs.values()){
      const el=source.mediaElement;
      el.pause();
      el.removeAttribute('src');
      el.load();
      source.disconnect();
      fader.disconnect();
    }
    this.songs.clear();
    this.playing = undefined;
    this.live = undefined;
    this.missing.clear();
    this.buses.length=0;
    if(this.ctx?.state!=='closed')void this.ctx?.close().catch(()=>undefined);
    this.ctx=undefined;
  }
}
