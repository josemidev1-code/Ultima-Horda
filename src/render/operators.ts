import { SkeletalActor } from './skeletalActor';
import { inkMaterial } from './cartoon';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry } from 'three';
import { batch, type Sculpture } from './modelBatch';


const looks = [
  { suit:0x564f73, shell:0xee8140, fabric:0xa44b41, lining:0x603e54, skin:0xe6a57d, blush:0xbf775b,
    hair:0x874a38, trim:0xffd084, shoulder:.252, hips:.13, leg:.50, chest:.51, face:.352, reach:.61 },
  { suit:0x314d79, shell:0x2dabae, fabric:0x268280, lining:0x394965, skin:0xb27958, blush:0x88503a,
    hair:0x3b314e, trim:0xc2ec99, shoulder:.199, hips:.107, leg:.565, chest:.43, face:.329, reach:.55 },
] as const;
type Look=(typeof looks)[number];

// Aros horizontales: tela entallada y mandíbula, con normales continuas.
// +X mira al frente, Y es altura y Z va de hombro a hombro.
function perfil(filas:readonly (readonly [number,number,number,number])[], lados=9){
  const pos:number[]=[],ix:number[]=[];
  for(const [y,x,rx,rz] of filas)for(let k=0;k<lados;k++){
    const t=k*Math.PI*2/lados;pos.push(x+rx*Math.cos(t),y,rz*Math.sin(t));
  }
  for(let n=0;n<filas.length-1;n++)for(let k=0;k<lados;k++){
    const a=n*lados+k,b=n*lados+(k+1)%lados;ix.push(a,a+lados,b,b,a+lados,b+lados);
  }
  for(let k=1;k<lados-1;k++){const a=(filas.length-1)*lados;ix.push(0,k,k+1,a,a+k+1,a+k);}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g;
}

function chaquetaTecnico(m:Sculpture,v:Look){
  // Chaqueta mandarina sobre camisa azul petróleo, cuello abierto y bajo de lona.
  m.shape(perfil([[0,0,.148,.176],[.095,.008,.179,.221],[.19,.02,.192,.204],
    [.33,.014,.196,.262],[.425,-.012,.158,.247],[.468,.012,.104,.167]]),
    0xd78148,[0,.016,0],[1,1,1]);
  m.shape(perfil([[0,.01,.155,.188],[.065,.017,.19,.228],[.125,.012,.18,.219]]),
    0x375667,[0,.022,0],[1,1,1]);
  // Cierre de la chaqueta y tirantes de cincha plana con ribetes claros.
  m.box(0x754539,[.207,.236,0],[.019,.205,.033],[0,0,.045]);
  m.box(0xdac79a,[.22,.286,0],[.013,.052,.016],[0,0,.045]);
  for(const lado of [-1,1]){
    m.box(0x263e50,[-.013,.449,lado*.153],[.247,.044,.074],[0,0,.015]);
    m.box(0xd2bc8e,[-.013,.473,lado*.171],[.214,.007,.012]);
    m.box(0x375469,[-.132,.377,lado*.153],[.048,.164,.073],[0,0,-.23]);
    m.box(0x273f53,[.142,.374,lado*.139],[.053,.190,.073],[lado*.09,0,.41]);
    m.box(0x2d4859,[.181,.277,lado*.117],[.047,.139,.068],[lado*.25,0,.14]);
    // Hebilla de latón con la cinta visible dentro, no un botón luminoso.
    m.box(0xeac079,[.205,.320,lado*.124],[.025,.066,.088],[lado*.13,0,.15]);
    m.box(0x314d5f,[.220,.321,lado*.124],[.012,.035,.057],[lado*.13,0,.15]);
  }
  m.box(0x314d5f,[.217,.255,0],[.026,.041,.199]);
  m.box(0xeac079,[.233,.255,0],[.015,.057,.063]);
  m.box(0x44647a,[.245,.255,0],[.012,.029,.035]);
  m.oval(v.skin,[.093,.501,0],[.173,.132,.179]);
  // Bobina de cable horizontal y soporte de espalda. Su rueda se ve de
  // perfil; el arco de asa y la chaqueta siguen legibles desde la táctica.
  m.box(0x3a5361,[-.174,.271,.012],[.147,.30,.34],[.02,0,-.08]);
  // Carrete de cable de campo. Las dos aletas azules sujetan una bobina
  // naranja con una vuelta clara; el asa elevada separa su silueta de la nuca.
  m.beam(0x97452e,[-.278,.253,-.149],[-.278,.253,.149],.125,.125,12);
  for(const z of [-.103,-.030,.047,.113]){
    m.beam(z<-.09?0xffd078:0xe98742,[-.278,.253,z-.023],[-.278,.253,z+.023],.133,.133,10);
  }
  for(const lado of [-1,1]){
    const eje=(z:number):[number,number,number]=>[-.278,.253,z*lado];
    m.beam(0x24465c,eje(.14),eje(.165),.157,.159,12);
    m.beam(0x548996,eje(.165),eje(.175),.133,.127,10);
    m.beam(0xf6c88c,eje(.175),eje(.185),.062,.056,8);
    m.beam(0x293d54,eje(.185),eje(.192),.032,.029,6);
    m.beam(0x24465c,[-.26,.384,.119*lado],[-.291,.465,.101*lado],.023,.024,5);
  }
  m.beam(0x314859,[-.291,.465,-.101],[-.291,.465,.101],.024,.024,6);
  m.beam(0xf4c184,[-.291,.465,-.073],[-.291,.465,.073],.03,.03,6);
  // Radio de solapa con rejilla de tres nervios, no visor ni señal enemiga.
  m.box(0x354956,[.13,.418,.188],[.084,.122,.103],[.18,.08,-.14]);
  for(const h of [.407,.433])m.box(0x88a49f,[.171,h,.189],[.018,.012,.062],[.12,.08,-.14]);
  m.beam(0x415364,[.109,.466,.217],[.093,.547,.22],.011,.008,5);
  m.box(0x87644d,[.055,.115,-.207],[.156,.140,.101],[.02,-.04,-.23]);
  for(const [x,h] of [[.031,.235],[.091,.211]])m.beam(0xc5c5a5,[x,.144,-.213],[x-.016,h,-.229],.014,.016,5);
}
function caraTecnico(m:Sculpture,v:Look){
  m.shape(perfil([[-.177,.043,.071,.089],[-.131,.046,.124,.137],[-.052,.024,.149,.158],
    [.043,.014,.154,.170],[.118,-.012,.143,.151],[.151,-.025,.105,.112]]),v.skin,[.02,0,0],[1,1,1]);
  // Tupé cobrizo barrido hacia un lado, sin esconder las cejas.
  m.shape(perfil([[0,-.028,.137,.157],[.053,-.038,.162,.169],[.111,-.046,.134,.149],[.144,-.059,.064,.083]]),
    0x66473d,[-.002,.073,0],[1,1,1],[.14,0,-.09]);
  m.shape(perfil([[0,.005,.044,.080],[.056,.016,.067,.111],[.099,-.009,.063,.078],
    [.138,-.072,.013,.024]],7),0x91452e,[.097,.097,-.026],[1,1,1],[.27,0,-.17]);
  m.beam(0xba6944,[.164,.157,-.057],[.110,.214,.018],.013,.018,5);
  // Nuca perfilada y patillas que se meten bajo las almohadillas.
  m.shape(perfil([[-.100,-.090,.035,.071],[-.045,-.098,.041,.117],[.06,-.082,.071,.151],
    [.122,-.09,.064,.148]],9),0x654035,[-.012,0,0],[1,1,1]);
  for(const side of [-1,1]){
    const z=side*.073,y=side>0?.033:.031;
    m.oval(0x6a483d,[.156,y,z],[.045,.066,.085],[side*.12,.08*side,0]);
    m.oval(0xffedcd,[.169,y,z],[.037,.053,.069]);
    m.oval(0x263e48,[.186,y+.001,z+.006],[.014,.038,.033]);
    m.beam(0x613d34,[.167,y+.046,z*.49],[.129,y+(side>0?.059:.043),z*1.50],.015,.009,6);
    // Dos mechones de bigote afinados hacia la mejilla, no una barra.
    m.beam(0x763e2e,[.197,-.064,side*.008],[.187,-.071,side*.047],.018,.024,7);
    m.beam(0x793f2c,[.186,-.071,side*.043],[.152,-.065,side*.098],.024,.005,7);
  }
  m.beam(0xd99872,[.154,.025,0],[.200,-.036,0],.024,.034,6);
  m.oval(v.skin,[.205,-.038,.003],[.066,.059,.073]);
  m.beam(0x703d34,[.179,-.099,-.044],[.192,-.111,.005],.005,.008,5);
  m.beam(0x703d34,[.192,-.111,.005],[.176,-.097,.054],.008,.005,5);
  // Diadema acolchada sobre el pelo. Un auricular naranja grande en el
  // lado del micrófono y otro más fino: el perfil se reconoce desde arriba.
  for(const lado of [-1,1]){
    const punto=(h:number,z:number):[number,number,number]=>[-.037,h,lado*z];
    m.beam(0x263e50,punto(.014,.192),punto(.151,.167),.022,.026,6);
    m.beam(0x263e50,punto(.151,.167),punto(.226,.082),.026,.028,6);
    m.beam(0x253e4c,punto(-.007,.143),punto(-.007,.206),.089,.091,10);
    m.beam(0xe98e3e,punto(-.007,.206),punto(-.007,lado>0?.237:.222),.079,.066,9);
    m.beam(0x375667,punto(-.007,lado>0?.237:.222),punto(-.007,lado>0?.244:.229),.043,.038,7);
  }
  m.beam(0x263e50,[-.037,.226,-.083],[-.037,.226,.083],.029,.029,7);
  m.beam(0xe9a250,[-.037,.227,-.042],[-.037,.227,.042],.032,.032,7);
  m.beam(0x253e4c,[-.035,-.005,.238],[.092,-.088,.196],.011,.010,6);
  m.beam(0x253e4c,[.092,-.088,.196],[.184,-.093,.097],.010,.009,6);
  m.beam(0x324958,[.178,-.093,.110],[.204,-.093,.057],.024,.021,7);
}

function paintTorso(m:Sculpture, v:Look, field:boolean) {
  if(field){chaquetaTecnico(m,v);return;}
  // Parka de rescate con cintura alta, capucha caída y cuello de lana arena.
  m.shape(perfil([[0,.001,.131,.163],[.077,.010,.161,.192],[.17,.012,.150,.172],
    [.34,.003,.174,.213],[.422,-.017,.143,.206],[.462,.003,.095,.135]]),
    0x287a82,[0,.037,0],[1,1,1]);
  m.shape(perfil([[0,.010,.134,.166],[.065,.017,.163,.196],[.11,.013,.157,.187]]),
    0x314f69,[-.004,.032,0],[1,1,1]);
  m.shape(perfil([[0,-.058,.09,.13],[.065,-.076,.125,.177],[.139,-.086,.103,.155],[.175,-.06,.064,.108]],8),
    0x62a59f,[-.039,.332,0],[1,1,1],[.08,0,-.15]);
  m.oval(v.skin,[.093,.501,0],[.169,.128,.168]);
  m.beam(0xdacfa8,[.072,.455,-.108],[.165,.414,.088],.037,.045,7);
  m.beam(0xe4cfa0,[.160,.417,.088],[.151,.321,.147],.041,.014,5);
  for(const side of [-1,1]){
    m.beam(0x334a60,[-.119,.448,side*.138],[.055,.467,side*.152],.039,.034,6);
    m.beam(0x394f60,[.055,.467,side*.152],[.163,.223,side*.113],.035,.028,6);
  }
  m.beam(0x7eaa9b,[.174,.303,-.089],[.172,.268,.096],.019,.021,5);
  // Mochila vertical con solapa y manta cilíndrica de tela. Los extremos de
  // la manta muestran pliegues, sin discos de metal como la bobina del técnico.
  m.shape(perfil([[0,0,.063,.092],[.047,-.012,.101,.144],[.248,-.010,.113,.154],
    [.372,.009,.090,.139],[.417,.014,.050,.09]],8),0x466493,[-.217,.092,0],[1,1,1],[.03,0,-.10]);
  // Una eslinga de rescate plegada sobre la solapa. Los dos bucles pasan
  // por la misma presilla y forman una silueta abierta visible de espaldas.
  m.shape(perfil([[0,0,.027,.084],[.034,0,.041,.14],[.145,.009,.038,.128]],7),
    0x228d97,[-.31,.267,0],[1,1,1],[0,0,-.12]);
  for(const lado of [-1,1]){
    const color=lado<0?0xe6a348:0xffd268;
    m.shape(new TorusGeometry(.105,.019,5,10),color,[-.364,.285,.092*lado],
      [.74,1.22,1],[-.31*lado,Math.PI/2,0]);
  }
  // Cincha plana de lona azul, dobladillo y hebilla escalonada de aluminio.
  // El perfil deja pasar la cuerda por debajo de la cinta, sin uniones flotantes.
  m.box(0x193b55,[-.391,.299,0],[.024,.236,.065]);
  for(const z of [-.027,.027])m.box(0x65879a,[-.405,.299,z],[.005,.228,.006]);
  m.box(0x243b52,[-.358,.414,0],[.097,.064,.138],[0,0,-.15]);
  m.box(0xb9cacf,[-.410,.412,0],[.017,.053,.110],[0,0,-.15]);
  m.box(0x314858,[-.421,.410,0],[.008,.031,.071],[0,0,-.15]);
  m.box(0x91a7ad,[-.427,.413,0],[.008,.013,.081],[0,0,-.15]);
  m.box(0x288885,[-.359,.184,0],[.085,.044,.090],[0,0,-.21]);
  // Ribete de la manta asomando por ambos lados del pliegue superior.
  for(const z of [-.147,.147])m.beam(0xf8e2a1,[-.196,.506,z-.007],[-.196,.506,z+.007],.085,.085,9);
  m.beam(0xb7bd9b,[-.196,.506,-.184],[-.196,.506,.182],.081,.084,9);
  for(const z of [-.103,.103])m.beam(0x5d7274,[-.196,.506,z-.014],[-.196,.506,z+.014],.086,.087,9);
  m.beam(0x879a91,[-.195,.505,.180],[-.195,.505,.190],.047,.048,8);
  m.beam(0xe4d6aa,[-.192,.509,.189],[-.192,.509,.196],.023,.022,6);
  m.box(0x8e846d,[.055,.131,-.167],[.139,.143,.059],[0,0,-.12]);
  m.box(0xd6cc9e,[.055,.176,-.194],[.090,.041,.018],[0,0,-.12]);
}

function paintFace(m:Sculpture, v:Look, field:boolean) {
  if(field){caraTecnico(m,v);return;}
  // Frente despejada, rostro oval y trenza baja sobre el hombro izquierdo.
  m.shape(perfil([[-.173,.050,.053,.077],[-.129,.048,.095,.119],[-.054,.031,.137,.148],
    [.040,.016,.149,.158],[.108,-.004,.130,.145],[.149,-.020,.096,.112]],10),
    v.skin,[.024,0,0],[1,1,1]);
  m.shape(perfil([[0,-.011,.133,.150],[.070,-.028,.154,.160],[.132,-.043,.125,.125],[.169,-.067,.058,.081]],9),
    0x3f3345,[-.019,.063,0],[1,1,1],[.17,0,-.13]);
  // Cinta de guía: textil mate con la coronilla libre. A distancia separa
  // su silueta de la raya lateral sin cinta del técnico naranja.
  m.shape(perfil([[0,-.01,.151,.166],[.023,-.014,.156,.168],[.050,-.02,.148,.161]],10),
    0x5d9c96,[-.006,.082,0],[1,1,1],[.12,0,-.10]);
  m.beam(0xc3ca9e,[-.095,.128,.139],[-.141,.089,.162],.018,.012,5);
  m.beam(0x594457,[.101,.145,-.113],[.140,.094,.050],.035,.027,6);
  m.beam(0x58475a,[-.117,.12,.081],[-.177,.027,.090],.070,.060,7);
  m.beam(0x49394a,[-.17,.046,.09],[-.19,-.104,.147],.067,.050,7);
  m.beam(0x6da49c,[-.186,-.094,.147],[-.165,-.139,.165],.050,.043,6);
  m.beam(0x504050,[-.169,-.125,.159],[-.102,-.220,.193],.046,.018,7);
  for(const side of [-1,1]){
    m.oval(v.skin,[.008,-.017,side*.153],[.066,.084,.051]);
    const y=side>0?.034:.041,z=side*.069;
    m.oval(0x684d4b,[.159,y,z],[.044,.055,.077],[.16*side,0,0]);
    m.oval(0xf7dfbf,[.176,y,z],[.025,.043,.063],[.16*side,0,0]);
    m.oval(0x36595b,[.187,y+.001,z-.006],[.014,.033,.031]);
    m.beam(0x4c3b48,[.149,y+.038,z*.46],[.130,y+.057,z*1.52],.014,.011,5);
    m.oval(0xb87962,[.115,-.044,z*1.63],[.075,.045,.053]);
  }
  m.beam(0xa96d56,[.158,.027,0],[.189,-.035,-.003],.019,.027,6);
  m.oval(v.skin,[.195,-.036,-.006],[.051,.045,.063]);
  m.beam(0x82545a,[.164,-.098,-.047],[.166,-.089,.055],.012,.010,6);
  m.beam(0xe0b699,[.173,-.096,-.026],[.174,-.091,.033],.004,.005,5);
  m.beam(0x52757b,[-.099,.080,-.118],[.009,-.017,-.169],.012,.013,6);
  m.oval(0x729897,[.015,-.020,-.168],[.062,.070,.034]);
}

function paintLeg(m:Sculpture,v:Look,side:number,field:boolean){
  const n=v.leg;
  m.beam(v.suit,[0,-.03,0],[.022,-n*.54,0],field?.114:.091,.078,8);
  m.beam(v.suit,[.023,-n*.51,0],[-.013,-n*.89,0],.080,.072,8);
  if(field){
    m.beam(0x55606c,[.052,-n*.46,0],[.052,-n*.61,0],.083,.076,7);
    m.shape(perfil([[0,.01,.111,.077],[.029,.022,.146,.087],[.079,.012,.136,.083],[.128,-.023,.085,.075],[.158,-.037,.067,.067]],8),
      0x645650,[.047,-n+.008,0],[1,1,1]);
    m.shape(perfil([[0,.018,.137,.085],[.026,.018,.145,.088]],8),
      0x374855,[.049,-n+.003,0],[1,1,1]);
    m.beam(0xb8ab94,[.071,-n+.114,-.048],[.096,-n+.112,.05],.012,.011,5);
    if(side>0)m.box(0x777362,[-.016,-n*.33,.079],[.102,.108,.028],[.08,0,.09]);
    return;
  }
  m.beam(0x455b71,[.045,-n*.46,0],[.034,-n*.61,0],.073,.068,7);
  // Polainas altas y bota estrecha de rastreo frente al botín industrial del 0.
  m.beam(0x476879,[-.012,-n+.075,0],[-.013,-n+.204,0],.074,.070,7);
  m.beam(0x7a9a94,[-.013,-n+.183,0],[-.013,-n+.204,0],.073,.073,7);
  m.shape(perfil([[0,.014,.107,.066],[.026,.018,.130,.071],[.075,.009,.115,.068],[.117,-.027,.058,.063]],8),
    0x486074,[.048,-n+.01,0],[1,1,1]);
  m.beam(0xc5bc9b,[.084,-n+.091,-.033],[.094,-n+.091,.040],.009,.010,5);
  if(side<0)m.box(0x68838a,[-.011,-n*.33,-.073],[.091,.089,.020],[0,0,.09]);
}

function paintArm(m:Sculpture,v:Look,side:number){
  if(v===looks[0]){
    m.beam(0xd78148,[0,.008,0],[.104,-.073,-side*.022],.108,.088,8);
    m.beam(0xf1ce8e,[.103,-.072,-side*.022],[.126,-.09,-side*.027],.089,.084,8);
    m.beam(0x334f63,[.125,-.089,-side*.027],[.166,-.116,-side*.035],.085,.073,8);
    m.beam(0xad795c,[.154,-.109,-side*.03],[.286,-.110,-side*.096],.059,.047,7);
    m.beam(0x3f515e,[.261,-.112,-side*.088],[.324,-.11,-side*.113],.059,.060,7);
    m.oval(0x465766,[.351,-.113,-side*.124],[.136,.104,.118]);
    for(const z of [-.031,0,.033])m.beam(0xa58c75,[.373,-.086,-side*.124+z],[.408,-.104,-side*.125+z],.015,.013,5);
    return;
  }
  m.beam(0x377f87,[0,.003,0],[.15,-.104,-side*.026],.093,.071,7);
  m.beam(0x6ba59e,[.018,-.012,-side*.003],[.094,-.054,-side*.016],.094,.084,7);
  m.beam(0x476179,[.15,-.105,-side*.028],[.315,-.107,-side*.111],.068,.048,7);
  m.beam(0x324a60,[.267,-.108,-side*.089],[.321,-.108,-side*.114],.052,.053,7);
  m.oval(0x597675,[.351,-.113,-side*.124],[.124,.097,.104]);
  for(const z of [-.030,.001,.031])m.beam(0x82968a,[.370,-.093,-side*.124+z],[.399,-.106,-side*.124+z],.013,.011,5);
}

/** Aro separado del cuerpo, seis pivotes visuales y un soporte estable de equipo. */
export class OperatorRig extends Group {
  readonly skin:SkeletalActor;
  readonly slot:number;
  private firing=0;
  private skinSpeed=0;
  private running=false;
  readonly upper=new Group();
  readonly head=new Group();
  readonly face:Mesh;
  readonly groundMark:Mesh;
  readonly legL=new Group();
  readonly legR=new Group();
  readonly armL=new Group();
  readonly armR=new Group();
  readonly weapon=new Group();
  private moving=0;
  private phase=0;
  private lastX:number|undefined;
  private lastZ=0;
  private field:boolean;
  private upperY:number;
  constructor(slot:number, color:number){
    super();this.slot=slot;
    const profile=slot&1, field=profile===0, v=looks[profile];
    this.field=field; this.upperY=v.leg-.023;
    this.upper.position.y=this.upperY; this.add(this.upper);
    const torso=batch('operador-equipado:'+profile,m=>paintTorso(m,v,field));
    torso.name='operador-equipado'; this.upper.add(torso);
    const marker=batch('identificacion-del-operador:'+profile, m=>{
      for(const z of [-v.shoulder,v.shoulder])m.box(color,[.03,.451,z],[.118,.032,.107],[.1,0,0]);
      m.oval(v.trim,[-.257,.454,.016],[.045,.061,.077]);
    },undefined,true);
    marker.name='identificacion-del-operador'; this.upper.add(marker);
    this.face=batch('cara-operador:'+profile,m=>paintFace(m,v,field));
    this.head.position.set(.079,.679,0);
    this.head.add(this.face); this.upper.add(this.head);
    for (const [pivot,side] of [[this.legL,1],[this.legR,-1]] as const) {
      pivot.position.set(0,v.leg,v.hips*side);
      pivot.add(batch('bota-operador:'+profile+':'+side,m=>paintLeg(m,v,side,field)));
      this.add(pivot);
    }
    for (const [pivot,side] of [[this.armL,1],[this.armR,-1]] as const) {
      pivot.position.set(.027,.382,v.shoulder*side);
      pivot.add(batch('brazo-operador:'+profile+':'+side,m=>paintArm(m,v,side)));
      this.upper.add(pivot);
    }
    this.weapon.name='arma';
    this.weapon.position.set(.335,.26,.115);
    this.upper.add(this.weapon);
    this.groundMark=new Mesh(new RingGeometry(.36,.46,24),new MeshBasicMaterial({color,transparent:true,opacity:.85}));
    this.groundMark.name='aro-companero';
    this.groundMark.rotation.x=-Math.PI/2; this.groundMark.position.y=.03;
    this.add(this.groundMark);
    const original:Mesh[]=[];
    this.traverse(o=>{if(o instanceof Mesh && o!==this.groundMark)original.push(o);});
    const paint=inkMaterial({vertexColors:true});
    this.skin=new SkeletalActor(profile?'operador-1':'operador-0',this,paint,original,this.weapon);
    this.addEventListener('removed',()=>{this.skin.dispose();paint.dispose();});
    this.skin.load();
  }
  /** El compañero sólo muestra el fogonazo corporal tras un disparo confirmado. */
  fire(){this.firing=.28;}
  animate(dt:number,reducedMotion=false) {
    const d=Math.min(Math.max(0,dt),.1), x=this.position.x, z=this.position.z;
    const distance=this.lastX===undefined?0:Math.hypot(x-this.lastX,z-this.lastZ);
    this.lastX=x;this.lastZ=z;
    const regular=distance<.75;
    if(regular) this.phase+=distance*(this.field?6.6:7.6);
    const speed=d>0 && regular?Math.min(1,distance/(d*(this.field?1.7:1.55))):0;
    this.moving+=(speed-this.moving)*(1-Math.exp(-11*d));
    this.firing=Math.max(0,this.firing-d);
    if(this.skin.ready){
      const speed=d>0 && regular?distance/d:0;
      this.skinSpeed+=(speed-this.skinSpeed)*(1-Math.exp(-9*d));
      this.running=this.skinSpeed>(this.running?2.65:3.15);
      const clip=this.firing>0?'Attack':this.moving<.12?'Idle':this.running?'Run':'Walk';
      // El disparo del operador es una ráfaga corta, sin repetir la acción ni mover la mira.
      this.skin.play(clip,clip==='Idle'?1:Math.max(.7,Math.min(2.1,this.skinSpeed/2.5)),
        clip==='Attack'?1-this.firing/.28:undefined,reducedMotion);
      this.skin.step(d);
      return;
    }
    const wave=Math.sin(this.phase)*this.moving, slow=reducedMotion?.38:1;
    this.legL.rotation.z=wave*(this.field?.63:.74);
    this.legR.rotation.z=-wave*(this.field?.63:.74);
    const strideV=(.5-.5*Math.cos(this.phase*2))*this.moving;
    this.upper.position.y=this.upperY+strideV*(this.field?.034:.044)*slow;
    this.upper.rotation.x=wave*(this.field?.103:.085)*slow;
    this.head.rotation.x=-this.upper.rotation.x*.66;
    this.armL.rotation.z=wave*.07;
    this.armR.rotation.z=-wave*.08;
  }
}
