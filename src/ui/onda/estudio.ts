import './funda.css';
import type { Air } from '../../sim/emision';
import { barrio as B } from '../../vallepino';
import { icon } from './iconos';

const storage='ob.estudio.1';
export const badges=['En prácticas','Voz del barrio','Estrella FM','Leyenda del valle'];
export const skins=['Onda original','Chicle','Noche neón','Disco de oro'];
export const targets=[0,30,140,340];
const schemes=[
  ['#ffd037','#27cad9','#f05a38'],['#ff87c2','#48e7ce','#ff3068'],
  ['#b861ff','#1ce3fe','#412389'],['#ffc337','#fff5ba','#392742']
];
const monsters=[
  ['#83eca3','#dc4044','#28223f'],['#29e9ea','#a24be6','#ff3182'],
  ['#fcbd38','#eb6e2d','#444560'],['#e9488b','#ffc223','#52dac5']
];
const types=['Vocalista','Velocista','Coraza','Jefe final'];
const tips=[
  'Avanza en grupo. Atrae a toda la banda con una bocina y lánzala por los aires con un muelle.',
  'Patina entre la horda y adelanta al resto. La espuma frena sus ruedas y la deja expuesta.',
  'El casco aguanta muchos discos. Combinad disparos sobre él para hacer más daño.',
  'Cuando carga su gran acorde, apuntad a la corona. Si cortáis el solo, toda la calle se queda aturdida.'
];
export interface Progress {xp:number;skin:number}
export interface Prize {earned:number;unlocked:string}
export interface Album{index:number;foes:boolean;weapon:number;angle:number}
export function rank(xp:number){return targets.reduce((a,v,i)=>xp>=v?i:a,0)}
export function progress():Progress{
  if(typeof window==='undefined')return {xp:0,skin:0};
  try{
    const p=JSON.parse(localStorage.getItem(storage)??'{}');
    const xp=Number.isSafeInteger(p.xp)&&p.xp>0?p.xp:0;
    return {xp,skin:Number.isInteger(p.skin)&&p.skin>=0&&p.skin<=rank(xp)?p.skin:0};
  }catch{return {xp:0,skin:0}}
}
function save(p:Progress){
  if(typeof window==='undefined')return;
  try{localStorage.setItem(storage,JSON.stringify(p))}catch{/* En una ventana privada se conserva mientras dure la sesión. */}
}
export function equip(p:Progress,n:number){
  if(Number.isInteger(n)&&n>=0&&rank(p.xp)>=n){p.skin=n;save(p)}
}
export function gain(p:Progress,s:Air):Prize{
  const previous=rank(p.xp);
  const earned=s.waves*30+Math.min(s.opened,6)*5+Math.min(s.duos,10)*2+(s.phase==='victoria'?50:0)+10*s.breaks;
  p.xp+=earned;
  const unlocked=skins.slice(previous+1,rank(p.xp)+1).join(' y ');
  save(p);
  return {earned,unlocked};
}
export function bar(p:Progress,earn?:Prize){
  const k=rank(p.xp),next=targets[k+1],start=targets[k];
  const percent=next?Math.floor(100*(p.xp-start)/(next-start)):100;
  const text=earn?.unlocked?'¡Has desbloqueado '+earn.unlocked+'!':next?(next-p.xp)+' XP para '+skins[k+1]:'Toda la colección disponible';
  return '<section class="xp"><div>'+icon('star')+badges[k]+'<span>'+(earn?.earned?'+'+earn.earned+' XP':p.xp+' XP')+'</span></div>'+
    '<i><em style="width:'+percent+'%"></em></i><small>'+text+'</small></section>';
}
// Retratos de la contraportada. El color y la silueta distinguen cada traje
// incluso en los tamaños pequeños de la funda.
const ink='#181727',paper='#fff1ce';
function portrait(foes:boolean,i:number){
  const [main,bg,trim]=(foes?monsters:schemes)[i];
  const path=(d:string,c=ink,w=0)=>'<path d="'+d+'" fill="'+c+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
  const disk=(x:number,y:number,r:number,c:string,w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
  const crown=path('M29 23 23 6 36 13 44 2 52 13 65 6 59 23Z','#ffcf33',2.7)+
    path('M39 17 44 12 49 17 44 22Z','#ef4936');
  const star='m0-7 2 5 6 .5-4.5 4 1 5L0 5-5 8l1-6-4-4 5.5-.5Z';
  let face='';
  if(foes){
    const skin=['#77e4ba','#72dbfa','#bdd773','#60e1d0'][i];
    face=path('M17 81 20 68 39 61 54 62 70 70 74 81Z',bg,3)+
      path('M22 42 9 37 21 54 26 54 31 64 50 68 61 61 65 51 77 36 63 42 62 27 21 25Z',skin,3)+
      path('M27 51 59 50 55 60 41 63 31 60Z')+
      path('M31 52h5v5h-4Zm10 0h5v4h-5Zm11-1h5l-2 5h-3Z',paper)+
      disk(33,41,10,'#fff269',2.8)+disk(54,39,11,'#fff269',2.8)+
      disk(35,42,3.8,ink)+disk(51,39,4,ink)+
      path('M19 30 43 37 41 41 18 35ZM46 35 65 22 68 28 47 39Z');
    if(i===0)face+=path('M18 45 13 16 24 19 40 11 54 14 71 8 64 38 59 28 38 31 24 26Z')+
      path('M42 13h11l-8 7h6l-14 11 5-9h-5Z','#ffdb35');
    if(i===1)face+=path('M28 29 31 13 38 17 44 4 50 13 58 7 61 23 45 22 38 33Z','#ff315b',3)+
      path('M18 29 44 37 65 23 68 29 45 40 19 33Z','#ff315b',1.8);
    if(i===2)face+=path('M11 33 17 27Q17 10 38 9L40 6 49 6 51 10Q66 13 67 27L72 30Z','#ffbc28',3)+
      disk(41,21,10,ink)+disk(41,21,6,paper)+path('M42 47 27 49 22 58 41 54 44 51 49 55 65 55 59 47Z');
    if(i===3)face+=path('M16 45 12 25 19 19 24 21 34 15 43 19 56 13 61 17 70 13 74 28 67 45 62 28 44 31 26 28 23 45Z')+
      disk(33,41,11,ink)+disk(54,39,12,ink)+
      '<g fill="#ffdb35"><path transform="translate(33 40)" d="'+star+'"/><path transform="translate(54 38)" d="'+star+'"/></g>'+crown;
  }else{
    const hat=i===3?'#3e2e43':main,phones=i===3?main:bg;
    face=path('M16 80 20 68 33 61 55 61 71 69 75 80Z',main,3)+
      path('M18 49 16 32 24 18 57 16 70 34 65 55 53 64 32 62Z')+
      path('M22 36 65 34 63 54 54 63 37 64 25 57Z','#ec9967',2.7)+
      path('M19 57 41 64 68 55 64 67 39 72 22 67Z',i===0?trim:bg,2.4)+
      disk(32,46,6,paper)+disk(52,46,6,paper)+disk(33,46,4.7,ink)+disk(51,46,4.7,ink)+
      disk(31,44,1.8,paper)+disk(49,44,1.8,paper)+
      path('M37 54Q43 60 49 53Q45 64 37 54Z')+
      path('M12 37 22 35 23 52 17 54 11 48ZM65 34 74 36 76 48 67 55 62 51Z',phones,3)+
      path('M69 52 63 58 51 58 49 55 53 53 55 55 62 55Z')+
      path('M16 32Q18 10 43 10 65 10 70 34L43 32Z',hat,3)+
      path('M8 38 16 30 68 29 58 36 19 40Z',hat,3);
    if(i===1)face+=path('M17 30 15 6 32 16M52 15 69 6 69 30',bg,3)+
      path('M40 28 33 21Q34 16 40 20 47 15 47 22Z');
    if(i===2)face+='<path d="M22 41 40 40 41 49 36 54 25 52ZM43 40 62 40 60 52 49 54 44 49Z" fill="none" stroke="'+bg+'" stroke-width="2.7"/>';
    if(i===3)face+=crown;
    if(i===0||i===2)face+=path('M33 19h15v11H33Z')+path('M36 22h2v6h-2Zm4-2h2v7h-2Zm4 2h2v5h-2Z',paper);
  }
  return '<svg class="funda-retrato" aria-hidden="true" viewBox="0 0 88 76" preserveAspectRatio="xMidYMid slice" stroke-linejoin="round">'+
    '<path fill="'+(foes?main:bg)+'" d="M0 0H88V76H0Z"/><path d="M0 0H52L0 36Z M88 76H23L88 29Z" fill="'+trim+'"/>'+
    '<path fill="'+paper+'" d="M0 34 50 0H61L0 40Zm0 10 19-12L0 47Zm88-14L67 45l21-10Z"/>'+face+'</svg>';
}
function action(name:string,label:string,html:string,c:string,selected?:boolean,detail=''){
  return '<button type="button" class="funda-'+c+'" data-do="'+name+'" aria-label="'+label+'" title="'+label+'"'+
    (detail?' aria-description="'+detail+'"':'')+
    (selected===undefined?'':' aria-pressed="'+selected+'"')+'>'+html+'</button>';
}

export function studio(a:Album,p:Progress){
  const {foes,index:k,weapon:w}=a,list=foes?B.foes:skins;
  const locked=!foes&&p.xp<targets[k];
  const swatches=list.map((name,i)=>{
    const state=foes?'':p.skin===i?'check':rank(p.xp)<i?'lock':'';
    const note=state?'<i class="funda-'+state+'">'+icon(state)+'</i>':'';
    const detail=foes?types[i]:state==='check'?'En uso':state==='lock'?'Se abre con '+targets[i]+' XP':'Disponible';
    return action('look'+i,name,portrait(foes,i)+note,'foto',i===k,detail);
  }).join('');
  const weapon=B.weapons.map((name,i)=>action('gun'+i,name,icon(['disc','speaker','electric'][i]),'arma',w===i,B.tips[i])).join('');
  const equipment='<div class="funda-equipo"><div role="group" aria-label="Arma de muestra" class="funda-armas">'+weapon+'</div>'+
    '<div aria-live="polite"><h3>'+B.weapons[w]+'</h3><span>'+B.tips[w]+'</span></div></div>'+
    '<button type="button" data-do="equip" class="funda-equipar'+(locked?' funda-cerrado':'')+'" '+(locked||p.skin===k?'disabled':'')+'>'+
    icon(locked?'lock':p.skin===k?'check':'star')+(locked?'Se abre con '+targets[k]+' XP':p.skin===k?'En uso':'Ponerme este traje')+'</button>'+
    bar(p)+'<p class="funda-ayuda">Abre cajas, haz combos y supera noches para ganar XP. El progreso se guarda en este navegador.</p>';
  const band='<div class="funda-banda"><h3>'+types[k]+'</h3><p>'+tips[k]+'</p>'+
    '<div class="funda-firma">'+icon('tape')+' Los Desafinados</div></div>';
  return '<section class="funda'+(foes?' funda-horda':'')+'" aria-labelledby="funda-titulo">'+
    '<div class="funda-fondo" aria-hidden="true"></div>'+
    '<div class="funda-cabecera">'+action('back','Volver',icon('back'),'volver')+
      '<h1 id="funda-titulo">El estudio</h1></div>'+
    '<div class="turntable funda-plato" role="img" aria-label="'+list[k]+'. Arrastra o pulsa las flechas para girar el modelo 3D"></div>'+
    '<div class="funda-girar">'+action('turnLeft','Girar a la izquierda',icon('arrow'),'izquierda')+
      '<span>Arrastra para girar</span>'+action('turnRight','Girar a la derecha',icon('arrow'),'derecha')+'</div>'+
    '<section class="studioCard funda-pliego" aria-label="Colección">'+
      '<div class="funda-caras" role="group" aria-label="Cara del disco">'+
        action('heroes','Vestuario','<b>A</b> Vestuario','cara',!foes)+
        action('foes','La horda','<b>B</b> La horda','cara',foes)+'</div>'+
      '<div class="funda-papel"><div class="funda-marca" aria-hidden="true">'+icon('radio')+' Onda Brava <i></i> 98.6 FM</div>'+
      '<div class="funda-fotos" role="group" aria-label="'+(foes?'Los Desafinados':'Trajes')+'">'+swatches+'</div>'+
      '<div class="funda-nombre"><b aria-hidden="true">0'+(k+1)+'</b><h2 aria-live="polite">'+list[k]+'</h2></div>'+
      (foes?band:equipment)+'</div></section></section>';
}
