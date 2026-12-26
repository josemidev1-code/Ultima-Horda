import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batch, Sculpture as S } from './modelBatch';
import type {WeaponKind} from '../config';

type V=[number,number,number];
const oro=0xffac20, canto=0xffd96d, negro=0x202237, sombra=0x101932, acero=0x536279, luz=0x60ffe8,
  plata=0xb9dcec, jade=0x069f96, aqua=0x39e3d3,marino=0x13566b,
  rojo=0xe73530, vino=0x852142,coral=0xff6742, rojoFuego=0xff4326,violeta=0x8954db,
  ciruela=0x492077,lavanda=0xc37dff,verde=0x6ab331,lima=0xc3ee3e;
const ejeX:V=[0,0,Math.PI/2],ejeZ:V=[Math.PI/2,0,0];
const esmalte=new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.52});
const manchas=new T.MeshBasicMaterial({vertexColors:true});
function volumen(s:S,c:number,v:V,dim:V,r=.14,rot:V=[0,0,0]){
  s.shape(new RoundedBoxGeometry(1,1,1,1,r),c,v,dim,rot);
}
function anillo(s:S,c:number,v:V,r:number,ancho:number,rot:V=[0,0,0]){
  s.shape(new T.TorusGeometry(r,ancho,5,14),c,v,[1,1,1],rot);
}
function tornillo(s:S,x:number,y:number,z:number,r=.014){
  s.cylinder(negro,[x,y,z],r,r,.01,6,ejeX);
  s.cylinder(plata,[x-.006,y,z],r*.72,r*.74,.006,6,ejeX);
  s.box(acero,[x-.010,y,z],[.002,r*.21,r*1.14],[.8,0,0]);
}
function tubo(s:S,c:number,x:number,y:number,z:number,r:number,h:number,b=r,n=12){
  s.cylinder(c,[x,y,z],r,b,h,n,ejeZ);
}
function mango(s:S,z:number,col:number){
  volumen(s,negro,[0,-.154,z],[.092,.232,.124],.16,[-.27,0,0]);
  for(let i=0;i<4;i++)s.box(col,[0,-.123-i*.036,z+.013*i],[.099,.02,.128],[-.27,0,0]);
  s.box(acero,[0,-.126,z-.099],[.032,.021,.15]);
}
function turbo(s:S,l:S){
  // Núcleo esmaltado de juguete con tambor, aletas y testigos de energía.
  volumen(s,negro,[0,-.018,-.13],[.184,.198,.427]);
  volumen(s,marino,[0,.02,-.159],[.207,.182,.394]);
  volumen(s,jade,[0,.056,-.174],[.214,.139,.337]);
  volumen(s,aqua,[0,.1,-.114],[.20,.073,.216]);
  volumen(s,oro,[0,.008,.023],[.217,.19,.05]);
  volumen(s,negro,[0,.019,.063],[.196,.158,.066]);
  for(let i=0;i<5;i++){
    s.box(negro,[-.108,.066,-.282+i*.034],[.008,.052,.016],[-.34,0,0]);
    s.box(acero,[0,.131,-.281+i*.032],[.139,.02,.02]);
  }
  for(const z of [-.304,-.065])tornillo(s,-.109,-.006,z);
  tubo(s,acero,0,.03,-.456,.073,.30);
  tubo(s,oro,0,.03,-.402,.096,.14);
  for(const z of [-.354,-.383,-.412,-.441,-.47])tubo(s,z===-.354?marino:negro,0,.03,z,.102,.016);
  tubo(s,negro,0,.03,-.559,.085,.112,.102);
  tubo(s,jade,0,.03,-.62,.105,.115,.084,8);
  tubo(s,oro,0,.03,-.688,.092,.046,.094);
  tubo(s,sombra,0,.03,-.713,.067,.017);
  for(const z of [-.505,-.544,-.652])tubo(l,luz,0,.03,z,.089,.014,.091);
  volumen(s,negro,[0,.118,-.529],[.04,.053,.038]);
  l.box(0xff7252,[0,.141,-.51],[.018,.022,.013]);
  for(const d of [-1,1]){
    s.box(negro,[d*.067,.146,-.044],[.033,.061,.041],[0,0,-d*.17]);
    l.box(luz,[d*.068,.164,-.021],[.02,.02,.014]);
  }
  volumen(s,acero,[0,.039,.096],[.167,.098,.021]);
  s.box(sombra,[0,.035,.109],[.134,.05,.011]);
  for(let i=-1;i<=1;i++)l.box(luz,[i*.038,.036,.116],[.027,.023,.006]);
  mango(s,.012,marino);
}
function tambor(s:S){
  s.cylinder(negro,[0,0,0],.118,.118,.251,14,ejeX);
  for(const d of [-1,1]){
    s.cylinder(oro,[d*.108,0,0],.124,.124,.036,14,ejeX);
    s.cylinder(marino,[d*.128,0,0],.099,.099,.022,14,ejeX);
    s.cylinder(jade,[d*.142,0,0],.075,.075,.026,10,ejeX);
    s.cylinder(oro,[d*.16,0,0],.04,.041,.016,8,ejeX);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      s.box(canto,[d*.144,.078*Math.cos(a),.078*Math.sin(a)],[.016,.031,.011],[a,0,0]);
    }
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    s.box(acero,[0,.118*Math.cos(a),.118*Math.sin(a)],[.145,.01,.022],[a,0,0]);
  }
}
function escopeta(s:S,l:S){
  volumen(s,0x732f1e,[0,-.045,.017],[.143,.156,.318],.2,[-.20,0,0]);
  volumen(s,0xbd552e,[0,-.019,.005],[.15,.151,.22],.19,[-.20,0,0]);
  volumen(s,negro,[0,.025,-.18],[.218,.17,.255]);
  volumen(s,rojo,[0,.041,-.193],[.224,.139,.21]);
  s.box(coral,[0,.109,-.164],[.158,.02,.164]);
  for(const d of [-1,1]){
    const x=d*.061;
    tubo(s,acero,x,.036,-.516,.064,.544);
    tubo(s,vino,x,.036,-.308,.07,.131);
    tubo(s,negro,x,.036,-.752,.069,.10);
    tubo(s,oro,x,.036,-.791,.077,.064);
    tubo(s,sombra,x,.036,-.825,.056,.01);
    tubo(s,plata,x,.036,-.658,.065,.016);
    for(const z of [-.313,-.37])tubo(s,oro,x,.036,z,.073,.024);
  }
  for(let i=0;i<3;i++){
    const z=-.235+i*.061;
    s.cylinder(negro,[-.126,-.037,z],.035,.035,.158,8);
    s.cylinder(coral,[-.128,-.021,z],.03,.03,.127,8);
    s.cylinder(oro,[-.129,.041,z],.034,.034,.039,10);
    s.cylinder(canto,[-.129,.063,z],.024,.024,.009,9);
  }
  volumen(s,oro,[0,.035,-.059],[.229,.168,.029]);
  s.box(negro,[0,.118,-.091],[.152,.046,.035]);
  for(const d of [-1,1])l.box(0xffe399,[.047*d,.124,-.07],[.018,.018,.009]);
  s.box(acero,[0,.104,-.46],[.036,.025,.576]);
  s.box(negro,[0,.137,-.745],[.024,.049,.044]);l.oval(0xff5955,[0,.16,-.727],[.018,.024,.026]);
  mango(s,.004,vino);
}
function cohete(s:S,l:S){
  tubo(s,ciruela,0,0,-.18,.158,.77,.166,14);
  tubo(s,violeta,0,0,-.258,.166,.475,.169,14);
  for(const z of [-.55,-.462,.001,.114]){
    tubo(s,negro,0,0,z,.179,.037,.179);
    tubo(s,oro,0,0,z-.007,.185,.021,.185);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    s.box(i%2?ciruela:lavanda,[Math.cos(a)*.161,Math.sin(a)*.161,-.26],[.016,.026,.29],[0,0,a]);
  }
  tubo(s,oro,0,0,-.638,.157,.21,.219,16);
  tubo(s,negro,0,0,-.747,.223,.053,.222);
  tubo(s,canto,0,0,-.768,.224,.029,.225);
  tubo(s,sombra,0,0,-.787,.179,.012);
  tubo(s,rojoFuego,0,0,-.865,.148,.169,.034,12);
  tubo(s,oro,0,0,-.956,.044,.042,.005,12);
  tubo(l,luz,0,0,-.598,.158,.026,.173);
  volumen(s,negro,[-.141,.135,-.19],[.078,.12,.17]);
  tubo(s,marino,-.142,.177,-.16,.072,.287);
  for(const z of [-.302,-.032])tubo(s,oro,-.142,.177,z,.089,.034);
  tubo(s,negro,-.142,.177,-.01,.077,.023);
  tubo(l,luz,-.142,.177,.004,.064,.008);
  tubo(l,0x08b8c5,-.142,.177,.011,.055,.006);
  for(const rot of [0,Math.PI/2])l.box(0xf0ffff,[-.142,.177,.02],[.092,.005,.002],[0,0,rot]);
  volumen(s,oro,[-.175,.028,-.132],[.046,.102,.098],.19,[0,0,.12]);
  tornillo(s,-.2,.032,-.141,.025);
  mango(s,-.073,ciruela);
}
function piña(s:S,l:S){
  s.shape(new T.IcosahedronGeometry(.5,1),0x1e493b,[0,0,0],[.26,.31,.26]);
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    const r=[.083,.112,.112,.083][j];
    s.box(j===2?oro:j===3?lima:verde,[Math.sin(a)*r,-.0975+j*.065,Math.cos(a)*r],
      [j===0||j===3 ? .061:.073,.059,.044],[0,a,0]);
  }
  s.cylinder(0x235153,[0,.144,0],.072,.081,.071,9);
  s.cylinder(oro,[0,.179,0],.073,.07,.027,9);
  volumen(s,acero,[.016,.198,0],[.196,.047,.069]);
  s.box(negro,[.123,.086,0],[.035,.229,.07],[0,0,.26]);
  anillo(s,canto,[-.074,.243,0],.071,.012,[0,.28,0]);
  l.cylinder(luz,[0,.16,0],.076,.076,.014,9);
}
export function minaFuerte(mat?:T.Material){
  const g=new T.Group();
  g.add(batch('fort:minas',s=>{
    s.cylinder(negro,[0,.064,0],.346,.404,.119,12);
    s.cylinder(vino,[0,.13,0],.331,.363,.08,12);
    s.cylinder(rojo,[0,.19,0],.246,.34,.086,12);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      s.box(i%2?oro:acero,[Math.sin(a)*.33,.092,Math.cos(a)*.33],[.137,.119,.162],[0,a,0]);
      s.box(canto,[Math.sin(a)*.29,.21,Math.cos(a)*.29],[.075,.032,.107],[.67,a,0]);
    }
    s.cylinder(negro,[0,.223,0],.203,.208,.04,10);
    s.cylinder(canto,[0,.25,0],.16,.177,.03,10);
  },mat??esmalte));
  const ojo=batch('fort:minas:luz',s=>{
    s.oval(0xff4229,[0,.257,0],[.297,.166,.297]);
    s.cylinder(0xfff49e,[0,.324,0],.072,.091,.026,10);
  },mat??manchas,true);
  g.add(ojo);return g;
}
function guante(s:S,kind:WeaponKind){
  const t=kind==='granada'?-.044:kind==='bazuca'?-.43:kind==='escopeta'?-.49:-.4;
  const x=kind==='granada' ? .072:-.066,y=kind==='bazuca'?-.17:kind==='granada'?-.075:-.115;
  const fin:V=[x+(kind==='granada' ? .01:-.16),y-.18,.18];
  s.beam(marino,[x,y-.071,t+.045],fin,.072,.14,9);
  s.beam(oro,[x,y-.053,t+.043],[x-.03,y-.08,t+.105],.088,.09,9);
  s.oval(negro,[x,y,t],[.182,.16,.188]);
  for(let i=0;i<4;i++){
    const dz=t-.08+.05*i;
    volumen(s,i===3?acero:0x344055,[x-.046,y+.037,dz],[.098,.089,.045],.29,[0,0,-.23]);
  }
  s.oval(acero,[x+.052,y+.046,t+.045],[.1,.089,.137],[0,.46,0]);
}

const formas={metralleta:turbo,escopeta,bazuca:cohete,granada:piña};
export function armaFuerte(tipo:Exclude<WeaponKind,'pistola'>,fps=false) {
  const g=new T.Group();g.name='Arsenal '+tipo;
  const nombre='fort:arma:'+tipo;
  g.add(batch(nombre,s=>formas[tipo](s,new S()),esmalte),
      batch(nombre+':luz',l=>formas[tipo](new S(),l),manchas,true));
  if(fps)g.add(batch(nombre+':guante',s=>guante(s,tipo),esmalte));
  if(tipo==='metralleta'){
    const drum=batch(nombre+':tambor',tambor,esmalte);drum.position.set(0,-.127,-.213);
    g.add(drum);
  }
  if(tipo==='escopeta'){
    const bomba=batch(nombre+':bomba',s=>{
      volumen(s,vino,[0,-.066,0],[.225,.101,.21]);
      for(let i=0;i<5;i++)s.box(rojo,[0,-.064,-.09+i*.042],[.234,.09,.024]);
    },esmalte);
    bomba.position.z=-.49;g.add(bomba);
  }
  if(fps){
    g.rotation.set(.065,.17,.025);
    if(tipo==='bazuca')g.position.set(.03,-.022,-.146);
    else if(tipo==='granada') {g.position.set(.011,-.055,-.121);g.rotation.set(-.42,.14,-.24)}
    else g.position.set(-.02,.016,-.095);
  }
  return g;
}
