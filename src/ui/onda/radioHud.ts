import type { Hands } from '../../controls/onda';
import { barrio as B, homes, pads, ORIGIN, dist2, distance, deltaAngle, bearing, type Point } from '../../vallepino';
import type { Stage } from '../../render/onda/escena';
import { available, interactable, suggest, targetFor, receiver, pendingCall, trackFor, type Air,type Cue,type DJ } from '../../sim/emision';
import type { Channel } from '../../net/onda';
import { icon } from './iconos';
import { num } from './menu';
import { radar } from './plano';
import { boomBox, gunDrawing } from './equipo';
import { RadioWarning } from './aviso';
import { routeToBox } from './ruta';
import './plano.css';

const tools=['spring','bubble','speaker'];
const powerHint=['El disco acelera tus disparos','El disco frena a la horda','El disco hace bailar a la horda'];
const kbd=(s:string)=>'<kbd>'+s+'</kbd>';
const key=(s:string,desc:string)=>kbd(s)+' '+desc;
const iconButton=(act:string,glyph:string,label:string)=>'<button data-act="'+act+'" aria-label="'+label+'">'+icon(glyph)+'</button>';
const time=(t:number)=>Math.floor(Math.ceil(t)/60)+':'+String(Math.ceil(t)%60).padStart(2,'0');
export const threat=(s:Air)=>{
  const totals=[0,0,0,0];
  for(const m of s.mobs)totals[m.lane]++;
  return totals;
};
function markerStyle(point:Point,y:number,me:DJ,st:Stage,yaw:number){
  const v=st.project(point,y);
  const d=deltaAngle(yaw,bearing(me,point));
  if(!v.visible||v.y<innerHeight*.16||v.y>innerHeight*.765||v.x<innerWidth*.08||v.x>innerWidth*.92||
    v.x>innerWidth*.79&&v.y<innerHeight*.294||v.x<innerWidth*.23&&v.y<innerHeight*.248)
    return {x:d>0?innerWidth*.917:innerWidth*.083,y:innerHeight*.399,arrow:d>0?'right':'left'};
  return {x:v.x,y:v.y,arrow:''};
}
type Brief={text:string;until:number;style:string};
export class RadioHud{
  private root:HTMLElement;
  private bar:Record<string,HTMLElement>={};
  private last=new Map<string,string>();
  private notice?:Brief;
  private took=0;private fired=0;private hit=0;private told=0;private changed=0;
  private moving=false;private built=false;private lastGun=-1;
  private warning=new RadioWarning();
  private mapTimer=0;private lastKit=-1;
  expanded=false;stats=false;
  constructor(host:HTMLElement,private pad:HTMLElement,private hands:Hands,private stage:Stage){
    this.root=host;
    host.innerHTML='<div class="health" id="radioStatus">'+
      '<div class="radioIcon">'+boomBox+'</div><div class="vital"><div class="lifeTitle"><span>Radio</span> <b id="hp"></b></div><div class="line"><i id="life"></i></div></div></div>'+
      '<div class="score">'+icon('cell')+'<b id="cells"></b><i></i>'+icon('star')+'<b id="score"></b></div>'+
      '<div class="clock" id="clock"></div><div id="phaseHint"></div>'+
      '<div id="record"></div><div id="king"></div>'+
      '<aside id="map"><canvas id="radar" width="270" height="270" aria-label="Plano de Vallepino"></canvas><div id="legend"></div><div id="mapId"></div></aside>'+
      '<section id="markers">'+Array.from({length:11},(_,i)=>'<div id="mark'+i+'" class="tag"></div>').join('')+'</section>'+
      '<div id="cross"><div></div></div><div id="pop" role="status"></div><div id="prompt"></div><div id="tip"></div><div id="kit"></div>'+
      '<div id="abilities"><div class="weapon" id="weapon"></div><div id="skills"></div></div><div id="team"></div><div id="chain"></div><div id="numbers"></div><div id="metrics"></div>';
    for(const n of host.querySelectorAll<HTMLElement>('[id]'))this.bar[n.id]=n;
    pad.innerHTML='<button data-act="stick" class="stick" aria-label="Movimiento"><i></i></button>'+
      iconButton('pause','pause','Pausa')+iconButton('mapa','map','Mapa')+iconButton('fire','target','Disparar')+
      iconButton('usar','check','Usar')+iconButton('salto','jump','Saltar')+iconButton('bocina','horn','Bocina')+
      iconButton('onda','electric','Onda')+iconButton('volver','retry','Volver')+iconButton('listo','moon','Empezar noche')+
      iconButton('kit','spring','Cambiar defensa')+iconButton('weapon','disc','Arma');
    this.hands.bindPad(this.pad);
    this.visible(false);
  }
  private set(id:string,t:string){
    if(this.last.get(id)===t)return;
    this.last.set(id,t);this.bar[id].innerHTML=t;
  }
  visible(on:boolean){
    this.root.hidden=!on;this.pad.hidden=!on||!this.hands.touch;
  }
  reset(){
    this.warning.reset();this.mapTimer=0;
    this.notice=undefined;this.took=this.fired=this.hit=this.changed=this.told=0;
    this.moving=this.built=this.expanded=false;this.lastGun=-1;
    this.bar.numbers.replaceChildren();this.last.clear();this.lastKit=-1;
  }
  say(text:string,duration=2,style='good'){
    this.notice={text,until:performance.now()+duration*1000,style};
  }
  effect(e:Cue,s:Air,id:number){
    const own=e.id===id,n=performance.now();
    const me=s.crew[id];
    if(!me)return;
    if(e.kind==='fase'){
      this.told=0;
      if(e.txt==='noche')this.say('¡Defiende la radio!',2,'hot');
      else if(e.txt==='dia')this.say('Nuevo disco · Busca en otra casa',2.24);
      return;
    }
    if(['disco','rayo','bajo'].includes(e.kind)&&own){this.fired=n;if(e.amount)this.hit=n}
    if(e.kind==='obra'&&own)this.built=true;
    if(e.kind==='cofre'&&own)this.took=n;
    if(e.kind==='aviso'&&(own||e.id<0))this.say(e.txt,1.65,'hot');
    if(e.kind==='nueva')this.say(e.txt+' · '+(this.hands.touch?'Toca el disco':this.hands.pad?'Pulsa RB':'Pulsa '+(e.amount+1)),2.35);
    if(e.kind==='cofre')this.say((own?'':B.aliases[e.id]+' · ')+e.txt,1.6);
    if(e.txt&&own&&['vender','ok','cura','pulso','obra'].includes(e.kind))this.say(e.txt,1.42);
    if(e.kind==='marca'){
      if(e.receiver==null){
        if(own)this.say(s.crew.some(p=>p.online&&p.id!==id)?'¡Ayuda aquí!':'Punto marcado',1.21);
      }else if(e.receiver===id)this.say('¡'+B.aliases[e.id]+' te cubre!',1.96);
      else if(own)this.say('¡Cubres a '+B.aliases[e.receiver]+'!',1.73);
    }
    if(e.kind==='entrada'&&e.txt===B.foes[3])this.say('¡El rey viene del '+B.lanes[e.amount].toLowerCase()+'!',2.3,'hot');
    if(e.kind==='entrada'&&s.round===0&&e.amount!==0&&s.lanes.length===2)this.say('¡Llegan por el '+B.lanes[e.amount].toLowerCase()+'!',2.12,'hot');
    if(e.kind==='temazo'){
      const pass=e.receiver==null?'':B.aliases[e.id]+' → '+B.aliases[e.receiver];
      this.say(pass?'¡Pase! '+pass+' +600':e.txt+' · '+B.powers[e.amount],2.56);
    }
    if(e.kind==='corte')this.say('¡Solo interrumpido!  +350',1.97);
    if(e.kind==='estrella')this.say('¡Pisa la estrella de la calle '+B.lanes[e.amount%4]+'!',2.42,'hot');
    if(e.kind==='bis')this.say((e.txt?'¡Dúo de oro! ':'¡Subidón! ')+'+'+e.amount+' puntos',2.43,'hot');
    if(e.kind==='radio'&&this.told<n){
      this.say(s.hp<38&&s.spare>=2?'¡Repara la radio!':'¡Golpean la radio!',1.45,'hot');this.told=n+4100;
    }
    const assisting=e.kind==='duo'&&e.receiver===id;
    if((assisting||own&&(e.kind==='pop'||e.kind==='duo'||e.kind==='golpe'))&&this.bar.numbers.childElementCount<9){
      const xy=this.stage.project(e,1.83);
      if(!xy.visible)return;
      const text=document.createElement('span');text.textContent=assisting?'¡Apoyo!':e.kind==='duo'?e.txt:(e.kind==='pop'?'+':'')+e.amount;
      text.className=e.kind;text.style.left=xy.x+'px';text.style.top=xy.y+(e.kind==='duo'?-30:0)+'px';
      this.bar.numbers.append(text);setTimeout(()=>text.remove(),604)
    }
  }
  update(c:Channel,assist:boolean,calm=false){
    const s=c.state,id=c.slot,p=s.crew[id],t=performance.now(),touch=this.hands.touch;
    const day=s.phase==='dia',stage=this.stage,yaw=this.hands.look.yaw;
    const j=interactable(s,p),near=suggest(s,p),kit=this.hands.tool,gun=p.weapon;
    const fighting=!day&&s.mobs.length>0;
    const rescue=s.track===-1,carrying=p.vinyl>=0,carrier=s.crew.find(q=>q.online&&q.vinyl>=0);
    const king=s.mobs.find(m=>m.type===3),ready=s.crew.filter(q=>q.online&&q.ready).length;
    if(p.run>.25)this.moving=true;
    this.pad.classList.toggle('day',day);
    this.pad.classList.toggle('reading',this.expanded);
    this.root.classList.toggle('touch',touch);
    const hidePad=this.root.hidden||!touch;
    if(this.pad.hidden!==hidePad)this.pad.hidden=hidePad;
    this.bar.map.classList.toggle('expanded',this.expanded);
    const canvas=this.bar.radar as HTMLCanvasElement;
    const size=this.expanded?660:270;
    if(t>this.mapTimer||canvas.width!==size){
      this.mapTimer=t+(this.expanded?45:89);
      if(canvas.width!==size)canvas.height=canvas.width=size;
      radar(canvas.getContext('2d')!,s,p,yaw,this.expanded);
    }
    this.set('hp',s.hp+'%');
    const life=this.bar.life;
    life.style.transform='scaleX('+s.hp*.01+')';
    const alert=this.warning.update(s.hp,s.hurt,calm,t);
    this.bar.radioStatus.classList.toggle('low',alert.low);
    this.set('cells',String(s.spare));this.set('score',num(s.score));
    this.set('clock',icon(day?'sun':'moon')+'<span>'+(day?'Día ':'Noche ')+(s.round+1)+'<em> / 3</em></span><i></i><b>'+
      (day?time(s.left):s.overtime?time(s.overtime):icon('target')+' '+(s.pending+s.mobs.length))+'</b>');
    this.bar.clock.className='clock '+(day?(s.left<11?'urgent':''):s.overtime?'night urgent':'night');
    const track=carrying?p.vinyl:s.track;
    const station=track<0?'Discos':B.tracks[track];
    this.set('record',icon('disc')+'<span>'+station+'</span><b>'+(track<0?s.playlist.length+'/3':carrying?(touch?'↺':this.hands.pad?'X':'R'):day?'✓':s.playing>0?'¡Ya!':Math.ceil(s.beat)+'s')+'</b>');
    this.bar.record.className=s.playing>0?'live':'';
    this.bar.record.style.setProperty('--wax',track<0?'#ffe5ac':B.wax[track]);
    this.set('king',king?'<div><span>'+B.foes[3]+'</span><b>'+Math.ceil(king.hp/king.max*100)+'%</b></div><i><em style="width:'+Math.ceil(king.hp/king.max*100)+'%"></em></i>'+
      (s.noise>0?'<div class="jam">Corta el solo · '+Math.ceil(s.noise)+' s</div><i class="jam"><em style="width:'+Math.floor(s.counter/s.quota*100)+'%"></em></i>':''):'');
    this.set('mapId',touch?'':key('Tab','Mapa'));
    if(this.expanded){
      const tracks=rescue?B.tracks.map((n,k)=>s.playlist.includes(k)?'':'<span style="color:'+B.wax[k]+'">'+(k+1)+' · '+n+' · '+B.powers[k]+'</span>').join(''):'';
      this.set('legend',tracks+'<span><b>Ataques</b><b>Horda</b><b>Radio</b><b>Defensa</b><b>Estrella</b><b>Tu señal</b></span>');
    }
    if(this.lastKit!==kit||this.lastGun!==gun){
      if(this.lastKit>=0&&this.lastKit!==kit)this.changed=t+2350;
      if(this.lastGun>=0&&gun!==this.lastGun)this.say(B.weapons[gun]+' · '+B.tips[gun],1.53);
      this.lastKit=kit;this.lastGun=gun;
    }
    const turn=(k:string,mobile:string,pad:string)=>touch?mobile:this.hands.pad?pad:k;
    const use=turn('E','✓','A'),back=turn('R','↺','X'),go=turn('Intro','☾','↑');
    const choose=turn('T','↟','LB');
    let prompt='',tip='',hint='';
    if(j.type==='caja'){
      const song=trackFor(s,j.i);
      prompt=key(use,song>=0&&!carrying?'Abrir · '+B.tracks[song]:'Abrir caja')+' <b>+'+s.boxes[j.i]+icon('cell')+'</b>';
    }
    if(j.type==='plataforma'&&(!fighting||t<this.changed)){
      const d=s.fields[j.i];
      if(d.level===2)prompt=B.traps[d.kind]+' · Nivel máximo';
      else if(j.can)prompt=key(use,(d.level?'Mejorar ':'Montar ')+B.traps[d.level?d.kind:kit].toLowerCase())+' <b>'+j.price+icon('cell')+'</b>';
      else if(d.level)prompt='Mejora · Necesitas '+j.price+' '+icon('cell');
      else prompt=B.traps[kit]+' · '+(j.price-s.spare===1?'Falta 1 pila':'Faltan '+(j.price-s.spare)+' pilas');
      if(d.level&&day&&(!s.crew[d.owner]?.online||d.owner===id)&&!touch)tip=key('X','Recoger trampa');
    }
    if(j.type==='radio'&&s.hp<100)prompt=j.can?key(use,'Reparar radio')+' <b>2'+icon('cell')+'</b>':'Busca pilas para reparar';
    const out=distance(p,ORIGIN)>8.1;
    const modal=this.expanded;
    const canKit=j.type==='plataforma'&&!s.fields[j.i].level&&!fighting||this.changed>t;
    if(day){
      if(p.ready)hint='Esperando al equipo · '+ready+'/'+c.size+' · '+key(go,'Cancelar');
      else if(s.left<11&&out)hint=key(back,'¡Vuelve a la radio!');
      else if(!this.moving&&s.time<15&&rescue)hint=touch?'Desliza para mirar · Usa el joystick':key(this.hands.pad?'Palanca':'WASD','Muévete hasta una casa');
      else if(rescue&&j.type!=='caja')hint=carrier?B.aliases[carrier.id]+' lleva el disco':near>=0?'Busca un disco en '+homes[near].name:'Busca un disco';
      else if(j.type==='caja')hint=rescue&&trackFor(s,j.i)>=0?powerHint[trackFor(s,j.i)]:'Pilas para todo el equipo';
      else if(s.round===0&&!this.built&&p.loot&&out&&t-this.took>950)hint=key(back,'Volver a la plaza');
      else if(!this.built&&s.spare>=2&&s.round===0&&!p.ready)hint='Monta una trampa en un círculo +';
      else if(!rescue&&s.left>15&&near>=0&&!out&&s.round===0&&this.built){
        hint='Otra caja para más pilas · '+key(go,'Noche')+(c.network?' '+ready+'/'+c.size:'');
      }else hint=key(go,'Empezar la noche')+(c.network?' · '+ready+'/'+c.size:'');
      if(!tip&&carrier&&receiver(s,carrier)?.id===id&&!p.ready)tip='Quédate en la plaza para recibir el pase';
      else if(!tip&&out&&p.returned<=0&&(p.loot||s.left<16))tip=key(back,'Volver a la radio');
      else if(!tip&&!touch&&!this.hands.locked&&!this.hands.pad&&s.era<8)tip=this.hands.dragOnly?'Arrastra o usa las flechas para mirar':'Clic o arrastra para mirar';
      else if(!tip&&!touch&&!this.hands.pad&&s.time<7&&!this.moving)tip=key('Ratón','Gira la cámara');
      else if(!tip&&!touch&&s.round===0&&s.era<7&&this.moving&&!out&&!this.hands.pad)tip=key('Mayús','Correr');
      else if(!tip&&!touch&&!this.hands.pad&&rescue&&s.era>8&&!p.ready&&!carrier&&!prompt)tip=key('Tab','Ver discos en el mapa');
      else if(!tip&&!touch&&!rescue&&!out&&!p.ready&&s.era>8&&!hint.includes(kbd(go)))tip=key(go,'Empezar la noche');
      if(!rescue&&!out&&!tip&&!p.ready)tip='Atacan por '+s.lanes.map(i=>B.lanes[i]).join(' · ');
    }else{
      const threatened=threat(s);
      const retreat=alert.low||s.mobs.some(m=>dist2(m,ORIGIN)<11**2)||!c.network||c.size<=2&&s.round===2;
      if(out&&p.returned<=.01&&retreat)hint=key(back,'Volver a la radio');
      else if(s.round===0&&s.era<8&&!this.fired)hint=touch?'Mantén pulsada la mira':key(this.hands.pad?'RT':'Clic','Mantén para disparar');
      else{
        const danger=threatened.every(Boolean)?'Cuatro calles':threatened.map((v,i)=>v?B.lanes[i]:'').filter(Boolean).join(' · ');
        hint=danger?'Ataque · '+danger:'Vigila la radio';
      }
      if(gun>0&&s.mobs.length&&!s.mobs.some(m=>dist2(p,m)<B.ranges[gun]**2)){
        if(!retreat&&c.network&&distance(p,ORIGIN)<(gun===1?21:13)){
          tip=gun===1?'Avanza más allá del segundo círculo':'Avanza hasta el segundo círculo';
        }else tip=key(turn('1','Disco','RB'),'Lanzadiscos para tiro lejano');
      }
      else if(!tip&&s.round===0&&s.era>5&&s.era<16&&p.horn<=0)tip=key(turn('Clic derecho','Altavoz','LT'),
        s.fields.some(f=>f.level>0)?'Atráelos a la trampa':'Lanza una bocina');
    }
    if(carrying){
      const ally=receiver(s,p);
      hint=key(back,ally?'Pásaselo a '+B.aliases[ally.id]:'Lleva el disco a la radio');
      tip=out?powerHint[p.vinyl]:'';
    }else if(s.overtime)hint=carrier?B.aliases[carrier.id]+' lleva el disco':'¡Busca el disco antes del apagón!';
    else if(king&&s.noise>0)hint=p.power>=100?key(turn('Q','⚡','Y'),'Interrumpe al rey'):'¡Dispara al rey!';
    if(alert.low&&!out&&s.spare>=2&&!king&&!carrying&&j.type!=='radio'&&!s.overtime)hint='Acércate a la radio para reparar';
    const request=c.network?pendingCall(s,p):undefined;
    if(request&&!touch&&!king&&!carrying&&!prompt&&!canKit&&!s.overtime)
      tip=key(this.hands.pad?'↓':'V','Cubrir a '+B.aliases[request.id]);
    else if(c.network&&!tip&&!touch&&s.round===0&&s.era>10&&s.era<15&&!p.ready&&!p.ping&&!prompt&&!carrying)
      tip=key(this.hands.pad?'↓':'V','Pedir ayuda');
    if(touch&&s.era>10&&!prompt)tip='';
    if(!day&&s.mobs.some(m=>dist2(m,p)<60))prompt=j.type==='radio'?prompt:'';
    this.set('prompt',modal?'':prompt);this.set('phaseHint',modal?'':hint);
    this.set('tip',modal||tip===hint||canKit||hint.includes('Volver')?'':tip);
    this.set('kit',canKit&&!modal?'<strong>'+kbd(choose)+'</strong>'+B.traps.map((name,i)=>'<span class="'+(i===kit?'chosen':'')+'">'+icon(tools[i])+' '+name+' <b>'+B.prices[i]+'</b></span>').join(''):'');
    this.set('team',c.network?icon('group')+c.size+' · '+c.code:'');
    this.set('chain',s.chain>=3&&s.decay>0&&!modal?'×'+s.chain+' <small>Racha</small>':'');
    const show=this.notice&&this.notice.until>t;
    this.bar.pop.className=this.notice?.style??'';
    const pop=show&&!modal?this.notice!.text:'';
    if(this.bar.pop.textContent!==pop)this.bar.pop.textContent=pop;
    const charge=Math.floor(p.power);
    const charged=charge>=100&&!day;
    this.pad.classList.toggle('chargedPad',charged);
    const number=available(s);
    const slots=this.hands.pad?(number>1?'RB · Cambiar arma':'Discos infinitos'):
      Array.from({length:3},(_,i)=>'<em class="'+(gun===i?'active':i>=number?'locked':'')+'">'+
        (i>=number?icon('lock'):i+1)+'</em>').join('');
    const range=this.hands.pad?'':'<small>'+Math.floor(B.ranges[gun])+' m</small>';
    this.set('weapon',gunDrawing[gun]+'<div><b>'+B.weapons[gun]+'</b><span>'+slots+range+'</span></div>');
    this.set('skills',day&&s.round===0?'':'<div class="power">'+icon('horn')+
      (p.horn>.01?Math.ceil(p.horn)+'s':kbd(turn('G','♪','LT')))+'</div><div class="power '+(charged?'charged':'')+'">'+
      (charged?icon('electric')+kbd(turn('Q','⚡','Y')):icon('electric')+charge+'%')+'</div>');
    this.bar.cross.className='gun'+gun+' '+(targetFor(s,{...p,yaw,pitch:this.hands.look.pitch},assist)?'focused ':'')+(this.hit>0&&t-this.hit<231?'hit':'');
    this.bar.cross.hidden=modal;
    this.bar.metrics.hidden=!this.stats;
    if(this.stats)this.set('metrics',stage.fps+' FPS · '+stage.width+' × '+stage.height+'<br>'+stage.calls+' dibujos · '+num(stage.triangles)+' triángulos<br>'+
      (c.network?(c.host?'Anfitrión':'Invitado')+' · '+c.size+' en sala':'Individual')+' · '+s.time.toFixed(1)+' s');
    let marks=0;
    const occupied:{x:number;y:number}[]=[];
    const tag=(pt:Point,y:number,ico:string,label:string,cl:string,color='')=>{
      if(modal||marks>=11)return;
      const marker=markerStyle(pt,y,p,stage,yaw),arrow=marker.arrow;
      const inset=Math.min(innerWidth*.29,Math.max(58,label.length*3.86+31));
      const x=Math.max(inset,Math.min(innerWidth-inset,marker.x));
      let top=marker.y;
      if(arrow&&cl==='buddy')return;
      if((show||prompt)&&Math.abs(x-innerWidth/2)<innerWidth*.21&&top>innerHeight*.566)top=innerHeight*.554;
      const row=Math.min(46,Math.max(31,innerHeight*.057));
      for(let tries=0;tries<4&&occupied.some(q=>Math.abs(x-q.x)<inset*1.93&&Math.abs(top-q.y)<row);tries++){
        if(cl==='buddy'&&tries>0)return;
        top+=arrow?row:-row;
      }
      if(top<innerHeight*.145||top>innerHeight*.81)return;
      occupied.push({x,y:top});
      const key='mark'+marks++,el=this.bar[key];el.hidden=false;
      el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(top)+'px,0) translate(-50%,-50%)';
      el.className='tag '+cl+' '+arrow;el.style.setProperty('--pin',color||'');
      this.set(key,(arrow==='left'?icon('arrow'):'')+icon(ico)+'<span>'+label+'</span>'+(arrow==='right'?icon('arrow'):''));
    };
    if(!day&&s.starPad>=0){
      const at=pads[s.starPad];
      const gap=Math.ceil(distance(p,at));
      tag(at,3.8,'star',(innerWidth>700?'Písala · ':'')+gap+' m · '+Math.ceil(s.starLeft)+' s','bonus');
    }
    if((day||rescue&&!carrier)&&near>=0&&j.type!=='caja'&&!carrying&&(rescue||s.left>9)){
      const song=trackFor(s,near);
      if(!p.ready&&(rescue||out||this.built)){
        const {at,y,enter,meters}=routeToBox(p,near);
        const label=enter?'Entrada':(song>=0?B.tracks[song]:'+'+s.boxes[near]+' pilas')+' · '+meters+' m';
        if(song>=0)tag(at,y,'disc',label,'wax',B.wax[song]);
        else tag(at,y,'chest',label,'cache');
      }
    }
    if((carrying||out||!day)&&distance(p,ORIGIN)>6&&(carrying||!day||p.loot>0||s.left<16))tag(ORIGIN,3.8,'antenna','Radio · '+Math.ceil(distance(p,ORIGIN))+' m','station');
    if(day&&!out&&!this.built&&!rescue&&j.type!=='plataforma'&&!show){
      const next=pads.slice(0,4).find((q,i)=>s.lanes.includes(q.lane)&&!s.fields[i].level);
      if(next)tag(next,.88,'plus','Trampa','station');
    }
    if(!day){
      const nearest=s.mobs.reduce<{m:Point;d:number}|undefined>((a,m)=>{
        const d=dist2(m,ORIGIN);return !a||d<a.d?{m,d}:a;
      },undefined);
      if(king&&s.noise>0)tag(king,4.81,'target','Rey','threat');
      else if(nearest&&!stage.project(nearest.m,1.3).visible)tag(nearest.m,1.7,'target','Horda','threat');
    }
    for(const q of s.crew)if(q.online){
      const color=B.palette[q.id];
      if(q.ping>0){
        const answered=q.coveredBy>=0;
        const text=answered?B.aliases[q.coveredBy]+' cubre':q.id===id?'Aquí':B.aliases[q.id]+' pide ayuda';
        tag({x:q.pingX,z:q.pingZ},1.95,answered?'check':'marker',text,'ping',color);
      }else if(q.id!==id&&distance(p,q)<20)tag(q,2.38,'radio',B.aliases[q.id],'buddy',color);
    }
    while(marks<11)this.bar['mark'+marks++].hidden=true;
    return alert.hit;
  }
}
