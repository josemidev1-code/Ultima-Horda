import './ui/onda/portada.css';
import './ui/onda/pantallas.css';
import './ui/onda/radio.css';
import './ui/onda/estudio.css';
import { available, dt, idle, type Order, type Intent } from './sim/emision';
import { Channel, connectRoom, newRoomCode, normalizeCode } from './net/onda';
import { Hands, type Button } from './controls/onda';
import { Stage } from './render/onda/escena';
import { OndaAudio } from './ondaAudio';
import { RadioHud } from './ui/onda/radioHud';
import { mainCover, manual, settings, save, panel, pause, confirmQuit, lobby, rooms, upgrade, scores, outcome, preferences, settingValue, record, tile } from './ui/onda/menu';
import { icon } from './ui/onda/iconos';
import { sticker } from './ui/onda/laminas';
import { studio, gain, progress, equip, type Album, type Prize } from './ui/onda/estudio';
import { Trial, choice as qualityFor } from './render/onda/prueba';
import { trying, live, report, asText } from './ui/onda/prueba';

const el=(id:string)=>document.getElementById(id)!;
const canvas=el('scene') as HTMLCanvasElement;
const under=el('hud'), overlay=el('panel'), cover=el('loading'), fringe=el('fringe');
type Screen='menu'|'juego'|'rooms'|'lobby'|'settings'|'help'|'resume'|'confirm'|'records'|'perk'|'end'|'wait'|'error'|'studio'|'bench'|'report';
let trial:Trial|undefined;
const cfg=settings(),audio=new OndaAudio(cfg);
const profile=progress(),album:Album={index:profile.skin,angle:-.382,foes:false,weapon:0};
let prize:Prize|undefined;
let channel:Channel|undefined;
let view:Screen='menu',stage:Stage,hud:RadioHud,hands:Hands;
let gameTime=0,lastPaint=0,lastLobby='',activeSeed=0,choice=-2,best=false,upgraded=false;
let suspended=false,manualPause=false,problem='',waiting=0;
let lastResult='';
let engine:Awaited<ReturnType<typeof import('./fisica/vallepino').physics>>|undefined;
let queued:Order[]=[];
async function getEngine(){
  if(!engine)engine=await (await import('./fisica/vallepino')).physics();
  return engine;
}
function soundtrack(){
  const s=channel;
  audio.sync(s&&s.ready&&!s.lobby?s.state.phase:'menu',manualPause||suspended,document.hidden,s?.state.track??-1);
}
function prefers(){
  document.body.classList.toggle('calm',cfg.calm);
  soundtrack();
}
function draw(next:Screen){
  view=next;
  stage.exhibit=next==='studio'?album:undefined;
  stage.costume=profile.skin;
  manualPause=next!=='juego'&&next!=='perk'&&next!=='end'&&!!channel&&!channel.lobby;
  const c=channel;
  hands.enable(next==='juego');hud.visible(next==='juego');
  if(next!=='juego')hud.expanded=false;
  switch(next){
    case 'menu':overlay.innerHTML=mainCover(cfg);break;
    case 'juego':overlay.replaceChildren();break;
    case 'rooms':overlay.innerHTML=rooms();break;
    case 'help':overlay.innerHTML=manual(!!c);break;
    case 'settings':overlay.innerHTML=preferences(cfg,!!c);break;
    case 'bench':trial=new Trial(stage,cfg.calm);overlay.innerHTML=trying();break;
    case 'report':overlay.innerHTML=report(trial!);break;
    case 'resume':overlay.innerHTML=pause(c!);break;
    case 'confirm':overlay.innerHTML=confirmQuit(!!c?.network);break;
    case 'lobby':overlay.innerHTML=lobby(c!);break;
    case 'end':overlay.innerHTML=outcome(c!,best,profile,prize);break;
    case 'studio':overlay.innerHTML=studio(album,profile);break;
    case 'perk':overlay.innerHTML=upgrade(c!.state,c!.slot);break;
    case 'records':overlay.innerHTML=scores();break;
    case 'wait':overlay.innerHTML=panel('<h2 class="centered">Sintonizando…</h2><div class="loader"></div>');break;
    case 'error':overlay.innerHTML=panel('<div class="top">'+tile('quit','back','Menú')+'<h2>No hay señal</h2></div><p id="issue"></p><button class="wide mint" data-do="rooms">Volver a salas</button>');
      el('issue').textContent=problem;break;
  }
  soundtrack();
}
function disposeChannel(){
  waiting++;channel?.close();channel=undefined;
  lastLobby='';activeSeed=0;best=false;upgraded=false;choice=-2;queued=[];
  hud.reset();hands.reset();stage.clear();fringe.classList.remove('hit');
}
function fail(note:string){
  disposeChannel();problem=note;draw('error');
}
async function begin(type:'solo'|'host'|'join'|'duo',code=''){
  if(view==='wait')return;
  disposeChannel();
  const ticket=waiting;draw('wait');
  try{
    const engine=await getEngine();
    if(ticket!==waiting)return;
    const c=channel=new Channel(engine.move,cfg.mode,type==='solo'?'':code||newRoomCode(),undefined,type==='host'?8:2,profile.skin);
    if(type!=='solo'){
      await c.open(connectRoom(c.code),type!=='join');
      if(c!==channel){c.close();return}
    }
    gameTime=performance.now();lastPaint=0;transition(c);
    // El clic en Jugar ya habilita la cámara. Si el aula virtual lo impide,
    // arrastrar y las flechas siguen funcionando.
    if(type==='solo'&&document.hasFocus()&&navigator.userActivation?.isActive)hands.lock();
  }catch(e){
    if(waiting!==ticket)return;
    console.error(e);fail('No se pudo iniciar la partida. Revisa la conexión y vuelve a entrar.');
  }
}
function transition(c:Channel){
  if(c.lost){fail(c.lost);return}
  if(c.lobby||!c.ready){
    const next=[c.ready,c.host,c.slot,...c.state.crew.map(p=>p.online)].join(':');
    if(next!==lastLobby||view!=='lobby'){lastLobby=next;draw('lobby')}
    return;
  }
  const s=c.state;
  if(activeSeed!==s.seed||view==='lobby'||view==='wait'){
    activeSeed=s.seed;hud.reset();stage.clear();hands.reset(s.crew[c.slot].yaw);
    upgraded=false;best=false;choice=-2;queued=[];draw('juego');
    if(s.time<3)hud.say('Recupera 3 discos y defiende la radio',2.84);
  }
  if(s.phase==='victoria'||s.phase==='derrota'){
    const roster=[c.host,...s.crew.map(p=>p.online?(p.ready?2:1):0)].join('.');
    if(view!=='end'){best=record(s);prize=gain(profile,s);lastResult=''}
    if(lastResult!==roster){lastResult=roster;draw('end')}
  }else if(s.phase==='mejora'){
    const selected=s.crew[c.slot].choice;
    if(view!=='perk'||choice!==selected){
      choice=selected;upgraded=true;draw('perk');
    }
    el('choiceClock').textContent=Math.ceil(s.left)+' s';
  }else if(upgraded){
    upgraded=false;draw('juego');
    if(document.hasFocus()&&navigator.userActivation?.isActive)hands.lock();
  }
  if(c.notice){hud.say(c.notice,2.8);c.notice=''}
}
function back(){
  if(view==='bench'||view==='report'){trial=undefined;stage.clear();draw('settings');return}
  if(view==='confirm'||view==='help'||view==='settings'){draw(channel?'resume':'menu');return}
  if(view==='rooms'||view==='records'||view==='error'||view==='studio'){draw('menu');return}
  if(view==='lobby'){disposeChannel();draw('rooms');return}
  if(view==='resume')resume();
}
function resume(){
  if(!channel)return;
  draw('juego');hands.lock();
}
function mute(){
  cfg.sound=!cfg.sound;save(cfg);if(cfg.sound)audio.unlock();soundtrack();
  if(view==='menu')draw('menu');else hud.say(cfg.sound?'Sonido activado':'Silencio',.99);
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{hud.say('Pantalla completa no disponible')}
}
function take(value:number){
  if(view!=='perk'||!channel||choice>=0||queued.length)return;
  queued.push({a:'elegir',v:value});
}
function hotkey(b:Button){
  if(b==='reanudar'&&view==='resume'){resume();return}
  if(view==='perk'&&b.startsWith('opcion')){take(Number(b.slice(-1))-1);return}
  if(b==='pause'){if(view==='juego')draw('resume');else back();return}
  if(view!=='juego')return;
  if(b==='audio')mute();
  if(b==='ayuda')draw('help');
  if(b==='mapa')hud.expanded=!hud.expanded;
  if(b==='diagnostico')hud.stats=!hud.stats;
  if(b==='hombro')hands.look.shoulder*=-1;
  if(b==='pantalla')void fullscreen();
}
function setupMenu(){
  const unlock=()=>audio.unlock();
  let drag:{x:number;angle:number;id:number}|undefined;
  overlay.addEventListener('pointerdown',e=>{
    if(view!=='studio'||!(e.target as HTMLElement).closest('.turntable'))return;
    drag={x:e.clientX,angle:album.angle,id:e.pointerId};
    overlay.setPointerCapture(e.pointerId);
  });
  overlay.addEventListener('pointermove',e=>{
    if(view==='studio'&&drag?.id===e.pointerId)album.angle=drag.angle+(e.clientX-drag.x)*.012;
  });
  overlay.addEventListener('lostpointercapture',()=>drag=undefined);
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!e.repeat&&!e.isComposing&&
      (e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)){
      if(!(e.target instanceof HTMLTextAreaElement)){e.preventDefault();back()}
      return;
    }
    if(view==='studio'&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();album.angle+=e.code==='ArrowRight'?.246:-.246;
    }
  });
  document.addEventListener('pointerdown',unlock,{capture:true});
  document.addEventListener('keydown',unlock,{capture:true});
  overlay.addEventListener('click',async e=>{
    const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-do]');
    if(!button||button.disabled)return;
    const name=button.dataset.do!;
    audio.click();
    if(view==='studio'&&name!=='back'){
      if(name==='turnLeft'||name==='turnRight'){album.angle+=name==='turnLeft'?-.787:.787;return}
      if(name==='heroes'||name==='foes'){
        album.foes=name==='foes';album.index=album.foes?0:profile.skin;album.angle=album.foes?-.49:-.382;
      }
      if(name.startsWith('look'))album.index=Number(name.slice(-1));
      if(name.startsWith('gun'))album.weapon=Number(name.slice(-1));
      if(name==='equip'&&!album.foes)equip(profile,album.index);
      draw('studio');
      (overlay.querySelector('[data-do="'+name+'"]') as HTMLButtonElement)?.focus({preventScroll:true});
      return;
    }
    switch(name){
      case 'studio':album.index=profile.skin;album.angle=-.382;album.foes=false;draw('studio');break;
      case 'audio':mute();break;
      case 'classic':location.hash='clasico';location.reload();break;
      case 'full':await fullscreen();break;
      case 'rooms':draw('rooms');break;
      case 'bench':if(!channel)draw('bench');break;
      case 'applyQuality':
        if(view==='report'&&trial){cfg.quality=qualityFor(trial.samples);save(cfg);back()}
        break;
      case 'copyBench':
        if(view==='report'&&trial){
          const value=asText(trial);
          try{await navigator.clipboard.writeText(value);button.textContent='¡Copiado!'}
          catch{
            const box=document.getElementById('copyStats') as HTMLTextAreaElement|null;
            if(box){box.hidden=false;box.value=value;box.select()}
          }
        }
        break;
      case 'settings':case 'help':case 'records':case 'confirm':draw(name);break;
      case 'solo':case 'host':case 'duo':await begin(name);break;
      case 'copy':if(channel){
        try{await navigator.clipboard.writeText(channel.code);if(view==='lobby')el('lobbyNote').textContent='¡Código copiado!'}
        catch{if(view==='lobby')el('lobbyNote').textContent='Copia las cinco letras de arriba.'}
      }break;
      case 'launch':if(channel?.host){channel.start();transition(channel);hands.lock()}break;
      case 'resume':resume();break;
      case 'retry':if(channel?.host){channel.again();transition(channel);hands.lock()}break;
      case 'want':
        if(view==='end'&&channel&&!channel.host&&!queued.length){
          queued.push({a:'listo'});button.disabled=true;
        }
        break;
      case 'quit':disposeChannel();draw('menu');break;
      case 'back':back();break;
      case 'perk0':case 'perk1':case 'perk2':take(Number(name.slice(-1)));break;
    }
  });
  overlay.addEventListener('submit',e=>{
    e.preventDefault();
    if(view!=='rooms')return;
    const code=normalizeCode((el('roomCode') as HTMLInputElement).value);
    if(!/^[A-Z2-9]{5}$/.test(code)){el('badCode').textContent='Escribe los cinco caracteres de la sala.';return}
    void begin('join',code);
  });
  overlay.addEventListener('input',e=>{
    const input=e.target as HTMLInputElement;
    if(input.id==='roomCode'){input.value=normalizeCode(input.value);return}
    const k=input.dataset.config as keyof typeof cfg;
    if(!k||!(k in cfg))return;
    const value=input.type==='checkbox'?input.checked:k==='quality'?input.value:Number(input.value);
    Object.assign(cfg,{[k]:value});
    if(input.type==='range'&&input.nextElementSibling)input.nextElementSibling.textContent=settingValue(k,Number(value));
    if(k==='sound'&&value)audio.unlock();
    prefers();save(cfg);
  });
}
function sample(c:Channel,delta:number){
  const me=c.state.crew[c.slot]??c.state.crew[0];
  const count=hands.unlocked=available(c.state);
  if(hands.weapon>=count){
    hud.say(count===1?'Abre una caja para conseguir Bajo Boom':'Abre tres cajas para conseguir Chispero',1.8);
    hands.weapon=me.weapon;
  }
  const input=view==='juego'&&!document.hidden?hands.read(delta):{...idle(me.yaw),pitch:me.pitch,tool:me.kit,weapon:me.weapon};
  if((view==='perk'||view==='end')&&queued.length){input.orders.push(...queued);queued=[]}
  return input;
}
function cues(c:Channel){
  for(const event of c.events){
    stage.effect(event,c.state,c.slot);hud.effect(event,c.state,c.slot);audio.send(event,c.state,c.slot);
    if(event.kind==='vuelve'&&event.id===c.slot){
      hands.look.yaw=c.state.crew[c.slot].yaw;hands.look.pitch=.096;
    }
  }
  c.events.length=0;
}
function tick(now:number){
  const c=channel;
  if(!c||suspended)return;
  const seconds=Math.max(0,(now-gameTime)*.001);gameTime=now;
  if(!c.network&&(manualPause||document.hidden))return;
  c.game.assist=cfg.assist;
  const input=sample(c,seconds);
  c.tick(input,seconds);transition(c);
  if(c===channel)cues(c);
}
function frame(now:number){
  requestAnimationFrame(frame);
  if(document.hidden||suspended)return;
  const elapsed=(now-lastPaint)*.001;
  const idleUI=view!=='juego'&&view!=='studio'&&view!=='bench';
  // La sala y los menús no necesitan dibujar a la frecuencia del monitor.
  // El anfitrión sigue atendiendo a quienes continúan jugando.
  if(idleUI&&elapsed<1/26){
    if(channel?.network&&now-gameTime>=1000/60-.4)tick(now);
    return;
  }
  if(idleUI&&!channel&&cfg.calm&&elapsed<.16)return;
  if(!idleUI&&elapsed<1/90-.0004)return;
  lastPaint=now;
  if(view==='bench'&&trial){
    if(trial.step(now)){stage.clear();draw('report')}
    else live(trial);
    return;
  }
  if(view==='resume')hands.pollResume();
  tick(now);
  const c=channel;
  const data=c?.ready&&!c.lobby?c.state:null;
  const wait=manualPause&&!c?.network;
  stage.paint(data,c?.slot??0,hands.look,cfg,Math.max(.001,Math.min(.248,elapsed)),wait,view==='juego');
  if(c&&view==='juego'){
    const pulse=hud.update(c,cfg.assist,cfg.calm);
    fringe.classList.toggle('hit',pulse);
  }else fringe.classList.remove('hit');
  soundtrack();
}
function events(){
  window.addEventListener('resize',()=>{
    stage.resize(cfg.quality);
    if(view==='bench')trial=new Trial(stage,cfg.calm);
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      hands.clear();
      if(view==='bench')trial?.reset();
      if(view==='juego'&&!channel?.network)draw('resume');
    }
    gameTime=lastPaint=performance.now();soundtrack();
  });
  // Las ventanas de una misma pareja siguen compartiendo estado al cambiar de pestaña.
  window.setInterval(()=>{if(document.hidden&&channel?.network&&!suspended)tick(performance.now())},60);
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    channel?.close();stage.dispose();engine?.dispose();audio.dispose();
  });
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();suspended=true;hands.enable(false);soundtrack();
    cover.hidden=false;cover.innerHTML='<section><h2>Se ha pausado la imagen</h2><p>Recuperando los gráficos…</p></section>';
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    suspended=false;cover.hidden=true;lastPaint=0;gameTime=performance.now();
    draw(view==='juego'?'resume':view);
  });
}
function diagnostics(){
  // Lectura por copia. El avance acelerado solo ejecuta las reglas normales en solitario.
  const read=()=>({screen:view,slot:channel?.slot,host:channel?.host,code:channel?.code??'',
    state:channel?structuredClone(channel.state):null,
    calls:stage.calls,triangles:stage.triangles,fps:stage.fps,w:stage.width,h:stage.height});
  const advance=(seconds:number)=>{
    const c=channel;
    if(!c||c.network||view!=='juego'||!Number.isFinite(seconds)||seconds<=0)return 0;
    const goal=Math.min(60*180,Math.floor(seconds/dt));
    const neutral:Intent={...idle(hands.look.yaw),tool:hands.tool,weapon:hands.weapon,pitch:hands.look.pitch};
    const limit=performance.now()+90;
    let n=0;
    while(n<goal&&performance.now()<limit&&['dia','noche'].includes(c.state.phase)){
      c.game.step([neutral]);n++;
    }
    c.events.push(...c.game.fx.slice(-7));c.game.fx.length=0;
    transition(c);cues(c);gameTime=performance.now();return n;
  };
  Object.assign(window,{ondaBrava:{leer:read,adelantar:advance}});
}
export async function start(){
  document.title='Onda Brava · Vallepino';
  const loading=el('loading');
  loading.innerHTML='<section>'+sticker()+'<h2>Onda Brava</h2><p>Sintonizando Vallepino…</p></section>';
  if(!canvas.getContext('webgl2',{antialias:true,alpha:false,stencil:false})){
    loading.innerHTML='<section>'+icon('radio')+'<h2>Hace falta WebGL 2</h2><p>Prueba Chrome o Firefox con la aceleración gráfica activa. Este navegador no ha podido iniciar la escena 3D.</p><button class="wide" onclick="location.reload()">Reintentar</button></section>';
    return;
  }
  stage=new Stage(canvas);
  hands=new Hands(canvas,cfg,hotkey);
  hud=new RadioHud(under,el('tap'),hands,stage);
  prefers();setupMenu();events();diagnostics();
  await Promise.all([stage.prepare(),document.fonts.load('400 50px Lilita'),document.fonts.load('800 16px Nunito')]);
  draw('menu');lastPaint=0;frame(performance.now());cover.hidden=true;
}
