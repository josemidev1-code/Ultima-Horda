import * as T from 'three';
import { Art, Ink, PI, type V } from './taller';
import type { DJ,Mob } from '../../sim/emision';

const sides=[-1,1];
const ink='#1c203c',brown='#482637',belt='#86402d',leather='#b65a32',dark='#293258',sky='!77fff3';
const gold='#ffb725',cream='#ffeaad',red='#f44321',shoe='#272039',jade='#098fa3';
/** Cada vértice pertenece a un hueso. Los volúmenes se solapan un poco en
 * las articulaciones para conservar la silueta durante zancadas y saltos. */
const joints=['raíz','tronco','cabeza','musloIzq','botaIzq','musloDer','botaDer','brazoIzq','brazoDer','bufanda',
  'codoIzq','codoDer','instrumento'];
function rig(fiend:boolean):V[]{
  return fiend
    ?[[0,0,0],[0,.84,0],[0,1.37,.19],[-.127,.85,0],[-.15,.49,.11],[.127,.85,0],[.15,.49,.11],[-.245,1.29,.138],[.245,1.29,.138],[0,1.5,0]]
    :[[0,0,0],[0,.97,0],[0,1.56,-.052],[-.14,.95,0],[-.19,.54,-.068],[.14,.95,0],[.19,.54,-.068],[-.29,1.46,-.071],[.29,1.46,-.071],[-.153,1.60,.14],
      [-.161,1.18,-.411],[.489,1.22,-.104],[0,1.255,-.048]];
}
const parent=[-1,0,1,0,3,0,5,1,1,1,7,8,1];
type Line=[number,number][];
function tailoring(a:Art){
  // Perfil de cada anillo en Y, avance en Z y sus dos semiejes.
  // Los planos del frente coinciden con la tapeta y los parches.
  type Section=[number,number,number,number];
  function form(sections:Section[],colors:string[],n=10,cx=0,square=.85){
    if(a.distant)n=Math.min(n,6);
    let prev:V[]=[];
    const curve=(u:number)=>Math.sign(u)*Math.abs(u)**square;
    for(const [i,[y,z,w,d]] of sections.entries()){
      const ring:V[]=[];
      for(let j=0;j<n;j++){
        const angle=(j+.5)*PI*2/n;
        ring.push([cx+w*curve(Math.sin(angle)),y,z+d*curve(Math.cos(angle))]);
      }
      if(i){
        const color=colors[i-1];
        for(let j=0;j<n;j++){
          const k=(j+1)%n;
          a.quad(prev[j],prev[k],ring[k],ring[j],color);
        }
      }
      if(i===0||i===sections.length-1)
        for(let j=1;j<n-1;j++)a.tri(ring[0],ring[j],ring[j+1],i?colors[i-1]:colors[0],[0,i?1:-1,0]);
      prev=ring;
    }
  }
  // Motivos curvos en el plano de la cara y de las insignias. Con un canto
  // fino, el volumen sigue siendo legible al verlo de tres cuartos.
  function emblem(shape:Line,z:number,thickness:number,color:string,edge:string,front=1){
    const c:V=[0,0,z+.002*front];
    for(const [x,y] of shape){c[0]+=x/shape.length;c[1]+=y/shape.length}
    for(let i=0;i<shape.length;i++){
      const [x,y]=shape[i],[x2,y2]=shape[(i+1)%shape.length];
      const p:V=[x,y,z],q:V=[x2,y2,z];
      a.tri(c,p,q,color,[0,0,front]);
      if(!a.distant&&thickness>0)a.quad(p,q,[x2,y2,z-thickness*front],[x,y,z-thickness*front],edge,[x-c[0],y-c[1],0]);
    }
  }

  return {form,emblem};
}
/** Equipo de la emisora. El puesto determina rostro y peinado, el
 * vestuario cambia ropa, auriculares y mochila. Frente hacia -Z. */
export function operator(which=0,look=0,distant=false){
  const a=new Art(true,distant),{pole,box,ball}=a;
  const {form,emblem}=tailoring(a);
  const pop=look===1,neon=look===2,star=look===3,special=pop||neon||star;
  const tone=(base:string,pink:string,pulse:string,disc:string)=>pop?pink:neon?pulse:star?disc:base;
  const coat=tone([jade,'#984dbe','#e97d2c','#4768eb','#d74721','#4ca444','#8553d4','#c73870'][which],
    '#fb3775','#6726ca','#24203a');
  const accent=tone(['#36d3d0','#f68dbb','#ffd96c','#89c6ff','#ff9260','#abed74','#c39fec','#ff7c84'][which],
    '#63efcd','#0de9f2','#f8b226');
  const cap=tone([gold,'#1ee1c2','#f76231','#634cc6','#ffdb51','#fef497','#ea75bc','#63cbf1'][which],
    '#ff6191','#6b1fcb','#241e34');
  const cut=which%4;
  const hair=['#552d31','#26162e','#762f23','#422341'][cut];
  const lock=neon?'#16f3eb':['#873e29','#54274e','#ab4c27','#79305a'][cut];
  const skin=['#ed9258','#aa603c','#e69870','#ba6b42'][cut],sunburn=['#d8593e','#86362c','#d56a4c','#983727'][cut];
  const metal='#2d2b50',shell='#3a2133',suede=tone('#d57234','#ff7f8e','#be35ec','#ffbe3e'),white='#fff1cb';
  const brim=tone(which>3?accent:'#f87b23','#85ffe7','!4bfff8','#ffc142');
  const jeans=tone(dark,'#573167','#291b60','#302d3e'),sole=tone(shoe,'#ffe9bd','#241334','#1b1326');
  const strap=tone(leather,'#fa4e8d','#572ab1','#d9962a'),web=tone(brown,'#862a59','#291951','#272239');
  const fabric=tone(belt,'#b8336a','#321773','#4b3857'),clasp=tone(gold,'#9bffe1','!45f9fa','#ffca55');
  const glow=tone(sky,'!9bffe7','!42fff3','!ffdc77');
  const band=tone(red,'#44dcb4','#d81cbd','#f2a724'),ruby=tone('#b9282c','#199796','#6419bb','#b15b1d');
  const hem=tone('#ff9b37','#fff0d3','!67fff1','#fff1bb');
  // Un motivo pequeño en la gorra y otro grande en la radio.
  function heart(y:number,z:number,r:number,side:number,cx=0,tint='!ff6c9f'){
    const curve:Line=[[-1,.3],[-.813,.784],[-.432,.9],[0,.381],[.432,.9],
      [.813,.784],[1,.3],[.823,-.076],[0,-.979],[-.823,-.076]];
    emblem(curve.map(([u,v])=>[cx+u*r,y+v*r]),z,.009,tint,'#ba2760',side);
  }
  // Vaqueros con refuerzo, bolsillos y botas de campo.
  for(const s of sides){
    a.bone=s<0?3:5;
    const knee:V=[s*.19,.54,-.068],x=s*.206;
    pole([s*.14,.96,0],knee,.154,.116,jeans,8,false);
    ball(...knee,.134,.127,.133,jeans,8,5);
    box(s*.277,.79,-.004,.088,.174,.196,ink);
    box(s*.31,.785,-.008,.047,.155,.187,fabric);
    box(s*.32,.826,-.004,.051,.056,.209,strap);
    box(s*.343,.806,-.002,.013,.047,.049,clasp);
    box(s*.192,.542,-.171,.168,.134,.05,ink,0,-s*.08);
    box(s*.192,.553,-.191,.125,.09,.028,special?coat:'#485687',0,-s*.08);
    if(pop)heart(.553,-.214,.043,-1,s*.192,cream);
    if(neon)box(s*.192,.555,-.207,.083,.017,.01,glow,0,-s*.235);
    a.bone++;
    pole(knee,[x,.255,.022],.103,.089,ink,7,false);
    form([[.011,-.047,.119,.201],[.07,-.044,.134,.209],
      [.145,-.046,.131,.189],[.204,.006,.103,.119],
      [.317,.007,.111,.111],[.374,-.012,.133,.119]], [sole,fabric,strap,web,neon?glow:strap],8,x,.583);
    box(x,.119,-.217,.203,.065,.044,sole,0,0,-.191);
    box(x,.342,.102,.074,.058,.022,clasp);
    box(x,.128,.139,.161,.091,.032,strap,0,0,.196);
    for(let i=0;i<2;i++)box(x,.171+i*.042,-.166+i*.045,.163,.024,.044,cream,0,-s*.057,-.46);
  }
  a.bone=0;ball(0,.944,0,.276,.185,.179,jeans,8,4);
  a.bone=1;
  form([[.935,0,.246,.173],[1.032,-.006,.251,.189],[1.064,-.01,.26,.185],
    [1.102,-.019,.26,.191],[1.3,-.041,.286,.213],[1.446,-.055,.33,.216],
    [1.518,-.052,.286,.19],[1.575,-.054,.182,.12]], [web,ink,accent,coat,coat,coat,coat],10);
  box(0,.985,-.196,.143,.087,.033,clasp);
  box(0,.985,-.217,.086,.049,.015,shell);
  box(0,1.281,-.245,.046,.446,.048,accent,0,0,-.151);
  for(const s of sides){
    box(s*.17,1.319,-.234,.09,.436,.059,shell,-s*.236,s*.065,-.151);
    box(s*.168,1.304,-.26,.051,.411,.03,strap,-s*.236,s*.065,-.151);
    box(s*.166,1.205,-.269,.104,.057,.036,clasp,-s*.235);
    box(s*.166,1.205,-.285,.058,.031,.015,fabric,-s*.235);
    pole([s*.203,1.362,.196],[s*.188,1.548,-.106],.062,.056,web,6,false);
    pole([s*.206,1.066,.15],[s*.275,1.194,.058],.042,.045,fabric,5,false);
  }

  // Mochila de radio en cuero. Los indicadores y botones tienen relieve,
  // pero las marcas y la aguja están impresas para ahorrar geometría.
  const plate=(x:number,y:number,z:number,w:number,h:number,c:string)=>{
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,u=y+h*.5;
    a.quad([l,b,z],[r,b,z],[r,u,z],[l,u,z],c);
  };
  form([[.972,.249,.193,.111],[1.019,.25,.241,.15],
    [1.435,.222,.242,.161],[1.504,.213,.217,.151],[1.536,.206,.149,.124]],
    [shell,fabric,strap,suede],8,0,.39);
  for(const s of sides){
    box(s*.222,1.235,.253,.057,.411,.257,web,0,0,-.045);
    box(s*.242,1.25,.27,.046,.183,.124,strap);
    box(s*.253,1.253,.27,.039,.037,.128,clasp);
    box(s*.248,1.374,.28,.021,.061,.123,metal);
    for(let i=0;i<2;i++)box(s*.259,1.386-.022*i,.28,.009,.009,.084,cream);
    box(s*.206,1.043,.384,.021,.043,.039,web);
    box(s*.152,1.468,.389,.038,.034,.037,suede);
    box(s*.157,1.118,.388,.056,.254,.055,strap);
    box(s*.157,1.17,.411,.079,.063,.034,clasp);
    plate(s*.157,1.17,.43,.042,.034,shell);
    plate(s*.157,1.122,.421,.02,.02,cream);
    box(s*.171,1.481,.309,.056,.065,.115,metal);
  }
  // Sintonizador de baquelita, franjas de latón y un indicador rojo.
  box(0,1.354,.398,.412,.217,.076,shell);
  box(0,1.39,.433,.377,.111,.032,clasp);
  box(0,1.394,.438,.357,.1,.036,ink);
  plate(0,1.394,.458,.321,.069,glow);
  for(let i=-6;i<=6;i++){
    const h=i%3?.018:.034;
    plate(.024*i,1.425-h*.5,.459,.007,h,ink);
  }
  plate(.03,1.392,.46,.014,.078,ruby);
  plate(.03,1.359,.461,.032,.011,red);
  for(const s of sides){
    const x=s*.133;
    pole([x,1.291,.429],[x,1.291,.474],.049,.043,clasp,special?7:9);
    box(x,1.292,.476,.016,.051,.011,web,0,s*.412);
  }
  for(let i=-3;i<=3;i++){
    const h=[.036,.022,.051,.041,.016,.027,.049][i+3];
    plate(.021*i,1.262+h*.5,.438,.012,h,i===3?'!fd6246':glow);
  }
  pole([0,1.118,.389],[0,1.118,.425],.113,.112,shell,special?9:12);
  pole([0,1.118,.422],[0,1.118,.438],.098,.091,clasp,star?16:special?10:12);
  if(star){
    // Vinilo dorado y su etiqueta de papel.
    pole([0,1.118,.437],[0,1.118,.449],.054,.05,ink,9);
    plate(0,1.118,.451,.026,.026,cream);
    for(const s of sides){
      const x=.063*s,y=1.118;
      a.quad([x-.019,y+.045,.441],[x-.003,y-.039,.441],[x+.017,y-.039,.441],[x+.004,y+.045,.441],
        '!fff4b1',[0,0,1]);
      pole([s*.051,1.117,.423],[s*.131,1.16,.413],.023,.01,cream,5,false);
    }
  }else{
    pole([0,1.118,.432],[0,1.118,.444],.08,.079,metal,special?9:12);
    if(pop)heart(1.118,.455,.063,1);
    else if(neon){
      for(let i=-2;i<=2;i++){
        const h=[.049,.084,.116,.061,.092][i+2];
        plate(i*.024,1.119,.447,.016,h,i===0?'!ff67ec':glow);
      }
    }else{
      for(let i=-2;i<=2;i++)plate(0,1.118+i*.022,.446,.14-i*i*.009,.011,ink);
      emblem([[-.036,1.111],[-.008,1.178],[.026,1.178],[.005,1.136],
        [.038,1.136],[-.026,1.056],[-.009,1.111]],.455,.01,cream,suede);
    }
  }
  // Antena telescópica con piloto de emisión.
  pole([-.206,1.398,.294],[-.235,1.613,.315],.039,.028,ink,7);
  pole([-.225,1.547,.308],[-.249,1.729,.326],.024,.018,clasp,7,false);
  pole([-.248,1.711,.324],[-.316,2.157,.365],.015,.009,ink,6,false);
  pole([-.293,2.014,.351],[-.301,2.068,.357],.019,.018,cream,6,false);
  ball(-.316,2.154,.365,.035,.035,.035,special?glow:'!ff5d26',7,4);

  // Apoyo de la mano izquierda en la abrazadera y derecha sobre el
  // disparador. Ambas siguen el mismo hueso y eje que el instrumento.
  for(const s of sides){
    const support=s<0;
    a.bone=support?7:8;
    const shoulder:V=[s*.294,1.43,-.071];
    const elbow:V=support?[-.161,1.18,-.411]:[.489,1.22,-.104];
    const hand:V=support?[.289,1.387,-.689]:[.32,1.367,-.34];
    const at=(t:number):V=>[elbow[0]+(hand[0]-elbow[0])*t,elbow[1]+(hand[1]-elbow[1])*t,elbow[2]+(hand[2]-elbow[2])*t];
    ball(...shoulder,.169,.16,.17,accent,8,5);
    pole(shoulder,elbow,.139,.106,coat,8,false);
    if(!support){
      box(.476,1.387,-.06,.023,.084,.085,ink,0,.52);
      box(.49,1.395,-.06,.013,.046,.048,clasp,0,.52);
    }
    ball(...elbow,.126,.122,.128,coat,8,5);
    a.bone=support?10:11;
    pole(elbow,at(.59),.109,.091,coat,7,false);
    pole(at(.382),at(.567),.115,.11,accent,8);
    pole(at(.478),at(.544),.116,.114,clasp,8,false);
    pole(at(.521),hand,.092,.069,shell,7,false);
    pole(at(.672),at(.814),.097,.093,strap,8);
    ball(...hand,.101,.078,.093,web,7,4);
    if(support){
      for(let j=-1;j<=1;j++){
        const d=.681+j*.049;
        pole([.282,1.365,-d],[.411+.012*j,1.417,-d],.034,.029,fabric,5);
        pole([.409+.012*j,1.413,-d],[.421+.012*j,1.465,-d],.031,.026,strap,5);
      }
      pole([.244,1.386,-.698],[.219,1.462,-.754],.037,.028,strap,5);
    }else{
      for(let j=-1;j<=1;j++){
        const y=1.347+j*.042;
        pole([.317,y,-.365],[.221,y,-.396],.034,.022,fabric,5);
      }
      pole([.293,1.394,-.321],[.213,1.409,-.339],.036,.03,strap,5);
      box(.397,1.36,-.33,.034,.081,.099,ink,-.22,.184);
      box(.419,1.364,-.335,.02,.036,.059,clasp,-.22,.184);
    }
  }
  a.bone=12;
  const w=(t:number):V=>[.18+.236*t,1.531,-t];
  const yaw=-Math.atan(.236);
  box(.233,1.477,-.222,.123,.123,.23,belt,yaw,0,.146);
  box(.224,1.47,-.145,.145,.154,.064,shell,yaw);
  box(.254,1.385,-.347,.085,.234,.099,ink,yaw,0,-.267);
  box(.284,1.396,-.433,.048,.118,.053,gold,yaw);
  pole(w(.04),w(.44),.085,.06,belt,7,false);
  pole(w(.275),w(.78),.112,.109,ink,8,false);
  pole(w(.33),w(.6),.121,.116,leather,8,false);
  pole(w(.71),w(1.13),.089,.069,ink,8,false);
  for(const d of [.65,.77,.89,1.01])pole(w(d),w(d+.048),.103,.103,d===.77?sky:gold);
  pole(w(1.04),w(1.226),.092,.157,ink,10,false);
  pole(w(1.19),w(1.232),.155,.159,gold,10);
  pole(w(1.23),w(1.24),.135,.135,brown,10);
  pole(w(1.24),w(1.25),.095,.095,sky,10);
  pole(w(1.25),w(1.26),.072,.072,ink,10);
  box(.335,1.661,-.586,.06,.082,.084,ink,-.26);
  box(.335,1.679,-.542,.025,.025,.01,cream);

  // Cuello cruzado y dos cabos de tela. Los dobleces se estrechan al
  // viento y se mueven desde el nudo, a la izquierda de la antena.
  a.bone=1;
  form([[1.473,-.055,.214,.199],[1.538,-.051,.275,.246],
    [1.587,-.06,.266,.241],[1.624,-.057,.201,.202]],[ruby,band,special?hem:'#ff7628'],10);
  ball(-.193,1.567,.107,.099,.085,.095,band,7,4);
  a.bone=9;
  function ribbon(folds:[number,number,number,number][],face:string,top:string,back:string){
    let prev:V[]=[];
    for(const [i,[x,y,z,h]] of folds.entries()){
      const rim:V[]=[[x,y+h,z-.012],[x,y+.56*h,z+.011],[x,y-h,z-.014],[x,y-.25*h,z-.055]];
      if(i){
        const cols=[top,face,back,back];
        for(let j=0;j<4;j++)a.quad(prev[j],rim[j],rim[(j+1)%4],prev[(j+1)%4],cols[j]);
      }
      prev=rim;
    }
  }
  ribbon([[-.169,1.562,.133,.072],[-.318,1.596,.257,.081],[-.426,1.562,.345,.083],
    [-.546,1.494,.389,.072],[-.669,1.477,.474,.068],[-.793,1.523,.551,.043],
    [-.887,1.546,.566,.003]],band,hem,ruby);
  ribbon([[-.171,1.557,.111,.063],[-.308,1.53,.264,.063],[-.412,1.429,.349,.052],
    [-.549,1.364,.406,.041],[-.649,1.357,.435,.002]],ruby,special?hem:'#ff4924',special?web:'#8d2337');

  // Pómulos, mandíbula y ojos grandes bajo la visera.
  a.bone=2;
  form([[1.582,-.151,.092,.084],[1.623,-.13,.161,.163],
    [1.731,-.099,.218,.221],[1.828,-.089,.227,.221],
    [1.945,-.075,.201,.19],[1.99,-.067,.122,.115]], [skin,skin,skin,skin,hair],12,0,.717);
  for(const s of sides){
    const x=s*.091,y=1.784+s*.004;
    ball(x,y,-.293,.058,.068,.032,white,8,5);
    box(x,1.843+s*.004,-.296,.083,.012,.027,hair,-.249*s,.031*s);
    ball(x-.003,y-.004,-.314,.036,.051,.022,ink,8,5);
    ball(x-.013,y+.016,-.333,.013,.013,.007,'!fffbe7',5,3);
    box(x,1.869-s*.006,-.291,.113,.023,.032,hair,-.249*s,s*.146);
    box(s*.143,1.724,-.278,.036,.014,.02,sunburn,-s*.546,s*.15);
    box(s*.174,1.743,-.261,.013,.012,.014,sunburn);
    if(pop)for(const d of [-1,1]){
      const x=s*.167,y=1.718+d*.014;
      a.quad([x-.026*s,y+.003,-.292],[x+.026*s,y+.013,-.238],
        [x+.026*s,y+.003,-.238],[x-.026*s,y-.007,-.292],white,[0,0,-1]);
    }
  }
  ball(.004,1.73,-.316,.033,.026,.032,skin,7,4);
  emblem([[-.071,1.692],[-.006,1.681],[.07,1.699],[.04,1.661],[-.014,1.65],[-.048,1.664]],
    -.315,.037,shell,sunburn,-1);
  emblem([[-.058,1.689],[-.006,1.682],[.061,1.696],[.042,1.68],[-.011,1.673],[-.042,1.678]],
    -.321,.009,white,cream,-1);
  if(neon){
    // Gafas de pista huecas. La mirada se conserva al girar.
    const corners:Line=[[-.088,.053],[-.045,.071],[.091,.074],[.078,-.029],[.046,-.057],[-.044,-.057],[-.073,-.038]];
    for(const s of sides){
      const rim=(i:number,r:number,z:number):V=>[s*(.093+r*corners[i][0]),1.779+r*corners[i][1],z];
      for(let j=0;j<corners.length;j++){
        const k=(j+1)%corners.length;
        a.quad(rim(j,1,-.35),rim(k,1,-.35),rim(k,.8,-.35),rim(j,.8,-.35),glow,[0,0,-1]);
        a.quad(rim(j,1,-.35),rim(k,1,-.35),rim(k,1,-.304),rim(j,1,-.304),ink,
          [s*corners[j][0],corners[j][1],0]);
      }
      pole([s*.177,1.816,-.314],[s*.221,1.807,-.108],.013,.018,glow,5,false);
    }
    box(0,1.808,-.338,.047,.034,.029,ink);
  }
  // Pelo barrido de lado. Patillas y mechones que sobresalen de la gorra.
  form([[1.625,.064,.148,.104],[1.709,.052,.223,.142],
    [1.847,.027,.234,.165],[1.933,.012,.191,.129]],[hair,hair,hair],10);
  // Cada mechón se curva en dos planos y se pliega sobre un borde
  // iluminado. Los contornos cambian sin usar texturas ni más materiales.
  function curl(start:V,bend:V,end:V,w:number,r:number,light=hair){
    const edge=(p:V,n:number,h:number):V=>[p[0]+n,p[1],p[2]+h];
    const l=edge(start,-w,-.023),k=edge(start,.031,.024),u=edge(start,w,-.023);
    const l2=edge(bend,-r,-.025),k2=edge(bend,.015,.029),u2=edge(bend,r,-.025);
    const normal:V=[0,0,1];
    a.quad(l,l2,k2,k,light,normal);a.quad(k,k2,u2,u,hair,normal);
    a.tri(l2,end,k2,light,normal);a.tri(k2,end,u2,hair,normal);
    a.quad(l,u,u2,l2,hair,[0,0,-1]);a.tri(l2,u2,end,hair,[0,0,-1]);
    a.tri(l,k,u,hair,[0,1,0]);
  }
  const short=cut===2?.049:0;
  curl([-.143,1.87,.122],[-.186,1.737,.124],[-.232,1.667+short,.137],.053,.052);
  curl([.147,1.85,.133],[.189,1.763,.137],[.231,1.677+short,.119],.056,.054);
  curl([-.101,1.864,.158],[-.134,1.722,.174],[-.188,1.619+short,.18],.078,.063,lock);
  curl([.068,1.858,.165],[.115,1.742,.194],[.098,1.634+short,.202],.086,.082);
  curl([-.05,1.84,.177],[-.044,1.698,.182],[-.079,1.608+short,.209],.084,.086);
  curl([.047,1.866,.159],[.033,1.721,.187],[.017,1.659+short,.207],.075,.055,lock);
  if(!(cut%2)){
    curl([.123,1.902,.156],[.05,1.818,.204],[-.08,1.702+short,.23],.074,.095);
    curl([-.059,1.901,.157],[-.127,1.803,.191],[-.187,1.708+short,.191],.084,.061);
    curl([.17,1.892,.131],[.16,1.804,.171],[.123,1.71+short,.227],.047,.063,lock);
  }
  if(cut===1)for(const s of sides){
    ball(s*.152,1.758,.173,.109,.116,.111,hair,7,4);
    pole([s*.152,1.693,.133],[s*.159,1.673,.129],.086,.081,accent,7,false);
  }
  if(cut===3){
    pole([.114,1.754,.155],[.199,1.715,.221],.083,.076,accent,6);
    pole([.197,1.73,.218],[.253,1.496,.329],.108,.04,hair,7);
    pole([.239,1.732,.217],[.31,1.539,.283],.071,.029,lock,6);
  }
  for(const s of sides){
    pole([s*.181,1.918,-.186],[s*.188,1.731,-.21],.071,.015,hair,6);
  }
  pole([.122,1.917,-.234],[.011,1.851,-.276],.052,.008,hair,6);
  pole([-.093,1.914,-.234],[-.174,1.798,-.242],.057,.008,lock,6);

  // Auriculares con aro, almohadilla, cápsula y micrófono de radio.
  for(const s of sides){
    pole([s*.239,1.756,-.048],[s*.193,1.944,-.035],.033,.03,ink,6,false);
    pole([s*.179,1.761,-.041],[s*.27,1.761,-.041],.113,.124,ink,10,false);
    pole([s*.267,1.761,-.041],[s*.302,1.761,-.041],.108,.099,accent,special?8:10);
    pole([s*.301,1.761,-.041],[s*.322,1.761,-.041],.071,.067,metal,special?7:9);
    pole([s*.322,1.761,-.041],[s*.33,1.761,-.041],.037,.033,clasp,special?6:7);
    box(s*.277,1.76,.062,.025,.054,.012,glow);
    if(neon)box(s*.3,1.859,.056,.024,.218,.048,glow,0,-.067*s,.559);
    box(s*.253,1.86,-.044,.056,.081,.099,ink);
  }
  pole([-.266,1.72,-.09],[-.207,1.663,-.287],.013,.011,ink,6,false);
  pole([-.207,1.663,-.287],[-.12,1.676,-.316],.011,.012,ink,6,false);
  ball(-.116,1.673,-.316,.043,.027,.025,ink,6,4);

  // Visera con canto de otro color y cierre ajustable a la espalda.
  form([[1.897,-.066,.258,.263],[1.934,-.066,.268,.268],
    [2.016,-.053,.228,.226],[2.074,-.039,.141,.129],[2.095,-.041,.051,.041]],
    [brim,cap,cap,cap],12);
  form([[1.891,-.276,.245,.201],[1.916,-.277,.246,.205],
    [1.929,-.276,.211,.183]],[brim,cap],12,cut%2?-.035:.031,.606);
  // Las orejas, la visera de neón y la corona se reconocen de espaldas.
  if(pop)for(const s of sides){
    const l:V=[s*.084,1.999,-.13],r:V=[s*.267,1.934,-.13],t:V=[s*.261,2.214,-.13];
    const l2:V=[s*.084,1.999,.011],r2:V=[s*.267,1.934,.011],t2:V=[s*.261,2.214,-.096];
    a.tri(l,r,t,cap,[0,0,-1]);a.tri(l2,r2,t2,cap,[0,0,1]);
    a.quad(l,r,r2,l2,web,[0,-1,0]);
    a.quad(r,r2,t2,t,coat,[s,0,0]);
    a.quad(l,l2,t2,t,clasp,[-s,1,0]);
    a.tri([s*.133,2.009,-.134],[s*.238,1.97,-.134],[s*.243,2.138,-.134],clasp,[0,0,-1]);
    a.tri([s*.133,2.009,.013],[s*.238,1.97,.012],[s*.243,2.138,-.051],clasp,[0,0,1]);
  }
  if(star){
    // Corona pequeña de latón con reflejos alternos en las puntas.
    const point=(i:number,top:boolean):V=>{
      const angle=PI*.2*i,peak=i%2===0;
      const r=top?peak?.167:.143:.12;
      return [r*Math.sin(angle),top?peak?2.244:2.142:2.052,-.049+r*Math.cos(angle)];
    };
    for(let i=0;i<10;i++){
      const b=point(i,false),c=point(i+1,false),e=point(i+1,true),f=point(i,true);
      a.quad(b,c,e,f,i%2?gold:cream);
      a.quad(c,b,f,e,'#bc691c');
      if(i%2===0)ball(...f,.017,.017,.017,'!ffed99',4,2);
    }
    pole([0,2.051,-.049],[0,2.092,-.049],.13,.14,gold,10,false);
    box(0,2.105,.098,.046,.046,.016,'#ea3662',0,PI*.25);
    box(0,2.105,-.196,.046,.046,.016,'#ea3662',0,PI*.25);
  }
  // Costuras a ambos lados de la gorra.
  if(!star)for(const s of sides){
    const path:V[]=[[s*.199,1.932,.134],[s*.171,2.018,.116],[s*.106,2.077,.059],[s*.038,2.097,-.01]];
    for(let i=1;i<path.length;i++)pole(path[i-1],path[i],.006,.006,brim,4,false);
  }
  if(!special)pole([0,2.088,-.04],[0,2.112,-.04],.041,.034,brim,8);
  box(0,1.919,.197,.193,.046,.024,shell);
  box(.003,1.918,.21,.165,.029,.015,brim);
  for(let i=-1;i<=1;i++)plate(.041*i,1.918,.219,.013,.013,ink);
  if(!special&&cut===2){
    box(0,1.978,-.296,.204,.099,.035,cream,0,0,.543);
  }
  if(!special&&cut===3){
    for(const s of sides)box(s*.112,1.969,-.279,.055,.093,.027,accent,-.422*s,.057*s,.507);
  }
  box(0,1.975,-.306,.114,.091,.034,ink,0,-.106,.544);
  if(pop)heart(1.975,-.341,.046,-1);
  else if(star)box(0,1.976,-.329,.046,.046,.023,gold,0,PI*.25,.54);
  else for(let i=-1;i<=1;i++){
    const h=(i===0)!==(cut>1)?.053:.032;
    box(i*.025,1.976-i*.004,-.327,.013,h,.019,neon?glow:cream,0,-.106,.544);
  }
  return a.geometry();
}
/** Los Desafinados. Cada oficio conserva su silueta incluso al perder
 * detalle al fondo de la calle. Frente hacia +Z, prendas por anillos. */
export function offBeat(type:number,distant=false){
  const a=new Art(true,distant),{box,ball,pole}=a;
  const rocker=type===0, skater=type===1, builder=type===2, dj=type===3;
  const bulky=builder||dj;
  const skin=['#54d4a0','#67c9de','#abd85a','#64dabb'][type];
  const shade=['#2c916f','#4093ac','#709839','#378d86'][type];
  const coat=['#f4464b','#8b51f8','#fc772b','#e83278'][type];
  const trim=['#912849','#562690','#bf4729','#98205b'][type];
  const jeans=['#39406a','#362457','#304268','#3f245a'][type];
  const hair=['#26213f','#f41d7a','#453155','#2c1751'][type];
  const tips=['#594778','#ff8448','#79546b','#72328b'][type];
  const black='#19152f',sock='#fbefb8',sole='#f2ca89',bright='!fff562';
  const neon=skater?'!74fff0':dj?'!ff67b9':'!ffdb54';
  const wide=[1,.94,1.31,1.28][type];
  const {form,emblem}=tailoring(a);

  // Vaqueros y calzado, con rodillera, cinta de trabajo o ruedas.
  for(const s of sides){
    a.bone=s<0?3:5;
    const knee:V=[s*.15,.49,.11],hip:V=[s*.127,.857,-.019];
    const x=s*(bulky?.193:.169);
    const thick=bulky?1.24:skater?.88:1;
    pole(hip,knee,.13*thick,.091*thick,jeans,8);
    ball(...knee,.099*thick,.104,.095*thick,jeans,7,4);
    if(builder||skater){
      box(s*.158,.49,.2,.16*thick,.145,.081,ink,s*.035,0,-.08);
      box(s*.158,.498,.245,.112*thick,.085,.014,skater?neon:gold);
    }else if(s<0){
      box(-.176,.621,.156,.118,.083,.012,ink,-.24,-.17,-.37);
      box(-.17,.633,.169,.103,.015,.017,'#8793ae',-.24,-.17,-.37);
    }
    a.bone++;
    const boot:V=[x,.157,-.012],hem:V=[x,.342,.045];
    pole(knee,boot,.089*thick,.067*thick,skater?sock:jeans,7,false);
    pole(knee,hem,.101*thick,.091*thick,jeans,8,false);
    pole([x,.315,.029],[x,.38,.06],.113*thick,.113*thick,skater?coat:'#4d5983',8);
    const shoeColor=builder?'#875033':dj?'#602454':coat;
    const shift=skater?.062:0;
    form([
      [.017+shift,.056,.117*thick,.196],[.072+shift,.059,.128*thick,.206],
      [.145+shift,.058,.115*thick,.183],[.182+shift,-.002,.097*thick,.103],
      [.261+shift,-.003,.094*thick,.088],
    ],[builder?ink:sole,shoeColor,shoeColor,builder?belt:trim],8,x,.69);
    box(x,.153+shift,.144,.139*thick,.04,.154,trim,0,0,.37);
    for(let i=0;i<2;i++)box(x,.165+shift+.024*i,.179-.046*i,.141*thick,.019,.024,builder?gold:sock,0,s*.044,.37);
    box(x,.123+shift,.22,.175*thick,.053,.041,builder?dark:sock,0,0,.19);
    if(skater)for(const z of [-.077,.049,.177]){
      pole([x-.096,.057,z],[x+.096,.057,z],.057,.057,'#ec3977',7);
      pole([x+s*.094,.057,z],[x+s*.105,.057,z],.027,.027,neon,6);
    }
  }
  a.bone=0;
  ball(0,.847,-.017,.23*wide,.145,.167,jeans,9,5);

  // Cazadora, chándal, chaleco de obras o abrigo de pinchar discos.
  a.bone=1;
  const thick=bulky?.285:.218;
  form([
    [.785,-.025,.196*wide,.174],[.835,-.031,.221*wide,.187],
    [.863,-.021,.223*wide,.183],[.911,-.016,.226*wide,.186],
    [1.052,.008,.229*wide,thick],[1.235,.066,.288*wide,thick],
    [1.34,.097,.261*wide,thick*.92],[1.411,.118,.135*wide,.138]
  ],[trim,bulky?black:sock,trim,coat,coat,coat,trim]);
  // Espalda visible desde las calles laterales.
  if(rocker||skater){
    box(0,1.123,-.183,.266,.203,.044,ink,0,0,.267);
    for(let j=-2;j<=2;j++)box(j*.039,1.129,-.211,.022,.052+.1*(1-Math.abs(j)*.42),.023,skater?neon:cream,0,0,.267);
    for(const s of sides){
      pole([s*.208,1.327,.158],[s*.036,1.127,.266],.056,.035,trim,5);
    }
  }
  if(rocker){
    box(0,1.114,.237,.109,.415,.059,dark,0,0,.336);
    box(.047,1.082,.246,.024,.361,.034,cream,0,0,.346);
    for(let i=0;i<3;i++)box(.111,.967+.089*i,.196+.034*i,.027,.027,.024,gold);
    box(-.15,1.15,.231,.128,.097,.036,trim,-.431,-.16,.22);
    box(-.152,1.16,.254,.085,.019,.021,sock,-.431,-.16,.22);
    box(.145,.976,.179,.136,.052,.04,trim,.49,.478,.315);
    box(-.145,.976,.179,.136,.052,.04,trim,-.49,-.478,.315);
    // Auriculares viejos colgados sobre el cuello.
    for(const s of sides){
      pole([s*.206,1.248,.23],[s*.206,1.21,.298],.09,.088,ink,9);
      pole([s*.206,1.214,.288],[s*.206,1.191,.323],.064,.066,cream,9);
      pole([s*.206,1.19,.321],[s*.206,1.182,.341],.044,.045,trim,8);
    }
    pole([-.205,1.263,.228],[0,1.161,.305],.024,.027,black,6,false);
    pole([.205,1.263,.228],[0,1.161,.305],.024,.027,black,6,false);
  }else if(skater){
    box(-.006,1.1,.234,.392,.097,.054,black,.185,-.526,.31);
    box(-.005,1.1,.262,.401,.039,.037,neon,.185,-.526,.31);
    box(.087,1.172,.274,.102,.136,.061,hair,.192,-.217,.39);
    box(.094,1.188,.31,.066,.029,.018,sock,.192,-.217,.39);
    for(let i=0;i<2;i++)box(.077,1.148-i*.018,.3-i*.007,.058,.009,.014,trim,.192,-.217,.39);
    pole([0,1.274,.082],[0,1.369,.098],.29,.257,trim,10);
    for(let q=0;q<2;q++){
      const end:V=[.248+q*.087,1.266-q*.134,-.586+q*.14];
      pole([.111,1.351,-.071],end,.086,.029,hair,5);
    }
  }else if(builder){
    // Tirantes reflectantes y peto con hebillas.
    for(const s of sides){
      box(s*.178,1.157,.284,.091,.389,.044,gold,.31*s,-s*.162,.328);
      box(s*.178,1.159,.318,.041,.397,.018,sock,.31*s,-s*.162,.328);
      box(s*.149,1.098,.334,.114,.094,.035,ink,0,0,.327);
      box(s*.149,1.107,.354,.068,.046,.017,gold,0,0,.327);
      box(s*.122,1.135,-.211,.099,.397,.055,gold,0,.47*s,.144);
      box(s*.138,.964,-.226,.103,.057,.032,cream);
    }
    box(0,1.006,.275,.298,.205,.068,ink,0,0,.324);
    box(0,.978,.31,.217,.092,.034,'#45517d',0,.068,.324);
    box(0,.864,.202,.171,.113,.086,gold);
    box(0,.864,.25,.096,.058,.019,brown);
    box(-.298,.873,.046,.157,.211,.271,belt,0,-.124);
    box(-.346,.913,.048,.077,.102,.286,'#ce7032',0,-.124);
    for(let i=0;i<2;i++)box(-.363,1.025,.143-.129*i,.052,.158,.04,i?red:gold,0,.327);
    box(.283,.866,.1,.132,.148,.168,black,.33,.13);
    box(.285,.865,.17,.114,.104,.081,gold,.33,.13);
    pole([.299,.866,.207],[.307,.866,.225],.037,.033,trim,8);
  }else{
    // Amplificador y collar de oro con un disco de vinilo.
    box(0,1.221,-.29,.907,.596,.307,black);
    box(0,1.238,-.445,.829,.501,.055,trim);
    for(const s of sides){
      pole([s*.214,1.24,-.472],[s*.214,1.24,-.498],.193,.185,gold,12);
      pole([s*.214,1.24,-.491],[s*.214,1.24,-.531],.161,.157,ink,12);
      pole([s*.214,1.24,-.528],[s*.214,1.24,-.548],.084,.078,sky,9);
      pole([s*.211,1.349,.249],[s*.098,1.116,.342],.042,.032,gold,7);
      pole([s*.098,1.116,.342],[0,1.081,.356],.032,.032,gold,7);
      for(const h of [-1,1]){
        box(s*.409,1.222+h*.244,-.289,.112,.118,.324,trim);
        box(s*.419,1.222+h*.244,-.31,.102,.065,.331,gold);
      }
      for(let i=0;i<3;i++)box(.46*s,1.177+i*.057,-.283,.028,.032,.108+.053*(i%2),i%2?neon:sky);
      for(let i=0;i<3;i++){
        box(s*(.19+i*.045),1.42+.034*i,-.348,.03,.254+i*.091,.052,i%2?neon:sky);
      }
    }
    pole([0,1.024,.275],[0,1.024,.384],.145,.147,gold,14);
    pole([0,1.024,.378],[0,1.024,.396],.124,.124,black,14);
    pole([0,1.024,.391],[0,1.024,.406],.052,.052,neon,10);
    pole([0,1.024,.401],[0,1.024,.414],.014,.016,black,7);
    for(let i=-4;i<=4;i++)box(i*.051,.864,.178-.005*i*i,.038,.06+.027*(i*i%3),.08,i%2?sky:neon,i*.134);
  }
  ball(0,1.357,.119,.201,.166,.154,shade,8,4);

  // Las manos tienen pulgar y tres dedos curvados. Cada oficio cambia el
  // gesto de los brazos, el volumen de la manga y los puños.
  for(const s of sides){
    a.bone=s<0?7:8;
    const u:V=[s*.236*wide,1.26,.092];
    const elbow:V=builder?[s*.503,1.048,.309]:skater?[s*.373,.989,.234]:
      dj?[s*.544,1.196,.29]:[s*.368,1.112,.355];
    const hand:V=builder?[s*.412,1.131,.661]:skater?[s*.325,1.163,.517]:
      dj?[s*.496,1.303,.664]:[s*.321,1.185,.633];
    const width=bulky?1.32:skater?.91:1;
    const along=(f:number):V=>[elbow[0]+(hand[0]-elbow[0])*f,elbow[1]+(hand[1]-elbow[1])*f,elbow[2]+(hand[2]-elbow[2])*f];
    const sleeve=rocker?sock:coat;
    ball(...u,.153*width,.137*width,.158*width,sleeve,8,5);
    pole(u,elbow,.139*width,.107*width,sleeve,7,false);
    ball(...elbow,.107*width,.104*width,.11*width,skater?ink:sleeve,7,4);
    pole(elbow,hand,.085*width,.053*width,skin,7,false);
    pole(elbow,along(.389),.116*width,.106*width,sleeve,7,false);
    pole(along(.313),along(.455),.119*width,.119*width,rocker?coat:trim,8);
    pole(along(.354),along(.408),.121*width,.121*width,dj?sky:skater?neon:sock,8,false);
    if(builder||dj){
      pole(along(.673),along(.9),.117*width,.1*width,builder?belt:gold,8);
      pole(along(.747),along(.825),.122*width,.116*width,builder?gold:cream,8,false);
    }else if(skater){
      pole(along(.691),along(.81),.072,.078,hair,7);
    }
    const glove=builder?'#b45936':skin;
    ball(...hand,.093*width,.085*width,.087*width,glove,7,4);
    const knuckle=(x:number,y:number,z:number):V=>[hand[0]+x*s*width,hand[1]+y*width,hand[2]+z*width];
    if(builder){
      for(let j=-1;j<=1;j++){
        pole(knuckle(j*.05,.01,.009),knuckle(j*.062,.078,.099),.035,.04,gold,6);
      }
    }else{
      for(let j=-1;j<=1;j++){
        const step=skater?.073:.093;
        const tip=dj&&j===-1;
        const mid=knuckle(j*.071,.055+step*(j===0?.71:.39),.104);
        pole(knuckle(j*.047,.032,.016),mid,.032*width,.027*width,skin,6,false);
        pole(mid,knuckle(j*.083,tip?.216:.091+step*(j===0?.24:.074),tip?.132:.178),.029*width,.019*width,skin,6);
      }
    }
    pole(knuckle(-.036,0,.033),knuckle(-.132,.033,.071),.044*width,.022*width,glove,6);
  }

  a.bone=2;
  const hw=builder?.282:dj?.291:skater?.231:.258;
  // Mentón, pómulos y frente ancha. La mandíbula se adelanta ligeramente.
  form([
    [1.315,.331,hw*.415,.108],[1.359,.301,hw*.66,.196],
    [1.485,.239,hw*.91,.237],[1.56,.202,hw,.247],
    [1.722,.186,hw*.936,.212],[1.79,.179,hw*.637,.147],
    [1.827,.171,hw*.206,.071],
  ],[shade,skin,skin,skin,skin,shade],12,0,builder?.61:.795);
  for(const s of sides){
    const base=hw*.875*s;
    // Oreja angulosa doblada hacia arriba.
    const tip:V=[s*(hw+.095),1.635,.171],nub:V=[s*(hw+.044),1.548,.258];
    const top:V=[base,1.594,.186],lower:V=[base,1.462,.191],rear:V=[base,1.555,.102];
    a.tri(top,tip,nub,skin,[0,0,1]);a.tri(nub,tip,lower,shade,[s,0,1]);
    a.tri(lower,nub,top,shade,[0,0,1]);a.tri(rear,tip,top,skin,[0,1,0]);
    a.tri(lower,tip,rear,shade,[0,0,-1]);
    box(s*(hw*.717),1.486,.393,.047,.012,.03,shade,s*.56,.18*s);
    box(s*(hw*.736),1.469,.384,.036,.009,.023,shade,s*.56,.18*s);
    if(rocker&&s>0){
      pole([base+.018,1.524,.219],[base+.042,1.47,.226],.012,.013,gold,6);
      ball(base+.042,1.467,.226,.025,.031,.025,gold,6,3);
    }
  }
  // Boca de cantante desafinado. El interior y la lengua se leen incluso
  // cuando desaparecen los detalles pequeños con la distancia.
  const corners:Line=dj?
    [[-.167,1.459],[-.016,1.446],[.103,1.459],[.169,1.475],[.137,1.398],[.065,1.353],[-.041,1.339],[-.119,1.375]]:
    builder?
    [[-.144,1.441],[-.074,1.479],[.073,1.47],[.151,1.445],[.109,1.375],[.006,1.352],[-.108,1.378]]:
    skater?[[-.138,1.412],[-.071,1.455],[.049,1.457],[.154,1.486],[.126,1.402],[.043,1.36],[-.054,1.368]]:
    [[-.155,1.454],[-.101,1.461],[.059,1.453],[.137,1.474],[.144,1.425],[.098,1.36],[-.033,1.343],[-.115,1.381]];
  emblem(corners,.497,.084,black,shade);
  emblem([[-.073,1.38],[-.031,1.404],[.022,1.401],[.076,1.381],[.032,1.363],[-.026,1.36]],.503,.012,'#f95871',trim);
  // Dientes irregulares con las esquinas de los incisivos redondeadas.
  function tooth(x:number,y:number,w:number,h:number,tilt:number,up=false,color=sock){
    const outline:Line=[[-.5,.5],[.5,.5],[.468,-.266],[.325,-.5],[-.377,-.45],[-.45,-.347]];
    const sign=up?-1:1;
    const curve:Line=outline.map(([u,v])=>[x+w*u-tilt*h*v*sign,y+v*h*sign+tilt*w*u]);
    emblem(curve,.518,.028,color,color===gold?belt:cream);
  }
  if(dj){
    for(let i=-2;i<=2;i++){
      const high=i===1?.036:.021;
      tooth(i*.053,1.446-high*.81+.004*i*i,.049,high*1.78,.061*i);
    }
    tooth(.082,1.38,.049,.043,.258,true,gold);
  }else{
    for(const s of sides){
      const x=s*(builder?.08:.077);
      tooth(x,1.437+s*(skater?.013:.004),.054,s>0?.054:.063,.13*s);
    }
    tooth(skater?.079:-.071,1.381,.041,.046,-.218,true);
    if(!builder)tooth(.013,1.442,.046,.029,.07);
  }
  // Plano nasal, fosas y ojeras.
  if(dj||skater)box(.003,1.579,.495,.123,.039,.042,black);
  pole([0,1.534,.44],[.009,1.472,.485],.022,.044,skin,6);
  for(const s of sides)box(.008+s*.017,1.476,.5,.014,.013,.008,shade,0,-.45*s);
  for(const s of sides){
    const x=s*(builder||dj?.116:.103),y=1.575+(rocker?.01*s:skater?.014*s:0);
    const size=rocker?1+s*.137:skater?.922:builder?.85:1;
    const goggle=skater||dj;
    if(goggle){
      ball(x,y,.39,.132,.107,.089,black,9,5);
      ball(x,y,.434,.119,.099,.063,dj?'#d42f74':tips,9,5);
    }
    const z=goggle?.469:.416;
    ball(x,y,z,.114,.094*size,.061,black,10,5);
    if(!dj){
      ball(x,y,z+.042,.083,.073*size,.042,bright,10,5);
      // Mirada descentrada y brillo a contraluz.
      ball(x-(s*.014),y-.003,z+.079,.022,.035*size,.012,'#392049',7,4);
      ball(x-(s*.014)-.01,y+.012,z+.09,.009,.011,.006,'!ffffff',5,3);
    }else{
      const stars:Line=[];
      for(let i=0;i<10;i++){
        const r=i%2?.041:.083,theta=PI*i/5;
        stars.push([x+r*Math.sin(theta),y+r*Math.cos(theta)]);
      }
      emblem(stars,z+.063,.027,bright,neon);
    }
    const angle=builder?.232*s:skater?.264*s:rocker?(s<0?-.374:-.122):.154*s;
    if(!dj){
      const brow=y+.068+(rocker&&s>0?.04:0);
      box(x,brow,z+.032,.174,.033,.098,hair,0,angle);
      box(x,brow,z+.073,.187,.041,.035,hair,0,angle);
    }
  }
  if(rocker){
    // Tupé de locutor, con dos mechones ondulados barridos hacia un lado.
    form([[1.451,.071,.156,.118],[1.588,.084,.257,.153],
      [1.745,.165,.271,.231],[1.839,.187,.246,.197]], [hair,hair,hair],10);
    for(const s of sides){
      pole([s*.208,1.771,.241],[s*.226,1.541,.287],.071,.029,hair,6);
      pole([s*.162,1.765,.014],[s*.188,1.453,-.013],.076,.016,hair,5);
    }
    form([[1.678,.345,.106,.064],[1.767,.309,.255,.147],
      [1.853,.307,.308,.181],[1.945,.316,.25,.124],[1.992,.309,.129,.072]],
      [hair,hair,hair,tips],10,.025);
    pole([-.141,1.883,.384],[-.256,1.712,.379],.115,.025,hair,7);
    pole([.184,1.829,.176],[.357,1.972,.212],.117,.009,hair,6);
    pole([-.24,1.793,.386],[-.238,1.67,.303],.035,.009,hair,6);
    emblem([[-.201,1.857],[-.124,1.919],[.027,1.932],[.137,1.894],[.011,1.911],[-.12,1.89]],.482,.059,tips,hair);
    pole([-.134,1.713,-.075],[-.092,1.465,-.051],.082,.041,hair,6);
    pole([.129,1.796,-.073],[.161,1.553,-.023],.096,.036,hair,6);
    pole([.108,1.783,.386],[.048,1.691,.437],.059,.012,hair,6);
    // Horquilla de rayo, visible al llegar desde la acera.
    emblem([[.134,1.816],[.193,1.905],[.237,1.905],[.19,1.848],[.234,1.848],[.13,1.754],[.165,1.816]],
      .479,.068,gold,belt);
  }else if(skater){
    // Cresta de patinadora y cinta elástica de las gafas.
    for(const s of sides){
      box(.225*s,1.649,.163,.012,.023,.174,shade,0,0,.284);
      box(.216*s,1.681,.147,.021,.014,.134,shade,0,0,.284);
    }
    form([[1.548,.184,.236,.214],[1.597,.181,.235,.215],[1.617,.183,.235,.212]],[black,tips],10);
    for(const s of sides){
      box(s*.194,1.565,.345,.074,.071,.163,black,-s*.198);
      box(s*.224,1.576,.294,.038,.045,.075,neon,-s*.198);
    }
    const crest:V[]=[[.034,1.926,.436],[.018,2.035,.311],[.006,2.09,.115],
      [0,2.067,-.076],[0,1.953,-.201],[0,1.795,-.289],[0,1.605,-.331]];
    for(let i=0;i<crest.length;i++){
      const end=crest[i],root:V=[0,1.719-Math.max(0,i-3)*.06,.325-.103*i+.005*i*i];
      const mid:V=[.014,.68*end[1]+.32*root[1],.68*end[2]+.32*root[2]];
      pole(root,mid,.115,.081,hair,6,false);
      pole(mid,end,.082,.008,i%2?hair:tips,6,false);
    }
  }else if(builder){
    // Casco de obra con visera, linterna frontal y bigote de capataz.
    for(const s of sides){
      pole([s*.031,1.473,.491],[s*.16,1.46,.501],.039,.044,hair,6);
      pole([s*.156,1.46,.501],[s*.202,1.483,.464],.047,.015,hair,6);
      box(s*.2,1.568,.292,.061,.116,.085,hair,.155*s);
    }
    box(-.286,1.725,.195,.04,.059,.148,trim,-.1,.19);
    for(let j=0;j<3;j++)box(-.308,1.725,.15+.04*j,.023,.031,.018,j===1?cream:gold,-.1,.19);
    form([[1.65,.193,.303,.284],[1.69,.195,.309,.299],
      [1.791,.18,.286,.275],[1.87,.17,.211,.185],[1.91,.176,.146,.119]],
      [trim,gold,gold,gold],12);
    form([[1.665,.31,.324,.308],[1.707,.31,.328,.307]],[gold],12);
    box(0,1.83,.159,.087,.19,.348,'#ffb529');
    pole([0,1.77,.399],[0,1.77,.503],.102,.098,ink,10);
    pole([0,1.77,.495],[0,1.77,.529],.078,.07,cream,10);
    pole([0,1.77,.527],[0,1.77,.547],.051,.045,'!fffbe1',8);
  }else{
    // El DJ lleva auriculares de cabina, afro y corona con ecualizador.
    ball(0,1.786,.119,.382,.246,.326,hair,10,6);
    for(let j=0;j<9;j++){
      const angle=PI*2*j/9;
      const x=Math.sin(angle)*.293,z=.144+Math.cos(angle)*.219;
      ball(x,1.763+.064*Math.cos(angle),z,.149,.158,.147,hair,8,5);
      ball(x*.981,1.84+.064*Math.cos(angle),z,.122,.111,.126,tips,7,4);
    }
    for(const s of sides){
      box(s*.224,1.58,.358,.064,.066,.245,black,-.31*s);
      pole([s*.25,1.572,.208],[s*.354,1.572,.208],.142,.177,black,12);
      pole([s*.345,1.572,.208],[s*.391,1.572,.208],.156,.128,gold,12);
      pole([s*.39,1.572,.208],[s*.403,1.572,.208],.092,.095,trim,10);
      pole([s*.403,1.572,.208],[s*.411,1.572,.208],.062,.056,sky,10);
      pole([s*.316,1.61,.199],[s*.271,1.938,.152],.039,.039,black,7);
    }
    form([[1.924,.215,.232,.203],[2.003,.225,.258,.217],[2.039,.225,.251,.211]],
      [gold,cream],10);
    for(let i=0;i<7;i++){
      const x=Math.sin(PI*i*2/7),z=Math.cos(PI*i*2/7);
      const tip:V=[.286*x,2.189+.05*(i===0?1:0),.216+.254*z];
      pole([.194*x,1.997,.222+.172*z],tip,.104,.015,gold,5);
      ball(...tip,.032,.032,.032,i%2?neon:sky,6,3);
    }
    box(0,1.997,.47,.091,.091,.041,neon,0,.785);
  }
  return a.geometry();
}
export const scales=[1,.87,1.24,1.92];
// Direcciones del brazo y el antebrazo en la pose de agarre. Durante
// la celebración se orientan de forma independiente, sin estirar la malla.
const upperRest=[new T.Vector3(.129,-.28,-.34).normalize(),new T.Vector3(.199,-.24,-.033).normalize()];
const lowerRest=[new T.Vector3(.45,.207,-.278).normalize(),new T.Vector3(-.169,.147,-.236).normalize()];
const direction=new T.Vector3(),turn=new T.Quaternion();
const blend=(from:number,to:number,w:number)=>from+(to-from)*w;
/** Un esqueleto por actor y una llamada por silueta. Se reutilizan al salir de cuadro. */
export class Actor{
  bones:T.Bone[]=[];
  mesh:T.SkinnedMesh;
  private stride=0;private amount=0;
  private shot=-1;private period=0;private celebrating=false;
  private foeId=-1;private dancing=0;private chord=0;private charge=0;private gait=1;
  constructor(geo:T.BufferGeometry,private ink:Ink,foe:boolean){
    const m=this.mesh=new T.SkinnedMesh(geo,foe?ink.cast:ink.hero),points=rig(foe);
    for(const [i,p] of points.entries()){
      const b=new T.Bone();b.name=joints[i];b.position.set(...p);
      if(i) {b.position.sub(new T.Vector3(...points[parent[i]]));this.bones[parent[i]].add(b)}
      else m.add(b);
      this.bones.push(b);
    }
    m.bind(new T.Skeleton(this.bones));m.frustumCulled=false;
  }
  hero(p:DJ,t:number,delta:number,mine:boolean,fast=false){
    const b=this.bones,m=this.mesh;
    if(this.celebrating){
      this.celebrating=false;this.shot=-1;
      b[0].position.x=0;
      b[3].rotation.set(0,0,0);b[5].rotation.set(0,0,0);
      b[7].quaternion.identity();b[8].quaternion.identity();
      b[10].quaternion.identity();b[11].quaternion.identity();
      b[12].scale.setScalar(1);
    }
    const w=Math.min(1,p.run*.21),air=Math.max(0,Math.sin(p.jump/.53*PI));
    this.amount+=(w-this.amount)*(1-Math.exp(-delta*14));
    this.stride+=delta*(p.run*.84+7.7);
    const pace=this.amount,step=Math.sin(this.stride)*pace,breath=Math.sin(3*t+p.id);
    // gun es el tiempo restante. Conserva la cadencia del disparo aunque
    // el jugador cambie de instrumento mientras termina de recargar.
    if(p.gun<=0)this.shot=-1;
    else if(this.shot!==p.shoots){
      this.shot=p.shoots;
      this.period=p.weapon===0?0:(p.weapon===1?.84:.49)/((1+.3*p.upgrades[2])*(fast?1.64:1));
    }
    const age=Math.max(0,this.period-p.gun);
    const kick=p.gun<=0?0:this.period===0?.1*Math.min(1,Math.max(0,(p.gun-.052)*7)):.04*Math.exp(-age*15);
    m.position.set(p.x,air*.534+Math.abs(step)*.026,p.z);m.rotation.y=-p.yaw;
    b[1].rotation.set(-p.pitch*.56-.086*pace+kick,-step*.041,-step*.036);
    b[1].position.y=.97+breath*.009;
    b[2].rotation.set(-p.pitch*.34+.04*breath,mine?.049:.14*Math.sin(t*2),0);
    const pass=Math.cos(this.stride)*pace;
    b[3].rotation.x=step*.64+air*.75;b[4].rotation.x=-Math.max(0,pass)*.93-air*1.04;
    b[5].rotation.x=-step*.64-air*.53;b[6].rotation.x=-Math.max(0,-pass)*.93-air*.4;
    b[9].rotation.set(.086*Math.cos(t*7)-pace*.17,-.05+.23*Math.sin(t*4)+pace*.43,step*.08);
    b[0].rotation.z=step*.019;
  }
  /** Ocho tiempos de fiesta en cuatro segundos. Se repite sin corte. */
  victory(p:DJ,t:number){
    const b=this.bones,m=this.mesh;
    const bar=t*PI*.5,step=Math.sin(4*bar),beat=Math.cos(8*bar);
    const hand=p.id%2===0?1:-1,swing=step*hand;
    const cheer=Math.max(0,-Math.cos(bar))**2,roll=Math.max(0,-Math.sin(bar))**2;
    this.celebrating=true;
    // Repliega la culata dentro de la mochila. Cada actor conserva su
    // geometría y materiales, incluso si comparte aspecto con el vestidor.
    b[12].scale.setScalar(.0001);
    for(const child of b[1].children)if(child instanceof T.Mesh)child.visible=false;
    const liftL=Math.max(0,-swing)**2,liftR=Math.max(0,swing)**2;
    m.position.set(p.x,.011+.028*(1-beat)*cheer,p.z);m.rotation.y=-p.yaw;
    b[0].position.x=.056*swing;
    b[0].rotation.set(0,0,.029*swing);
    b[1].position.y=.965+.014*beat;
    b[1].rotation.set(-.039+.078*beat,.252*swing+.132*Math.sin(2*bar),-.165*swing);
    b[2].rotation.set(-.074+beat*.134,-swing*.31,.148*swing);
    b[3].rotation.set(.019+liftL*.616,.059*liftL,-.164*liftL);
    b[4].rotation.x=-liftL*.954;
    b[5].rotation.set(.019+liftR*.616,-.059*liftR,.164*liftR);
    b[6].rotation.x=-liftR*.954;
    b[9].rotation.set(.098*beat,.18+.332*Math.sin(4*bar+.7),.136*swing);
    for(let i=0;i<2;i++){
      const side=i*2-1;
      const arm=b[7+i],forearm=b[10+i];
      const up=blend(.5+.5*side*swing,.96,cheer);
      const twist=roll*Math.cos(8*bar)*side;
      const elbow=blend(-.77+1.53*up,.19*twist,roll);
      const wrist=blend(-.42+1.5*up,.56*twist,roll);
      direction.set(side*(.76-.31*up),elbow,-.34-.31*roll).normalize();
      arm.quaternion.setFromUnitVectors(upperRest[i],direction);
      direction.set(side*(.291+.171*beat-.944*roll),wrist,-.279-.33*roll).normalize();
      turn.setFromUnitVectors(lowerRest[i],direction);
      forearm.quaternion.copy(arm.quaternion).invert().multiply(turn);
    }
  }
  foe(p:Mob,t:number,delta:number,dance=false,windup=0,bis=0){
    const b=this.bones,m=this.mesh,kind=p.type;
    const rocker=kind===0,skater=kind===1,builder=kind===2,dj=kind===3;
    m.geometry.userData.type=kind;
    // Un actor del grupo reutilizable puede representar a otro enemigo
    // al terminar la oleada. No debe heredar su última pose de baile.
    const level=dj?Math.max(0,Math.min(1,windup)):0;
    const gait=p.stun>0?.06:p.strike>0?.1:p.slow>0?.39:1;
    if(this.foeId!==p.id){
      this.foeId=p.id;this.dancing=dance?1:0;this.chord=Math.min(1,level*8);
      this.charge=level;this.gait=gait;
    }
    const ease=1-Math.exp(-delta*9);
    this.dancing=blend(this.dancing,dance?1:0,ease);
    this.chord=blend(this.chord,Math.min(1,level*8),ease);
    if(level>0)this.charge=level;
    const chord=this.chord,party=this.dancing*this.dancing*(3-2*this.dancing)*(1-chord);
    const disco=party+chord>.001;
    // Cuatro golpes en los 2,25 segundos de Fiebre disco. Los vecinos
    // se responden a un lado y otro sin cambiar de posición en el mapa.
    const bar=t*(PI*16/9)+(p.id%4)*.111;
    const weave=disco?Math.sin(bar)*(p.id%2===0?1:-1):0;
    const bounce=disco?Math.cos(2*bar):0;
    const stomp=disco?Math.sin(2*bar):0;
    // El Rey acelera el gesto de batuta a lo largo de los 3,55 segundos.
    const q=this.charge;
    const cue=chord>.001?Math.sin(PI*(q*5+q*q*8)):0;
    const slam=Math.max(0,(q-.91)/.09);
    const raised=q-slam*slam;
    // En el bis los pies se separan del asfalto, los brazos se abren y
    // cada tipo de vecino vuelve a caer con un tiempo de vuelo distinto.
    const u=bis>0&&!dj&&p.stun>0?Math.min(1,Math.max(0,1.4-bis)/(.91+.073*(p.id%4))):1;
    const arc=4*u*(1-u);
    const air=bis>0?arc*(builder?.91:skater?1.46:1.23):
      Math.sin(Math.min(1,p.stun/.85)*PI)*Math.min(1,p.kick*.6)*(1-party);
    const pace=this.gait=disco?blend(this.gait,gait,ease):gait;
    this.stride+=delta*(rocker?6.2:skater?7.4:builder?4.7:3.8)*pace;
    const stride=this.stride+p.id*2.7;
    const step=Math.sin(stride)*pace,pass=Math.cos(stride)*pace;
    const sway=Math.sin(t*(dj?4:3)+p.id),accent=p.id%2?1:-1;
    // El gesto se carga durante el compás y golpea al terminarlo.
    const beat=Math.max(0,p.strike)/(rocker?1.29:skater?1.12:builder?1.58:2);
    const hit=Math.min(1,Math.max(0,(beat-.78)*5));
    const wind=Math.sin(Math.min(1,beat*1.28)*PI*.5)*(1-hit);

    // La patinadora desliza hacia los lados. Los demás alzan la rodilla
    // al avanzar. Se compensa la altura del pie de apoyo en cada zancada.
    const swing=step*(skater?.246:builder?.37:dj?.321:.496);
    const bend=skater?.28:builder?.448:dj?.36:.663;
    const crouch=skater?.17:.014+wind*.102;
    const kickL=Math.max(0,weave)**2,kickR=Math.max(0,-weave)**2;
    const squat=party*(.131+.072*bounce)+chord*(.16+.037*cue);
    const left=blend(-swing-crouch,-.39*kickL,party)-squat-arc*(accent>0?.52:.19);
    const right=blend(swing-crouch,-.39*kickR,party)-squat-arc*(accent<0?.52:.19);
    const kneeL=blend(Math.max(0,pass)*bend+crouch*2,.74*kickL,party)+2*squat;
    const kneeR=blend(Math.max(0,-pass)*bend+crouch*2,.74*kickR,party)+2*squat;
    const sole=(hip:number,knee:number)=>{
      const leg=hip+knee;
      const foot=skater?(leg>0?.067:-.187):(leg>0?.133:-.239);
      return .85-.36*Math.cos(hip)-.11*Math.sin(hip)-(skater?.433:.473)*Math.cos(leg)
        -foot*Math.sin(leg)-(skater?.057:0);
    };
    const contact=Math.min(sole(left,kneeL),sole(right,kneeR));
    m.position.set(p.x,air*1.44+(.007-contact)*scales[kind],p.z);
    m.rotation.y=PI-p.yaw+(u<1?accent*PI*2*u*u*(3-2*u):0);
    // La tinta permanece en el contorno toda la ráfaga. Evita alternar
    // entre el color del personaje y un fogonazo en cada impacto.
    m.material=p.last>.72||p.flash>.046?this.ink.flash:this.ink.cast;
    m.scale.setScalar(scales[kind]);
    b[3].rotation.set(left,0,skater?-Math.max(0,pass)*.36:0);
    b[4].rotation.x=kneeL;
    b[5].rotation.set(right,0,skater?-Math.min(0,pass)*.36:0);
    b[6].rotation.x=kneeR;
    b[0].rotation.set(-air*.56,0,p.stun>0&&!dance?Math.cos(t*12)*.15:step*(skater?.05:.033));

    // Un locutor que tropieza a destiempo, una velocista, un capataz
    // pesado y el DJ que dirige el baile con las dos manos.
    const lean=(skater?.222:builder?.066:dj?-.036:.048)-wind*.194+hit*.3;
    const groove=Math.sin(2*stride)*pace;
    b[1].rotation.set(lean+groove*(dj?.087:.031)-Math.min(.29,p.kick*.04),
      step*(skater?.277:builder?.093:.16)-wind*accent*.143,sway*.038+step*(dj?.071:skater?.094:.024));
    b[2].rotation.set(-lean*.76+groove*.052,.109*sway-step*.097,
      rocker?accent*.128+step*.086:skater?-step*.142:builder?step*.032:step*.133);
    const pump=step*(skater?.807:builder?.282:dj?.335:.424);
    const reach=wind*(builder?1.403:1.04)-hit*.212+air;
    const offset=(rocker?.174*accent:dj?.157*sway:0)*(1-wind);
    const lift=(skater?.307:builder?-.093:dj?-.195:-.086)-reach;
    const spread=dj?.137+step*.194:skater?.13:.052;
    b[7].rotation.set(lift+pump+offset,-spread,-.128*wind);
    b[8].rotation.set(lift-pump-offset,spread,.128*wind);
    if(arc>0){
      b[0].rotation.z+=arc*accent*.31;
      b[7].rotation.z-=arc*.786;b[8].rotation.z+=arc*.786;
      b[4].rotation.x+=arc*.51;b[6].rotation.x+=arc*.51;
      return;
    }
    if(!disco)return;
    const pose=(i:number,x:number,y:number,z:number,weight:number)=>{
      const r=b[i].rotation;
      r.set(blend(r.x,x,weight),blend(r.y,y,weight),blend(r.z,z,weight));
    };
    if(party>.001){
      pose(0,-air*.56,0,.03*weave,party);
      pose(1,(skater?.132:-.015)+bounce*(builder?.135:.067),weave*(skater?.482:.314),
        weave*(rocker?.225:.138),party);
      pose(2,-.12+stomp*.146,-.269*weave,-.211*weave,party);
      b[3].rotation.z-=party*.215*kickL;
      b[5].rotation.z+=party*.215*kickR;
      for(let i=0;i<2;i++){
        const side=i*2-1;
        const wave=weave*side;
        // Locutor a lo disco, patinadora robot, puños del capataz
        // y dos manos de director de orquesta para el Rey.
        if(rocker)pose(7+i,-.52+1.031*wave,side*(.526+.144*stomp),.192*weave,party);
        else if(skater)pose(7+i,-.539+.782*Math.tanh(3*wave),side*(.466+.286*bounce),side*.216*stomp,party);
        else if(builder)pose(7+i,-.694+.516*bounce+.306*wave,side*(.269+.174*stomp),.19*weave,party);
        else pose(7+i,-1.035+.395*wave,side*(.512+.251*bounce),.14*stomp,party);
      }
    }
    if(chord>.001){
      pose(1,-.078-.182*raised+.051*cue+.271*slam*slam,0,.04*cue,chord);
      pose(2,.056-.21*raised+.095*cue,0,-.055*cue,chord);
      const arms=-.459-.987*raised+.128*cue+.55*slam*slam;
      const open=.7-.313*raised;
      pose(7,arms,-open,-.12*cue,chord);
      pose(8,arms,open,.12*cue,chord);
    }
  }
  dispose(){this.mesh.skeleton.dispose()}
}
