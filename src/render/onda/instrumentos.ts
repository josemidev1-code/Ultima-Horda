import { Mesh } from 'three';
import type { Air } from '../../sim/emision';
import type { Actor } from './reparto';
import { Art, type Ink, TAU, type V } from './taller';

const gunmetal='#21203b',rubber='#371e3a',brass='#ffa329',ivory='#ffecb4';
const tomato='#ff401a',wine='#ae2041',lemon='!ffe34c',ice='!7dffff';
const indigo='#4b35a9',violet='#9564fc',ceramic='#bcedff',blue='!20ceff';
const sides=[-1,1];
// El eje local -Z sigue el cañón del lanzadiscos en reparto.operator.
const slope=.236,axis=-Math.atan(slope),length=Math.hypot(1,slope);
const z=(d:number)=>-d*length;
const center=(d:number):V=>[0,0,z(d)];
function sleeve(a:Art,from:number,to:number,r:number,end:number,color:string,n=10){
  a.pole(center(from),center(to),r,end,color,n);
}

function turntable(){
  const shell=new Art(),vinyl=new Art();
  // Tocadiscos portátil. El plato se inclina hacia quien lo lleva.
  const sea='#04888e',black='#171931',amber='#ffba31';
  sleeve(shell,.481,.597,.125,.146,sea);
  sleeve(shell,.551,.59,.148,.148,amber);
  sleeve(shell,.594,1.108,.147,.124,gunmetal);
  shell.box(0,.034,z(.858),.422,.144,.461,sea);
  shell.box(0,.118,z(.852),.447,.086,.463,amber,0,0,.127);
  shell.box(0,.167,z(.852),.44,.024,.452,black,0,0,.127);
  shell.box(0,.137,z(.563),.156,.098,.091,black);
  shell.box(0,.145,z(.514),.097,.03,.016,ice);
  for(const s of sides){
    shell.box(s*.209,.032,z(.882),.051,.095,.341,gunmetal);
    shell.box(s*.234,.033,z(.94),.013,.028,.169,ice);
    shell.pole([s*.221,.033,z(.774)],[s*.243,.033,z(.774)],.042,.035,amber);
  }
  // Cuello estriado y embocadura de expulsión aplastada.
  sleeve(shell,1.058,1.11,.151,.154,amber);
  sleeve(shell,1.106,1.174,.149,.159,ice);
  sleeve(shell,1.158,1.243,.174,.183,sea);
  sleeve(shell,1.214,1.274,.186,.185,amber);
  sleeve(shell,1.273,1.291,.161,.157,black);
  shell.box(0,0,z(1.283),.428,.127,.106,black);
  shell.box(0,0,z(1.338),.374,.073,.018,ice);
  shell.box(0,0,z(1.348),.334,.039,.013,gunmetal);
  for(const s of sides)shell.box(s*.194,0,z(1.241),.067,.157,.16,amber);
  // Brazo de lectura y contrapeso de latón.
  shell.pole([.173,.126,z(.689)],[.173,.24,z(.689)],.037,.031,gunmetal);
  shell.pole([.173,.24,z(.689)],[.129,.246,z(.887)],.014,.014,ivory,6);
  shell.box(.116,.238,z(.911),.055,.042,.063,tomato,.24);
  vinyl.pole([0,-.013,0],[0,.009,0],.204,.204,black,18);
  vinyl.pole([0,-.006,0],[0,.003,0],.21,.21,'!52ffdf',18,false);
  vinyl.disc(0,.01,0,.09,.09,amber,14);
  vinyl.disc(0,.012,0,.062,.062,tomato,12);
  vinyl.pole([0,.012,0],[0,.038,0],.02,.016,ivory,7);
  for(const s of sides){
    vinyl.tile(.148*s,.011,0,.089,.036,ice,.13);
    vinyl.tile(.146*s,.011,.044*s,.089,.018,'#417098',.27);
  }
  return [shell.geometry(),vinyl.geometry()] as const;
}

function boom(){
  const shell=new Art(),cone=new Art();
  sleeve(shell,.5,.61,.124,.165,wine);
  sleeve(shell,.577,.789,.17,.17,tomato);
  sleeve(shell,.71,.764,.179,.179,brass);
  sleeve(shell,.785,.948,.148,.156,rubber);
  for(const d of [.802,.875])sleeve(shell,d,d+.035,.156,.159,lemon);
  // Caja del vúmetro de la culata, orientada hacia el jugador.
  shell.box(0,.122,z(.629),.244,.134,.198,gunmetal);
  shell.box(0,.194,z(.629),.211,.022,.193,brass);
  for(let i=-2;i<=2;i++){
    const h=[.046,.072,.095,.052,.076][i+2];
    shell.box(i*.036,.079+h*.5,z(.525),.021,h,.018,i===0?'!ff7242':lemon);
  }
  for(const s of sides){
    shell.box(s*.157,.007,z(.668),.052,.124,.108,rubber);
    shell.pole([s*.179,0,z(.668)],[s*.202,0,z(.668)],.05,.043,ivory);
  }
  // Campana ovalada con labio de latón y un altavoz hundido en el centro.
  // El perfil se cierra hacia dentro para que también se lea de frente.
  const profile:[number,number,number,string][]=[
    [.909,.151,0,rubber],[1.013,.185,0,wine],[1.063,.207,0,ivory],
    [1.209,.271,-.02,tomato],[1.36,.342,-.086,tomato],
    [1.39,.359,-.096,rubber],[1.46,.364,-.103,brass],
    [1.494,.342,-.103,ivory],[1.494,.295,-.103,gunmetal],
    [1.455,.27,-.103,lemon],[1.371,.236,-.088,rubber],
    [1.322,.135,-.077,gunmetal],[1.361,.115,-.077,brass],
    [1.405,.074,-.077,tomato],[1.416,0,-.077,lemon]
  ];
  const section=(k:number,t:number):V=>{
    const [d,r,y]=profile[k];return [r*Math.cos(t),y+.766*r*Math.sin(t),z(d)];
  };
  for(let i=0;i<14;i++){
    const a=TAU*(i+.5)/14,b=TAU*(i+1.5)/14;
    for(let k=1;k<profile.length;k++){
      const color=k===4&&i%2===0?'#f73a21':profile[k][3];
      const p=section(k-1,a),q=section(k-1,b),r=section(k,b),s=section(k,a);
      cone.tri(p,s,q,color);
      if(k<profile.length-1)cone.tri(q,s,r,color);
    }
    if(i%2===0){
      const c=(a+b)*.5;
      cone.ball(.303*Math.cos(c),-.053+.231*Math.sin(c),z(1.283),.022,.022,.025,brass,5,3);
    }
  }
  return [shell.geometry(),cone.geometry()] as const;
}

function spark(){
  const shell=new Art(),rotor=new Art();
  // Aisladores, devanado luminoso y dos horquillas con contactos de cobre.
  sleeve(shell,.495,.602,.119,.157,indigo,8);
  sleeve(shell,.598,.672,.16,.164,violet,8);
  sleeve(shell,.67,1.083,.125,.125,blue);
  for(const d of [.706,.801,.896,.991]){
    sleeve(shell,d,d+.038,.176,.176,indigo);
    sleeve(shell,d+.007,d+.03,.18,.18,ice);
  }
  sleeve(shell,1.037,1.172,.163,.189,ceramic);
  sleeve(shell,1.125,1.296,.196,.181,indigo);
  sleeve(shell,1.156,1.201,.202,.202,violet);
  sleeve(shell,1.278,1.319,.182,.145,ice);
  sleeve(shell,1.319,1.477,.116,.067,gunmetal);
  shell.ball(0,0,z(1.486),.079,.079,.084,'!edfffa',8,5);
  shell.box(0,.144,z(.584),.14,.097,.147,gunmetal);
  shell.box(0,.155,z(.507),.107,.046,.017,ice);
  for(const s of sides){
    const base:V=[s*.141,0,z(1.138)],elbow:V=[s*.253,.044,z(1.266)],tip:V=[s*.222,.073,z(1.523)];
    shell.pole(base,elbow,.081,.074,gunmetal,6);
    shell.pole(elbow,tip,.065,.037,brass,6);
    shell.ball(...elbow,.078,.078,.079,violet,6,4);
    shell.ball(...tip,.064,.064,.068,ice,7,4);
    shell.pole(tip,[s*.172,.059,z(1.602)],.046,.009,ceramic,6);
    // Escobillas opuestas que giran alrededor del solenoide sin tapar la mira.
    rotor.box(s*.188,0,z(.855),.045,.071,.38,gunmetal);
    rotor.box(s*.213,0,z(.849),.018,.039,.249,violet);
    rotor.box(s*.189,0,z(.695),.074,.095,.089,brass);
    rotor.box(s*.189,0,z(.65),.058,.064,.016,ice);
  }
  return [shell.geometry(),rotor.geometry()] as const;
}

/** Dos piezas rígidas por instrumento. Los ocho operadores comparten las
 * geometrías y solo se dibuja el instrumento que cada cual lleva en la mano. */
export class Instrumentos{
  private readonly models:{disc:Mesh;bass:Mesh;coil:Mesh}[];
  private last=0;
  constructor(ink:Ink,actores:Actor[]){
    const disc=turntable(),bass=boom(),coil=spark();
    this.models=actores.map((actor,i)=>{
      const mount=(pair:ReturnType<typeof boom>,name:string)=>{
        const body=new Mesh(pair[0],ink.hero);
        body.name=name;body.position.set(.18,1.531-.97,0);body.rotation.y=axis;
        body.add(new Mesh(pair[1],ink.hero));body.visible=false;
        actor.bones[1].add(body);return body;
      };
      const deck=mount(disc,'Lanzadiscos'),tesla=mount(coil,'Chispero');
      deck.children[0].position.set(0,.195,z(.852));
      deck.children[0].rotation.set(.127,.9*i,0);
      tesla.children[0].rotation.z=i*1.3;
      return {disc:deck,bass:mount(bass,'Bajo Boom'),coil:tesla};
    });
  }
  update(s:Air,t:number){
    // Los rotores aceleran al disparar y conservan la fase al soltar el botón.
    const dt=Math.max(0,Math.min(.11,t-this.last));
    this.last=t;
    for(let i=0;i<this.models.length;i++){
      const {disc,bass,coil}=this.models[i],p=s.crew[i];
      disc.visible=!!p?.online&&p.weapon===0;
      bass.visible=!!p?.online&&p.weapon===1;
      coil.visible=!!p?.online&&p.weapon===2;
      if(disc.visible)disc.children[0].rotation.y+=dt*(2.5+Math.min(1,p.gun*5)*4.7);
      if(bass.visible){
        const cone=bass.children[0],age=Math.max(0,.84/(1+.3*p.upgrades[2])-p.gun);
        const punch=p.gun>0?Math.exp(-age*15):0;
        cone.position.z=.043*punch;
        const swell=1+.088*punch;
        cone.scale.set(swell,1+.019*punch,1);
      }
      if(coil.visible)coil.children[0].rotation.z+=dt*(1.72+Math.min(1,p.gun*2.1)*4.1);
    }
  }
}
