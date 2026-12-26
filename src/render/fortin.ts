import * as T from 'three';
import {batch, Sculpture as S} from './modelBatch';
import type {MapDef} from '../config';
import {torresFuerte} from '../maps';

type V=[number,number,number];
const oro=0xffac20, borde=0xffdf75, madera=0x9a4829, cedro=0xc4672b, oscuro=0x542a22,
  placa=0x15576a, azul=0x113647, hierro=0x344354, cromo=0x8396a0, rayo=0x4effee;
const pintado=new T.MeshStandardMaterial({vertexColors:true,metalness:.06,roughness:.72,flatShading:true});
const luz=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const tintas:Record<string,[number,number,number]>={
  emisora:[0x158e94,0x155666,0xfbc62c],gasolinera:[0xe95631,0x8e3024,0xffdb62],
  hospital:[0x28a38e,0x155c61,0xf5ebca],muelle:[0x4d83df,0x264782,0x8ffaff],
};
function relieve(s:S,puntos:number[][],color:number,pos:V,escala:number,fondo=.025) {
  const shape=new T.Shape(puntos.map(q=>new T.Vector2(q[0],q[1])));
  shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:fondo,bevelEnabled:false});
  s.shape(g,color,pos,[escala,escala,1]);
}
const zigzag=[[-.03,.82],[.52,.82],[.08,.14],[.52,.14],[-.34,-.88],[-.10,-.1],[-.53,-.1]];
function escudo(p:S,l:S,y:number,z:number,escala:number){
  const perfil=[[0,1.08],[.96,.68],[.82,-.36],[.54,-.74],[0,-1.11],[-.54,-.74],[-.82,-.36],[-.96,.68]];
  for(const [color,k,d] of [[oscuro,1.1,0],[oro,1.04,.034],[borde,1,.062],[0xcb5a17,.85,.085],[0xf09a14,.79,.112]]){
    relieve(p,perfil,color,[0,y,z+d*escala],k*escala,.04*escala);
  }
  relieve(p,zigzag,azul,[0,y,z+.145*escala],escala*.94,.034*escala);
  relieve(l,zigzag,rayo,[0,y,z+.174*escala],escala*.78,.035*escala);
  for(const d of [-1,1])for(const a of [-.35,.52])
    p.cylinder(0x96401a,[d*(a>0?.78:.66)*escala,y+a*escala,z+.13*escala],.055*escala,.06*escala,.06*escala,6,[Math.PI/2,0,0]);
}
function caras(s:S,x:number,z:number,n:number,fn:(v:S,i:number)=>void){
  for(let i=0;i<n;i++){
    const a=new S();fn(a,i);
    for(const g of a.parts)s.parts.push(g.rotateY(i*Math.PI*2/n).translate(x,0,z));
  }
}
function puesto(p:S,l:S,c:[number,number,number]){
  p.box(azul,[0,.36,0],[1.97,.72,1.97]);
  p.box(oscuro,[0,1.35,0],[1.85,1.6,1.85]);
  for(const d of [-1,1])for(const e of [-1,1]){
    p.cylinder(madera,[d*.854,1.22,e*.854],.125,.144,2.4,8);
    for(const y of [.23,1.66,2.19])p.cylinder(hierro,[d*.854,y,e*.854],.155,.155,.14,8);
  }
  for(const [y,h,k,col] of [[.13,.25,2.05,hierro],[.27,.065,2.06,oro],[.49,.39,1.94,c[1]],[1.8,.16,1.93,oscuro],[2.28,.13,1.99,madera]])
    p.box(col,[0,y,0],[k,h,k]);
  caras(p,0,0,4,(a)=>{
    for(let i=0;i<8;i++){
      const x=-.644+i*.184;
      a.box([cedro,0xae562c,0x9c3e1b,0xc96a32][i%4],[x,1.01,.934],[.176,1.38,.068]);
      a.box(0xf39447,[x-.064,1.03,.97],[.012,1.29,.009]);
    }
    for(const x of [-.63,.63]){
      a.box(hierro,[x,.71,.99],[.27,.94,.06],[0,0,Math.sign(x)*.085]);
      a.box(c[0],[x,1.3,1],[.25,.78,.06]);
      for(const y of [.42,.81,1.43])a.beam(cromo,[x,y,1],[x,y,1.065],.041,.033,6);
    }
    for(const y of [.5,1.55])a.box(hierro,[0,y,.99],[1.54,.088,.074]);
    for(const x of [-.66,-.28,.28,.66])a.box(madera,[x,2.035,.989],[.063,.45,.055]);
  });
  caras(l,0,0,4,a=>{
    a.box(0xff9f28,[0,2.035,.939],[1.57,.344,.05]);
    a.box(0xffe26b,[0,2.061,.955],[1.57,.23,.023]);
  });
  for(let i=0;i<4;i++){
    const s=new S(),b=new S();escudo(s,b,1.16,1.02,.52);
    for(const g of s.parts)p.parts.push(g.rotateY(i*Math.PI/2));
    for(const g of b.parts)l.parts.push(g.rotateY(i*Math.PI/2));
  }
  // Cuatro aleros de chapa de perfil cóncavo, con extremos levantados de latón.
  for(const [y,a,b,col,h] of [[2.34,1.45,1.52,oro,.086],[2.475,1.22,1.47,c[1],.21],
    [2.67,.96,1.24,c[0],.22],[2.85,.56,.98,c[0],.15],[2.98,.42,.55,oro,.13]])
    p.cylinder(col,[0,y,0],a,b,h,4,[0,Math.PI/4,0]);
  for(const x of [-1,1])for(const z of [-1,1]){
    const v:V[]=[[x*.37,2.965,z*.37],[x*.75,2.70,z*.75],[x*.97,2.5,z*.97],
      [x*1.107,2.475,z*1.107],[x*1.186,2.577,z*1.186],[x*1.207,2.74,z*1.207]];
    for(let i=0;i<v.length-1;i++)p.beam(i===4?borde:oro,v[i],v[i+1],.084,i===4?.008:.084,6);
  }
  caras(p,0,0,4,a=>{
    for(const x of [-.58,0,.58])a.beam(placa,[x*.47,2.96,.36],[x,2.4,1.05],.024);
  });
  p.cylinder(hierro,[0,3.10,0],.195,.35,.23,8);
  p.cylinder(oro,[0,3.80,0],.037,.049,1.46,8);
  p.oval(borde,[0,4.52,0],[.155,.157,.155]);
}
function torre(p:S,l:S,c:[number,number,number],nieve:boolean){
  p.box(azul,[0,.78,0],[.92,1.56,.92]);
  for(const [y,w,h,col] of [[.17,.99,.34,hierro],[.44,.95,.18,c[1]],[1.09,1,.18,hierro],
    [1.71,1,.18,cedro],[1.865,1.12,.13,oscuro],[1.99,1.09,.13,oro],[2.57,1.09,.15,madera]])
    p.box(col,[0,y,0],[w,h,w]);
  for (const x of [-1,1])for(const z of [-1,1]){
    p.cylinder(cedro,[x*.378,1.33,z*.378],.118,.137,2.42,6);
    p.cylinder(hierro,[x*.378,.59,z*.378],.15,.152,.23,6);
  }
  caras(p,0,0,4,s=>{
    for(const x of [-.25,0,.25])s.box(c[0],[x,1.32,.461],[.234,.59,.041]);
    for(const x of [-.24,0,.24])s.box(madera,[x,2.26,.481],[.043,.58,.051]);
    for(const x of [-.26,.26])s.beam(oro,[x,1.17,.47],[x,1.17,.52],.036,.032,5);
    s.box(madera,[0,.77,.463],[.68,.105,.05],[0,0,.51]);
  });
  l.box(0xffba39,[0,2.27,0],[.903,.43,.903]);
  l.box(0xffed91,[0,2.39,0],[.91,.145,.91]);
  p.cylinder(c[1],[0,2.694,0],.77,.874,.115,4,[0,Math.PI/4,0]);
  p.cylinder(c[0],[0,2.86,0],.41,.79,.26,4,[0,Math.PI/4,0]);
  p.cylinder(nieve?0xf9ffff:oro,[0,3.045,0],.18,.44,.144,4,[0,Math.PI/4,0]);
  p.cylinder(oscuro,[0,3.35,0],.025,.032,.7,6);
  p.oval(oro,[0,3.74,0],[.104,.104,.104]);
}
function banderin(c:number){
  return batch('fuerte:bandera:'+c,s=>{
    // La bandera tiene pliegues reales con perfil de cola de golondrina.
    function tira(x:number,y:number){
      return new T.Vector3(x,y-.05*Math.sin(x*5),.115*Math.sin(5.5*x));
    }
    for(let i=0;i<12;i++){
      const x=i*.1, a=(u:number)=>tira(u,-.19*Math.max(0,(u-.82)/.38)),b=(u:number)=>tira(u,-.57+.19*Math.max(0,(u-.82)/.38));
      const puntos=[a(x),b(x),a(x+.1),b(x),b(x+.1),a(x+.1)];
      const g=new T.BufferGeometry().setFromPoints(puntos);g.computeVertexNormals();
      s.shape(g,i<1?0xeb9714:c,[0,0,0],[1,1,1]);
    }
    for(const v of [1,-1])relieve(s,zigzag,0x142646,[.44,-.30,v>0?.122:-.043],.255,.008);
  },luz,true);
}
/** Muro bajo destructible de una casilla. Se agrupa entre todas las posiciones. */
export function parapeto(id:string,mat?:T.Material){
  const group=new T.Group(),c=tintas[id]??tintas.emisora;
  const panel=batch('fuerte:pared:'+id,p=>{
    p.box(oscuro,[0,.405,0],[.984,.8,.42]);
    for(let i=-2;i<=2;i++){
      const x=i*.19;
      p.box((i===0?c[0]:i%2===0?madera:cedro),[x,.53,0],[.18,.86+(i%2?-.06:.04),.485],[0,0,i*.012]);
    }
    for(const d of [-1,1]){
      p.box(c[1],[0,.46,d*.260],[.82,.38,.07]);
      p.box(c[0],[0,.7,d*.262],[.89,.12,.08]);
      p.box(hierro,[0,.24,d*.26],[.94,.09,.07]);
      for(const x of [-.32,.32])p.beam(oro,[x,.476,d*.295],[x,.476,d*.32],.042,.034,5);
      p.box(0xd08447,[d*.41,.59,0],[.136,1.02,.612],[0,0,-d*.058]);
      for(const y of [.27,.87])p.box(hierro,[d*.41,y,0],[.16,.116,.64]);
    }
    p.box(0xf09f4e,[0,.98,0],[.9,.075,.547]);
  },mat??pintado);
  const base=batch('fuerte:sacos:'+id,p=>{
    for(const d of [-1,1])for(const x of [-1,1]){
      p.shape(new T.IcosahedronGeometry(.5,0),x>0?0xc99c60:0xeac385,[x*.226,.131,d*.329],[.588,.319,.4],[0,.03*d,.08*x]);
    }
  },mat??pintado);
  group.add(panel,base);
  return group;
}
/** Realiza el núcleo y las torres con solo dos lotes rígidos y cinco banderas. */
export function crearFortin(m:MapDef){
  const root=new T.Group();root.name='Bastión del Rayo';
  const c=tintas[m.id]??tintas.emisora, torres=torresFuerte(m);
  const x=m.radio.x+1,z=m.radio.y+1;
  function esculpir(dst:S,encendido:boolean){
    const p=new S(),l=new S();puesto(p,l,c);
    for(const g of (encendido?l:p).parts)dst.parts.push(g.translate(x,0,z));
    for(const t of torres){
      const a=new S(),b=new S();torre(a,b,c,!!m.tema.nieve);
      for(const g of (encendido?b:a).parts)dst.parts.push(g.translate(t.x+.5,0,t.y+.5));
      for(const g of (encendido?a:b).parts)g.dispose();
    }
    for(const g of (encendido?p:l).parts)g.dispose();
  }
  const main=batch('fuerte:edificios:'+m.id,s=>esculpir(s,false),pintado);
  const glass=batch('fuerte:vidrio:'+m.id,s=>esculpir(s,true),luz,true);
  root.add(main,glass);
  const velas=[...torres.map(q=>[q.x+.5,3.674,q.y+.5,.64]),[x,4.45,z,1.17]].map(([u,y,v,t])=>{
    const vela=banderin(c[2]);vela.position.set(u,y,v);vela.scale.setScalar(t);root.add(vela);return vela;
  });
  return {root,animar(t:number,tactica:boolean){
    root.scale.y=tactica ? .48 : 1;
    velas.forEach((v,i)=>{v.rotation.y=-.72+Math.sin(t*2.35+i*.41)*.27;v.rotation.x=.1*Math.sin(t*3+i*.7);v.visible=!tactica});
  }};
}
