import type { Vision } from '../../render/onda/escena';
import type { Controls } from '../../controls/onda';
import { barrio as B } from '../../vallepino';
import type { Air } from '../../sim/emision';
import { connection, type Channel } from '../../net/onda';
import { icon, emblem } from './iconos';
import { band, cassette, guideImage, sleeve, sticker } from './laminas';
import { bar,type Progress,type Prize } from './estudio';

export interface Settings extends Vision, Controls{mode:number;sound:boolean;music:number;effects:number}
export const defaults:Settings={sound:true,effects:.57,music:.41,quality:'auto',mode:1,calm:false,assist:true,fov:54,sensitivity:1,invert:false};
export function settings(){
  const cfg={...defaults,calm:matchMedia('(prefers-reduced-motion: reduce)').matches};
  try{
    const old=JSON.parse(localStorage.getItem('ob.config.1')??'{}');
    for(const k of Object.keys(defaults) as (keyof Settings)[]){
      if(typeof old[k]===typeof cfg[k])Object.assign(cfg,{[k]:old[k]});
    }
    if(!['auto','alta','aula','ahorro'].includes(cfg.quality))cfg.quality='auto';
    if(![0,1,2].includes(cfg.mode))cfg.mode=1;
    // Un perfil de otra versión o un ajuste corrupto no debe bloquear el ratón.
    for(const [k,min,max] of [['music',0,1],['effects',0,1],['fov',48,78],['sensitivity',.24,2.4]] as const){
      if(!Number.isFinite(cfg[k])||cfg[k]<min||cfg[k]>max)cfg[k]=defaults[k];
    }
  }catch{ /* Perfil privado. */ }
  return cfg;
}
export function save(cfg:Settings){
  try{localStorage.setItem('ob.config.1',JSON.stringify(cfg))}catch{/* Navegación sin almacenamiento. */}
}
type RecordRow={score:number;nights:number;crew:number;mode:number;win:boolean;chain:number};
export function records():RecordRow[]{
  try{
    const data=JSON.parse(localStorage.getItem('ob.marcas.1')??'[]');
    return Array.isArray(data)?data.filter(v=>v&&typeof v.win==='boolean'&&
      [v.score,v.nights,v.crew,v.mode,v.chain].every(n=>Number.isSafeInteger(n)&&n>=0)&&
      v.mode<=2&&v.nights<=3&&v.crew>=1&&v.crew<=8).slice(0,8):[];
  }catch{return []}
}
export function record(s:Air){
  const list=records(),row={score:s.score,nights:s.waves,mode:s.mode,crew:s.crew.filter(p=>p.online).length,win:s.phase==='victoria',chain:s.best};
  list.push(row);list.sort((a,b)=>b.score-a.score);
  try{localStorage.setItem('ob.marcas.1',JSON.stringify(list.slice(0,8)))}catch{return false}
  return row.score>0&&list[0]===row;
}
export const num=(v:number)=>v.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
export const tile=(key:string,name:string,label:string,look='')=>'<button class="round '+look+'" data-do="'+key+'" title="'+label+'" aria-label="'+label+'">'+icon(name)+'</button>';
export const btn=(key:string,ico:string,label:string,style='lemon',note='')=>'<button class="wide '+style+'" data-do="'+key+'">'+icon(ico)+'<span>'+label+'</span>'+(note?'<small>'+note+'</small>':'')+icon('arrow')+'</button>';
const heading=(label:string,back='back')=>'<div class="top">'+tile(back,'back','Volver')+'<h2>'+label+'</h2></div>';
function single(key:string,design:string,title:string,two=false){
  return '<button class="single '+(two?'sideB':'sideA')+'" data-do="'+key+'">'+
    '<i class="record">'+icon(design)+'</i><span>'+title+'</span>'+(two?'<small>2–8</small>':'')+icon('arrow')+'</button>';
}
export function mainCover(cfg:Settings){
  return '<div class="cover"><div class="utility">'+tile('audio',cfg.sound?'sound':'mute',cfg.sound?'Silenciar':'Activar el sonido')+tile('settings','settings','Ajustes')+tile('full','full','Pantalla completa')+'</div>'+
    '<section class="lead"><h1 aria-label="Onda Brava">'+emblem()+'</h1>'+
    '<div class="frequency"><i></i> VALLEPINO <b>✦</b> 98.6 FM <i></i></div>'+
    '<div class="choices">'+single('solo','play','Jugar solo')+single('rooms','group','Cooperativo',true)+
    '<button class="learn" data-do="help">'+icon('book')+'Cómo jugar</button></div></section>'+
    '<nav class="menuLinks"><button data-do="studio">'+icon('disc')+'El estudio</button><button data-do="records">'+icon('trophy')+'Récords</button></nav></div>';
}
export function panel(html:string,extra=''){
  return '<div class="veil"><section role="dialog" aria-modal="true" aria-labelledby="pageTitle" class="window '+extra+'">'+html.replace('<h2','<h2 id="pageTitle"')+'</section></div>';
}
const step=(n:number,i:string,h:string,descr:string)=>'<article><div class="picture">'+guideImage(i)+'</div><div><h3><b>'+n+'</b>'+h+'</h3><p>'+descr+'</p></div></article>';
export function manual(inPlay:boolean){
  return panel(heading('Cómo jugar')+
    '<p class="intro">El Rey del Ruido quiere apagar la emisora. Salva <b>tres discos</b> en <b>tres noches</b>.</p><div class="steps">'+
    step(1,'chest','A por un disco','Entra en una casa distinta cada día. Abre la caja con <b>E</b> y vuelve con <b>R</b>. Si hay alguien en la plaza, ¡le pasas el disco!')+
    step(2,'spring','Monta la trampa','Busca un círculo con <b>+</b> y pulsa <b>E</b>. Las flechas del mapa avisan de los ataques. Con <b>Intro</b> adelantas la noche.')+
    step(3,'radio','Que siga sonando','Mantén el <b>clic izquierdo</b> para disparar. Con el <b>derecho</b> atrae zombis a tus trampas. ¡Dispara al rey cuando cargue su solo!')+
    '</div><div class="simple"><b>WASD</b> Moverte <b>Ratón</b> Mirar y disparar <b>E</b> Usar</div>'+
    '<details><summary>Más controles y trucos</summary><div class="tips">'+
    '<p><b>Tab</b> Mira qué disco hay en cada casa. Ritmo turbo acelera los disparos, Bajo cero frena a la horda y Fiebre disco la hace bailar. Solo suena el primero que entreguéis. Si termina el ataque y falta el disco, quedan 45 segundos para recuperarlo.</p>'+
    '<p><b>1 · 2 · 3 o rueda</b> El Lanzadiscos llega lejos. La primera caja desbloquea Bajo Boom para empujar a grupos cercanos. La tercera abre el Chispero, que encadena rayos. También se consiguen al superar noches.</p>'+
    '<p><b>T</b> El muelle lanza a la horda, la espuma la frena y aumenta el daño, el altavoz dispara solo. Mejora con E en la misma base y recoge con X durante el día.</p>'+
    '<p><b>G o clic derecho</b> Lanza la bocina hacia una calle. <b>Q</b> Desata una onda cuando esté cargada. <b>V o clic de rueda</b> Pide ayuda donde apuntas. Si un compañero la ha pedido, contesta con la misma tecla.</p>'+
    '<p><b>En equipo</b> Dejad a alguien con el Lanzadiscos en la plaza. Con Chispero, avanzad al segundo círculo de la calle. Con Bajo Boom, unos pasos más. Si llegan por varias calles, volved con <b>R</b>.</p>'+
    '<p><b>Apoyos</b> Sumas uno al reparar la radio o ayudar a otro a expulsar a un zombi. Cuenta el último golpe de un compañero en los 1,25 segundos previos al remate o una bocina que prepara un combo.</p>'+
    '<p><b>Estrella de oro</b> Una vez por noche aparece en una calle durante 10 segundos. Písala y los zombis saldrán volando. Sumas 500 puntos o 800 si alguien cubre la plaza. Si se escapa, puedes seguir ganando.</p>'+
    '<p><b>R</b> Vuelve a la plaza. <b>E</b> junto a la radio la repara por dos pilas. <b>Espacio</b> Salto con impulso. <b>Mayús</b> Corre.</p>'+
    '<p><b>Flechas</b> Mira sin ratón. <b>F</b> Dispara. <b>C</b> Cambia de hombro. <b>Tab</b> Mapa. <b>Esc o P</b> Menú. <b>M</b> Sonido. <b>F3</b> Rendimiento.</p>'+
    '<p><b>Pantalla táctil</b> Desliza para mirar y usa el disco izquierdo para moverte. Gira el móvil para ver mejor los lados.</p>'+
    '<p><b>Mando</b> Palancas para moverte y mirar. A para usar, B para saltar, X para volver e Y para la onda. Gatillos para disparar y lanzar la bocina. Cruceta arriba para empezar la noche y abajo para pedir ayuda o responder.</p>'+
    '</div></details>'+btn(inPlay?'resume':'back','check',inPlay?'Continuar':'Entendido'),'help');
}
const netName=()=>connection()==='local'?'Prueba local · Abre otra ventana del mismo navegador.':
  connection()==='aula'?'Red del aula · Usad el mismo servidor y código de sala.':'En línea · Salas de Supabase Realtime.';
const invitation=(duo:boolean)=>'<button data-do="'+(duo?'duo':'host')+'" class="ticket">'+
  '<div>'+band(duo)+'</div><strong>'+(duo?'Crear dúo':'Crear grupo')+'</strong><span>'+(duo?'2 jugadores':'De 2 a 8 jugadores')+'</span></button>';
export function rooms(){
  return panel(heading('Cooperativo')+'<p class="intro">'+netName()+'</p>'+
    '<div class="split">'+invitation(true)+invitation(false)+'</div>'+
    '<label class="separator" for="roomCode">¿Ya tienes un código?</label>'+
    '<form id="enterRoom" class="join"><input id="roomCode" type="text" spellcheck="false" maxlength="5" autocomplete="off" placeholder="ABCDE" aria-label="Código de cinco letras o números" minlength="5" required/><button class="wide mint" type="submit">Entrar '+icon('arrow')+'</button></form>'+
    '<p id="badCode" class="error" role="alert"></p>','rooms');
}
export function lobby(c:Channel){
  if(!c.ready)return panel(heading('Buscando sala','quit')+'<div class="code">'+c.code+'</div><p>'+netName()+'</p><div class="loader"></div>');
  return panel(heading(c.state.crew.length===2?'Dúo':'Grupo','quit')+
    '<div class="invite"><p>Código de sala</p><div class="code">'+c.code+tile('copy','copy','Copiar código')+'</div></div>'+
    '<p class="muted" id="lobbyNote">'+netName()+'</p>'+
    '<div class="roster">'+c.state.crew.map((p,i)=>'<div class="member '+(!p.online?'vacant':'')+'" style="--person:'+B.palette[i]+'"><b>0'+(i+1)+'</b>'+icon(p.online?'radio':'plus')+
    '<span>'+(p.online?B.aliases[i]+(i===c.slot?' · Tú':''):'Libre')+'</span></div>').join('')+'</div>'+
    '<p class="coverTip">'+icon('disc')+' Uno busca el disco. El otro lo recibe en la plaza. <b>+600</b></p>'+
    (c.host?btn('launch','play',c.connected?'Empezar partida':'Empezar y esperar dentro','lemon',c.size+'/'+c.state.crew.length):
    '<p class="intro">'+icon('check')+' Todo listo. Esperando al anfitrión.</p>'),'lobby');
}
export function pause(c:Channel){
  return panel(heading(c.network?'Menú de sala':'Pausa','resume')+'<div class="cassette">'+cassette()+'</div>'+
    (c.network?'<p class="intro">Sala <b>'+c.code+'</b> · La partida continúa.</p>':'')+
    btn('resume','play','Continuar')+btn('help','book','Cómo jugar','mint')+btn('settings','settings','Ajustes','plum')+
    (c.network?'':btn('retry','retry','Reiniciar','plum'))+'<button class="leave" data-do="confirm">Salir al menú</button>','paused');
}
export function confirmQuit(inRoom:boolean){
  return panel(heading('Salir al menú')+'<p class="intro">'+(inRoom?'Tu equipo puede continuar sin ti.':'Se perderá esta partida.')+'</p>'+
   btn('back','play','Seguir jugando')+btn('quit','back','Salir','plum'));
}
export function scores(){
  const list=records();
  return panel(heading('Récords')+'<p class="intro">Las mejores partidas en este navegador</p>'+
    (list.length?'<div class="scoreRows">'+list.map((v,i)=>'<div><b>'+(i+1)+'</b>'+icon(v.win?'trophy':'moon')+'<span>'+B.challenge[v.mode]+' · '+v.crew+' '+(v.crew===1?'jugador':'jugadores')+'</span><strong>'+num(v.score)+'</strong></div>').join('')+'</div>':
    '<div class="firstRecord">'+sticker()+'<h3>Tu primera emisión</h3><p>Termina una partida para estrenar la lista.</p></div>')+
    btn('back','check','Entendido'),'records');
}
export const settingValue=(key:string,n:number)=>key==='fov'?n+'°':Math.round(n*100)+'%';
export function preferences(cfg:Settings,inPlay:boolean){
  const range=(key:'music'|'effects'|'sensitivity'|'fov',label:string,min:number,max:number,step:number)=>
    '<label>'+label+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+cfg[key]+'" data-config="'+key+'"><output>'+settingValue(key,cfg[key])+'</output></label>';
  const flag=(key:'calm'|'assist'|'invert'|'sound',label:string)=>'<label>'+label+'<input type="checkbox" data-config="'+key+'" '+(cfg[key]?'checked':'')+'></label>';
  return panel(heading('Ajustes')+'<div class="mix"><section class="config"><h3>'+icon('settings')+'Partida</h3>'+
    (inPlay?'':'<label>Dificultad<select data-config="mode">'+B.challenge.map((n,i)=>'<option value="'+i+'" '+(cfg.mode===i?'selected':'')+'>'+n+'</option>').join('')+'</select></label>')+
    '<label>Gráficos<select data-config="quality">'+['auto','aula','alta','ahorro'].map((q,i)=>'<option value="'+q+'" '+(cfg.quality===q?'selected':'')+'>'+['Automáticos','PC de aula','Alta calidad','Ahorro'][i]+'</option>').join('')+'</select></label>'+
    (inPlay?'':'<button data-do="bench" class="checkPC">'+icon('time')+'Probar este PC <small>Unos 12 s</small>'+icon('arrow')+'</button>')+
    flag('assist','Ayuda al apuntar')+flag('calm','Reducir movimiento')+
    '</section><section class="config"><h3>'+icon('target')+'Cámara</h3>'+range('sensitivity','Sensibilidad',.24,2.4,.04)+range('fov','Campo de visión',48,78,1)+flag('invert','Invertir eje vertical')+
    '<h3>'+icon('sound')+'Audio</h3>'+flag('sound','Sonido')+range('music','Música',0,1,.01)+range('effects','Efectos',0,1,.01)+'</section></div>'+
    '<div class="mixerFoot">'+(inPlay?'':'<button data-do="classic">'+icon('tape')+'Modo clásico</button>')+btn('back','check','Listo')+'</div>','preferences');
}
export function upgrade(s:Air,id:number){
  const locked=s.crew[id]?.choice??-1;
  return panel('<header class="resultHead">'+icon('tape')+' Noche '+(s.round+1)+' superada</header><h2 class="centered">Mejora tus armas</h2>'+
    '<p class="intro">'+(locked<0?'Elige una mejora para las noches que quedan.':'Esperando al equipo…')+' <b id="choiceClock">'+Math.ceil(s.left)+' s</b></p>'+
    '<div class="perks">'+B.mods.map((name,i)=>'<button data-do="perk'+i+'" class="perk '+(locked===i?'selected':'')+'" '+(locked>=0?'disabled':'')+'><i>'+sleeve(i)+'</i><h3>'+name+'</h3><span>'+B.upgrades[i]+'</span><kbd>'+(locked===i?'✓':i+1)+'</kbd></button>').join('')+'</div>','improve');
}
export function outcome(c:Channel,best:boolean,profile:Progress,prize?:Prize){
  const s=c.state,win=s.phase==='victoria';
  // Cada pase se acredita tanto a quien lo lanza como a quien lo recibe.
  const passes=s.crew.reduce((n,p)=>n+p.passes,0)/2;
  const votes=s.crew.filter(p=>p.online&&p.ready).length;
  const wants=s.crew[c.slot].ready;
  const stat=(ico:string,name:string,n:number)=>'<span title="'+name+'" aria-label="'+name+' '+n+'">'+icon(ico)+n+'</span>';
  const next=c.host?btn('retry','retry','Otra partida','lemon',votes?String(votes):''):
    btn('want',wants?'check':'retry',wants?'¡Pedida!':'¡Otra!',wants?'mint':'lemon',votes?String(votes):'');
  return panel('<header class="resultHead">'+icon(win?'trophy':'radio')+(win?'Vallepino al aire':'Señal perdida')+'</header>'+
    '<h2 class="centered">'+(win?'¡Vallepino vuelve a bailar!':s.hp>0?'Faltaba un disco':'La radio se ha apagado')+'</h2>'+
    '<p class="intro">'+(win?'Los tres discos están a salvo.':s.hp>0?'Abre una caja con E. Pulsa R para llevar el disco a la emisora.':'Combina la bocina con un muelle y repara la radio con E.')+'</p>'+
    '<div class="finalScore">'+num(s.score)+' <small>puntos</small></div>'+
    '<p class="intro">'+(best?'Nuevo récord · ':'')+s.waves+'/3 noches · '+s.kills+' expulsados · Racha de '+s.best+
    (s.stars?' · <b class="goldStars">'+icon('star')+s.stars+'/3</b>':'')+'</p>'+bar(profile,prize)+
    (c.network?'<div class="crewTitle">'+icon('group')+(passes?passes+(passes===1?' pase de equipo':' pases de equipo'):'Equipo')+'<span>Cajas · Pases · Apoyos · Zombis</span></div>'+
      '<div class="membersEnd">'+s.crew.map((p,i)=>p.online||p.loot||p.passes||p.helps||p.kills?'<div style="--person:'+B.palette[i]+'"><b>'+B.aliases[i]+'</b>'+
      stat('chest','Cajas',p.loot)+stat('group','Pases',p.passes)+stat('assist','Apoyos',p.helps)+stat('disc','Zombis expulsados',p.kills)+'</div>':'').join('')+'</div>':'')+
    '<div class="resultActions">'+next+
    btn('quit','back','Menú principal','plum')+'</div>',win?'results partyResults':'results');
}
