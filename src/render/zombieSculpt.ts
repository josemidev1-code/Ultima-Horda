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
    head: [.34,.345,.33], headOffset: [.104,.64], square: .78,
    arm: [.48,.105], shoulder: .202, armRest: -.29 },
  corredor: { jacket: 0xc24644, trim: 0xffdf84, pants: 0x4a2d4b, shoes: 0xff684d,
    leg: [.59,.108], hip: .089, torso: [.27,.43,.33], tilt: .56,
    head: [.35,.312,.262], headOffset: [.12,.56], square: .94,
    arm: [.49,.085], shoulder: .151, armRest: -.92 },
  bruto: { jacket: 0x624672, trim: 0xca9457, pants: 0x3f435c, shoes: 0x40344e,
    leg: [.54,.227], hip: .205, torso: [.63,.78,.87], tilt: .25,
    head: [.40,.34,.43], headOffset: [.26,.73], square: .62,
    arm: [.74,.255], shoulder: .433, armRest: -1.14 },
  hinchado: { jacket: 0x947543, trim: 0xffda73, pants: 0x5d5571, shoes: 0x5a4f5c,
    leg: [.37,.162], hip: .163, torso: [.60,.59,.63], tilt: -.13,
    head: [.31,.30,.31], headOffset: [.18,.68], square: .83,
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
  bruto: [[-.02,-.04,.30,.31],[.18,-.07,.42,.40],[.44,-.06,.53,.52],[.74,-.08,.56,.58],[.99,-.06,.46,.51],[1.10,-.04,.30,.30]],
  hinchado: [[-.13,.03,.31,.34],[.10,.14,.53,.49],[.40,.13,.61,.57],[.67,.08,.53,.49],[.86,.02,.38,.38],[1,-.01,.26,.25]],
};

export function sculptBody(m: Sculpture, kind: ZombieKind) {
  const p=zombieProfiles[kind], [x,y,z]=p.torso;
  m.shape(shell(bodyLines[kind],kind==='bruto'?.59:.84),p.jacket,[0,0,0],[x,y,z]);

  switch(kind) {
    case 'comun':
      // Operario de mantenimiento: capucha asimétrica y tiras fotoluminiscentes.
      m.oval(0x25565e,[-.10,y*.87,z*.11],[.20,.20,z*.64],[0,0,-.2]);
      m.beam(p.trim,[x*.36,y*.12,-z*.24],[x*.45,y*.77,-z*.34],.024,.033,6);
      m.beam(p.trim,[x*.39,y*.36,z*.09],[x*.44,y*.42,z*.42],.03,.026,6);
      m.box(0x275557,[x*.426,y*.55,z*.22],[.038,.12,.143],[.11,0,0]);
      m.box(canvas,[x*.481,y*.70,z*.22],[.018,.034,.073]);
      m.beam(0x2d515b,[-x*.30,y*.43,-z*.34],[-x*.35,y*.78,-z*.30],.022);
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
      // El morro se hunde entre un cuello ancho, un arnés y un espaldar asimétrico.
      m.oval(0x563652,[.065,y*.91,0],[.44,.23,z*.89]);
      m.oval(0x92768c,[-.155,y*.91,z*.42],[.54,.21,.35],[.16,-.16,-.09]);
      m.oval(0x7d6086,[-.07,y*.85,-z*.43],[.37,.19,.25]);
      for(const side of [-1,1]) {
        m.beam(bridle,[x*.48,y*.27,z*.24*side],[x*.49,y*.86,z*.37*side],.057,.042,6);
        m.box(p.trim,[x*.615,y*.51,z*.29*side],[.062,.083,.11]);
      }
      m.box(0x98755d,[x*.593,y*.24,0],[.072,.09,.189],[0,0,.07]);
      m.beam(0xb2898d,[-x*.56,y*.38,-z*.20],[-x*.52,y*.93,z*.31],.046);
      break;
    case 'hinchado': {
      // Torso en pera con peto y tres bultos laterales; el frente no tapa el rostro.
      for(const side of [-1,1]) {
        m.beam(p.trim,[x*.50,y*.13,z*.28*side],[x*.42,y*.87,z*.38*side],.049,.030,6);
        m.box(bridle,[x*.63,y*.37,z*.265*side],[.045,.075,.09],[0,0,-.06]);
      }
      m.oval(0xcaac5d,[x*.63,y*.32,0],[.113,.23,.31]);
      m.beam(0xf6d989,[x*.66,y*.19,-z*.25],[x*.68,y*.22,z*.23],.029,.025,5);
      const pods: [number,number,number][] = [[.49,.47,.19],[.62,.31,.15],[.69,.13,.105]];
      for(const [h,w,r] of pods) {
        m.oval(0x697846,[-x*.21,y*h,z*w],[r*1.31,r*1.18,r*1.34]);
        m.oval(0xcadb76,[-x*.24,y*h+.024,z*w+.021],[r*.92,r*.84,r*.83]);
        m.oval(0xeaf0aa,[-x*.28,y*h+.054,z*w+.049],[r*.37,r*.32,r*.39]);
      }
      break;
    }
  }
}

const headLines: Record<ZombieKind, Ring[]> = {
  comun: [[-.50,.13,.20,.27],[-.34,.10,.41,.44],[-.07,.00,.49,.51],[.23,-.04,.48,.48],[.46,-.08,.31,.35],[.54,-.09,.16,.19]],
  corredor: [[-.49,.26,.18,.22],[-.31,.17,.39,.39],[-.02,.05,.49,.50],[.28,-.06,.53,.49],[.46,-.15,.33,.34]],
  bruto: [[-.51,.14,.22,.33],[-.36,.18,.45,.48],[-.07,.06,.52,.56],[.19,-.02,.53,.56],[.40,-.18,.37,.43],[.49,-.19,.25,.29]],
  hinchado: [[-.45,.11,.23,.29],[-.28,.08,.38,.44],[.03,-.01,.46,.51],[.28,-.05,.41,.46],[.50,-.09,.15,.25]],
};

export function sculptFace(m: Sculpture, kind: ZombieKind) {
  const p=zombieProfiles[kind], [x,y,z]=p.head, skin=zombieColors[kind];
  m.shape(shell(headLines[kind],p.square,12),skin,[0,0,0],p.head);
  const brow=kind==='bruto'?0x733868:kind==='corredor'?0x994154:kind==='comun'?0x527f51:0x887444;
  const eyes: Record<ZombieKind, [number,number,number]> = {
    comun: [.12,.29,.30], corredor: [.15,.18,.26], bruto: [.10,.15,.28], hinchado: [.09,.29,.29],
  };
  const [level,lid,gap]=eyes[kind];
  for(const side of [-1,1]) {
    const uneven=kind==='comun'?(side>0?.11:-.055):kind==='hinchado'?side*.046:0;
    const eyeY=y*(level+uneven), eyeZ=z*gap*side;
    m.oval(ink,[x*.454,eyeY,eyeZ],[x*.269,y*(lid+.105),z*.288],[0,0,side*.12]);
    m.oval(canvas,[x*.556,eyeY+.008,eyeZ],[x*.142,y*lid,z*.203]);
    m.oval(ink,[x*.62,eyeY-.003,eyeZ+side*z*.022],[x*.048,y*.106,z*.083]);
    m.oval(0xfff8dd,[x*.631,eyeY+.004,eyeZ+side*z*.009],[x*.032,y*.032,z*.028]);
    const angry=kind==='bruto'?.13:kind==='corredor'?.07:-.035;
    m.beam(brow,[x*.46,eyeY+y*.115,eyeZ*.67],[x*.41,eyeY+y*(.15+angry),eyeZ*1.45],.020);
  }
  m.oval(skin,[x*.55,-y*.07,0],[x*.226,y*.218,z*.232],[0,0,-.23]);

  if(kind==='bruto' || kind==='corredor') {
    // Mueca apretada: no comparte la boca redonda del operario.
    m.oval(ink,[x*.565,-y*.265,.021],[x*.145,y*.145,z*.63],[.21,0,0]);
    m.oval(canvas,[x*.621,-y*.239,.021],[x*.038,y*.052,z*.34],[.21,0,0]);
  } else {
    m.oval(ink,[x*.535,-y*.254,.017],[x*.191,y*.25,z*.53],[kind==='hinchado'?-.15:.24,0,0]);
    for(const zOff of [-.09,.12]) m.oval(canvas,[x*.621,-y*.187,z*zOff],[x*.049,y*.074,z*.078]);
  }
  if(kind==='comun') {
    m.oval(0x325d63,[-x*.168,y*.44,-z*.06],[x*.95,y*.42,z*1.07],[.28,0,-.24]);
    m.oval(0x549580,[x*.05,y*.46,-z*.16],[x*.68,y*.165,z*.73],[.28,0,-.21]);
    m.box(p.trim,[x*.34,y*.387,-z*.195],[.018,.033,.039],[.25,.25,0]);
  } else if(kind==='corredor') {
    m.beam(0x6a364b,[x*.30,y*.35,z*.39],[x*-.42,y*.44,z*.37],.027,.023,6);
    m.beam(0xffd98b,[x*.23,y*.49,-.01],[-x*.58,y*.76,-.028],.039,.012,5);
    m.beam(0xb74d4c,[x*.08,y*.50,.044],[-x*.55,y*.54,.047],.027,.01,5);
  } else if(kind==='bruto') {
    m.oval(brow,[x*.12,y*.35,0],[x*.57,y*.221,z*1.02]);
    m.beam(0x966980,[x*.55,y*.32,-z*.22],[x*.34,y*.49,-z*.32],.024,.017,6);
  } else {
    for(const [dx,dz,r] of [[-.27,.27,.12],[-.21,-.37,.1],[-.45,.03,.095]]) {
      m.oval(0x899648,[x*dx,y*.37,z*dz],[r,.12,r]);
      m.oval(0xdde784,[x*dx,y*.53,z*dz],[r*.64,.059,r*.62]);
    }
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
  m.oval(p.shoes,[width*.42,-length+.068,0],[width*1.97*shoe,.116,width*1.28]);
  m.oval(ink,[width*.47,-length+.028,0],[width*2.02*shoe,.052,width*1.30]);
  m.beam(kind==='corredor'?canvas:0xa99291,[width*.45,-length+.113,-width*.30],[width*.52,-length+.113,width*.31],.014);
  if(side>0 && kind==='comun') m.box(p.trim,[width*.25,-length*.66,width*.38],[width*.28,.048,.024]);
}

export function sculptArm(m: Sculpture, kind: ZombieKind, side:number) {
  const p=zombieProfiles[kind], [length,width]=p.arm, skin=zombieColors[kind];
  const elbow=-width*(kind==='corredor'?1.14:.62), end=elbow*.29;
  const heavy=kind==='bruto';
  m.beam(p.jacket,[.008,0,0],[length*.48,elbow,side*width*.09],width*.82,width*.55,7);
  m.oval(p.trim,[length*.26,width*.057,side*width*.43],[length*.38,width*.63,width*.57]);
  m.beam(skin,[length*.42,elbow,side*width*.09],[length*.83,end,side*width*.18],
    width*(heavy?.57:.44),width*.40,8);
  m.oval(skin,[length*.87,end,side*width*.17],[width*(heavy?1.38:1.04),width*(heavy?.92:.64),width*1.09]);
  if(heavy) for(const off of [-.28,.02,.32])
    m.oval(0x99687b,[length*.96,end+width*.17,side*width*.17+off*width],[width*.32,width*.25,width*.23]);
  else for(const off of [-.26,.05,.29])
    m.beam(skin,[length*.91,end,side*width*.17+off*width],[length*1.01,end-width*.24,side*width*.17+off*width],width*.135,width*.079,6);
  m.beam(heavy?bridle:ink,[length*.67,end-width*.26,0],[length*.72,end-width*.20,side*width*.50],width*.163);
}
