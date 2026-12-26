import * as T from 'three';
import {batch, Sculpture as S} from './modelBatch';

type V=[number,number,number];
type Taller = {p:S, l:S};
const noche=0x202642, acero=0x55728a, canto=0xa9bbc2, oro=0xffbd3f,
  blanco=0xffebbb, rojo=0xd93f32, negro=0x14182b, menta=0x46ffbd, nieve=0xe8f7ff;
const frente:V=[Math.PI/2,0,0];

function cable(p:S,a:V,b:V,caida:number,r=.035,c=negro){
  let u=a;
  for(let i=1;i<=9;i++){
    const t=i/9;
    const v:V=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*caida,a[2]+(b[2]-a[2])*t];
    p.beam(c,u,v,r,r,4); u=v;
  }
}
function nave({p,l}:Taller,x:number,z:number,w:number,h:number,c:number,filas=1){
  p.box(c,[x,h/2,z],[w,h,3.8]);
  p.box(noche,[x,h,z],[w+.28,.23,4.1]);
  p.box(canto,[x,h+.14,z],[w+.3,.075,4.15]);
  for(const d of [-1,1])p.box(acero,[x+d*(w/2-.2),h*.5,z+1.93],[.26,h,.22]);
  const n=Math.floor(w/1.1);
  for(let k=0;k<filas;k++){
    const y=h-.99-k*1.52;
    p.box(negro,[x,y,z+1.93],[n*.99,.88,.14]);
    p.box(acero,[x,y-.45,z+2.01],[n,.09,.19]);
    for(let i=0;i<n;i++){
      const u=x+.99*(i-(n-1)*.5);
      const on=(i*3+k*2+Math.floor(x))%5!==0;
      (on?l:p).box(on?(i%3?0xffbe55:0xffdd95):0x395876,[u,y,z+2.014],[.86,.68,.054]);
      p.box(noche,[u,y+.19,z+2.05],[.91,.042,.04]);
    }
  }
}

function torre(t:Taller){
  const {p,l}=t;
  nave(t,0,0,9,3.25,0x697189);
  nave(t,-7,-1,5,2.4,acero);
  for(let i=0;i<4;i++){
    const a=2.18-i*.41,b=a-.41, y=3.33+i*1.72;
    for(const d of [-1,1]){
      const zz=d*a*.68, z2=d*b*.68;
      for(const s of [-1,1]){
        p.beam(i===2?0xffe7b6:0xf94d34,[s*a,y,zz],[s*b,y+1.72,z2],.155,.125,6);
        p.beam(0xe97a5b,[s*a,y,zz],[-s*b,y+1.72,z2],.071,.068,4);
        p.beam(rojo,[s*a,y,zz],[s*b,y+1.72,-z2],.066,.066,4);
      }
      p.box(0xc44630,[0,y,zz],[2*a+.25,.16,.18]);
    }
    if(i===1||i===3){
      p.box(noche,[0,y,0],[a*2+.94,.21,a*1.55+.45]);
      p.box(canto,[0,y+.12,0],[a*2+.96,.05,a*1.55+.47]);
      for(const d of [-1,1])l.cylinder(0xff3724,[d*(a+.35),y+.34,a*.8],.095,.13,.32);
    }
  }
  p.box(noche,[0,10.26,0],[2.25,.25,1.8]);
  p.box(blanco,[0,10.42,0],[2.3,.09,1.85]);
  p.cylinder(rojo,[0,11.06,0],.066,.18,1.48);
  l.oval(0xff4326,[0,11.87,0],[.39,.46,.39]);
  p.beam(acero,[.98,6.45,.21],[2.5,7.2,1.21],.24);
  for(const x of [-3.35,3.35]){
    p.box(noche,[x,1.1,2.02],[1.23,2.2,.23]);
    l.box(0xffbd5a,[x,1.03,2.17],[.97,1.84,.12]);
    p.box(acero,[x,2.31,2.15],[1.67,.17,.81]);
  }
}
function parabola(s:S){
  // Parábola cóncava, costillas estampadas y trípode del receptor.
  const perfil=(d:number)=>Array.from({length:10},(_,i)=>new T.Vector2(.01+i*.174,d+.0066*i*i));
  for(const cara of [0,1]){
    const perfilCara=perfil(cara?.02:-.05);
    if(!cara)perfilCara.reverse();
    s.shape(new T.LatheGeometry(perfilCara,28),cara?0xfff1de:0xb0bec7,[0,0,0],[1,1,1]);
  }
  s.ring(0xffc686,[0,.54,0],1.58,.073);
  for(let i=0;i<12;i++){
    const x=Math.sin(i*Math.PI/6),z=Math.cos(i*Math.PI/6);
    s.beam(0xb99a83,[0,.043,0],[1.56*x,.54,1.56*z],.018);
    if(i%4===0)s.beam(noche,[1.34*x,.42,1.34*z],[0,1.34,0],.038);
  }
  s.cylinder(0xf09f40,[0,1.35,0],.19,.25,.35,12);
}
function ruta(t:Taller){
  const {p,l}=t;
  nave(t,-4,-1,10,3.8,0xbc8062);
  for(const x of [-5,1,6]){
    p.box(0xf5c591,[x,2.72,1.4],[.59,5.6,.81],[0,0,-.17]);
    p.box(rojo,[x-.35,.62,1.4],[.76,1.24,.92]);
    for(const lado of [-1,1]){
      const a=x+lado*.96;
      p.box(noche,[a,.16,2.37],[1.27,.32,1.1]);
      p.box(rojo,[a,1.11,2.37],[.99,1.86,.75]);
      p.box(blanco,[a,1.61,2.39],[1,.68,.82]);
      p.box(noche,[a,1.59,2.82],[.8,.46,.05]);
      l.box(oro,[a,1.63,2.86],[.53,.2,.04]);
      cable(p,[a+.51,1.7,2.55],[a+.74,1.43,2.69],1.21,.06);
    }
  }
  for(const [y,h,r,c] of [[5.35,.23,2.97,noche],[5.53,.21,3.02,oro],
    [5.67,.09,3.03,blanco],[6.06,.7,3.04,rojo],[6.45,.09,3.06,0xffae6a]]){
    const s=c===oro||c===blanco?l:p;
    s.box(c,[0,y,1],[14,h,r*2]);
    for(const d of [-7,7])s.cylinder(c,[d,y,1],r,r,h,24);
  }
  for(let i=-3;i<=3;i++) l.box(blanco,[i*2.35,5.18,3.15],[1.23,.16,.67]);
  p.cylinder(noche,[11,3.91,2],.155,.26,7.82,10);
  p.cylinder(rojo,[11,1.54,2],.27,.42,3.08,10);
}
function gota(s:S){
  for(const [z,r,c] of [[0,1.89,negro],[.16,1.78,0xf8351c],[.28,1.58,0xffac20],[.34,1.44,0xd53519]]){
    s.cylinder(c,[0,0,z],r,r,.21,40,frente);
  }
  const forma=new T.Shape();
  forma.moveTo(0,1.08); forma.bezierCurveTo(.13,.41,.68,.05,.68,-.31);
  forma.bezierCurveTo(.68,-1.23,-.68,-1.23,-.68,-.31); forma.bezierCurveTo(-.68,.05,-.13,.41,0,1.08);
  s.shape(new T.ExtrudeGeometry(forma,{depth:.035,bevelEnabled:false}),0xfff9c9,[0,0,.48],[1,1,1]);
}

function grua(t:Taller){
  const {p,l}=t;
  const ocre=0xed8d1d;
  for(const z of [-1.6,1.6]){
    for(const d of [-1,1]){
      const x=-4+3.06*d;
      p.box(noche,[x,.42,z],[1.32,.84,1.38]);
      p.beam(ocre,[x,.5,z],[-4+d*1.7,8.65,z],.49,.38,4);
      p.beam(oro,[x,1.2,z],[-4-d*1.75,7.65,z],.20,.19,4);
      p.beam(noche,[-3.1,11.68,z],[8.55,8.27,z],.054);
      p.beam(noche,[-3.1,11.68,z],[-8.9,8.38,z],.065);
      p.beam(ocre,[-4+d*1.7,8.41,z],[-3.1,11.68,z],.21,.23,4);
    }
    p.box(ocre,[0,8.05,z],[19.1,1.04,.78]);
    p.box(noche,[0,7.5,z],[19.12,.14,.82]);
    p.box(nieve,[0,8.65,z],[19.17,.23,.91]);
    for(let i=-9;i<10;i++)p.box(0xc06512,[i,8.06,z+.407],[.096,.93,.062]);
  }
  p.box(oro,[-3.1,11.65,0],[.57,.49,3.8]);
  p.box(nieve,[-3.1,11.94,0],[.66,.14,3.93]);
  p.box(ocre,[-7.91,8.46,2.04],[3.3,2.34,2.55]);
  p.box(noche,[-7.91,8.72,3.34],[3.02,1.36,.1]);
  for(let i=-1;i<2;i++)l.box(oro,[-7.91+i*.95,8.72,3.41],[.84,1.14,.08]);
  p.box(nieve,[-7.91,9.71,2.04],[3.56,.23,2.81]);
  for(const x of [-1,4,8])l.box(0xffce68,[x,7.36,1.61],[1.1,.2,.6]);
  p.box(noche,[2.6,7.43,0],[2,.52,3.6]);
  for(const x of [-11,9,14]){
    for(let j=0;j<(x===14?3:2);j++){
      const y=1+j*2;
      p.box(j%2?0xa6372d:0x156c79,[x,y,-3],[4.85,1.94,2.35]);
      p.box(nieve,[x,y+.97,-3],[4.88,.12,2.42]);
      for(let i=-5;i<=5;i++)p.box(j%2?0x733231:0x284560,[x+i*.416,y,-1.8],[.087,1.76,.11]);
    }
  }
}
function gancho(s:S){
  for(const d of [-1,1])s.beam(negro,[.28*d,0,0],[.28*d,-3.14,0],.048);
  s.cylinder(oro,[0,-3.07,0],.48,.48,.54,8,frente);
  for(const x of [-.21,.21])s.box(noche,[x,-3.08,.29],[.15,.68,.07],[0,0,-.55]);
  s.beam(negro,[0,-3.42,0],[0,-3.85,0],.09);
  s.shape(new T.TorusGeometry(.35,.097,6,16,5.05),noche,[0,-4.12,0],[1,1,1],[0,0,1.4]);
}

function clinica(t:Taller){
  const {p,l}=t;
  p.box(noche,[-8,6.24,-1.7],[3.64,3.54,.8]);
  p.cylinder(acero,[-8,6.24,-1.33],1.66,1.66,.35,18,frente);
  p.cylinder(negro,[-8,6.24,-1.14],1.52,1.52,.1,18,frente);
  for(const d of [-1,1]){
    nave(t,7.42*d,-1.9,10.6,5.51,0x44757b,2);
    l.box(menta,[7.42*d,2.19,.23],[10.61,.12,.19]);
    p.box(noche,[7.42*d,2.05,.17],[10.7,.16,.72]);
    for(let k=0;k<4;k++){
      const y=3.44+k*1.45;
      l.box(0xffcb76,[d*2.43,y,1.82],[1.14,1.16,.52]);
      p.box(noche,[d*2.43,y,2.11],[.053,1.16,.05]);
    }
    p.cylinder(0x44737a,[d*2.77,4.05,.46],1.54,1.54,8.1,20);
    p.cylinder(canto,[d*2.77,8.14,.46],1.59,1.59,.13,20);
  }
  p.cylinder(0x37616c,[0,4.54,.72],2.42,2.42,9.08,32);
  p.cylinder(noche,[0,9.09,.72],2.54,2.54,.19,32);
  p.cylinder(acero,[0,9.26,.72],2.4,2.4,.15,32);
  for(let i=-4;i<=4;i++){
    const a=i*.34;
    p.box(noche,[2.43*Math.sin(a),6.12,.72+2.43*Math.cos(a)],[.045,5.73,.062],[0,a,0]);
  }
  for(const [w,h] of [[2.74,.94],[.94,2.75]]){
    p.box(noche,[0,6.6,3.205],[w+.15,h+.15,.26]);
    l.box(menta,[0,6.6,3.37],[w,h,.16]);
  }
  for(const [h,r,c] of [[2.9,4.7,noche],[3.08,4.74,menta],[3.26,4.66,acero]]){
    (c===menta?l:p).cylinder(c,[0,h,.71],r,r,.18,36);
  }
  for(let i=-3;i<=3;i++){
    p.box(noche,[i*.93,1.36,3.34],[.93,2.72,.44]);
    l.box(i%2?0xffbd57:0xffda80,[i*.93,1.34,3.59],[.83,2.56,.06]);
    p.box(acero,[i*.93,1.15,3.64],[.92,.1,.06]);
  }
  // Ambulancia estacionada, con la cruz ficticia de la clínica en verde.
  const x=-9;
  p.box(0xffeaca,[x,1.41,4],[4.68,2.48,2.36]);
  p.box(canto,[x+3,.92,4],[1.92,1.44,2.31]);
  p.box(0x21425c,[x+2.93,1.86,4],[1.36,.94,2.21],[0,0,.21]);
  p.box(blanco,[x+2.76,2.36,4],[1.63,.18,2.38]);
  p.box(rojo,[x+.75,.98,5.2],[6.23,.19,.09]);
  for(const d of [-1.4,2.79]){
    p.cylinder(negro,[x+d,.57,5.08],.55,.55,.42,12,frente);
    p.cylinder(canto,[x+d,.57,5.31],.25,.25,.12,10,frente);
  }
  for(const [w,h] of [[.98,.32],[.32,.98]])p.box(0x008e77,[x,1.82,5.21],[w,h,.07]);
  l.box(0x50c4ff,[x+2.63,2.59,4],[.46,.29,1.91]);
  p.cylinder(noche,[2.15,9.23,0],.072,.125,2.86);
  l.oval(0xff5533,[2.15,10.7,0],[.23,.34,.23]);
}
function rotor(s:S){
  s.cylinder(noche,[0,0,0],.32,.32,.5,12,frente);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    s.box(0xa6c8c0,[.84*Math.sin(a),.84*Math.cos(a),0],[.47,1.25,.16],[0,0,-a+.18]);
  }
}

const fichas:Record<string,{pos:V,yaw:number,crear:(s:Taller)=>void,parte:(s:S)=>void,pivote:V,marca:string}>={
  emisora:{pos:[-16,0,11.4],yaw:1.23,crear:torre,parte:parabola,pivote:[2.47,7.31,1.25],marca:'Parábola'},
  gasolinera:{pos:[-15,0,11.1],yaw:1.0,crear:ruta,parte:gota,pivote:[11,8.34,2],marca:'Rótulo de la ruta'},
  muelle:{pos:[40,0,34],yaw:-2.34,crear:grua,parte:gancho,pivote:[2.6,7.26,0],marca:'Gancho'},
  hospital:{pos:[17.4,0,46],yaw:-2.93,crear:clinica,parte:rotor,pivote:[-8,6.24,-.94],marca:'Extractor'}
};
const acabado=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.08,flatShading:true});
const neon=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
export function crearGuardia(id:string){
  const f=fichas[id];
  if(!f)return;
  const root=new T.Group();
  root.name='Guardia · '+id;
  root.position.set(...f.pos);
  root.rotation.y=f.yaw;
  const key='guardia-'+id;
  // Los dos lotes comparten la receta y se almacenan una vez por mapa.
  let luces:S|undefined;
  const base=batch(key,s=>{
    luces=new S();
    f.crear({p:s,l:luces});
    for(const d of [-1,1]) {
      nave({p:s,l:luces},d*18,-4,9,3.8,acero);
      nave({p:s,l:luces},d*26,-6,6,5.4,noche,2);
    }
    for(const d of [-1,1]){
      const x=d*14;
      s.cylinder(noche,[x+d*17,2.25,4],.12,.21,4.62,8);
      s.box(acero,[x+d*17,4.5,4],[.23,.17,2.13]);
      s.cylinder(noche,[x,3.51,0],.126,.21,7.1,8);
      s.box(acero,[x,6.54,0],[.29,.21,2.46]);
      for(const z of [-.89,.89]){
        s.cylinder(canto,[x,6.81,z],.107,.11,.44,6);
        cable(s,[x,6.95,z],[x+d*17,4.5,z+4],1.56,.035);
      }
    }
  },acabado);
  const lit=batch(key+'-neón',s=>s.parts.push(...luces!.parts),neon,true);
  const pieza=batch(key+'-movimiento',f.parte,id==='gasolinera'?neon:acabado);
  pieza.name=f.marca;
  pieza.position.set(...f.pivote);
  for(const m of [base,lit,pieza]){
    m.castShadow=m.receiveShadow=false;
    root.add(m);
  }
  function animar(seg:number){
    if(id==='emisora')pieza.rotation.set(.98,.81+Math.sin(seg*.48)*.29,0,'YXZ');
    if(id==='gasolinera')pieza.rotation.y=.48+Math.sin(seg*.56)*.21;
    if(id==='muelle')pieza.rotation.z=.116*Math.sin(seg*1.51);
    if(id==='hospital')pieza.rotation.z=seg*1.45;
  }
  animar(0);
  return {root,animar};
}