import * as T from 'three';
import { Art, type Ink, PI, TAU, type V } from './taller';
import { cases, distance, homes, pads, type Point } from '../../vallepino';
import type { Air } from '../../sim/emision';

const dark='#241d38',navy='#253752',gold='#ffb126',brass='#a8542d',cream='#ffe3a7',red='#f4432a',
  glow='!ffdc52',blue='#218ba6',cyan='!74fbff',lilac='!f696ff',mint='#3ddfc7',grape='#783d98';
const sides=[-1,1];
const {sin,cos}=Math;
function drum(a:Art,from:number,to:number,r:number,end:number,color:string,n=12){
  a.pole([0,from,0],[0,to,0],r,end,color,n);
}
/** Moldura con esquinas recortadas. El segundo contorno marca el bisel. */
function casing(a:Art,w:number,d:number,lo:number,hi:number,c:string,bevel=.035){
  const u=w*.5,v=d*.5,r=Math.min(u,v)*.24;
  const ring=(y:number,b:number):V[]=>[
    [-u+r,y,-v+b],[u-r,y,-v+b],[u-b,y,-v+r],[u-b,y,v-r],
    [u-r,y,v-b],[-u+r,y,v-b],[-u+b,y,v-r],[-u+b,y,-v+r]
  ];
  const base=ring(lo,0),lip=ring(hi-bevel,0),top=ring(hi,bevel);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    a.quad(base[i],lip[i],lip[j],base[j],c);
    a.quad(lip[i],top[i],top[j],lip[j],c);
    a.tri([0,lo,0],base[i],base[j],c);
    a.tri([0,hi,0],top[j],top[i],c);
  }
}
function chest(open:boolean){
  const a=new Art(true),{box,pole}=a;
  const enamel=open?'#30859c':'#ff9220',edge=open?navy:brass,light=open?'#7aa6b8':glow;
  // Maletín de gira con cantoneras, cinchas, alojamiento y bornes interiores.
  casing(a,1.396,.941,.046,.258,navy);
  casing(a,1.35,.872,.25,.562,enamel);
  casing(a,1.392,.915,.532,.641,dark,.026);
  for(const s of sides){
    box(0,.642,s*.409,1.322,.121,.092,edge);
    box(s*.629,.647,0,.097,.128,.795,edge);
    box(s*.468,.375,0,.114,.562,.928,edge);
    box(s*.468,.56,.487,.155,.191,.076,navy);
    box(s*.468,.56,.527,.114,.093,.027,cream);
    box(s*.468,.505,.529,.067,.028,.031,gold);
    box(s*.612,.136,0,.182,.171,.873,dark);
    box(s*.669,.365,0,.037,.13,.284,navy);
    box(s*.691,.365,0,.022,.033,.184,light);
    // Muescas del cargador que sólo se ven al abrir la tapa.
    box(s*.275,.648,0,.438,.024,.232,navy);
    box(s*.487,.671,0,.038,.045,.116,gold);
    pole([s*.466,.7,-.421],[s*.206,.7,-.421],.057,.057,brass);
  }
  pole([0,.381,.443],[0,.381,.491],.237,.223,gold,12);
  pole([0,.381,.489],[0,.381,.51],.192,.192,navy,12);
  box(0,.381,.52,.245,.068,.025,light);
  if(!open)box(0,.381,.52,.068,.245,.024,light);
  a.bone=1;
  casing(a,1.414,.953,.707,.805,open?dark:glow,.018);
  casing(a,1.376,.915,.805,1.003,enamel,.06);
  casing(a,.761,.477,.998,1.033,navy,.013);
  box(0,.696,0,1.14,.033,.686,navy);
  for(const s of sides){
    box(s*.467,.871,0,.105,.268,.932,edge);
    box(s*.22,1.068,0,.091,.195,.123,gold);
    box(s*.469,.825,.486,.146,.114,.053,cream);
    box(s*.459,.673,0,.071,.047,.541,blue);
    box(0,.673,s*.239,.962,.047,.065,blue);
    box(s*.272,.674,0,.042,.044,.214,brass);
  }
  box(0,1.153,0,.406,.096,.117,dark);
  box(0,1.198,0,.247,.015,.096,blue);
  // Pila agotada en relieve por dentro, reconocible aun de noche.
  box(0,.668,.096,.545,.052,.04,cream);box(0,.668,-.096,.545,.052,.04,cream);
  box(.303,.667,0,.055,.05,.101,cream);box(-.202,.664,0,.069,.056,.118,red);
  return a.geometry();
}
function battery(){
  const a=new Art();
  drum(a,-.276,-.207,.156,.198,dark,10);
  drum(a,-.222,.096,.191,.191,blue,10);
  drum(a,-.188,-.161,.195,.195,cyan,10);
  drum(a,.067,.214,.199,.199,gold,10);
  drum(a,.168,.229,.204,.188,glow,10);
  drum(a,.227,.294,.091,.082,cream,8);
  for(let i=0;i<4;i++){
    a.place(0,0,0,i*PI*.5);
    a.box(0,-.045,.185,.126,.038,.025,cyan);
    a.box(0,-.045,.186,.038,.126,.025,cyan);
  }
  return a.geometry();
}

function horn(){
  const a=new Art(true),{box,pole}=a;
  drum(a,0,.101,.517,.473,navy,10);
  drum(a,.089,.147,.471,.406,gold,10);
  casing(a,.588,.51,.144,.49,red);
  for(const s of sides){
    box(0,.307,s*.257,.354,.184,.023,dark);
    for(let i=-1;i<=1;i++)box(.092*i,.307,s*.275,.043,.125,.02,glow,0,-.28);
    box(s*.304,.279,0,.053,.273,.294,brass);
  }
  drum(a,.456,.856,.11,.094,navy,8);
  drum(a,.532,.612,.14,.133,cream,8);
  a.bone=1;
  // Dos trompetas huecas, con el labio, la garganta y el diafragma separados.
  const profile:[number,number,string][]=[
    [.096,.083,navy],[.226,.112,brass],[.36,.144,red],[.54,.249,red],
    [.637,.338,cream],[.701,.353,gold],[.721,.299,glow],
    [.642,.272,dark],[.507,.161,brass],[.466,.085,dark],[.506,0,glow]
  ];
  for(const s of sides){
    const section=(k:number,t:number):V=>{
      const [x,r]=profile[k];
      return [s*(x-r*.202*cos(t)),.853+x*.202+r*cos(t),r*sin(t)*s];
    };
    for(let k=1;k<profile.length;k++)for(let j=0;j<10;j++){
      const u=TAU*j/10,v=TAU*(j+1)/10,c=profile[k][2];
      const p=section(k-1,u),q=section(k-1,v),r=section(k,v),b=section(k,u);
      a.tri(p,q,b,c);if(k!==profile.length-1)a.tri(q,r,b,c);
    }
    pole([s*.108,.884,0],[s*.202,.901,0],.146,.146,gold);
  }
  drum(a,.721,1.064,.164,.161,navy,8);
  drum(a,1.031,1.096,.191,.185,gold,8);
  drum(a,1.086,1.224,.145,.116,'!ff6141',8);
  drum(a,1.224,1.267,.111,.066,glow,8);
  return a.geometry();
}

/** Tubo continuo de sección hexagonal. El extremo inferior queda sujeto a la
 * plataforma y el superior acompaña el plato si se estira la espiral. */
const coilHeight=.397;
function spring(a:Art,upgraded:boolean){
  const n=26,turn=TAU*2.15;
  const point=(i:number,j:number):V=>{
    const t=turn*i/n,u=TAU*j/6,r=.339+.043*cos(u);
    return [r*cos(t),.19+coilHeight*i/n+.043*sin(u),r*sin(t)];
  };
  a.bone=2;
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
    const t=turn*(i+.5)/n,u=TAU*(j+.5)/6;
    a.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
      j===1?cream:j===4?brass:upgraded&&j===0?glow:gold,[cos(t)*cos(u),sin(u),sin(t)*cos(u)]);
  }
  if(upgraded)for(const s of sides){
    a.pole([s*.509,.187,0],[s*.509,.597,0],.065,.047,cream,6);
    a.pole([s*.509,.187,0],[s*.509,.367,0],.091,.081,brass,6);
  }
  a.bone=1;
  drum(a,.556,.606,.676,.793,navy);
  drum(a,.605,.691,.795,.795,gold);
  drum(a,.67,.727,.787,.718,red);
  drum(a,.717,.736,.616,.616,navy);
  for(const s of sides)for(const z of upgraded?[-.177,.164]:[0])
    a.quad([0,.739,z-.217],[s*.395,.739,z+.068],[s*.34,.739,z+.201],[0,.739,z-.037],glow,[0,1,0]);
  for(let i=0;i<8;i++){
    const t=TAU*i/8;
    a.disc(sin(t)*.668,.7275,cos(t)*.668,.037,.037,cream,6);
  }
}

function foam(a:Art,upgraded:boolean){
  drum(a,.189,.294,.796,.764,blue);
  drum(a,.268,.309,.735,.733,mint);
  drum(a,.29,.422,.557,.434,navy,10);
  if(upgraded)for(const s of sides){
    a.place(s*.72,0,0);
    drum(a,.209,.676,.133,.145,blue,8);
    drum(a,.517,.63,.151,.147,cyan,8);
    drum(a,.637,.693,.148,.131,gold,8);
    drum(a,.69,.748,.135,.087,blue,8);
  }
  a.place();
  a.bone=1;
  drum(a,.303,.621,.233,.21,blue,10);
  drum(a,.513,.6,.249,.253,gold,10);
  drum(a,.594,.659,.221,.194,navy,10);
  drum(a,.647,.693,.123,.114,cyan,8);
  for(let j=0;j<6;j++){
    const t=j*TAU/6;
    a.disc(.16*sin(t),.66,.16*cos(t),.023,.024,cyan,5);
  }
  a.bone=2;
  // Las burbujas alternan tamaños y reflejos para conservar volumen en la noche.
  for(let i=0;i<8;i++){
    const t=i*TAU/8,r=i%2?.157:.223,x=.493*cos(t),z=.493*sin(t);
    a.ball(x,.379,z,r,r,r,i%2?'#92edff':mint,8,5);
    if(!(i%2))for(const s of sides)
      a.ball(x-.068,.536,z+s*.133,.055,.046,.049,'!edfffa',5,3);
  }
  if(upgraded)for(let i=0;i<4;i++){
    const t=i*PI/2+.781;
    a.ball(.397*cos(t),.529,.397*sin(t),.129,.134,.129,'#79efff',7,4);
    a.ball(.397*cos(t)-.055,.622,.397*sin(t)+.064,.034,.033,.031,'!edfffa',5,3);
  }
}

function speaker(a:Art,upgraded:boolean){
  drum(a,.187,.305,.614,.531,grape,10);
  drum(a,.285,.433,.343,.211,navy,10);
  drum(a,.402,.605,.183,.183,gold,8);
  a.bone=1;
  casing(a,.954,.624,.54,1.525,dark,.061);
  for(const s of sides){
    a.box(s*.451,1.033,0,.088,.869,.632,grape);
    for(const y of [.631,1.401])a.box(s*.451,y,0,.102,.107,.639,gold);
    a.box(s*.499,1.011,0,.014,.218,.268,navy);
    a.box(s*.512,1.011,0,.023,.053,.217,lilac);
    const at=(d:number):V=>[0,1.026,s*d];
    a.pole(at(.294),at(.361),.419,.409,navy,12);
    a.pole(at(.358),at(.409),.39,.388,lilac,12);
    a.pole(at(.402),at(.431),.331,.318,grape,12);
    a.pole(at(.422),at(.454),.268,.26,dark,12);
    a.pole(at(.448),at(.486),.151,.131,cream,10);
    a.pole(at(.478),at(.499),.111,.089,cyan,10);
    if(upgraded){
      // Dos tweeters laterales, protegidos por sendos aros de latón.
      a.box(s*.571,1.285,0,.268,.386,.421,grape);
      for(const front of sides){
        const tweeter=(d:number):V=>[s*.583,1.292,front*d];
        a.pole(tweeter(.197),tweeter(.252),.17,.169,gold,8);
        a.pole(tweeter(.248),tweeter(.273),.133,.118,navy,8);
        a.pole(tweeter(.267),tweeter(.292),.092,.085,lilac,8);
      }
    }
  }
  a.bone=2;
  for(let i=-2;i<=2;i++){
    const y=.088+.165*cos(i*.98);
    a.box(i*.122,1.517+y*.5,0,.071,y,.121,upgraded?glow:lilac);
  }
}

function platform(kind:number,lv:number){
  const a=new Art(true),improved=lv===2;
  const color=[glow,cyan,lilac][kind];
  drum(a,.096,.176,1.044,1.008,navy);
  drum(a,.17,.211,.882,.863,dark);
  for(let i=0;i<8;i++){
    const t=i*PI/4;
    a.place(sin(t)*.946,0,cos(t)*.946,t);
    a.box(0,.176,0,.279,.082,.135,color);
    if(improved&&i%2===0){
      a.box(0,.176,0,.396,.124,.205,brass);
      for(const s of sides)a.box(s*.091,.22,.022,.111,.077,.202,glow);
    }
  }
  a.place();
  if(kind===0)spring(a,improved);
  else if(kind===1)foam(a,improved);
  else speaker(a,improved);
  return a.geometry();
}

type Prop={mesh:T.SkinnedMesh;action:T.Bone;detail:T.Bone};
const sat=(x:number)=>Math.max(0,Math.min(1,x));
// La simulación deja pasar a los operadores. Cuando pisan un objeto, se
// repliega de manera gradual para que no atraviese los brazos ni la cabeza.
function clearance(s:Air,at:Point,r:number){
  let d=r*r;
  for(const p of s.crew)if(p.online){
    const x=p.x-at.x,z=p.z-at.z;d=Math.min(d,x*x+z*z);
  }
  const u=Math.sqrt(d)/r;
  return u*u*(3-2*u);
}

/** Tres huesos rígidos por objeto articulado. Una llamada dibuja la base,
 * la parte móvil y su detalle. Se comparte geometría, no animación. */
export class Items{
  readonly group=new T.Group();
  private readonly lid=[chest(false),chest(true)];
  private readonly power=battery();
  private readonly alarm=horn();
  private readonly bases=Array.from({length:6},(_,i)=>platform(i%3,Math.floor(i/3)+1));
  private readonly boxes:Prop[]=[];
  private readonly batteries:T.Mesh[]=[];
  private readonly pads:Prop[]=[];
  private readonly horns:Prop[]=[];
  private readonly opened=new Float32Array(cases.length).fill(-1);
  constructor(private ink:Ink){
    cases.forEach((p,i)=>{
      const box=this.mount(this.lid[0],[0,.707,-.434]);
      box.mesh.position.set(p.x,.011,p.z);box.mesh.rotation.y=homes[i].yaw;
      this.boxes.push(box);
      const b=new T.Mesh(this.power,ink.hero);b.position.set(p.x,1.71,p.z);
      this.batteries.push(b);this.group.add(b);
    });
    for(const at of pads){
      const pad=this.mount(this.bases[0],[0,.189,0]);pad.mesh.position.set(at.x,0,at.z);
      this.pads.push(pad);
    }
    for(let i=0;i<8;i++)this.horns.push(this.mount(this.alarm,[0,.707,0]));
  }
  private mount(geo:T.BufferGeometry,pivot:V):Prop{
    const mesh=new T.SkinnedMesh(geo,this.ink.cast);
    const root=new T.Bone(),action=new T.Bone(),detail=new T.Bone();
    mesh.add(root);root.add(action,detail);
    action.position.set(...pivot);detail.position.y=.19;
    mesh.bind(new T.Skeleton([root,action,detail]));
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.86,0),1.56);
    mesh.visible=false;this.group.add(mesh);
    return {mesh,action,detail};
  }
  update(s:Air,p:Point,t:number,calm=false){
    this.boxes.forEach(({mesh:m,action},i)=>{
      const near=distance(p,cases[i])<24,open=!s.boxes[i],b=this.batteries[i];
      if(!open)this.opened[i]=-1;
      else if(this.opened[i]<0)this.opened[i]=t;
      m.visible=near;b.visible=false;
      if(!near)return;
      const f=open?(calm?1:sat((t-this.opened[i])/.336)):0;
      const lift=1-(1-f)**3;
      const clear=clearance(s,cases[i],.863);
      m.scale.y=.462+.538*clear;
      action.rotation.x=-1.85*lift-.13*sin(PI*f);
      m.geometry=this.lid[+(lift>.49)];
      b.visible=f<1&&(s.track>=0||s.playlist.length>=3);
      if(!b.visible)return;
      b.position.y=1.727+.894*(1-clear)+(calm?0:.119*sin(t*2.9+i)+lift*(.29+clear*.55));
      b.rotation.set(.122,calm?homes[i].yaw:t*1.91+i,.112);
      b.scale.setScalar((i>=8?1.13:1)*(1-f*f));
    });
    this.pads.forEach(({mesh:m,action,detail},i)=>{
      const d=s.fields[i];
      m.visible=d.level>0;
      if(!m.visible)return;
      const at=pads[i],kind=d.kind;
      m.geometry=this.bases[kind+(d.level-1)*3];
      const beat=sin(PI*sat(d.flash/.36))*(calm?.24:1);
      const idle=calm?0:sin(t*3+i);
      const clear=clearance(s,at,.92);
      m.scale.y=.336+.664*clear;m.position.y=.096*(1-m.scale.y);
      m.rotation.y=-PI/2*at.lane+PI;
      action.position.y=.189;action.scale.setScalar(1);
      detail.position.y=.19;detail.scale.setScalar(1);
      if(kind===0){
        const lift=.405*beat;
        action.position.y+=lift;detail.scale.y=1+lift/coilHeight;
      }else if(kind===1){
        action.position.y+=beat*.122;
        detail.position.y+=beat*.134+.022*idle;
        detail.scale.setScalar(1+beat*.132+.037*idle);
      }else{
        m.rotation.y+=idle*.134;
        action.position.y-=beat*.064;
        action.scale.z=1+beat*.206;
        detail.scale.y=1+beat*.72+.16*idle;
        detail.position.y-=beat*.064+(detail.scale.y-1)*1.327;
      }
    });
    // De día la recarga (3,5 s) permite que se solapen dos señales durante
    // 1,2 s. Reservamos ocho y sólo ampliamos si se da ese caso.
    while(this.horns.length<Math.min(16,s.horns.length))
      this.horns.push(this.mount(this.alarm,[0,.707,0]));
    this.horns.forEach(({mesh:m,action},i)=>{
      const h=s.horns[i];m.visible=!!h;if(!h)return;
      const phase=t*3+h.owner*.818;
      m.position.set(h.x,.034,h.z);
      const f=calm?1:sat(Math.min(h.age/.29,(4.73-h.age)/.153));
      m.scale.setScalar((.23+.77*f)*(.47+.53*clearance(s,h,.864)));
      action.rotation.set(0,calm?.49:.38+.68*sin(phase),calm?0:.096*sin(phase*4));
    });
  }
  dispose(){
    const mounted=new Set<T.BufferGeometry>();
    for(const {mesh} of [...this.boxes,...this.pads,...this.horns]){
      mounted.add(mesh.geometry);mesh.skeleton.dispose();
    }
    // Stage libera las geometrías montadas al recorrer la escena.
    for(const geo of [...this.lid,...this.bases])if(!mounted.has(geo))geo.dispose();
  }
}
export class BlobShadows{
  mesh:T.InstancedMesh;
  private matrix=new T.Matrix4();
  constructor(){
    const geo=new T.PlaneGeometry(2,2);geo.rotateX(-PI*.5);
    this.mesh=new T.InstancedMesh(geo,new T.ShaderMaterial({
      depthWrite:false,transparent:true,
      vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;void main(){float k=dot(v,v);gl_FragColor=vec4(.072,.037,.166,.72*(1.-smoothstep(.31,1.,k)));}`
    }),32);
    this.mesh.frustumCulled=false;this.mesh.count=0;this.mesh.renderOrder=1;
  }
  add(p:Point,size:number){
    const m=this.matrix.makeScale(.753*size,1,.524*size);
    const y=pads.some(q=>distance(q,p)<1.07)?.111:.049;
    m.setPosition(p.x,y,p.z+.022);
    this.mesh.setMatrixAt(this.mesh.count++,m);
  }
  apply(){this.mesh.instanceMatrix.needsUpdate=true}
}
