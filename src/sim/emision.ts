import { barrio as B, clamp, bearing, heading, deltaAngle, distance, dist2, ORIGIN,
  cases, pads, nearby, onRoad, ray, type Point } from '../vallepino';

export type Phase='dia'|'noche'|'mejora'|'victoria'|'derrota';
export type Action='usar'|'retirar'|'salto'|'bocina'|'onda'|'listo'|'volver'|'marca'|'elegir'|'pieza';
export type Order = {a:Action; v?:number};
export type Intent={x:number; z:number; yaw:number; pitch:number; fire:boolean; boost:boolean; tool:number; weapon:number; orders:Order[]; assist?:boolean};
export const idle=(yaw=0):Intent=>({x:0,z:0,yaw,pitch:0,fire:false,boost:false,tool:0,weapon:0,orders:[]});
export interface DJ extends Point {
  id:number; online:boolean; skin:number; yaw:number; pitch:number; run:number; gun:number; shoots:number; ready:boolean;
  jump:number; surge:number; horn:number; power:number; kit:number; weapon:number; choice:number; upgrades:number[];
  dashX:number; dashZ:number; kills:number; loot:number; returned:number; ping:number; pingX:number; pingZ:number;
  coveredBy:number; signalWait:number;
  vinyl:number; source:number; passes:number; helps:number;
}
export interface Mob extends Point {
  id:number; lane:number; type:number; side:number; hp:number; max:number; yaw:number; flash:number;
  kick:number; slow:number; stun:number; strike:number; last:number; tag:number; lure:number;
}
export type Signal='vinilo'|'pase'|'temazo'|'ritmo'|'ruido'|'corte'|'disco'|'bajo'|'rayo'|'nueva'|'pop'|'golpe'|'salto'|'rebote'|'radio'|'espuma'|'torreta'|'alarma'|
 'pulso'|'cofre'|'obra'|'vender'|'aviso'|'ok'|'vuelve'|'fase'|'cura'|'marca'|'duo'|'entrada'|'cuenta'|'estrella'|'bis';
export type Cue=Point&{kind:Signal; id:number; amount:number; txt:string; tx:number; tz:number; y:number; receiver?:number};
export interface Def {kind:number; level:number; timer:number; owner:number; flash:number}
export interface Air {
  time:number; era:number; phase:Phase; left:number; round:number; mode:number; seed:number; rng:number;
  hp:number; spare:number; score:number; kills:number; opened:number; chain:number; best:number; decay:number; duos:number;
  crew:DJ[]; mobs:Mob[]; fields:Def[]; boxes:number[]; horns:(Point&{age:number;owner:number})[];
  lanes:number[]; pending:number; spawned:number; gap:number; seq:number; hurt:number; waves:number;
  playlist:number[]; playedHomes:number[]; track:number; beat:number; playing:number; overtime:number;
  noise:number; counter:number; quota:number; nextChorus:number; breaks:number;
  starPad:number;starLeft:number;stars:number;bis:number;
}
export const dt=B.tick;
export const dropRange=6.5;
export const lastChance=45;
/** Cada barrio ofrece mezclas distintas. Al día siguiente desaparece
 * la elegida. Todas las casas con caja sirven para completar la misión. */
export function trackFor(s:Air,i:number){
  if(s.track!==-1||!s.boxes[i])return -1;
  const left=[0,1,2].filter(k=>!s.playlist.includes(k));
  return left[(s.seed+i+Math.floor(i/4))%left.length]??-1;
}
export const keepsRecord=(s:Air)=>s.crew.some(p=>p.online&&p.vinyl>=0);
export const receiver=(s:Air,p:DJ)=>s.crew.find(q=>q.online&&p.id!==q.id&&dist2(q,ORIGIN)<dropRange*dropRange);
export type Resolver = (p:Point,dx:number,dz:number)=>Point;
const proximity=B.reach;
export function entry(i=0):DJ{
  const road=[0,0,2,2,1,1,3,3][i];
  return {...onRoad(road,5.15,i%2?.92:-.92),id:i,online:true,skin:0,yaw:road*Math.PI/2,pitch:.071,run:0,gun:0,shoots:0,ready:false,
    jump:0,surge:0,horn:0,power:0,kit:0,weapon:0,choice:-1,upgrades:[0,0,0],dashX:0,dashZ:0,kills:0,
    loot:0,returned:0,ping:0,pingX:0,pingZ:0,coveredBy:-1,signalWait:0,vinyl:-1,source:-1,passes:0,helps:0};
}
export function fresh(seed=1,mode=1):Air{
  return {time:0,era:0,phase:'dia',left:B.days[0],round:0,mode,seed,rng:seed,
    hp:B.health,spare:2,score:0,kills:0,opened:0,chain:0,best:0,decay:0,duos:0,crew:[entry()],
    mobs:[],fields:pads.map(()=>({kind:-1,level:0,timer:0,owner:-1,flash:0})),
    boxes:cases.map((_,i)=>i>=8?4:2),horns:[],lanes:mode===0?[0]:[0,seed%2===0?1:3],pending:0,spawned:0,gap:0,seq:0,hurt:0,waves:0,
    playlist:[],playedHomes:[],track:-1,beat:3.6,playing:0,overtime:0,noise:0,counter:0,quota:0,nextChorus:0,breaks:0,
    starPad:-1,starLeft:0,stars:0,bis:0};
}
export function numberOfWaves(s:Air){
  const allies=Math.max(0,s.crew.filter(p=>p.online).length-1);
  return Math.round(B.waves[s.round]*[.78,1,1.3][s.mode]*(1+.52*Math.sqrt(allies)));
}
/** Solo varía la pausa entre tríos. La composición de la oleada, las
 * oportunidades de estrella, el daño y la entrada del rey no se sortean. */
export function spawnRate(s:Air){
  if(s.spawned<3||s.spawned%3!==0||s.pending===0||s.round===2&&s.pending<=9)return 1;
  if(s.hp<75&&s.mobs.length>=3)return .6;
  const canRush=s.era>=B.starStart&&(s.pending>6||s.era>=B.starStart+B.starTime);
  return s.mobs.length===0&&s.hp>=75&&canRush ? 2 : 1;
}
export function updatePresence(s:Air,slot:number,here:boolean){
  if(!Number.isInteger(slot)||slot<0||slot>=8)return;
  while(s.crew.length<=slot)s.crew.push({...entry(s.crew.length),online:false});
  const dj=s.crew[slot];if(!dj||dj.online===here)return;
  if(here){
    const example=s.crew.find(p=>p.online);
    if(example&&dj.upgrades.reduce((sum,n)=>sum+n,0)<s.round)dj.upgrades=[...example.upgrades];
    if(s.phase==='mejora')dj.choice=-1;
  }
  dj.online=here;dj.ready=false;dj.run=0;dj.ping=0;dj.coveredBy=-1;dj.signalWait=0;
  if(!here){
    dj.vinyl=-1;dj.source=-1;
    for(const p of s.crew)if(p.coveredBy===slot)p.coveredBy=-1;
    if(s.track<0&&!keepsRecord(s)&&!s.boxes.some(n=>n>0)){
      const empty=s.boxes.findIndex((_,i)=>!s.playedHomes.includes(i));
      if(empty>=0)s.boxes[empty]=2;
    }
  }
  if(s.phase==='dia')s.lanes=lanesFor(s);
  if(s.phase==='noche'&&!here)s.pending=Math.min(s.pending,Math.max(0,numberOfWaves(s)-s.spawned));
}
/** Se contesta a la petición pendiente más reciente. Solo el anfitrión
 * registra la respuesta y al desconectar se libera de nuevo la marca. */
export function pendingCall(s:Air,me:DJ){
  let latest:DJ|undefined;
  for(const p of s.crew)if(p.online&&p!==me&&p.ping>0&&p.coveredBy===-1&&(!latest||p.ping>latest.ping))latest=p;
  return latest;
}
function lanesFor(s:Air){
  const n=s.crew.filter(p=>p.online).length,many=n>2;
  const other=s.seed%2===0?1:3;
  if(n>4)return [0,2,1,3];
  if(s.round===0)return many?[0,2]:s.mode===0?[0]:[0,other];
  if(s.round===1)return many?[other,0,2]:[other,0];
  return [2,other,4-other,0];
}
/** Reserva de colisiones para simulaciones sin WASM y predicción del invitado.
 * La autoridad en el navegador usa el controlador cinemático de Rapier. */
export const slide:Resolver=(p,dx,dz)=>{
  let x=p.x,z=p.z;
  const r=B.body+.008;
  for(const axis of [0,1]){
    if(axis===0)x+=dx;else z+=dz;
    for(const o of nearby(x,z)){
      if(o.y>1.55)continue;
      const vx=x-clamp(x,o.x-o.w*.5,o.x+o.w*.5),vz=z-clamp(z,o.z-o.d*.5,o.z+o.d*.5);
      const d=Math.hypot(vx,vz);
      if(d<r&&d>.000001){x+=vx*(r-d)/d;z+=vz*(r-d)/d}
    }
  }
  return {x,z};
};
export function stepWalk(p:DJ,i:Intent,seconds:number,resolver:Resolver=slide){
  const n=Math.max(1,Math.hypot(i.x,i.z)),speed=B.speed*(i.boost?1.42:1)*(p.vinyl>=0?1.13:1);
  let dx=i.x/n*speed,dz=i.z/n*speed;
  if(p.jump>.28){ dx=p.dashX*12; dz=p.dashZ*12 }
  const to=resolver(p,dx*seconds,dz*seconds);
  p.run=distance(p,to)/Math.max(.00001,seconds);
  p.x=to.x;p.z=to.z;p.yaw=i.yaw;p.pitch=i.pitch;
}
export function suggest(s:Air,p:DJ){
  let nearest=-1,d=Infinity;
  for(let i=0;i<cases.length;i++){
    const q=dist2(p,cases[i]);
    if(s.boxes[i]>0&&q<d){nearest=i;d=q}
  }
  return nearest;
}
export type Job = {type:'caja'|'plataforma'|'radio'|'nada';i:number;price:number;can:boolean};
export const buildPrice=(d:Def,k:number)=>d.level?B.prices[d.kind]+1:B.prices[k];
export function interactable(s:Air,p:DJ):Job{
  const c=suggest(s,p);
  if(c!==-1&&dist2(p,cases[c])<proximity*proximity&&ray(p,1.26,cases[c],1.26)===1)
    return {type:'caja',i:c,price:0,can:true};
  const pad=pads.findIndex(a=>dist2(p,a)<proximity*proximity);
  if(pad!==-1){
    const d=s.fields[pad],price=buildPrice(d,p.kit);
    return {type:'plataforma',i:pad,price,can:s.spare>=price&&d.level<2};
  }
  // La radio es un edificio. Se mide el alcance desde la pared o la
  // esquina más próxima, con la misma distancia de uso que para una caja.
  const dx=Math.max(0,Math.abs(p.x)-B.radioHalf),dz=Math.max(0,Math.abs(p.z)-B.radioHalf);
  if(dx*dx+dz*dz<proximity*proximity)
    return {type:'radio',i:0,price:2,can:s.hp<100&&s.spare>=2};
  return {type:'nada',i:0,price:0,can:false};
}
export const available=(s:Air)=>s.opened>=3||s.waves>=2?3:s.opened>=1||s.waves>=1?2:1;
export function targetFor(s:Air,p:DJ,assist=true){
  let best:Mob|undefined,near=Infinity;
  for(const m of s.mobs){
    const d=distance(p,m);if(d>B.ranges[p.weapon]||m.hp<=0)continue;
    const a=Math.abs(deltaAngle(p.yaw,bearing(p,m)));
    const half=m.type===3?1.2:.49;
    const extra=p.weapon===1?.594+p.upgrades[0]*.109:assist?.12+Math.max(0,1-d/8)*.45:.018;
    const aim=a-(Math.atan2(half,Math.max(.01,d))+extra);
    const vertical=Math.abs(p.pitch-Math.atan2(m.type===3?-.05:.39,d));
    if(aim>0||vertical>(assist?.46:.05)+Math.atan2(.95,d))continue;
    const rank=a*14+d*.23;
    if(rank<near&&ray(p,1.38,m,1.1)===1){best=m;near=rank}
  }
  return best;
}
export function hornPoint(p:DJ):Point{
  const v=heading(p.yaw);
  const mark={x:p.x+v.x*7,z:p.z+v.z*7};
  // El señuelo se engancha a la calle, sin esconderse tras una fachada.
  let score=Infinity,to=onRoad(0,7.4);
  for(let i=0;i<4;i++){
    for(let n=4;n<=30;n++){
      const q=onRoad(i,n);
      const rank=dist2(mark,q)+(pads.some(x=>dist2(q,x)<.5)?-3:0);
      if(rank<score&&dist2(q,p)<121&&ray(p,1,q,1)===1){score=rank;to=q}
    }
  }
  return score===Infinity?{x:p.x,z:p.z}:to;
}
/** Reglas compartidas. Las únicas entradas externas son intenciones y el
 * desplazamiento resuelto. El estado se puede serializar para un relevo. */
export class BroadcastGame {
  readonly fx:Cue[]=[];
  assist=true;
  constructor(public s:Air,public resolve:Resolver=slide){}
  private rand(){
    this.s.rng=(Math.imul(this.s.rng,1664525)+1013904223)>>>0;
    return this.s.rng/4294967296;
  }
  private emit(kind:Signal,o:Point,id=-1,amount=0,txt='',dest:Point=o,y=1,receiver?:number){
    this.fx.push({kind,x:o.x,z:o.z,id,amount,txt,tx:dest.x,tz:dest.z,y,receiver});
    if(this.fx.length>120)this.fx.splice(0,40);
  }
  private transition(phase:Phase,left=0){
    const s=this.s;s.phase=phase;s.era=0;s.left=left;
    s.starPad=-1;s.starLeft=0;s.bis=0;
    for(const p of s.crew)p.ready=false;
    this.emit('fase',ORIGIN,-1,s.round,phase);
  }
  private newDay(){
    const s=this.s;
    for(const p of s.crew){
      p.upgrades[p.choice<0?0:p.choice]++;p.choice=-1;p.horn=0;p.returned=0;
    }
    s.round++;s.track=-1;s.beat=3.6;s.playing=0;s.overtime=0;
    s.lanes=lanesFor(s);
    s.boxes=cases.map((_,i)=>s.playedHomes.includes(i)?0:i>=8?3:2+(this.rand()<.35?1:0));
    s.hp=Math.min(100,s.hp+10);s.spare+=2;
    this.transition('dia',B.days[s.round]);
  }
  private startNight(){
    const s=this.s;
    s.gap=.35;s.spawned=0;s.pending=numberOfWaves(s);s.chain=0;
    for(const p of s.crew){p.horn=0;p.returned=0;p.ping=0;p.coveredBy=-1;p.signalWait=0}
    this.transition('noche');
  }
  private goHome(p:DJ){
    const at=entry(p.id);p.x=at.x;p.z=at.z;p.yaw=at.yaw;p.pitch=.08;p.jump=0;p.returned=8;
    this.emit('vuelve',p,p.id,0,'De vuelta a la radio');
  }
  private broadcast(p:DJ,ally?:DJ){
    const s=this.s;
    if(s.track>=0||p.vinyl<0)return;
    const track=s.track=p.vinyl;
    s.playlist.push(track);
    if(p.source>=0)s.playedHomes.push(p.source);
    s.beat=s.phase==='dia'?3.6:.6;
    s.overtime=0;
    const extra=s.crew.filter(q=>q.online&&q.vinyl>=0&&q.id!==p.id).length;
    for(const q of s.crew){
      q.vinyl=-1;q.source=-1;
      q.power=Math.min(100,q.power+(ally?24:12)+Math.min(3,extra)*5);
    }
    if(ally){
      p.passes++;ally.passes++;s.duos++;
      this.emit('pase',p,p.id,track,B.aliases[ally.id],ally,1.52);
    }
    s.score+=ally?600:300;
    this.emit('temazo',ORIGIN,p.id,track,B.tracks[track],ORIGIN,2.1,ally?.id);
  }
  /** Una oportunidad por noche. Salir a tocar la estrella es opcional.
   * Basta con entrar en el círculo. Otro jugador puede cubrir la radio. */
  private star(){
    const s=this.s;
    s.bis=Math.max(0,s.bis-dt);
    if(s.starPad===-2||s.era<B.starStart)return;
    if(!s.pending&&!s.mobs.length){
      s.starPad=-2;s.starLeft=0;return;
    }
    if(s.starPad===-1){
      const lane=s.mobs.find(m=>m.hp>0)?.lane??s.lanes[(s.seed+s.round)%s.lanes.length];
      s.starPad=4+lane;s.starLeft=B.starTime;
      this.emit('estrella',pads[s.starPad],-1,s.starPad,'¡Pisa la estrella!');
    }
    const spot=pads[s.starPad];
    const runner=s.crew.find(p=>p.online&&dist2(p,spot)<=B.starRadius**2);
    if(!runner){
      s.starLeft=Math.max(0,s.starLeft-dt);
      if(s.starLeft===0)s.starPad=-2;
      return;
    }
    const ally=receiver(s,runner),points=ally?800:500;
    s.score+=points;s.stars++;s.bis=1.4;s.starLeft=0;s.starPad=-2;
    if(ally)s.duos++;
    for(const m of s.mobs){
      if(m.hp<=0||m.type===3)continue;
      m.stun=Math.max(m.stun,s.bis);m.kick=Math.max(m.kick,15);m.strike=0;
    }
    this.emit('bis',runner,runner.id,points,ally?B.aliases[ally.id]:'',ally??ORIGIN,2.1);
  }
  private music(){
    const s=this.s;
    if(s.track<0)return;
    s.playing=Math.max(0,s.playing-dt);
    s.beat-=dt;
    if(s.beat>0)return;
    s.beat=9;
    s.playing=[3.78,4.55,2.25][s.track];
    this.emit('ritmo',ORIGIN,-1,s.track,B.powers[s.track]);
    for(const m of s.mobs){
      if(s.track===1)m.slow=Math.max(m.slow,s.playing);
      if(s.track===2)m.stun=Math.max(m.stun,s.playing);
    }
  }
  private use(p:DJ,remove:boolean){
    const s=this.s,j=interactable(s,p);
    if(remove){
      if(j.type!=='plataforma'||!s.fields[j.i].level)return;
      const f=s.fields[j.i];
      if(f.owner!==p.id&&s.crew[f.owner]?.online){this.emit('aviso',p,p.id,0,'Es de '+B.aliases[f.owner]);return}
      if(s.phase!=='dia'){this.emit('aviso',p,p.id,0,'Solo se recoge de día');return}
      const price=B.prices[f.kind],sum=price+(f.level>1?price+1:0);
      s.spare+=sum;f.level=0;f.kind=-1;f.flash=0;f.timer=0;
      this.emit('vender',pads[j.i],p.id,sum,'Material recuperado');return;
    }
    if(!j.can){
      const txt=j.type==='nada'&&s.hp<100&&dist2(p,ORIGIN)<49?'Acércate a la radio para reparar':
        j.type==='nada'?'Acércate a una caja o una base':j.type==='radio'&&s.hp>=100?'Antena al máximo':
        j.type==='plataforma'&&s.fields[j.i].level===2?'Nivel máximo':'Faltan pilas · Busca cajas';
      this.emit('aviso',p,p.id,0,txt);return;
    }
    if(j.type==='caja'){
      const sum=s.boxes[j.i],before=available(s),track=trackFor(s,j.i);
      s.boxes[j.i]=0;s.opened++;s.spare+=sum;p.loot++;s.score+=100;
      for(const q of s.crew)q.power=Math.min(100,q.power+12);
      this.emit('cofre',cases[j.i],p.id,sum,'+'+sum+' pilas');
      if(available(s)>before&&before!==3)this.emit('nueva',cases[j.i],-1,before,B.weapons[before]);
      if(track>=0&&p.vinyl<0){
        p.vinyl=track;p.source=j.i;p.returned=0;
        this.emit('vinilo',cases[j.i],p.id,track,B.tracks[track],p,1.66);
      }
      return;
    }
    if(j.type==='radio'){
      const repair=Math.min(30,100-s.hp);s.hp+=repair;s.spare-=j.price;
      if(repair>0)p.helps++;
      this.emit('cura',ORIGIN,p.id,repair,'Antena +'+repair);return;
    }
    const field=s.fields[j.i];
    if(field.flash>.14)return;
    s.spare-=j.price;
    if(field.level===0){ field.kind=p.kit;field.owner=p.id }
    field.level++;field.timer=0;field.flash=.3;
    this.emit('obra',pads[j.i],p.id,field.kind,B.traps[field.kind]+(field.level>1?' · Nivel 2':' · Nivel 1'));
  }
  private action(p:DJ,a:Order,input:Intent){
    const s=this.s;
    if(s.phase==='mejora'){
      if(a.a==='elegir'&&a.v!=null&&Number.isInteger(a.v)&&a.v>=0&&a.v<=2&&p.choice===-1){
        p.choice=a.v; this.emit('ok',p,p.id);
      }
      return;
    }
    if(a.a==='usar'||a.a==='retirar')this.use(p,a.a==='retirar');
    if(a.a==='salto'&&p.surge<=0){
      const n=Math.hypot(input.x,input.z);
      p.dashX=n>.1?input.x/n:Math.sin(p.yaw);p.dashZ=n>.1?input.z/n:-Math.cos(p.yaw);
      p.jump=.53;p.surge=1.72;this.emit('salto',p,p.id);
    }
    if(a.a==='listo'&&s.phase==='dia'){
      p.ready=!p.ready;
      this.emit('ok',p,p.id,0,p.ready?'Listo para la noche':'Sigo buscando');
    }
    if(a.a==='volver'&&p.returned<=0){
      if(dist2(p,ORIGIN)>(p.vinyl>=0?dropRange*dropRange:8*8)){
        if(p.vinyl>=0)this.broadcast(p,receiver(s,p));
        this.goHome(p);
      }
      else this.emit('aviso',p,p.id,0,'Ya estás en la plaza');
    }
    if(a.a==='marca'){
      if(p.signalWait>0)return;
      p.signalWait=.9;
      const friend=pendingCall(s,p);
      if(friend){
        friend.coveredBy=p.id;
        friend.ping=Math.max(2.4,friend.ping);
        const point={x:friend.pingX,z:friend.pingZ};
        this.emit('marca',point,p.id,0,'¡Te cubro!',point,1,friend.id);
        return;
      }
      const v=heading(p.yaw),goal={x:p.x+v.x*10,z:p.z+v.z*10};
      const l=ray(p,1.3,goal,1);
      const mark={x:p.x+10*v.x*l,z:p.z+10*v.z*l};
      const near=[...pads,...cases,ORIGIN].filter(pt=>dist2(pt,mark)<8).sort((a,b)=>dist2(a,mark)-dist2(b,mark))[0]??mark;
      p.pingX=near.x;p.pingZ=near.z;p.ping=5;p.coveredBy=-1;
      this.emit('marca',near,p.id,0,'¡Aquí!');
    }
    if(a.a==='bocina'&&p.horn<=0){
      const at=hornPoint(p);
      if(distance(p,at)<1){this.emit('aviso',p,p.id,0,'Apunta hacia una calle');return}
      const h={...at,age:4.7,owner:p.id};
      s.horns.push(h);p.horn=s.phase==='dia'?3.5:10;
      this.emit('alarma',h,p.id,0,'¡Bocina!');
    }
    if(a.a==='onda'){
      if(p.power<100){this.emit('aviso',p,p.id,0,'Carga la onda con aciertos y cajas');return}
      if(!s.mobs.length){this.emit('aviso',p,p.id,0,'Espera a que llegue la horda');return}
      p.power=0;this.emit('pulso',ORIGIN,p.id,0,'¡ONDA BRAVA!');
      for(const m of s.mobs){
        if(m.hp>0){m.stun=1.3;this.damage(m,82,p.id,6,'onda')}
      }
    }
  }
  private damage(m:Mob,damage:number,owner:number,kick:number,source:string){
    if(m.hp<=0)return;
    const s=this.s,p=s.crew[owner];
    const linked=m.tag>=0&&m.tag!==owner&&m.last>.01;
    const combo=m.lure>=0&&(source==='muelle'||source==='altavoz'||m.slow>0);
    // Guardar el apoyo antes de actualizar la autoría del último impacto.
    // Una sola persona recibe la asistencia. El golpe anterior tiene prioridad.
    const helper=linked?m.tag:combo&&m.lure!==owner?m.lure:-1;
    const armor=source==='altavoz'&&m.type>=2?(m.type===3?.41:.66):1;
    const total=Math.round(damage*armor*(linked?1.32:1)*(m.slow>0?1.3:1)*(combo?1.15:1));
    m.hp-=total;m.flash=.115;m.kick=Math.max(m.kick,kick*(m.type===3?.28:1));
    if(m.type===3&&s.noise>0){
      s.counter+=source==='onda'?s.quota:total;
      if(s.counter>=s.quota||m.hp<=0){
        s.breaks++;s.score+=350;s.noise=0;s.nextChorus=6.9;
        this.emit('corte',m,owner,350,'¡Le habéis cortado el ritmo!');
        for(const q of s.mobs){
          q.stun=Math.max(q.stun,2.44);q.strike=0;
          if(q.type!==3)q.kick=Math.max(9,q.kick);
        }
      }
    }
    m.strike=m.strike>0?m.strike:-.02;
    if(p){m.tag=owner;m.last=1.25;if(source!=='onda')p.power=Math.min(100,p.power+2.7)}
    if(m.hp>0){
      this.emit('golpe',m,owner,total);return;
    }
    if(s.decay===0)s.chain=0;
    s.chain++;s.best=Math.max(s.best,s.chain);s.decay=3;s.kills++;
    const points=(m.type===3?900:m.type===2?180:100)+Math.min(10,s.chain-1)*10+(linked||combo?80:0);
    s.score+=points;
    if(p)p.kills++;
    if(linked||combo){
      const ally=s.crew[helper];
      if(ally)ally.helps++;
      s.duos++;this.emit('duo',m,owner,80,linked?'¡En equipo!':'¡Combo!',m,1,ally?.id);
      const bonus=source==='onda'?0:4/Math.sqrt(Math.max(1,s.crew.filter(q=>q.online).length));
      for(const q of s.crew)q.power=Math.min(100,q.power+bonus);
    }
    if(s.kills%6===0){s.spare++;this.emit('ok',m,-1,1,'+1 pila')}
    this.emit('pop',m,owner,points,'',m,m.type);
  }
  private fire(p:DJ,assist=this.assist){
    const s=this.s;
    const rate=(1+.3*p.upgrades[2])*(s.track===0&&s.playing>0?1.64:1);
    const m=targetFor(s,p,assist);
    const dir=heading(p.yaw);
    if(p.weapon===1){
      p.gun=.84/rate;p.shoots++;
      let n=0;
      for(const q of s.mobs){
        const d=distance(p,q),angle=Math.abs(deltaAngle(p.yaw,bearing(p,q)));
        if(q.hp<=0||d>B.ranges[1]||angle>.594+p.upgrades[0]*.109+Math.atan2(q.type===3?1.2:.49,d)||ray(p,1.38,q,1.1)<1)continue;
        this.damage(q,Math.max(34,90-6*d)+p.upgrades[1]*18,p.id,8+2*p.upgrades[1],'bajo');
        q.stun=Math.max(q.stun,.19);n++;
      }
      this.emit('bajo',p,p.id,n,'',{x:p.x+dir.x*B.ranges[1],z:p.z+dir.z*B.ranges[1]},1);
      return;
    }
    if(p.weapon===2){
      p.gun=.49/rate;p.shoots++;
      const hit=new Set<number>();
      let cur=m,from:DJ|Mob=p;
      const to={x:p.x+dir.x*B.ranges[2],z:p.z+dir.z*B.ranges[2]};
      if(!cur){
        const t=ray(p,1.42,to,1);
        this.emit('rayo',p,p.id,0,'',{x:p.x+dir.x*B.ranges[2]*t,z:p.z+dir.z*B.ranges[2]*t},1);
      }
      while(cur&&hit.size<3+p.upgrades[0]){
        const k=hit.size;
        this.emit('rayo',from,k===0?p.id:-1,1,'',cur,cur.type===3?1.776:1.04);
        this.damage(cur,Math.max(21,46-k*7)+p.upgrades[1]*12,p.id,.69,'rayo');
        hit.add(cur.id);from=cur;cur=undefined;
        let next=5.8;
        for(const q of s.mobs){
          const d=distance(from,q);
          if(q.hp>0&&!hit.has(q.id)&&d<next&&ray(from,1.1,q,1.1)===1){cur=q;next=d}
        }
      }
      return;
    }
    const end={x:p.x+dir.x*B.ranges[0],z:p.z+dir.z*B.ranges[0]},y=1.46-Math.tan(p.pitch)*B.ranges[0];
    const length=m?1:Math.min(ray(p,1.46,end,y),y<0?1.46/(1.46-y):1);
    const dest=m??{x:p.x+dir.x*B.ranges[0]*length,z:p.z+dir.z*B.ranges[0]*length};
    const elevation=m?(m.type===3?1.74:1.04):Math.max(.05,1.46+(y-1.46)*length);
    p.gun=.195/rate;p.shoots++;
    this.emit('disco',p,p.id,m?1:0,'',dest,elevation);
    if(!m)return;
    this.damage(m,27+p.upgrades[1]*12,p.id,.9+p.upgrades[1]*.45,'disco');
    if(p.upgrades[0]&&p.shoots%3!==0){
      const b=s.mobs.find(o=>o.hp>0&&o!==m&&dist2(o,m)<7**2&&ray(m,1,o,1)===1);
      if(b){
        this.damage(b,24*p.upgrades[0],p.id,1,'disco');this.emit('disco',m,-1,1,'',b,1.1)
      }else if(m.hp>0)this.damage(m,12*p.upgrades[0],p.id,.8,'disco');
    }
  }
  private chorus(){
    const s=this.s;
    const king=s.mobs.find(q=>q.type===3&&q.hp>0);
    if(!king){s.noise=0;return}
    if(s.noise>0){
      if((s.noise-=dt)<=0){
        s.noise=0;s.nextChorus=6.75;
        const damage=[4,8,11][s.mode];
        s.hp=Math.max(0,s.hp-damage);s.hurt=.31;
        this.emit('radio',king,-1,damage,'¡El rey ha lanzado un acorde!',ORIGIN,2.11);
      }
      return;
    }
    if((s.nextChorus-=dt)<=0&&king.stun<=0){
      const crew=s.crew.filter(p=>p.online).length;
      s.counter=0;s.noise=3.55;s.quota=Math.round((90+(crew-1)*39)*[.75,1,1.32][s.mode]);
      this.emit('ruido',king,-1,s.quota,'¡Dispara al rey!');
    }
  }
  private spawn(){
    const s=this.s,n=s.spawned++;
    const players=s.crew.filter(p=>p.online).length;
    // Primera noche de aprendizaje. Solo el último grupo cruza por el lateral.
    const lane=s.round===0&&players<=2?s.lanes[s.pending<=3?s.lanes.length-1:0]:s.lanes[Math.floor(n/3)%s.lanes.length];
    const side=([-.3,1.66,-1.62][n%3])+this.rand()*.29;
    const type=s.round===2&&s.pending<=9&&s.nextChorus===0?3:n>3&&n%(s.round?6:11)===0?2:n>1&&n%4===0?1:0;
    if(type===3)s.nextChorus=1.675;
    const group=Math.max(0,s.crew.filter(p=>p.online).length-2);
    const team=Math.sqrt(players-1);
    const stage=s.mode===0?.79:s.mode===2?1.29+s.round*.145+team*.159:1+[0,.061,.17][s.round]+team*.093;
    const hp=Math.round(([68,49,164,786][type]+s.round*7)*stage*(1+group*(type===3?.36:.127)));
    const pos=onRoad(lane,30+this.rand()*2.2,side);
    const m:Mob={...pos,id:++s.seq,type,side,lane,hp,max:hp,yaw:bearing(pos,ORIGIN),flash:0,kick:0,
      slow:0,stun:0,strike:0,last:0,tag:-1,lure:-1};
    if(s.track===1)m.slow=s.playing;
    if(s.track===2)m.stun=s.playing;
    s.mobs.push(m);s.pending--;
    if(n%3===0||type===3||s.round===0&&s.pending===2)this.emit('entrada',m,-1,lane,type===3?B.foes[3]:B.lanes[lane]);
    const haste=s.mode===2?.871-s.round*.063:s.mode===0?1:1-.062*s.round;
    s.gap=B.cadence[s.round]*haste*(n%3===2?2.16:.42)*(players>1?.75/(1+.103*group):1);
  }
  private traps(){
    const s=this.s;
    for(let i=0;i<pads.length;i++){
      const d=s.fields[i];
      if(d.level===0)continue;
      const at=pads[i];
      if(d.timer>0)continue;
      const r=[2.5,3.8,11][d.kind]+(d.level-1)*.84;
      let first:Mob|undefined,near=Infinity;
      for(const m of s.mobs)if(m.hp>0&&dist2(at,m)<r*r){
        const dist=dist2(ORIGIN,m);
        if(near>dist&&ray(at,.65,m,1)===1){near=dist;first=m}
      }
      if(!first)continue;
      d.flash=.36;
      if(d.kind===2){
        this.damage(first,d.level===2?29:19,d.owner,.45,'altavoz');
        d.timer=d.level===2?.41:.54;
        this.emit('torreta',at,d.owner,d.kind,'',first);
        continue;
      }
      d.timer=d.kind===0?(d.level===2?2.35:3.85):(d.level===2?2.1:3.15);
      this.emit(d.kind===0?'rebote':'espuma',at,d.owner,d.level);
      for(const m of s.mobs){
        if(m.hp<=0||dist2(at,m)>(r+.58)**2)continue;
        if(d.kind===0){
          m.stun=.85;this.damage(m,d.level===2?86:46,d.owner,14,'muelle')
        }else{
          m.slow=d.level===2?5:3.4;this.damage(m,d.level===2?18:8,d.owner,0,'espuma')
        }
      }
    }
  }
  private advance(m:Mob){
    const s=this.s;
    if(m.hp<=0)return;
    for(const k of ['flash','slow','stun','last'] as const)m[k]=Math.max(0,m[k]-dt);
    const pos=onRoad(m.lane,1),radial=pos.x*m.x+pos.z*m.z;
    let goal=onRoad(m.lane,1.86,m.side*.6);
    let lure=-1;
    for(const h of s.horns)if(dist2(h,m)<8.6**2&&h.x*pos.x+h.z*pos.z>3&&ray(m,1,h,1)===1){
      goal=h;lure=h.owner;
    }
    m.lure=lure;
    const d=distance(goal,m),radius=m.type===3?1.18:.57;
    const speed=[1.93,3.56,1.47,1.38][m.type]*(1+s.round*[.061,.098,.141][s.mode])*[.88,1,1.167][s.mode];
    const move=m.stun>0||m.type===3&&s.noise>0?0:dt*speed*(m.slow>0?.27:1);
    let dx=0,dz=0;
    if(d>radius){
      m.yaw=bearing(m,goal);
      dx=move*(goal.x-m.x)/d;dz=move*(goal.z-m.z)/d;
      if(m.type===1&&lure<0){
        const glide=Math.sin(s.era*2.35+m.id)*clamp((radial-5)*.167,0,1)*.43;
        m.yaw+=glide*.63;
        dx-=move*pos.z*glide;dz+=move*pos.x*glide;
      }
    }
    if(m.kick>.01){
      dx+=pos.x*m.kick*dt;dz+=pos.z*m.kick*dt;
      m.kick*=.922;
    }
    // Deja espacio para que cada silueta se lea en vez de apilar actores.
    for(const b of s.mobs){
      if(b.id===m.id||b.hp<=0)continue;
      const vx=m.x-b.x,vz=m.z-b.z;
      const t=vx*vx+vz*vz;
      const space=(b.type===3||m.type===3)?1.38:.79;
      if(t>0&&t<space*space){
        const f=(space-Math.sqrt(t))*dt*4.8/Math.sqrt(t);
        dx+=vx*f;dz+=vz*f;
      }
    }
    const lane=clamp(radial+dx*pos.x+dz*pos.z,2.4,36);
    const side=clamp((m.z+dz)*pos.x-(m.x+dx)*pos.z,-2.36,2.36);
    m.x=pos.x*lane-pos.z*side;m.z=pos.z*lane+pos.x*side;
    if(lure<0&&lane<2.77+radius-.54&&m.stun===0&&!(m.type===3&&s.noise>0)){
      m.strike+=dt*(m.slow>0?.54:1);
      const cooldown=[1.29,1.12,1.58,2][m.type];
      if(m.strike>=cooldown){
        m.strike=0;
        const pain=[4,3,7,12][m.type];
        s.hp=Math.max(0,s.hp-pain);s.hurt=.31;
        this.emit('radio',m,-1,pain);
      }
    }else m.strike=0;
  }
  step(intents:Intent[]){
    const s=this.s;
    if(s.phase==='victoria'||s.phase==='derrota'){
      // Solo se puede pedir la revancha. El marcador permanece congelado.
      for(const p of s.crew)if(p.online&&intents[p.id]?.orders.some(o=>o.a==='listo'))p.ready=!p.ready;
      return;
    }
    s.time+=dt;s.era+=dt;s.hurt=Math.max(0,s.hurt-dt);
    s.decay=Math.max(0,s.decay-dt);
    for(const d of s.fields){d.flash=Math.max(0,d.flash-dt);d.timer=Math.max(0,d.timer-dt)}
    for(let i=s.horns.length-1;i>=0;i--)if((s.horns[i].age-=dt)<=0)s.horns.splice(i,1);
    for(const p of s.crew)if(p.online){
      const inpt=intents[p.id]??idle(p.yaw);
      for(const k of ['jump','gun','horn','surge','ping','signalWait','returned'] as const)p[k]=Math.max(0,p[k]-dt);
      if(s.phase!=='mejora'){
        stepWalk(p,inpt,dt,this.resolve);
        p.kit=clamp(Math.trunc(inpt.tool),0,2);
        p.weapon=inpt.weapon>=0&&inpt.weapon<available(s)?Math.floor(inpt.weapon):0;
      }
      for(const a of inpt.orders)this.action(p,a,inpt);
      if(p.vinyl>=0&&dist2(p,ORIGIN)<=dropRange*dropRange)this.broadcast(p);
      if(inpt.fire&&p.gun<=0&&s.phase!=='mejora')this.fire(p,inpt.assist);
    }
    if(s.phase==='mejora'){
      s.left=Math.max(0,s.left-dt);
      if(s.left===0||s.crew.every(p=>!p.online||p.choice>=0))this.newDay();
      return;
    }
    if(s.phase==='dia'){
      const was=Math.ceil(s.left);
      s.left=Math.max(0,s.left-dt);
      if(Math.ceil(s.left)<was&&was<=11)this.emit('cuenta',ORIGIN,-1,was-1);
      if(s.left<=0||s.crew.every(p=>!p.online||p.ready))this.startNight();
      return;
    }
    this.music();this.star();
    s.gap-=dt*spawnRate(s);
    if(s.gap<=0&&s.pending>0&&s.mobs.length<B.limit[s.round])this.spawn();
    for(const m of s.mobs)this.advance(m);
    this.traps();
    if(s.round===2)this.chorus();
    for(let i=s.mobs.length-1;i>=0;i--)if(s.mobs[i].hp<=0)s.mobs.splice(i,1);
    if(s.hp<=0){this.transition('derrota');return}
    if(!s.pending&&!s.mobs.length){
      if(s.track<0){
        if(!s.overtime){
          s.overtime=lastChance;this.emit('aviso',ORIGIN,-1,0,'¡Falta el disco de la noche!');
        }else if((s.overtime-=dt)<=0){s.overtime=0;this.transition('derrota')}
        return;
      }
      s.score+=s.hp*5;s.waves++;
      if(s.round===2)this.transition('victoria');
      else this.transition('mejora',18);
    }
  }
}
