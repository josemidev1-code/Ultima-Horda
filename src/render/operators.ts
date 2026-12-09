import { SkeletalActor } from './skeletalActor';
import { inkMaterial } from './cartoon';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { batch, type Sculpture } from './modelBatch';

const ink=0x29374d, steel=0x829bb6, rubber=0x3e4563, ivory=0xffe6c1;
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
  m.beam(0x324d5f,[.186,.151,.006],[.192,.372,.006],.044,.047,5);
  for(const lado of [-1,1]){
    m.beam(0x4b6970,[.084,.461,lado*.151],[.181,.331,lado*.039],.041,.019,5);
    // Canesú de lona clara: marca de equipo textil, nunca emisiva.
    m.beam(0xf0cd91,[.117,.409,lado*.213],[.185,.376,lado*.083],.029,.022,5);
    m.beam(0x596875,[-.139,.409,lado*.189],[-.038,.438,lado*.232],.032,.034,5);
  }
  m.oval(v.skin,[.093,.501,0],[.173,.132,.179]);
  // Bobina de cable horizontal y soporte de espalda. Su rueda se ve de
  // perfil; el arco de asa y la chaqueta siguen legibles desde la táctica.
  m.box(0x3a5361,[-.174,.271,.012],[.147,.30,.34],[.02,0,-.08]);
  m.beam(0x8a6c58,[-.258,.256,-.154],[-.258,.256,.154],.114,.114,10);
  for(const z of [-.151,.151]){
    m.beam(0x426876,[-.258,.256,z-.018],[-.258,.256,z+.018],.143,.143,10);
    m.beam(0xcbb69a,[-.258,.256,z-.020],[-.258,.256,z+.020],.055,.052,8);
  }
  for(const z of [-.079,.012,.084])m.beam(0xb28e66,[-.258,.256,z-.012],[-.258,.256,z+.012],.121,.122,10);
  m.beam(0x435562,[-.238,.37,-.102],[-.255,.477,-.095],.022,.022,6);
  m.beam(0x435562,[-.255,.477,-.095],[-.255,.477,.086],.022,.022,6);
  m.beam(0x435562,[-.255,.477,.086],[-.238,.37,.09],.022,.022,6);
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
  // Pelo cobrizo corto con raya lateral. El auricular queda en la nuca: cara sin casco.
  m.shape(perfil([[0,-.028,.137,.157],[.053,-.038,.162,.169],[.111,-.046,.134,.149],[.144,-.059,.064,.083]]),
    0x66473d,[-.002,.073,0],[1,1,1],[.14,0,-.09]);
  m.beam(0x89553e,[.10,.160,-.107],[.148,.105,.061],.036,.025,6);
  for(const side of [-1,1]){
    m.oval(v.skin,[.012,-.015,side*.164],[.066,.092,.057]);
    m.oval(0xc38b73,[.112,-.050,side*.113],[.097,.064,.068]);
    const z=side*.073,y=side>0?.036:.030;
    m.oval(0x775548,[.159,y,z],[.048,.060,.076],[side*.12,.08*side,0]);
    m.oval(0xffe6c6,[.178,y,z],[.030,.043,.060]);
    m.oval(0x3b5357,[.192,y+.001,z+.010],[.015,.035,.030]);
    m.beam(0x684738,[.161,y+(side>0?.043:.036),z*.49],[.129,y+(side>0?.061:.037),z*1.50],.015,.012,6);
  }
  m.beam(0xd99872,[.154,.025,0],[.200,-.036,0],.024,.034,6);
  m.oval(v.skin,[.205,-.038,.003],[.066,.059,.073]);
  m.beam(0x805444,[.173,-.071,-.078],[.198,-.063,-.004],.017,.020,6);
  m.beam(0x805444,[.198,-.063,.004],[.158,-.073,.087],.020,.012,6);
  m.beam(0x84554f,[.172,-.110,-.053],[.178,-.102,.058],.014,.010,6);
  m.beam(0xf6d8b8,[.184,-.106,-.034],[.186,-.101,.039],.006,.006,5);
  m.beam(0x52636c,[-.053,.114,.133],[-.035,.007,.172],.019,.025,6);
  m.oval(0x355261,[-.018,-.003,.178],[.099,.113,.055]);
  m.beam(0x52636c,[.013,-.012,.190],[.134,-.072,.170],.010,.008,5);
  m.oval(0x344956,[.139,-.075,.165],[.042,.031,.033]);
}

function paintTorso(m:Sculpture, v:Look, field:boolean) {
  if(field){chaquetaTecnico(m,v);return;}
  const { chest:w }=v;
  // El bloque del torso es un chaleco sobre una chaqueta, con cabeza y mochila en planos distintos.
  m.oval(v.lining,[-.015,.104,0],[.372,.32,w*.83]);
  m.oval(v.fabric,[.005,.302,0],[.408,.42,w*1.03]);
  m.oval(v.shell,[.045,.331,0],[.414,.355,w*1.10]);
  m.oval(ink,[.065,.468,0],[.286,.147,w*.65]);
  m.oval(v.skin,[.093,.501,0],[.174,.122,.179]);
  m.beam(ivory,[.214,.357,-w*.31],[.224,.286,-w*.015],.019,.015,6);
  m.beam(ivory,[.224,.286,-w*.015],[.21,.357,w*.31],.015,.019,6);
  m.beam(steel,[.213,.322,.032],[.19,.114,.032],.022,.017,6);
  m.box(v.trim,[.223,.329,-w*.20],[.026,.061,.084],[0,-.08,-.13]);
  for(const z of [-w*.31,w*.31]) {
    m.beam(ink,[-.159,.418,z],[.045,.433,z],.05,.049,6);
    m.beam(ink,[.045,.433,z],[.169,.145,z*.76],.049,.032,6);
  }
  m.oval(ink,[.012,.067,0],[.389,.102,w*.86]);
  m.box(v.trim,[.21,.074,0],[.042,.061,.102]);
  m.oval(v.lining,[-.242,.265,0],[.308,.45,w*.72]);
  {
    // El receptor blanco alto y las dos antenas distinguen a la técnica desde atrás.
    m.oval(0x2b4461,[-.261,.365,.071],[.252,.421,.281]);
    m.box(0x9bdacc,[-.37,.401,.090],[.10,.238,.215],[0,.14,-.12]);
    m.box(0x426e85,[-.426,.431,.091],[.028,.105,.156],[0,.14,-.12]);
    for(const z of [0,.068,.134]) m.box(ivory,[-.442,.406,z],[.019,.022,.028]);
    m.beam(steel,[-.31,.48,.125],[-.38,.995,.18],.026,.011,7);
    m.beam(0xa6c8c0,[-.258,.53,-.075],[-.288,.811,-.11],.024,.012,6);
    m.oval(v.trim,[-.38,1,.18],[.061,.074,.065]);
    m.oval(0x8ddbe8,[-.289,.814,-.11],[.062,.070,.062]);
    m.beam(v.trim,[-.35,.27,.15],[-.285,.14,.245],.027);
  }
}

function paintFace(m:Sculpture, v:Look, field:boolean) {
  if(field){caraTecnico(m,v);return;}
  // Cada cara tiene mandíbula, nariz y cejas propias, no una esfera con visor.
  m.oval(v.hair,[-.048,.039,0],[.37,.343,field?.354:.341]);
  m.oval(v.skin,[.034,-.010,0],[.343,.326,v.face]);
  m.oval(v.skin,[field?.064:.081,-.099,0],[.266,field?.166:.149,field?.286:.262]);
  for(const side of [-1,1]){
    m.oval(v.skin,[-.003,-.02,side*(v.face*.51)],[.087,.110,.086]);
    m.oval(v.blush,[.117,-.056,side*.132],[.089,.058,.081]);
    const y=field?.025:.034+side*.009, z=side*.073;
    m.oval(ink,[.172,y,z],[.067,.073,.092]);
    m.oval(ivory,[.203,y+.003,z],[.033,.053,.069]);
    m.oval(field?0x5d637a:0x34656c,[.218,y+.001,z+.012],[.023,.040,.034]);
    m.oval(ink,[.229,y+.002,z+.013],[.010,.027,.022]);
    m.oval(ivory,[.235,y+.014,z+.017],[.009,.013,.012]);
    m.beam(v.hair,[.173,y+.053,z*.65],[.161,y+(field?.069:.082),z*1.52],.016,.013,6);
  }
  m.oval(v.skin,[.215,-.029,.001],[field?.123:.102,.088,.106],[0,0,.18]);
  m.oval(v.blush,[.206,-.078,.005],[.065,.031,.083],[.17,0,0]);
  m.oval(ink,[.182,-.104,.013],[.083,.050,.137],[field?.15:-.23,0,0]);
  m.oval(ivory,[.218,-.096,.013],[.025,.018,.097],[field?.15:-.23,0,0]);
  {
    // Técnica: rizos, gorro blando y auricular pequeño; se le ve la expresión.
    m.oval(v.shell,[-.074,.136,-.022],[.350,.245,.355],[.34,0,-.18]);
    m.beam(v.trim,[-.159,.157,-.13],[.108,.118,-.104],.027,.023,6);
    for(const [x,y,z] of [[.102,.11,.08],[.14,.087,.15],[.07,.062,.17],[-.011,.089,.187]]){
      m.oval(v.hair,[x,y,z],[.143,.119,.133],[.15,-.26,.34]);
      m.oval(0x6a506a,[x-.009,y+.041,z+.022],[.089,.049,.076]);
    }
    m.oval(steel,[-.033,.025,-.192],[.097,.143,.073]);
    m.beam(0x51677e,[-.018,-.003,-.207],[.145,-.070,-.155],.014,.011,6);
    m.oval(0x7dc7b6,[.151,-.074,-.149],[.053,.031,.039]);
  }
}

function paintLeg(m:Sculpture,v:Look,side:number,field:boolean){
  const n=v.leg, boot=field?.20:.155;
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
  m.oval(0x5085ab,[.065,-n*.53,0],[.138,.161,.143]);
  m.oval(ink,[.065,-n+.029,0],[boot*1.56,.058,boot*.86]);
  m.oval(rubber,[.05,-n+.102,0],[boot*1.61,.156,boot*.86]);
  m.oval(field?0x977281:0x448c9a,[.142,-n+.103,0],[.137,.128,boot*.81]);
  m.beam(ivory,[.095,-n+.150,-.054],[.113,-n+.151,.054],.013);
  if(side>0) m.box(v.trim,[-.016,-n*.40,.077],[.066,.084,.023],[0,0,.18]);
}

function paintArm(m:Sculpture,v:Look,side:number){
  if(v===looks[0]){
    m.beam(0xd78148,[0,.008,0],[.151,-.109,-side*.03],.108,.074,7);
    m.beam(0x465b68,[.114,-.079,-side*.017],[.166,-.108,-side*.038],.079,.072,7);
    m.beam(0xad795c,[.154,-.109,-side*.03],[.286,-.110,-side*.096],.059,.047,7);
    m.beam(0x3f515e,[.261,-.112,-side*.088],[.324,-.11,-side*.113],.059,.060,7);
    m.oval(0x465766,[.351,-.113,-side*.124],[.136,.104,.118]);
    for(const z of [-.031,0,.033])m.beam(0xa58c75,[.373,-.086,-side*.124+z],[.408,-.104,-side*.125+z],.015,.013,5);
    return;
  }
  m.beam(v.shell,[0,0,0],[.15,-.105,-side*.026],.105,.075,8);
  m.oval(v.fabric,[.135,-.083,-side*.004],[.179,.122,.181]);
  m.beam(v.trim,[.125,-.072,-side*.050],[.19,-.097,-side*.041],.036,.040,6);
  m.beam(v.lining,[.15,-.105,-side*.027],[.322,-.106,-side*.113],.074,.057,8);
  m.oval(ink,[.351,-.113,-side*.124],[.136,.104,.118]);
  for(const z of [-.03,0,.035])m.oval(0x607a8d,[.389,-.099,-side*.124+z],[.065,.046,.039]);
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
