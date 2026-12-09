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

export const zombieProfiles: Record<ZombieKind, Profile> = {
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

const ink = 0x342c46, canvas = 0xf0dfbb, bridle = 0x54405d;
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

const bodyLines: Record<ZombieKind, Ring[]> = {
  comun: [[-.01,-.05,.30,.35],[.20,-.02,.41,.42],[.53,.03,.49,.45],[.81,.02,.46,.56],[1,.09,.31,.36]],
  corredor: [[-.02,-.05,.29,.29],[.30,-.04,.34,.32],[.56,.00,.44,.39],[.83,.08,.51,.55],[1,.17,.29,.28]],
  bruto: [[-.05,.06,.24,.25],[.10,.065,.30,.31],[.29,.055,.35,.36],[.52,.005,.48,.48],[.72,-.06,.59,.56],[.88,-.12,.61,.58],[1.00,-.17,.48,.42],[1.08,-.18,.27,.25]],
  hinchado: [[-.19,.18,.23,.33],[-.07,.21,.53,.50],[.13,.22,.69,.62],[.40,.18,.64,.59],[.64,.10,.46,.45],[.82,-.01,.32,.34],[1.02,-.10,.23,.22]],
};

export function sculptBody(m: Sculpture, kind: ZombieKind) {
  const p=zombieProfiles[kind], [x,y,z]=p.torso;
  m.shape(shell(bodyLines[kind],kind==='bruto'?.97:.85),p.jacket,[0,0,0],[x,y,z]);

  switch(kind) {
    case 'comun':
      // Camiseta de algodón deslucida y peto que cuelga de un solo tirante.
      // El mono se anuda en la cadera; sus dos faldones rompen el contorno trasero.
      m.shape(shell([[.0,.03,.40,.41],[.26,.06,.47,.45],[.62,.06,.51,.51],[.92,-.06,.53,.50],[1,-.04,.28,.31]],.83,8),
        0xb9a484,[.007,y*.39,0],[x*.98,y*.60,z*1.04],[.15,0,-.04]);
      m.shape(shell([[-.10,.01,.46,.48],[.10,.02,.51,.51],[.34,.04,.47,.46],[.64,.06,.43,.42]],.74,7),
        0x285e64,[.009,-.017,.008],[x,y,z],[.12,0,-.04]);
      m.beam(0x39787b,[x*.48,y*.32,z*.06],[x*.39,y*.86,z*.35],.044,.037,5);
      m.box(0xdac392,[x*.45,y*.63,z*.26],[.026,.047,.068],[.35,0,0]);
      m.beam(0x355558,[-.04,.12,-.17],[.01,-.073,-.23],.071,.048,5);
      m.beam(0x54968b,[.01,-.071,-.22],[.055,-.165,-.20],.049,.016,5);
      m.beam(0x284e57,[-.04,.13,-.17],[-.115,-.074,-.20],.069,.026,5);
      break;
    case 'corredor':
      // Pecho triangular, dorsal inclinado y tela de la bufanda que queda atrás.
      m.oval(0x742f46,[x*.09,y*.92,0],[.31,.11,.32]);
      for(const side of [-1,1]) {
        m.beam(p.trim,[x*.44,y*.87,z*.29*side],[x*.376,y*.40,z*.10*side],.025,.018,6);
        m.beam(0xe97858,[-x*.35,y*.88,z*.30*side],[-x*.37,y*.37,z*.18*side],.035);
      }
      m.beam(0xd35255,[-x*.47,y*.91,-.025],[-x*.92,y*.81,-.085],.040,.03,4);
      m.beam(0xe46c54,[-x*.84,y*.83,-.085],[-x*1.35,y*.75,-.044],.032,.008,4);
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
      // Traje vencido por el vientre bajo: una sola bolsa lateral grande y una
      // costura tirante lo distinguen incluso cuando no se lee el color.
      m.oval(0x80663e,[x*.03,-.01,0],[x*.78,.14,z*.93],[.06,0,.08]);
      m.beam(0x544d47,[x*.35,y*.92,-z*.22],[x*.62,y*.64,-z*.22],.045,.060,6);
      m.beam(0x544d47,[x*.62,y*.64,-z*.22],[x*.85,y*.23,-z*.06],.060,.073,6);
      m.beam(0x544d47,[x*.85,y*.23,-z*.06],[x*.76,y*.04,z*.27],.073,.064,6);
      m.box(0xd6ba78,[x*.88,y*.24,-z*.06],[.047,.118,.123],[.4,0,.10]);
      m.oval(0x687245,[-x*.08,y*.31,z*.53],[.285,.31,.22],[.1,0,-.31]);
      m.oval(0xc4ca66,[-x*.05,y*.33,z*.64],[.195,.214,.132],[.1,0,-.31]);
      m.beam(0x8c954a,[-x*.15,y*.48,z*.67],[x*.045,y*.25,z*.72],.031,.020,6);
      m.oval(0xc5b767,[-x*.08,y*.50,z*.55],[.112,.125,.095]);
      m.beam(0x777346,[x*.66,y*.35,z*.28],[x*.49,y*.50,z*.40],.025,.018,5);
      break;
    }
  }
}

const headLines: Record<ZombieKind, Ring[]> = {
  comun: [[-.50,.13,.20,.27],[-.34,.10,.41,.44],[-.07,.00,.49,.51],[.23,-.04,.48,.48],[.46,-.08,.31,.35],[.54,-.09,.16,.19]],
  corredor: [[-.49,.26,.18,.22],[-.31,.17,.39,.39],[-.02,.05,.49,.50],[.28,-.06,.53,.49],[.46,-.15,.33,.34]],
  bruto: [[-.57,.26,.29,.34],[-.41,.29,.45,.53],[-.24,.17,.48,.55],[.01,.06,.44,.49],[.22,-.03,.51,.55],[.42,-.16,.38,.40],[.51,-.18,.22,.26]],
  hinchado: [[-.45,.11,.23,.29],[-.28,.08,.38,.44],[.03,-.01,.46,.51],[.28,-.05,.41,.46],[.50,-.09,.15,.25]],
};

export function sculptFace(m: Sculpture, kind: ZombieKind) {
  const p=zombieProfiles[kind], [x,y,z]=p.head, skin=zombieColors[kind];
  m.shape(shell(headLines[kind],p.square,12),skin,[0,0,0],p.head);
  const brow=kind==='corredor'?0x994154:0x887444;
  if(kind==='bruto') {
    // Casco de farero partido en diagonal. Un único ojo, bajo una gran lente
    // de calibración inclinada hacia arriba, se lee desde el patio y desde FPS.
    const helmet:Ring[]=[[-.10,.01,.51,.58],[.18,-.03,.62,.62],[.49,-.13,.58,.58],[.70,-.19,.40,.39],[.76,-.22,.23,.22]];
    m.shape(shell(helmet,.84,9),0x293d4d,[-x*.05,y*.17,-z*.035],[x,y,z],[.16,-.02,-.08]);
    m.beam(0xc78349,[x*.44,y*.30,-z*.52],[-x*.40,y*.61,-z*.44],.043,.051,5);
    // El lado descubierto conserva un pómulo violeta y un ojo entrecerrado.
    m.oval(0x522e51,[x*.46,y*.04,-z*.31],[.091,.108,.16],[-.27,.10,0]);
    m.beam(0xffc15e,[x*.57,y*.045,-z*.44],[x*.59,y*.085,-z*.18],.016,.025,5);
    m.beam(0x96517a,[x*.29,-y*.12,-z*.52],[x*.62,-y*.25,-z*.31],.052,.066,6);
    // Une lentille à quatre couches comme un œil de phare avec une pupille en fente.
    m.beam(0x343448,[x*.34,y*.26,z*.08],[x*.65,y*.52,z*.23],.145,.147,8);
    m.beam(0xe4b270,[x*.65,y*.52,z*.23],[x*.715,y*.59,z*.26],.145,.133,8);
    m.beam(0x24465c,[x*.715,y*.59,z*.26],[x*.737,y*.61,z*.27],.120,.121,8);
    m.beam(0x72e7cf,[x*.737,y*.61,z*.27],[x*.77,y*.64,z*.285],.102,.088,8);
    m.beam(0xe7fff1,[x*.786,y*.663,z*.29],[x*.794,y*.665,z*.30],.047,.042,6);
    // Nariz rota en dos planos y labio caído: queda una cara reconocible, no
    // solo una cámara montada sobre la mandíbula.
    m.beam(0xb8758d,[x*.48,y*.095,-z*.08],[x*.69,-y*.07,-z*.105],.041,.055,6);
    m.oval(0xbc829a,[x*.68,-y*.09,-z*.11],[.085,.06,.105],[.15,0,-.17]);
    m.oval(0x815077,[x*.52,-y*.36,-z*.025],[.258,.143,.397],[-.15,0,-.16]);
    m.oval(0x362b40,[x*.75,-y*.25,0],[.072,.080,.289],[.08,.02,-.12]);
    for(const side of [-1,1]) {
      m.beam(0xf0cd91,[x*.73,-y*.36,side*z*.29],[x*.85,-y*.18,side*z*.28],.036,.015,5);
    }
    return;
  }
  if(kind==='comun') {
    // Pelo corto peinado hacia un lado, sien descubierta. Nariz larga, arco
    // superciliar desigual y mandíbula de perfil: ningún casco ni ojo luminoso.
    m.shape(shell([[0,-.10,.49,.48],[.18,-.13,.53,.49],[.56,-.19,.43,.41],[.75,-.18,.18,.23]],.84,8),
      0x4c4941,[-x*.055,y*.27,z*.015],[x,y*.51,z],[.31,.04,-.20]);
    m.beam(0x565248,[x*.30,y*.50,z*.35],[x*.40,y*.16,z*.39],.035,.023,5);
    m.beam(0x51684f,[x*.48,y*.11,-z*.41],[x*.59,y*.135,-z*.07],.034,.024,6);
    m.beam(0xb9ba91,[x*.57,y*.073,-z*.37],[x*.61,y*.083,-z*.11],.016,.012,5);
    m.oval(0x485746,[x*.50,y*.16,z*.24],[.055,.084,.10],[-.20,.12,0]);
    m.beam(0xe4d9aa,[x*.57,y*.15,z*.12],[x*.57,y*.18,z*.36],.021,.015,5);
    m.oval(0x473f42,[x*.626,y*.159,z*.27],[.018,.027,.028]);
    m.beam(0x829454,[x*.50,y*.112,-.004],[x*.655,-y*.05,-.015],.024,.033,6);
    m.beam(0xa6ae73,[x*.60,-y*.053,-.012],[x*.685,-y*.097,-.026],.032,.027,6);
    m.beam(0x5d7450,[x*.56,y*.20,z*.08],[x*.44,y*.31,z*.46],.028,.019,6);
    m.oval(0x788963,[x*.32,-y*.08,z*.38],[.13,.075,.09],[.27,0,-.29]);
    m.oval(0x34413b,[x*.51,-y*.32,.005],[.096,.093,.173],[.45,0,-.16]);
    m.beam(0x949e70,[x*.42,-y*.25,-z*.36],[x*.57,-y*.53,z*.18],.040,.049,6);
    m.box(0xdfc79a,[x*.635,-y*.27,-z*.13],[.019,.029,.045],[.20,0,-.12]);
    m.box(0xdeca9e,[x*.626,-y*.236,z*.03],[.020,.021,.022],[.20,0,-.12]);
    m.beam(0x988d71,[x*.08,-y*.02,-z*.48],[x*.01,-y*.18,-z*.53],.031,.02,6);
    return;
  }
  if(kind==='corredor') {
    // Conserva sus lentes saltones y su gesto de velocista.
    for(const side of [-1,1]) {
      const eyeY=y*.15,eyeZ=z*.26*side;
      m.oval(ink,[x*.454,eyeY,eyeZ],[x*.269,y*.285,z*.288],[0,0,side*.12]);
      m.oval(canvas,[x*.556,eyeY+.008,eyeZ],[x*.142,y*.18,z*.203]);
      m.oval(ink,[x*.62,eyeY-.003,eyeZ+side*z*.022],[x*.048,y*.106,z*.083]);
      m.oval(0xfff8dd,[x*.631,eyeY+.004,eyeZ+side*z*.009],[x*.032,y*.032,z*.028]);
      m.beam(brow,[x*.46,eyeY+y*.115,eyeZ*.67],[x*.41,eyeY+y*.22,eyeZ*1.45],.020);
    }
    m.oval(skin,[x*.55,-y*.07,0],[x*.226,y*.218,z*.232],[0,0,-.23]);
    m.oval(ink,[x*.565,-y*.265,.021],[x*.145,y*.145,z*.63],[.21,0,0]);
    m.oval(canvas,[x*.621,-y*.239,.021],[x*.038,y*.052,z*.34],[.21,0,0]);
  }else{
    // Ojeras, ojos hundidos y párpados inclinados, en tres masas grandes.
    // Los ojos no llevan pupilas negras sobre un globo blanco: no parecen gafas.
    const sick=kind==='hinchado';
    for(const side of [-1,1]) {
      const dz=z*.245*side,dy=y*(.081+(side>0?.045:-.028));
      const tilt=(side>0?-.24:.27);
      m.oval(sick?0x655638:0x35534b,[x*.439,dy-y*.032,dz],
        [x*.23,y*.29,z*.377],[tilt,side*.36,0]);
      const open=side<0?.115:.173;
      m.oval(0xf2da7d,[x*.524,dy+y*.012,dz],
        [x*.084,y*open,z*.216],[tilt,side*.28,0]);
      m.beam(brow,[x*.532,dy+y*.04,dz*.46],[x*.45,dy+y*(side>0?.20:.155),dz*1.57],
        y*.084,y*.055,6);
      m.beam(sick?0xa38a4a:0x588162,[x*.50,dy-y*.162,dz*.78],
        [x*.35,dy-y*.119,dz*1.65],y*.050,y*.021,5);
    }
    m.oval(sick?0xbb9a50:0x739c54,[x*.51,-y*.083,0],[x*.225,y*.29,z*.268],[0,0,-.25]);
    // Mueca ancha con dientes desiguales como planos claros, no una boca redonda.
    const jaw=sick?.52:.55;
    m.oval(sick?0xaf8a4c:0x73964b,[x*(jaw-.15),-y*.34,0],[x*.51,y*.28,z*.87],[-.09,0,-.12]);
    m.oval(0x382d3d,[x*jaw,-y*.225,z*.015],[x*.122,y*(sick?.21:.170),z*.72],[sick?-.17:.12,0,-.11]);
    m.box(0xe4cc99,[x*(jaw+.057),-y*.245,-z*.18],[x*.042,y*.101,z*.155],[.13,.09,-.08]);
    m.beam(0xd3c495,[x*(jaw+.045),-y*.275,z*.19],[x*(jaw+.06),-y*.148,z*.162],
      z*.056,z*.017,5);
  }
  if(kind==='corredor') {
    m.beam(0x6a364b,[x*.30,y*.35,z*.39],[x*-.42,y*.44,z*.37],.027,.023,6);
    m.beam(0xffd98b,[x*.23,y*.49,-.01],[-x*.58,y*.76,-.028],.039,.012,5);
    m.beam(0xb74d4c,[x*.08,y*.50,.044],[-x*.55,y*.54,.047],.027,.01,5);
  } else {
    // Coronilla áspera y un solo pliegue lateral sustituyen los tres pompones.
    m.oval(0x8c8749,[-x*.16,y*.34,z*.18],[x*.53,y*.20,z*.64],[.32,0,-.27]);
    m.beam(0x757045,[-x*.22,y*.46,z*.20],[-x*.48,y*.60,z*.28],.036,.010,5);
    m.beam(0x757045,[-x*.26,y*.44,-z*.01],[-x*.48,y*.49,-z*.08],.024,.007,5);
  }
}

export function sculptLeg(m: Sculpture, kind: ZombieKind, side: number) {
  const p=zombieProfiles[kind], [length,width]=p.leg;
  const shoe=kind==='corredor'?1.31:1;
  const kneeX=kind==='bruto'?.036:kind==='corredor'?.075:.03;
  m.beam(p.pants,[0,-.012,0],[kneeX,-length*.54,0],width*.63,width*.51,7);
  m.beam(p.pants,[kneeX,-length*.50,0],[-.009,-length*.88,0],width*.50,width*.31,7);
  m.oval(kind==='corredor'?p.trim:kind==='bruto'?0x695276:0x6b7896,[kneeX+width*.27,-length*.52,0],
    [width*.85,width*.99,width*.94]);
  if(kind==='comun'){
    // Borceguí de suela plana, caña gastada y puntera ancha: da peso a la
    // figura incluso cuando los dedos y el rostro no se distinguen.
    m.shape(shell([[0,.12,.43,.48],[.22,.21,.53,.52],[.62,.12,.49,.48],[1,-.15,.28,.40]],.72,7),
      0x564f48,[width*.44,-length+.012,0],[width*1.95,.126,width*1.32]);
    m.shape(shell([[0,.15,.48,.48],[1,.15,.52,.52]],.68,7),
      0x353942,[width*.43,-length+.004,0],[width*1.94,.035,width*1.36]);
    m.beam(0x48475a,[-.008,-length+.11,0],[-.008,-length+.168,0],width*.47,width*.41,7);
    if(side>0)m.box(0x94886e,[width*.26,-length*.54,width*.38],[width*.4,.057,.024],[-.11,.05,.22]);
    return;
  }
  m.oval(p.shoes,[width*.42,-length+.068,0],[width*1.97*shoe,.116,width*1.28]);
  m.oval(ink,[width*.47,-length+.028,0],[width*2.02*shoe,.052,width*1.30]);
  m.beam(kind==='corredor'?canvas:0xa99291,[width*.45,-length+.113,-width*.30],[width*.52,-length+.113,width*.31],.014);
}

export function sculptArm(m: Sculpture, kind: ZombieKind, side:number) {
  const p=zombieProfiles[kind], [length,width]=p.arm, skin=zombieColors[kind];
  const elbow=-width*(kind==='corredor'?1.14:.62), end=elbow*.29;
  if(kind==='comun') {
    const sleeved=side>0, s=side;
    // Un hombro caído sin manga, otro envuelto en algodón recogido hasta el
    // codo. Son volúmenes del brazo, no una textura estampada.
    m.beam(sleeved?0xc1aa88:0x859962,[.001,.012,0],[length*.46,elbow-(sleeved?0:.028),s*.013],
      width*(sleeved?.99:.67),width*(sleeved?.73:.45),7);
    if(sleeved)m.beam(0x9b866f,[length*.35,elbow+.008,s*.012],[length*.465,elbow-.006,s*.015],width*.86,width*.80,6);
    m.beam(0x899969,[length*.44,elbow-(sleeved?0:.028),s*.014],[length*.81,end-.013,s*.030],width*.46,width*.28,6);
    m.beam(0x9baa76,[length*.79,end-.010,s*.03],[length*.95,end-.033,s*.031],width*.33,width*.43,6);
    for(const [j,lane] of [-.30,-.10,.12,.32].entries()) {
      m.beam(0x9da978,[length*.92,end-.025,s*(.031+width*lane)],
        [length*([1.075,1.10,1.075,1.035][j]),end-.047-j*.002,s*(.031+width*lane*1.26)],.013,.009,5);
    }
    m.beam(0x93a16e,[length*.86,end-.02,s*.047],[length*.93,end-.048,s*.088],.020,.012,5);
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
