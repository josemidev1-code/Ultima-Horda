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
      // De abajo arriba: cinturón ceñido, costillas y una sola hombrera abollada.
      // El cuello queda adelantado y el lado contrario cae; la silueta no es una caja.
      m.oval(0x443651,[-.105,y*.81,0],[.57,.41,z*.86],[.03,0,.24]);
      m.oval(0x735774,[-.10,y*.90,z*.44],[.47,.36,.38],[.28,-.18,-.24]);
      m.shape(shell([[0,0,.27,.31],[.20,0,.55,.49],[.48,-.02,.52,.52],[.71,-.06,.40,.44],[1,-.13,.19,.25]],.92,9),
        0x9b8494,[-.04,y*.86,z*.47],[.50,.29,.45],[.2,-.12,-.23]);
      m.beam(0xc5aea3,[.16,y*.91,z*.53],[.09,y*1.13,z*.51],.037,.021,5);
      m.oval(0x71546c,[-.085,y*.84,-z*.43],[.38,.22,.25],[.13,0,.20]);
      m.oval(bridle,[x*.07,y*.12,0],[x*.69,.09,z*.71]);
      m.beam(0x453944,[x*.33,y*.15,-z*.18],[x*.53,y*.46,z*.12],.069,.074,5);
      m.beam(0x453944,[x*.53,y*.46,z*.12],[x*.37,y*.88,z*.37],.074,.070,5);
      m.box(p.trim,[x*.57,y*.48,z*.13],[.066,.088,.128],[.43,.22,.12]);
      m.beam(0xad8a85,[-x*.52,y*.42,-z*.18],[-x*.62,y*.90,z*.31],.051,.045,5);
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
  const brow=kind==='bruto'?0x733868:kind==='corredor'?0x994154:kind==='comun'?0x527f51:0x887444;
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
    const brute=kind==='bruto', sick=kind==='hinchado';
    for(const side of [-1,1]) {
      const dz=z*.245*side,dy=y*(.081+(side>0?.045:-.028));
      const tilt=(side>0?-.24:.27);
      m.oval(brute?0x553749:sick?0x655638:0x35534b,[x*.439,dy-y*.032,dz],
        [x*.23,y*.29,z*.377],[tilt,side*.36,0]);
      const open=side<0&&!brute?.115:.173;
      m.oval(side<0&&kind==='comun'?0xd1d8a2:brute?0xffbd67:0xf2da7d,[x*.524,dy+y*.012,dz],
        [x*.084,y*open,z*.216],[tilt,side*.28,0]);
      m.beam(brow,[x*.532,dy+y*.04,dz*.46],[x*.45,dy+y*(side>0?.20:.155),dz*1.57],
        y*(brute?.111:.084),y*.055,6);
      m.beam(brute?0x9e5e84:sick?0xa38a4a:0x588162,[x*.50,dy-y*.162,dz*.78],
        [x*.35,dy-y*.119,dz*1.65],y*.050,y*.021,5);
    }
    m.oval(brute?0xb56394:sick?0xbb9a50:0x739c54,[x*.51,-y*.083,0],[x*.225,y*.29,z*.268],[0,0,-.25]);
    // Mueca ancha con dientes desiguales como planos claros, no una boca redonda.
    const jaw=brute?.67:sick?.52:.55;
    m.oval(brute?0xa7688b:sick?0xaf8a4c:0x73964b,[x*(jaw-.15),-y*.34,0],[x*.51,y*(brute?.35:.28),z*.87],[-.09,0,-.12]);
    m.oval(0x382d3d,[x*jaw,-y*.225,z*.015],[x*.122,y*(sick?.21:.170),z*.72],[sick?-.17:.12,0,-.11]);
    m.box(0xe4cc99,[x*(jaw+.057),-y*.245,-z*.18],[x*.042,y*.101,z*.155],[.13,.09,-.08]);
    m.beam(0xd3c495,[x*(jaw+.045),-y*.275,z*.19],[x*(jaw+.06),-y*.148,z*.162],
      z*.056,z*.017,5);
  }
  if(kind==='comun') {
    m.oval(0x325d63,[-x*.168,y*.44,-z*.06],[x*.87,y*.28,z*1.00],[.30,0,-.28]);
    m.oval(0x549580,[x*.05,y*.46,-z*.16],[x*.62,y*.116,z*.66],[.28,0,-.21]);
    m.box(p.trim,[x*.34,y*.387,-z*.195],[.018,.033,.039],[.25,.25,0]);
  } else if(kind==='corredor') {
    m.beam(0x6a364b,[x*.30,y*.35,z*.39],[x*-.42,y*.44,z*.37],.027,.023,6);
    m.beam(0xffd98b,[x*.23,y*.49,-.01],[-x*.58,y*.76,-.028],.039,.012,5);
    m.beam(0xb74d4c,[x*.08,y*.50,.044],[-x*.55,y*.54,.047],.027,.01,5);
  } else if(kind==='bruto') {
    m.oval(brow,[x*.12,y*.35,0],[x*.57,y*.221,z*1.02]);
    m.beam(0x966980,[x*.55,y*.32,-z*.22],[x*.34,y*.49,-z*.32],.024,.017,6);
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
