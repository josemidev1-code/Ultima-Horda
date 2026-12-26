import { BroadcastTransport,type Transport,type Handler } from './transport';
import { supabaseConfigured,SupabaseTransport } from './supabase';
import { newPeerId,newRoomCode,normalizeCode } from './protocol';
import { clamp,deltaAngle,distance } from '../vallepino';
import { validBroadcast,validCue,count,finite } from './ondaDatos';
import { BroadcastGame, idle, fresh, dt, updatePresence, stepWalk, type Intent, type Resolver, type Order, type Air, type Cue } from '../sim/emision';
export {newRoomCode,normalizeCode};
export const connection=()=>typeof document!=='undefined'&&document.querySelector('meta[name=onda-lan]')?'aula':supabaseConfigured()?'online':'local';
export function connectRoom(code:string){
  const room='onda-1-'+code;
  if(connection()==='aula')return new SchoolLink(code);
  if(connection()==='online')return new SupabaseTransport(room);
  return new BroadcastTransport(room);
}
/** Servidor de aula opcional, solo si la misma página anuncia el servicio. */
class SchoolLink implements Transport{
  kind='Red de aula';socket?:WebSocket;
  handlers=new Map<string,Handler>();
  constructor(private code:string){}
  async connect(){
    const url=new URL('./sala/'+this.code,location.href);
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    const sock=this.socket=new WebSocket(url);
    sock.onclose=()=>this.handlers.get('cerrado')?.(null);
    sock.onmessage=e=>{
      try{const msg=JSON.parse(e.data);if(msg.event==='onda')this.handlers.get('onda')?.(msg.payload)}catch{ /* Paquete incompleto. */ }
    };
    return new Promise<void>((ok,fail)=>{
      const timer=setTimeout(()=>{sock.close();fail(Error('La red de aula no responde'))},6500);
      sock.onopen=()=>{clearTimeout(timer);ok()};
      sock.onerror=()=>{clearTimeout(timer);fail(Error('No se puede conectar a la red de aula'))};
    });
  }
  on(event:string,cb:Handler){this.handlers.set(event,cb)}
  send(event:string,payload:unknown){if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify({event,payload}))}
  close(){this.socket?.close();this.handlers.clear()}
}

type Packet={from:string;to?:string;type:'hola'|'estado'|'mando'|'fin'|'llena'|'aqui'|'paso';
  seq?:number;acks?:number[];ids?:string[];data?:Air;input?:Intent;actions?:[number,Order][];slot?:number;fx?:Cue[];lobby?:boolean;token?:number;skin?:number};
const outfit=(n=0)=>Number.isInteger(n)&&n>=0&&n<=3?n:0;

const valid=(v:Order)=>v&&['usar','retirar','salto','bocina','onda','listo','volver','marca','elegir'].includes(v.a);
function unpack(u:Intent):Intent|undefined{
  if(!u||![u.x,u.z,u.yaw,u.pitch,u.tool,u.weapon].every(finite))return;
  return {x:clamp(u.x,-1,1),z:clamp(u.z,-1,1),yaw:Math.atan2(Math.sin(u.yaw),Math.cos(u.yaw)),pitch:clamp(u.pitch,-.85,.99),
    tool:clamp(Math.trunc(u.tool),0,2),weapon:clamp(Math.trunc(u.weapon),0,2),fire:u.fire===true,boost:u.boost===true,assist:u.assist!==false,orders:[]};
}
const copy=(s:Air):Air=>JSON.parse(JSON.stringify(s,(_,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*1000)/1000:v));
export const soloSeed=()=>Math.floor(1+Math.random()*1e8);

// "seen" evita duplicados mientras la orden espera el paso de 60 Hz.
// "ack" solo avanza después de aplicar ese paso al estado que se comparte.
interface Peer {id:string;input:Intent;since:number;seq:number;seen:number;ack:number;last:number;tap:boolean}
const newPeer=(id:string,ack=0):Peer=>({id,input:idle(),since:0,seq:0,seen:ack,ack,last:-1,tap:false});
function seat(s:Air,i:number,id:string,here:boolean){
  if(here&&s.crew[i]?.online)return;
  updatePresence(s,i,here&&!!id);
}
function crewSize(s:Air,count:number){
  for(let i=1;i<count;i++)updatePresence(s,i,false);
}
/** Una instantánea por sala, con el último número de acción confirmado para
 * cada participante. La radio del anfitrión es la única que aplica las reglas. */
export class Channel{
  readonly me=newPeerId()+'-'+newPeerId();
  game:BroadcastGame;
  private wire?:Transport;
  private leader='';
  private peers=new Map<number,Peer>();
  private ids:string[]=[];
  private received=0;private sent=0;private action=0;private queued:[number,Order][]=[];
  // El sucesor puede ir una instantánea por detrás del resto. Se conserva
  // un historial corto de las intenciones propias, nunca de resultados.
  private recent:[number,Order][]=[];
  private acc=0;private since=0;private timer=0;
  private goal?:Air;
  private confirmed:number[]=[];
  private remoteEvents:Cue[]=[];
  private cycle=0;
  private backlog:Order[]=[];private tap=false;private held=false;
  slot=0;
  lobby=false;host=true;lost='';ready=false;notice='';
  events:Cue[]=[];
  constructor(resolve:Resolver,mode=1,public code='',seed=soloSeed(),capacity=2,private skin=0){
    this.game=new BroadcastGame(fresh(seed,mode),resolve);
    this.state.crew[0].skin=outfit(skin);
    this.ready=!code;this.lobby=!!code;
    crewSize(this.state,code?clamp(Math.trunc(capacity),2,8):1);
    this.ids=this.state.crew.map((_,i)=>i===0?this.me:'');
  }
  get state(){return this.game.s}
  get network(){return !!this.code}
  get connected(){return this.state.crew.filter(p=>p.online).length>1}
  get size(){return this.state.crew.filter(p=>p.online).length}
  private transmit(msg:Omit<Packet,'from'>){
    this.wire?.send('onda',{from:this.me,...msg});
  }
  async open(wire:Transport,host:boolean){
    this.wire=wire;this.host=host;
    this.slot=host?0:1;this.ready=host;
    this.leader=host?this.me:'';
    wire.on('onda',(p:Packet)=>this.receive(p));
    wire.on('cerrado',()=>{if(this.wire)this.lost='Conexión interrumpida. Vuelve a entrar con el código.'});
    await wire.connect();
    if(!host)this.transmit({type:'hola',skin:outfit(this.skin)});
  }
  start(){
    if(!this.host||!this.ready)return;
    this.lobby=false;this.sendState();
  }
  again(){
    if(!this.host)return;
    const s=fresh(soloSeed(),this.state.mode);
    crewSize(s,this.ids.length);
    this.ids.forEach((id,i)=>{seat(s,i,id,!!id);s.crew[i].skin=this.state.crew[i].skin});
    this.game.s=s;this.game.fx.length=0;this.remoteEvents=[];this.events=[];
    this.acc=0;this.cycle++;this.backlog=[];this.tap=false;
    for(const peer of this.peers.values()){peer.input=idle();peer.last=-1;peer.tap=false;peer.seen=peer.ack}
    this.sendState();
  }
  private packet(type:Packet['type']):Packet{
    return {type,from:this.me,ids:[...this.ids],seq:++this.sent,slot:this.slot,data:copy(this.state),
      token:this.cycle,acks:this.ids.map((_,i)=>this.peers.get(i)?.ack??0),fx:this.remoteEvents.splice(0,64),lobby:this.lobby};
  }
  private sendState(){if(this.peers.size)this.wire?.send('onda',this.packet('estado'))}
  private drop(slot:number){
    this.peers.delete(slot);this.ids[slot]='';
    updatePresence(this.state,slot,false);
    this.notice='Alguien ha salido. Puede volver con el código.';
  }
  private takeover(){
    if(this.host||!this.ready)return;
    const gone=this.ids.indexOf(this.leader);
    this.since=0;this.received=0;
    this.game.s=this.goal??this.state;this.goal=undefined;
    if(gone!==-1){this.ids[gone]='';updatePresence(this.state,gone,false)}
    const next=this.ids.findIndex(x=>x!=='');
    if(next===-1){this.lost='Se ha cerrado la sala.';return}
    this.leader=this.ids[next];this.host=next===this.slot;
    this.notice=this.host?'Ahora diriges la partida.':'Cambio de anfitrión';
    // El sucesor también puede haber perdido la despedida. Antes de
    // reemplazarlo, espera su detección por silencio y el viaje de vuelta.
    if(!this.host)this.since=-2;
    if(this.host){
      this.peers.clear();
      this.ids.forEach((id,i)=>{
        if(!id||i===this.slot)return;
        const peer=newPeer(id,this.confirmed[i]);
        // Si un compañero no recibió la despedida, tiene siete segundos
        // para detectar el silencio. Da margen para el primer reenvío.
        peer.since=-2;
        peer.input=idle(this.state.crew[i].yaw);
        this.peers.set(i,peer);
      });
      // Quien hereda la partida deja de enviar mandos a otro equipo.
      // Sus órdenes en tránsito pasan a ser entradas locales.
      this.backlog.push(...this.queued.map(([,order])=>order));
      this.queued=[];this.recent=[];
      this.sent=0;this.timer=1;this.sendState();
    }
  }
  private receive(m:Packet){
    if(!m||typeof m.from!=='string'||!m.from||m.from.length>40||m.from===this.me||m.to&&m.to!==this.me)return;
    if(m.type==='hola'&&this.host){
      let slot=this.ids.indexOf(m.from);
      if(slot<0)slot=this.ids.indexOf('');
      if(slot<0){this.transmit({type:'llena',to:m.from});return}
      if(!this.peers.has(slot)){
        this.ids[slot]=m.from;this.peers.set(slot,newPeer(m.from));
        seat(this.state,slot,m.from,true);
        this.state.crew[slot].skin=outfit(m.skin);
        const peer=this.peers.get(slot)!;
        peer.input=idle(this.state.crew[slot].yaw);
      }
      this.sendState();return;
    }
    if(!this.ready&&!this.host&&m.type==='llena'&&m.to===this.me){this.lost='Sala completa. Prueba otra sala.';return}
    if(!this.host&&(m.type==='estado'||m.type==='paso')){
      if(!m.data||!validBroadcast(m.data)||!count(m.seq)||!count(m.token)||!Array.isArray(m.ids)
        ||m.ids.length!==m.data.crew.length||!m.ids.every(id=>typeof id==='string'&&id.length<=40)
        ||!count(m.slot)||m.ids[m.slot]!==m.from||typeof m.lobby!=='boolean')return;
      const slot=m.ids.indexOf(this.me);if(slot===-1)return;
      if(this.leader&&m.from!==this.leader){
        // Si se perdió solo el aviso final, se puede reconocer al sucesor
        // previsto por el grupo sin tener que esperar el corte completo.
        const next=this.ids.find(id=>id&&id!==this.leader);
        if(m.type!=='estado'||!this.ready||this.since<.72||m.from!==next||slot!==this.slot||
            m.ids.includes(this.leader)||m.data.seed!==this.state.seed||m.token!==this.cycle)return;
        this.received=0;
        this.notice='Cambio de anfitrión';
      }
      if(m.seq<=this.received)return;
      const reset=!this.ready||this.cycle!==m.token||this.lobby!==!!m.lobby;
      this.since=0;this.cycle=m.token??0;this.received=m.seq;this.leader=m.from;
      this.ready=true;this.slot=slot;this.ids=[...m.ids];this.lobby=!!m.lobby;
      const lastAck=this.confirmed[slot]??0;
      this.confirmed=this.ids.map((_,i)=>{
        const id=m.acks?.[i];
        return typeof id==='number'&&Number.isSafeInteger(id)&&id>=0?id:0;
      });
      if(reset)this.recent=[];
      const pending=this.confirmed[slot]<lastAck?this.recent:this.queued;
      this.queued=reset?[]:pending.filter(([id])=>id>this.confirmed[slot]);
      const prev=this.state;
      this.goal=m.data;
      if(m.type==='paso'){this.takeover();return}
      const next=this.game.s=structuredClone(this.goal);
      if(!reset){
        next.crew.forEach((p,i)=>{
          const a=prev.crew[i];if(a&&distance(a,p)<3.8){p.x=a.x;p.z=a.z;p.yaw=a.yaw}
        });
        for(const m of next.mobs){
          const a=prev.mobs.find(o=>o.id===m.id);
          if(a&&distance(a,m)<4){m.x=a.x;m.z=a.z;m.yaw=a.yaw}
        }
      }
      if(Array.isArray(m.fx))for(const e of m.fx.slice(0,64))if(validCue(e))this.events.push(e);
      return;
    }
    if(!this.host||m.to!==this.me)return;
    const slot=this.ids.indexOf(m.from),peer=this.peers.get(slot);
    if(!peer)return;
    if(m.type==='fin'){this.drop(slot);this.sendState();return}
    if(m.type==='mando'&&(m.token??0)===this.cycle&&m.input&&count(m.seq)&&m.seq>peer.seq){
      const input=unpack(m.input);if(!input)return;
      input.orders=peer.input.orders;peer.tap||=input.fire;
      peer.seq=m.seq;peer.since=0;
      if(Array.isArray(m.actions))for(const row of m.actions.slice(0,8)){
        if(!Array.isArray(row)||!Number.isSafeInteger(row[0])||row[0]<=peer.seen||!valid(row[1]))continue;
        if(input.orders.length>=8)break;
        peer.seen=row[0];
        if(row[1].a==='usar'&&this.state.time-peer.last<.11)continue;
        if(row[1].a==='usar')peer.last=this.state.time;
        input.orders.push(row[1]);
      }
      peer.input=input;
    }
  }
  private predict(input:Intent,delta:number){
    const s=this.state;if(!this.goal||!this.ready||this.lobby)return;
    const blend=1-Math.exp(-delta*19);
    for(const p of s.crew){
      const truth=this.goal.crew[p.id];
      if(p.id===this.slot&&(s.phase==='dia'||s.phase==='noche')){
        const t=Math.min(.09,delta);
        for(let l=t;l>0;l-=dt)stepWalk(p,input,Math.min(l,dt));
        const v=1-Math.exp(-delta*(distance(p,truth)>1?14:7));
        const lag=Math.min(this.since+.053,.134);
        p.x+=(truth.x+input.x*lag*truth.run-p.x)*v;p.z+=(truth.z+input.z*lag*truth.run-p.z)*v;
      }else{
        p.x+=(truth.x-p.x)*blend;p.z+=(truth.z-p.z)*blend;
        p.yaw+=deltaAngle(p.yaw,truth.yaw)*blend;
      }
    }
    for(let i=0;i<s.mobs.length;i++){
      const m=s.mobs[i],next=this.goal.mobs[i];
      if(!next)continue;
      m.x+=(next.x-m.x)*blend;m.z+=(next.z-m.z)*blend;m.yaw+=deltaAngle(m.yaw,next.yaw)*blend;
    }
  }
  tick(input:Intent,delta:number){
    this.timer+=delta;
    this.since+=delta;
    if(!this.host&&!this.ready){
      if(this.since>7){this.lost='No encuentro esa sala. Revisa el código y la conexión.';return}
      if(this.timer>=.72){this.transmit({type:'hola',skin:outfit(this.skin)});this.timer=0}return;
    }
    if(!this.host&&this.since>7)this.takeover();
    if(!this.host){
      this.predict(input,delta);
      for(const o of input.orders)if(this.queued.length<12){
        const row:[number,Order]=[++this.action,o];
        this.queued.push(row);this.recent.push(row);
        if(this.recent.length>24)this.recent.shift();
      }
      const interval=this.lobby?.52:1/(this.ids.length>2?10:17);
      if(this.timer>=interval||input.orders.length||input.fire&&!this.held){
        this.timer=0;
        this.transmit({type:'mando',to:this.leader,seq:++this.sent,token:this.cycle,input:{...input,orders:[]},actions:this.queued});
      }
      this.held=input.fire;
      return;
    }
    for(const [id,peer] of this.peers){
      peer.since+=delta;
      if(peer.since>7){this.drop(id);continue}
      if(!this.lobby&&peer.since>.47)peer.input=idle(peer.input.yaw);
    }
    if(!this.lobby){
      this.acc+=Math.min(.22,delta);
      this.backlog.push(...input.orders);this.tap=this.tap||input.fire;
      const local={...input,orders:this.backlog,fire:this.tap};
      const commands:Intent[]=[];commands[this.slot]=local;
      for(const [i,peer] of this.peers)commands[i]={...peer.input,fire:peer.tap||peer.input.fire};
      while(this.acc+1e-8>=dt){
        this.game.step(commands);this.acc-=dt;
        this.backlog.length=0;this.tap=false;local.fire=input.fire;
        for(const [i,peer] of this.peers){
          peer.ack=peer.seen;peer.input.orders.length=0;commands[i].fire=peer.input.fire;peer.tap=false;
        }
      }
      if(this.game.fx.length){
        this.events.push(...this.game.fx);
        if(this.peers.size)this.remoteEvents.push(...this.game.fx);
        this.game.fx.length=0;
      }
    }
    if(this.peers.size&&this.timer>=(this.lobby?.46:1/12)){
      this.timer=0;this.sendState();
    }
  }
  close(){
    const wire=this.wire;if(!wire)return;this.wire=undefined;
    if(this.connected&&this.ready){
      const bye:Packet=this.host?this.packet('paso'):{type:'fin',from:this.me,to:this.leader};
      if(wire.despedir)wire.despedir('onda',bye);
      else{wire.send('onda',bye);wire.close()}
    }else wire.close();
    this.leader='';this.peers.clear();
  }
}
