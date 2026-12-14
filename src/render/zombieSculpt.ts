import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { ZombieKind } from '../config';
import type { Sculpture } from './modelBatch';
import { zombieColors } from './cartoon';

type Triple = [number, number, number];
type Pair = [number, number];
type Ring = [height: number, centerX: number, halfX: number, halfZ: number];
interface Profile {
  jacket: number; trim: number; pants: number; shoes: number;
  leg: Pair; hip: number;
  torso: Triple; tilt: number;
  head: Triple; headOffset: Pair; square: number;
  arm: Pair; shoulder: number; armRest: number;
}

export const zombieProfiles: Record<ZombieKind|'lanzador', Profile> = {
  lanzador: { jacket:0x216266,trim:0xc48651,pants:0x344b61,shoes:0x3b4656,leg:[.39,.14],hip:.144,
    torso:[.38,.42,.48],tilt:.33, head:[.32,.30,.32],headOffset:[.21,.48],square:.85,
    arm:[.63,.105],shoulder:.235,armRest:-.78 },
  comun: { jacket: 0x327c75, trim: 0xb9db8a, pants: 0x40406a, shoes: 0x474454,
    leg: [.46,.143], hip: .108, torso: [.35,.51,.42], tilt: .13,
    head: [.35,.362,.34], headOffset: [.118,.64], square: .78,
    arm: [.48,.105], shoulder: .202, armRest: -.29 },
  corredor: { jacket: 0xc24644, trim: 0xffdf84, pants: 0x4a2d4b, shoes: 0xff684d,
    leg: [.59,.108], hip: .089, torso: [.27,.43,.33], tilt: .56,
    head: [.35,.312,.262], headOffset: [.12,.56], square: .94,
    arm: [.49,.085], shoulder: .151, armRest: -.92 },
  bruto: { jacket: 0x624672, trim: 0xca9457, pants: 0x3f435c, shoes: 0x40344e,
    leg: [.54,.227], hip: .205, torso: [.63,.78,.87], tilt: .25,
    head: [.428,.37,.45], headOffset: [.365,.745], square: .85,
    arm: [.74,.255], shoulder: .433, armRest: -1.14 },
  hinchado: { jacket: 0x947543, trim: 0xffda73, pants: 0x5d5571, shoes: 0x5a4f5c,
    leg: [.37,.162], hip: .163, torso: [.60,.59,.63], tilt: -.13,
    head: [.331,.312,.345], headOffset: [.208,.69], square: .83,
    arm: [.37,.107], shoulder: .278, armRest: -.67 },
};

const ink = 0x342c46, bridle = 0x54405d;
const rounded = (v: number, n: number) => Math.sign(v) * Math.pow(Math.abs(v), n);

/** Cuerpo continuo con aros esculpidos, normales suaves y tapas cerradas.
 * Las coordenadas son fracciones de un volumen local; +X es el frente del zombi. */
function shell(rings: Ring[], square: number, sides = 10) {
  const pos: number[] = [], idx: number[] = [];
  for (const [y, x, rx, rz] of rings) for (let i=0; i<sides; i++) {
    const a=2*Math.PI*i/sides;
    pos.push(x + rx*rounded(Math.cos(a),square), y, rz*rounded(Math.sin(a),square));
  }
  for (let e=0; e<rings.length-1; e++) for (let i=0; i<sides; i++) {
    const a=e*sides+i, b=e*sides+(i+1)%sides, c=a+sides, d=b+sides;
    idx.push(a,c,b,b,c,d);
  }
  const lo=pos.length/3, hi=lo+1, tail=(rings.length-1)*sides;
  pos.push(rings[0][1],rings[0][0],0,rings.at(-1)![1],rings.at(-1)![0],0);
  for(let i=0;i<sides;i++) {
    const j=(i+1)%sides;
    idx.push(lo,i,j,hi,tail+j,tail+i);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Costuras y piezas estampadas: un recorte plano de 2–5 triángulos, no
// otra malla ni otra textura. El contorno de cada recorte mira hacia +X.
function patch(m:Sculpture,c:number,points:Triple[]) {
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(points.flat(),3));
  const indices:number[]=[];
  for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
  geo.setIndex(indices);geo.computeVertexNormals();
  // El sentido del contorno se da en proyección local sobre el plano YZ.
  if(geo.getAttribute('normal').getX(0)<0){
    indices.reverse();geo.setIndex(indices);geo.computeVertexNormals();
  }
  m.shape(geo,c,[0,0,0],[1,1,1]);
}

const bodyLines: Record<ZombieKind|'lanzador', Ring[]> = {
  lanzador: [[0,-.13,.34,.36],[.25,-.06,.43,.45],[.72,.02,.50,.53],[1,.09,.38,.43]],
  comun: [[-.01,-.05,.30,.35],[.20,-.02,.41,.42],[.53,.03,.49,.45],[.81,.02,.46,.56],[1,.09,.31,.36]],
  corredor: [[-.02,-.05,.29,.29],[.30,-.04,.34,.32],[.56,.00,.44,.39],[.83,.08,.51,.55],[1,.17,.29,.28]],
  bruto: [[-.05,.06,.24,.25],[.10,.065,.30,.31],[.29,.055,.35,.36],[.52,.005,.48,.48],[.72,-.06,.59,.56],[.88,-.12,.61,.58],[1.00,-.17,.48,.42],[1.08,-.18,.27,.25]],
  hinchado: [[-.23,.16,.24,.31],[-.16,.22,.52,.52],[-.01,.22,.68,.67],[.20,.19,.77,.71],[.40,.145,.715,.685],[.55,.09,.63,.61],[.71,.012,.51,.49],[.84,-.04,.38,.38],[1,-.10,.23,.22]],
};

export function sculptBody(m: Sculpture, kind: ZombieKind|'lanzador') {
  const p=zombieProfiles[kind], [x,y,z]=p.torso;
  m.shape(shell(bodyLines[kind],kind==='bruto'?.97:kind==='hinchado'?1:.85),kind==='hinchado'?0xd3a44e:p.jacket,[0,0,0],[x,y,z]);

  switch(kind) {
    case 'lanzador':
      m.box(0x382f49,[-.18,.245,0],[.19,.34,.295],[0,0,-.19]);
      for(const l of [-1,1]){
        m.beam(0xbc724a,[-.237,.09,l*.117],[-.17,.439,l*.117],.059,.063,7);
        m.beam(0xfaad65,[-.171,.40,l*.142],[.137,.32,l*.137],.031,.034,6);
      }
      m.beam(0x345467,[-.17,.41,-.119],[-.235,.60,-.16],.023,.014,6);
      break;
    case 'comun':
      // Peto encerado: pieza frontal de tela, no una caja pegada al torso.
      // El tirante intacto sostiene una hebilla de latón sobre la camisa.
      m.shape(shell([[.0,.03,.40,.41],[.26,.06,.47,.45],[.62,.06,.51,.51],[.92,-.06,.53,.50],[1,-.04,.28,.31]],.83,8),
        0xd57339,[.007,y*.39,0],[x*.98,y*.60,z*1.04],[.15,0,-.04]);
      m.shape(shell([[-.10,.01,.46,.48],[.10,.02,.51,.51],[.34,.04,.47,.46],[.64,.06,.43,.42]],.74,7),
        0x20515b,[.009,-.017,.008],[x,y,z],[.12,0,-.04]);
      // Cada plano del canesú sigue la curvatura de la camisa.
      patch(m,0x163446,[[.161,.391,-.127],[.233,.392,.012],[.216,.122,.01],[.148,.132,-.132]]);
      patch(m,0x287681,[[.233,.392,.012],[.19,.408,.13],[.165,.137,.129],[.216,.122,.01]]);
      patch(m,0x26636d,[[.167,.378,-.12],[.237,.378,.015],[.22,.147,.011],[.157,.151,-.122]]);
      m.beam(0x24394c,[.191,.32,.106],[.105,.498,.142],.045,.031,4);
      m.box(0xe4ac4b,[.206,.39,.11],[.029,.073,.083],[.07,-.04,.26]);
      m.box(0x392438,[.223,.387,.11],[.009,.036,.056],[.07,-.04,.26]);
      // Ribete crema, solapa en pico y botón de latón.
      patch(m,0xecc880,[[.169,.39,-.124],[.24,.39,.014],[.24,.376,.014],[.169,.376,-.124]]);
      patch(m,0x152d41,[[.193,.332,-.113],[.245,.333,.026],[.235,.20,.023],[.212,.177,-.04],[.18,.212,-.109]]);
      patch(m,0x357c86,[[.196,.311,-.106],[.246,.31,.017],[.238,.217,.015],[.215,.189,-.04],[.188,.221,-.101]]);
      patch(m,0x66ada5,[[.197,.333,-.116],[.25,.331,.033],[.25,.291,.031],[.219,.269,-.041],[.193,.292,-.111]]);
      m.beam(0xffcc63,[.218,.298,-.043],[.228,.298,-.043],.014,.011,5);
      // Banda de cuero y remache pulido sobre la bolsa de herramientas.
      m.shape(shell([[0,.01,.45,.50],[1,.013,.48,.52]],.7,8),0x392c39,[.002,.048,0],[.375,.062,.435]);
      m.box(0xb98843,[.19,.077,0],[.045,.069,.104]);
      m.box(0x412f3a,[.215,.077,0],[.01,.04,.062]);
      m.box(0x8f472f,[.026,.092,-.234],[.169,.171,.096],[-.13,.14,-.12]);
      m.box(0xd6844d,[.038,.146,-.269],[.178,.067,.053],[-.13,.14,-.12]);
      m.box(0xf6c059,[.04,.116,-.298],[.036,.051,.016],[-.13,.14,-.12]);
      m.beam(0x25505b,[-.04,.12,-.17],[.01,-.073,-.23],.058,.039,4);
      m.beam(0x54968b,[.01,-.071,-.22],[.055,-.165,-.20],.04,.009,4);
      break;
    case 'corredor':
      // Mensajero a contraviento: la correa nace en el hombro derecho, cruza
      // el esternón y sostiene una alforja que sobresale por el flanco opuesto.
      m.beam(0x40394b,[x*.38,y*.91,-z*.41],[x*.45,y*.38,z*.28],.036,.052,5);
      m.beam(0xa6c7bd,[x*.44,y*.63,-z*.033],[x*.45,y*.52,z*.11],.042,.045,4);
      m.shape(shell([[0,.01,.34,.36],[.14,.02,.49,.50],[.77,-.03,.51,.51],[1,-.08,.38,.38]],.69,7),
        0x35636c,[-.108,y*.09,z*.40],[.255,.295,.176],[.18,.15,-.30]);
      m.box(0x70a59c,[-.10,y*.66,z*.46],[.221,.082,.182],[.12,.15,-.27]);
      // Sobre de reparto asomando por debajo de la tapa, con solapa en V
      // en geometría: un rasgo reconocible a contraluz y en vista de perfil.
      m.box(0xdac6a0,[-.094,y*.50,z*.72],[.153,.086,.011],[.14,.11,-.26]);
      m.beam(0x9b7c63,[-.16,y*.57,z*.74],[-.091,y*.48,z*.75],.006,.006,4);
      m.beam(0x9b7c63,[-.091,y*.48,z*.75],[-.036,y*.60,z*.74],.006,.006,4);
      m.beam(0xc19d63,[-.17,y*.48,z*.46],[-.28,y*1.04,z*.48],.046,.043,7);
      m.beam(0xffdc93,[-.274,y*1.01,z*.48],[-.29,y*1.085,z*.49],.045,.039,7);
      // Cuello de tela y dos puntas con caída diferente; no son antenas ni alas.
      m.beam(0xd07443,[-.08,y*.86,-.10],[.095,y*.97,.068],.055,.052,6);
      m.beam(0xe49e58,[-.066,y*.86,-.098],[-.213,y*.94,-.157],.045,.034,4);
      m.beam(0xf3bd74,[-.213,y*.94,-.157],[-.36,y*.84,-.19],.034,.007,4);
      m.beam(0x9c4844,[-.092,y*.84,-.10],[-.25,y*.65,-.18],.035,.005,4);
      break;
    case 'bruto':
      // Jefe de mantenimiento del faro: medio poncho de lona y una hombrera
      // hecha con un viejo reflector. El lado contrario deja visto el brazo.
      m.shape(shell([[0,.05,.25,.23],[.18,.03,.43,.42],[.61,-.02,.58,.52],[.86,-.11,.54,.51],[1,-.12,.32,.28]],.84,8),
        0xd89043,[-.065,y*.67,z*.40],[.57,.34,.61],[.22,.04,-.24]);
      m.beam(0x443650,[.18,y*.78,z*.53],[.09,y*1.04,z*.72],.072,.095,6);
      m.beam(0xf1c576,[.085,y*.98,z*.70],[.064,y*1.06,z*.75],.096,.089,6);
      m.oval(0x574363,[-.07,y*.86,-z*.41],[.38,.26,.30],[.13,0,.20]);
      m.beam(0x392f48,[x*.37,y*.16,-z*.23],[x*.45,y*.77,z*.36],.068,.078,5);
      m.box(0xdac095,[x*.49,y*.38,-z*.028],[.066,.093,.132],[.43,.22,.12]);
      // Placa de matrícula posterior y dos aletas del bastidor: la lectura no
      // depende de que el jugador vea los ojos o de un material emisivo nuevo.
      m.box(0x454358,[-x*.65,y*.73,z*.02],[.13,.34,.37],[.02,0,-.18]);
      m.box(0xb78a58,[-x*.79,y*.76,z*.02],[.046,.10,.29],[.02,0,-.18]);
      m.beam(0x534660,[-x*.61,y*.84,z*.18],[-x*.83,y*1.32,z*.30],.049,.038,5);
      m.beam(0xffcb76,[-x*.83,y*1.32,z*.30],[-x*.87,y*1.40,z*.32],.062,.035,5);
      break;
    case 'hinchado': {
      // Evacuado del muelle: el tejido forma UN vientre ovoide, no una caja
      // con pústulas. El vivo oscuro del cinturón sigue una depresión del globo.
      m.shape(shell([[.085,.213,.779,.731],[.105,.212,.789,.742],[.158,.205,.792,.748],[.176,.201,.782,.740]],.99,12),
        0x4c5c60,[.003,0,0],[x,y,z]);
      m.box(0xdac99b,[x*.973,y*.134,.014],[.037,.053,.095],[.04,0,-.08]);
      // Dos cámaras de lona: la derecha se infla hacia arriba y hacia fuera;
      // la izquierda se pliega sobre el pecho. Cada una tiene una tapa cosida.
      const float:Ring[]=[[0,-.04,.21,.23],[.10,.02,.38,.42],[.28,.06,.50,.53],[.68,.02,.53,.50],[.88,-.06,.40,.39],[1,-.10,.18,.18]];
      m.shape(shell(float,.95,9),0xe78748,[.018,y*.49,z*.39],[.33,.40,.294],[-.26,0,.24]);
      m.shape(shell(float,.98,8),0xb86344,[.073,y*.46,-z*.32],[.27,.286,.22],[.42,.09,-.46]);
      // La solapa del pecho continúa la cámara sobre el costado del vientre.
      // El silbato de evacuación cuelga de un cordón corto en la parte delantera.
      m.shape(shell([[0,.01,.28,.31],[.22,.06,.45,.46],[.67,.02,.49,.50],[1,-.04,.29,.26]],.94,8),
        0xd98046,[x*.55,y*.32,z*.30],[.18,.27,.15],[-.22,0,.62]);
      m.beam(0x5b594d,[x*.57,y*.68,z*.23],[x*.75,y*.51,z*.14],.012,.011,5);
      m.beam(0xf4ca75,[x*.75,y*.51,z*.14],[x*.81,y*.41,z*.15],.027,.023,6);
      m.beam(0xf6d095,[.115,y*.88,z*.52],[.081,y*1.01,z*.48],.056,.061,7);
      m.beam(0x964f42,[.12,y*.68,-z*.43],[.099,y*.73,-z*.42],.060,.064,6);
      m.beam(0x46595c,[x*.52,y*.69,-z*.22],[x*.75,y*.50,-z*.20],.027,.023,5);
      m.beam(0x46595c,[x*.75,y*.50,-z*.20],[x*.88,y*.36,-z*.17],.023,.021,5);
      m.beam(0xe4c889,[x*.64,y*.55,z*.28],[x*.79,y*.38,z*.29],.018,.011,5);
      // En la espalda, el cuello flotante deja un hueco alrededor de la nuca.
      m.beam(0xb8674a,[-.12,y*.78,-z*.29],[-.20,y*.91,.011],.073,.089,7);
      m.beam(0xce7548,[-.20,y*.91,.011],[-.121,y*.92,z*.33],.089,.075,7);
      break;
    }
  }
}

const headLines: Record<ZombieKind|'lanzador', Ring[]> = {
  lanzador: [[-.50,.11,.21,.31],[-.34,.10,.38,.43],[.06,0,.49,.5],[.36,-.09,.45,.48],[.52,-.07,.26,.30]],
  comun: [[-.50,.13,.20,.27],[-.34,.10,.41,.44],[-.07,.00,.49,.51],[.23,-.04,.48,.48],[.46,-.08,.31,.35],[.54,-.09,.16,.19]],
  corredor: [[-.49,.26,.18,.22],[-.31,.17,.39,.39],[-.02,.05,.49,.50],[.28,-.06,.53,.49],[.46,-.15,.33,.34]],
  bruto: [[-.57,.26,.29,.34],[-.41,.29,.45,.53],[-.24,.17,.48,.55],[.01,.06,.44,.49],[.22,-.03,.51,.55],[.42,-.16,.38,.40],[.51,-.18,.22,.26]],
  hinchado: [[-.45,.11,.23,.29],[-.28,.08,.38,.44],[.03,-.01,.46,.51],[.28,-.05,.41,.46],[.50,-.09,.15,.25]],
};

export function sculptFace(m: Sculpture, kind: ZombieKind|'lanzador') {
  const first=m.parts.length;
  const p=zombieProfiles[kind], [x,y,z]=p.head, skin=zombieColors[kind];
  m.shape(shell(headLines[kind],p.square,kind==='comun'?10:12),skin,[0,0,0],p.head);
  // Una curva de pocos aros sirve para párpados, pupilas y mentón; los
  // contornos están esculpidos, no requieren un material ni textura extra.
  const soft = (c:number,at:Triple,size:Triple,angle:Triple=[0,0,0],sides=7) =>
    m.shape(shell([[-.48,0,.23,.23],[0,0,.51,.51],[.48,0,.24,.24]],.91,sides),
      c,at,size,angle);
  if(kind==='lanzador') {
    m.oval(0x243b50,[.131,.031,0],[.092,.091,.268]);
    m.beam(0xf5c377,[.174,.038,-.100],[.174,.038,.100],.015,.015,5);
    return;
  }
  if(kind==='bruto') {
    // Casco de farero partido en diagonal. Un único ojo, bajo una gran lente
    // de calibración inclinada hacia arriba, se lee desde el patio y desde FPS.
    const helmet:Ring[]=[[-.10,.01,.51,.58],[.18,-.03,.62,.62],[.49,-.13,.58,.58],[.70,-.19,.40,.39],[.76,-.22,.23,.22]];
    m.shape(shell(helmet,.84,9),0x293d4d,[-x*.05,y*.17,-z*.035],[x,y,z],[.16,-.02,-.08]);
    m.beam(0xc78349,[x*.44,y*.30,-z*.52],[-x*.40,y*.61,-z*.44],.043,.051,5);
    // Mirada bajo la visera y pómulo alto. El otro lado sigue dominado por
    // el faro, de forma que la asimetría sobreviva al cambio de distancia.
    const facet=(c:number,at:Triple,size:Triple,angle:Triple=[0,0,0],sides=7) =>
      m.shape(shell([[-.49,0,.24,.25],[0,0,.51,.51],[.46,0,.27,.25]],.77,sides),
        c,at,size,angle);
    facet(0x43213f,[.194,.036,-.129],[.133,.158,.217],[.28,.16,0]);
    facet(0xffcd6c,[.222,.032,-.137],[.114,.106,.157],[.31,.24,0]);
    facet(0x45223c,[.27,.032,-.132],[.034,.072,.037],[.18,.12,0],5);
    m.beam(0x542646,[.234,.067,-.045],[.168,.126,-.23],.038,.017,5);
    m.beam(0x9f4f83,[x*.29,-y*.12,-z*.52],[x*.62,-y*.25,-z*.31],.052,.066,6);
    // El bisel se estrecha en tres pasos. Un iris oscuro y un reflejo
    // desplazado hacen que la lente se lea como cristal, no como una diana.
    m.beam(0x252b46,[x*.34,y*.26,z*.08],[x*.65,y*.52,z*.23],.145,.147,8);
    m.beam(0xffb443,[x*.65,y*.52,z*.23],[x*.715,y*.59,z*.26],.145,.133,8);
    m.beam(0x24465c,[x*.715,y*.59,z*.26],[x*.737,y*.61,z*.27],.120,.121,8);
    m.beam(0x51e6d3,[x*.737,y*.61,z*.27],[x*.77,y*.64,z*.285],.102,.088,8);
    m.beam(0x123958,[.334,.24,.13],[.342,.246,.134],.057,.05,7);
    m.beam(0xd0fff2,[.326,.272,.146],[.337,.28,.151],.027,.023,6);
    // Nariz achatada, mentón torcido y colmillos de dos tramos. El esmalte
    // asoma por la comisura y no atraviesa la nariz al girar la cabeza.
    facet(0xc86594,[.264,-.032,-.046],[.15,.122,.151],[.14,.19,-.24]);
    facet(0x75376a,[.223,-.147,.004],[.26,.17,.412],[-.10,0,-.16],8);
    facet(0x361d37,[.306,-.106,.004],[.107,.097,.30],[-.13,.02,-.10]);
    for(const side of [-1,1]) {
      const t=side>0?.06:.085;
      m.beam(0xd49868,[.299,-.143,side*.112],[.358,-.11,side*.131],.038,.032,5);
      m.beam(0xffdea0,[.358,-.11,side*.131],[.36,-.11+t,side*.12],.033,.004,5);
    }
    return;
  }
  if(kind==='comun') {
    // El operario mira de reojo: las cuencas siguen el giro de las sienes.
    const hair=0x393042;
    m.shape(shell([[0,-.10,.49,.48],[.18,-.13,.53,.49],[.56,-.19,.43,.41],[.75,-.18,.18,.23]],.84,8),
      hair,[-x*.055,y*.27,z*.015],[x,y*.51,z],[.31,.04,-.20]);
    // Tupé roto y un mechón que cae de lado sobre la frente.
    m.beam(hair,[.005,.168,.034],[.129,.242,-.109],.071,.013,5);
    m.beam(0x664a58,[.014,.158,.085],[.13,.221,.129],.053,.009,5);
    m.beam(hair,[.056,.158,.071],[.143,.085,.133],.058,.012,5);
    const socket=0x343243,white=0xffefb5;
    soft(socket,[.131,.033,.075],[.111,.152,.162],[-.13,-.31,0]);
    soft(white,[.163,.035,.086],[.106,.12,.128],[-.15,-.31,0]);
    soft(ink,[.21,.029,.081],[.033,.061,.049],[0,-.18,0],6);
    soft(socket,[.132,.016,-.078],[.09,.095,.158],[.15,.29,0]);
    soft(white,[.155,.011,-.085],[.084,.055,.121],[.16,.29,0],6);
    soft(ink,[.193,.012,-.072],[.029,.039,.037],[0,.13,0],5);
    m.beam(0x425337,[.154,.071,.015],[.116,.122,.143],.024,.012,5);
    m.beam(0x425337,[.155,.039,-.012],[.107,.070,-.148],.024,.018,5);
    // Nariz de planos marcados y una muesca bajo la ceja.
    m.shape(shell([[-.055,.165,.027,.039],[-.038,.187,.041,.04],[.049,.142,.019,.016]],.54,5),
      0x71a846,[0,0,0],[1,1,1],[.02,-.04,.025]);
    patch(m,0x3b552a,[[.205,-.05,-.029],[.224,-.032,-.011],[.211,-.053,.001]]);
    patch(m,0x385d35,[[.12,-.05,-.139],[.153,-.043,-.104],[.131,-.073,-.117]]);
    patch(m,0x573636,[[.118,.085,-.12],[.158,.048,-.072],[.149,.066,-.074]]);
    soft(0x739449,[.129,-.137,.005],[.163,.114,.247],[.19,0,-.04]);
    soft(0x332333,[.172,-.10,.002],[.083,.112,.206],[.23,0,-.20]);
    soft(0xffdf9a,[.201,-.066,-.042],[.039,.056,.059],[.20,0,-.12],5);
    soft(0xffe6ac,[.206,-.064,.021],[.032,.039,.037],[-.21,0,-.32],5);
    m.beam(0x95b15c,[x*.08,-y*.02,-z*.43],[x*.01,-y*.18,-z*.53],.031,.02,6);
    return;
  }
  if(kind==='corredor') {
    // El mensajero mira al frente aun cuando corre con el tronco vencido.
    // La mirada oblicua y el flequillo siguen la diagonal de la bandolera.
    m.shape(shell([[0,-.08,.45,.44],[.28,-.20,.53,.45],[.70,-.34,.40,.32],[.92,-.44,.15,.13]],.82,8),
      0x4c263f,[-x*.08,y*.18,0],[x*1.04,y*.43,z*1.10],[.09,0,-.17]);
    for(const side of [-1,1]){
      const zz=z*.25*side;
      m.beam(0x653247,[-x*.35,y*.29,z*.38*side],[x*.21,y*.19,z*.47*side],.047,.031,5);
      soft(0xd07158,[-.021,.001,.131*side],[.061,.086,.041],[.3*side,0,-.3],5);
      soft(0x482337,[.137,.023,zz],[.11,.117,.146],[-side*.47,-side*.27,.04]);
      soft(0xffde86,[.165,.025,zz],[.089,.075,.123],[-side*.48,-side*.27,.04]);
      soft(0x392136,[.204,.023,zz*.91],[.034,.058,.031],[-side*.14,0,.15],5);
      m.beam(0x62223a,[.171,.051,zz*.33],[.121,.099,zz*1.99],.022,.013,5);
    }
    soft(0xf38161,[.179,-.013,.002],[.117,.102,.069],[.12,.08,-.41],6);
    soft(0xd56952,[.154,-.108,.008],[.166,.107,.232],[-.12,.14,.12]);
    soft(0x452236,[.184,-.081,.002],[.115,.077,.201],[-.21,0,.08]);
    m.beam(0xffdc9e,[.231,-.083,-.059],[.235,-.064,.057],.011,.016,5);
    m.beam(0xffe6b2,[.23,-.051,.045],[.235,-.089,.049],.014,.003,4);
  }else{
    // Tragó demasiado aire: el lado del silbato está más distendido,
    // las cejas se arquean y los labios forman una O. No es un casco.
    const ball = (c:number,at:Triple,size:Triple,angle:Triple=[0,0,0],sides=7) =>
      m.shape(shell([[-.47,0,.2,.2],[-.18,0,.48,.48],[.2,0,.48,.48],[.48,0,.2,.2]],.94,sides),
        c,at,size,angle);
    for(const side of [-1,1]){
      const zz=z*.245*side,high=side>0;
      const yy=high?.061:.043;
      ball(0xd7883e,[.103,high?-.058:-.047,zz*1.35],high?[.18,.178,.177]:[.16,.144,.158],[.15*side,.23*side,0],8);
      ball(0x563539,[.123,yy,zz],[.107,.12,.143],[side*.12,-side*.21,0]);
      ball(0xffedb5,[.145,yy+.005,zz],[.105,.096,.115],[side*.12,-side*.21,0]);
      ball(0x4a2d37,[.19,yy+.021,zz*.82],[.026,.046,.039],[0,-side*.12,0],5);
      m.beam(0x694331,[.126,yy+.075,zz*.44],[.085,yy+.059,zz*1.5],.017,.010,5);
    }
    ball(0xf1ad52,[.169,.018,-.003],[.114,.082,.105],[.05,0,-.17],6);
    ball(0xa65235,[.154,-.076,.002],[.124,.095,.134],[.12,0,-.22]);
    ball(0x3f2734,[.213,-.072,.002],[.032,.064,.071],[.14,0,-.22]);

  }
  if(kind==='corredor') {
    // Mechones largos agrupan el contrapeso visual de la cara adelantada.
    m.beam(0x87314b,[x*.26,y*.32,z*.07],[-x*.52,y*.68,z*.06],.067,.044,6);
    m.beam(0xc14b50,[-x*.50,y*.68,z*.06],[-x*1.03,y*.51,z*.05],.044,.003,5);
  } else {
    // Tres tiras de pelo húmedo caen sobre la sien; el resto del
    // cráneo a la vista contrasta con el casco del farero.
    m.shape(shell([[0,.01,.43,.45],[.42,-.01,.50,.51],[1,-.12,.28,.32]],.85,7),
      0x5f3d37,[-.05,.10,.018],[.22,.079,.26],[.18,.02,-.25]);
    m.beam(0x58363a,[-.068,.15,.058],[.066,.106,.157],.045,.019,5);
    m.beam(0x6f4531,[.003,.149,.055],[.094,.124,.104],.037,.013,5);
    m.beam(0x593638,[-.036,.159,.024],[.054,.211,-.074],.033,.007,5);

  }
  // Reducir el volumen del cráneo, no el pivote: deja leerse el cuello y los
  // hombros en plena carrera sin cambiar huesos, tiempos ni anclajes.
  if(kind==='corredor')for(const geo of m.parts.slice(first))geo.scale(.88,.82,.92).rotateZ(.36);

}

export function sculptLeg(m: Sculpture, kind: ZombieKind|'lanzador', side: number) {
  const p=zombieProfiles[kind], [length,width]=p.leg;
  const kneeX=kind==='bruto'?.036:kind==='corredor'?.075:.03;
  m.beam(p.pants,[0,-.012,0],[kneeX,-length*.54,0],width*.63,width*.51,7);
  m.beam(p.pants,[kneeX,-length*.50,0],[-.009,-length*.88,0],width*.50,width*.31,7);
  if(kind!=='comun')m.oval(kind==='corredor'?p.trim:kind==='bruto'?0x695276:0x6b7896,[kneeX+width*.27,-length*.52,0],
    [width*.85,width*.99,width*.94]);
  if(kind==='comun'){
    // Rodillera de lona de dos planos, borde cosido y un parche roto.
    const cap=(u:number,v:number):Triple=>[.122-.029*Math.abs(u),-.231+.077*v,.068*u];
    patch(m,0x252535,[cap(-1,.74),cap(0,1),cap(0,-1),cap(-1,-.49)]);
    patch(m,0x383d50,[cap(0,1),cap(1,.74),cap(1,-.48),cap(0,-1)]);
    patch(m,0x95afb2,[[.10,-.187,-.062],[.129,-.174,0],[.125,-.194,0],[.098,-.2,-.057]]);
    if(side>0)patch(m,0xdea663,[[.12,-.217,.021],[.11,-.195,.044],[.108,-.238,.052],[.12,-.247,.018]]);
    // Suela plana, puntera de goma reforzada y cordones.
    m.shape(shell([[0,.12,.43,.48],[.22,.21,.53,.52],[.62,.12,.49,.48],[1,-.15,.28,.40]],.72,7),
      0x925332,[width*.44,-length+.012,0],[width*1.95,.126,width*1.32]);
    m.shape(shell([[0,.15,.48,.48],[1,.15,.52,.52]],.68,7),
      0x24212f,[width*.43,-length+.004,0],[width*1.94,.035,width*1.36]);
    m.beam(0x332931,[-.008,-length+.11,0],[-.008,-length+.168,0],width*.47,width*.41,6);
    m.shape(shell([[0,.02,.50,.5],[1,-.14,.33,.41]],.58,6),0x3e4655,[.209,-length+.032,0],[.143,.053,.18]);
    m.box(0xceb06b,[.275,-length+.043,0],[.009,.014,.101]);
    m.box(0xdaac67,[.122,-length+.104,0],[.016,.01,.115],[0,.17,-.47]);
    m.box(0xdca964,[.091,-length+.116,0],[.017,.012,.104],[0,-.18,-.56]);
    return;
  }
  if(kind==='hinchado'){
    // Botas de agua de caña corta, no bloques de uniforme ni placas de armadura.
    m.shape(shell([[0,.11,.44,.47],[.16,.17,.51,.51],[.53,.10,.46,.46],[1,-.18,.27,.33]],.84,7),
      0x52636c,[width*.40,-length+.005,0],[width*1.95,.128,width*1.38]);
    m.beam(0x485561,[-.008,-length+.096,0],[-.013,-length+.168,0],width*.48,width*.45,7);
    return;
  }
  if(kind==='corredor'){
    const intact=side>0;
    // Una zapatilla aerodinámica conserva la puntera; a la otra se le
    // desprendió el talón de la suela y la sujeta una vuelta de cinta.
    m.shape(shell([[0,.15,.46,.49],[.18,.18,.52,.52],[.55,.14,.48,.46],[1,-.20,.24,.31]],.72,7),
      intact?0xaa4145:0x564653,[width*.54,-length+.012,0],[width*(intact?2.64:2.22),intact?.113:.089,width*1.34]);
    m.beam(intact?0xf9c586:0xbb8b78,[-width*.57,-length+.033,0],[width*(intact?1.69:1.41),-length+.027,0],width*.42,width*.35,5);
    m.beam(intact?0xd89a65:0xc9b69a,[width*.19,-length+.089,-width*.30],[width*.36,-length+.098,width*.35],.015,.019,5);
    return;
  }
  m.oval(p.shoes,[width*.42,-length+.068,0],[width*1.97,.116,width*1.28]);
  m.oval(ink,[width*.47,-length+.028,0],[width*2.02,.052,width*1.30]);
  m.beam(0xa99291,[width*.45,-length+.113,-width*.30],[width*.52,-length+.113,width*.31],.014);
}

export function sculptArm(m: Sculpture, kind: ZombieKind|'lanzador', side:number) {
  const p=zombieProfiles[kind], [length,width]=p.arm, skin=zombieColors[kind];
  const elbow=-width*(kind==='corredor'?1.14:.62), end=elbow*.29;
  if(kind==='comun') {
    const sleeved=side>0, s=side;
    // Un hombro caído sin manga, otro envuelto en algodón recogido hasta el
    // codo. Son volúmenes del brazo, no una textura estampada.
    m.beam(sleeved?0xe47535:0x80a540,[.001,.012,0],[length*.46,elbow-(sleeved?0:.028),s*.013],
      width*(sleeved?.99:.67),width*(sleeved?.73:.45),7);
    if(sleeved){
      m.beam(0x773f3d,[length*.32,elbow+.017,s*.012],[length*.465,elbow-.006,s*.015],width*.92,width*.80,6);
      m.beam(0xffce73,[length*.35,elbow+.012,s*.012],[length*.415,elbow,s*.014],width*.93,width*.9,6);
    }else{
      m.beam(0x284057,[.275,-.073,-.021],[.339,-.051,-.027],.053,.052,6);
      m.box(0xe9b657,[.308,-.042,-.067],[.052,.055,.022],[-.18,0,.31]);
    }
    m.beam(0x899969,[length*.44,elbow-(sleeved?0:.028),s*.014],[length*.81,end-.013,s*.030],width*.46,width*.28,6);
    m.beam(0x9baa76,[length*.79,end-.010,s*.03],[length*.95,end-.033,s*.031],width*.33,width*.43,6);
    for(const [j,lane] of [-.30,-.10,.12,.32].entries()) {
      m.beam(0x9da978,[length*.92,end-.025,s*(.031+width*lane)],
        [length*([1.075,1.10,1.075,1.035][j]),end-.047-j*.002,s*(.031+width*lane*1.26)],.013,.009,5);
    }
    m.beam(0x93a16e,[length*.86,end-.02,s*.047],[length*.93,end-.048,s*.088],.020,.012,5);
    return;
  }
  if(kind==='hinchado'){
    // Los brazos rodean el volumen inflado y reaparecen delante del perfil.
    m.beam(0xc1804e,[.004,.012,side*.018],[length*.45,elbow,side*.09],width*.90,width*.68,7);
    m.beam(0xbb905a,[length*.42,elbow,side*.083],[length*.79,end,side*.135],width*.55,width*.39,6);
    m.beam(0x566468,[length*.65,end-.03,side*.12],[length*.76,end-.009,side*.138],width*.54,width*.53,6);
    m.beam(0xc99d61,[length*.76,end-.005,side*.141],[length*.98,end+.023,side*.156],width*.42,width*.52,6);
    for(const lane of [-.26,0,.26])m.beam(0xc99d61,[length*.96,end+.015,side*(.157+width*lane)],
      [length*1.09,end-.013,side*(.16+width*lane*1.18)],.017,.012,5);
    return;
  }
  if(kind==='corredor'){
    const lead=side>0;
    m.beam(p.jacket,[0,.012,0],[length*.40,elbow+.018,side*.018],width*.79,width*.48,6);
    m.beam(lead?0xffbe6e:0x703848,[length*.29,elbow+.034,side*.014],[length*.405,elbow+.013,side*.019],width*.59,width*.54,6);
    m.beam(skin,[length*.38,elbow+.015,side*.016],[length*.71,end-.002,side*.024],width*.42,width*.25,6);
    m.beam(0x743f4d,[length*.68,end-.010,side*.024],[length*.78,end+.01,side*.025],width*.39,width*.33,6);
    m.beam(0xdd9272,[length*.765,end+.006,side*.022],[length*.958,end+.022,side*.045],width*.30,width*.42,6);
    // Dedos adelantados que se abren en abanico; la otra mano se recoge.
    for(const [j,lane] of [-.32,-.09,.14,.33].entries()){
      const gain=[1.11,1.17,1.145,1.07][j]-(lead?0:.036);
      m.beam(0xe5a078,[length*.935,end+.022,side*(.04+width*lane)],[length*gain,end+(lead?.028:-.012),side*(.043+width*lane*1.58)],.011,.006,5);
    }
    m.beam(skin,[length*.82,end+.02,side*.045],[length*.915,end+.01,side*.089],.016,.009,5);
    return;
  }
  const heavy=kind==='bruto';
  m.beam(p.jacket,[.008,0,0],[length*.48,elbow,side*width*.09],width*.82,width*.55,7);
  m.oval(p.trim,[length*.26,width*.057,side*width*.43],[length*.38,width*.63,width*.57]);
  m.beam(skin,[length*.42,elbow,side*width*.09],[length*.83,end,side*width*.18],
    width*(heavy?.57:.44),width*.40,8);
  m.oval(skin,[length*.87,end,side*width*.17],[width*(heavy?1.38:1.04),width*(heavy?.92:.64),width*1.09]);
  if(heavy) {
    // Mitones de faena: el puño se separa del antebrazo; cuatro dedos y pulgar
    // rompen el borde de la mano al balancearse o al levantar los brazos.
    m.beam(0x564756,[length*.67,end,side*width*.16],[length*.76,end,side*width*.18],width*.47,width*.48,7);
    for(const [j,off] of [-.32,-.11,.12,.34].entries()){
      const z=side*width*(.17+off);
      m.beam(0xa3678e,[length*.94,end+width*.10,z],[length*(1.025+(j===1?.021:0)),end-width*.15,z],width*.13,width*.108,5);
    }
    m.beam(0xb57990,[length*.825,end,side*width*.50],[length*.90,end-width*.24,side*width*.64],width*.18,width*.12,5);
  }
  else for(const off of [-.26,.05,.29])
    m.beam(skin,[length*.91,end,side*width*.17+off*width],[length*1.01,end-width*.24,side*width*.17+off*width],width*.135,width*.079,6);
  m.beam(heavy?bridle:ink,[length*.67,end-width*.26,0],[length*.72,end-width*.20,side*width*.50],width*.163);
}
