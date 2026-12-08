// Modelos low-poly hechos solo con geometrías básicas de Three.js.
import * as THREE from 'three';
import { batch } from './modelBatch';
import type { PieceKind, ZombieKind } from '../config';

export const PALETTE = {
  cielo: 0x0f1424,
  niebla: 0x161c30,
  suelo: 0x2b3038,
  muro: 0x3b4150,
  muroTapa: 0x565e70,
  sodio: 0xffa040,
  senal: 0x4ff0d0,
  peligro: 0xf2c230,
  jugador: [0xff7a1a, 0x2ad4ff],
  comun: 0x7d9a48,
  corredor: 0xd9cf6a,
  bruto: 0x8a3358,
  hinchado: 0xb98a4e,
  pustula: 0xb6ff3a,
  ojos: 0xff3b2f,
  madera: 0x8a5a33,
  metal: 0x9aa3ad,
  lento: 0x3c7cff,
};

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: number, opts: { emissive?: number; rough?: number; metal?: number } = {}) {
  const key = `${color}-${opts.emissive ?? 0}-${opts.rough ?? 0.85}-${opts.metal ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.rough ?? 0.85,
      metalness: opts.metal ?? 0,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissive ? 1.6 : 0,
      flatShading: true,
    });
    matCache.set(key, m);
  }
  return m;
}

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(rt: number, rb: number, h: number, m: THREE.Material, seg = 7) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- Superviviente (operador de radio) ----------
export function makePlayer(slot: number) {
  const g = new THREE.Group();
  const c = PALETTE.jugador[slot % 2];
  const body = cyl(0.2, 0.26, 0.62, mat(c), 8);
  body.position.y = 0.55;
  const legs = box(0.34, 0.3, 0.22, mat(0x23262d), 0, 0.15, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xe2b28b));
  head.position.y = 1.0;
  head.castShadow = true;
  const cap = box(0.3, 0.08, 0.3, mat(0x23262d), 0, 1.12, 0);
  // Mochila con antena: el "operador de radio".
  const pack = box(0.28, 0.36, 0.16, mat(0x3a4150), -0.2, 0.62, 0);
  const antenna = cyl(0.012, 0.012, 0.6, mat(0x9aa3ad), 4);
  antenna.position.set(-0.24, 1.05, 0.06);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mat(c, { emissive: c }));
  tip.position.set(-0.24, 1.36, 0.06);
  // Arma apuntando a +X local.
  const gun = new THREE.Group();
  gun.name = 'arma';
  gun.position.set(0.22, 0.72, 0.14);
  g.add(body, legs, head, cap, pack, antenna, tip, gun);
  // Aro de color en el suelo para distinguir a cada jugador.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.46, 24),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);
  return g;
}

// ---------- Zombis: tamaño, silueta y color distintos ----------
export interface ZombieRig {
  group: THREE.Group;
  /** Todo el cuerpo: se balancea, embiste y se cae. */
  inner: THREE.Group;
  torso: THREE.Group;
  head: THREE.Object3D;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  /** Ángulo de reposo de los brazos (hacia delante o colgando). */
  armRest: number;
  /** Materiales propios de este zombi, para el destello al recibir daño. */
  mats: THREE.MeshStandardMaterial[];
  belly?: THREE.Object3D;
}

interface Build {
  skin: number;
  cloth: number;
  pants: number;
  leg: [number, number]; // largo, grosor
  hipZ: number;
  torso: [number, number, number]; // x (fondo), y (alto), z (ancho)
  lean: number;
  head: number;
  arm: [number, number]; // largo, grosor
  shoulderZ: number;
  armRest: number;
}

const BUILDS: Record<ZombieKind, Build> = {
  comun: { skin: PALETTE.comun, cloth: 0x4a4f3a, pants: 0x2f3440, leg: [0.4, 0.12], hipZ: 0.09, torso: [0.28, 0.5, 0.42], lean: 0.2, head: 0.26, arm: [0.46, 0.09], shoulderZ: 0.26, armRest: -0.25 },
  corredor: { skin: PALETTE.corredor, cloth: 0x6a3a2a, pants: 0x3a3a2a, leg: [0.52, 0.1], hipZ: 0.08, torso: [0.2, 0.52, 0.26], lean: 0.6, head: 0.2, arm: [0.5, 0.06], shoulderZ: 0.17, armRest: -0.9 },
  bruto: { skin: PALETTE.bruto, cloth: 0x3c1a2a, pants: 0x2a1a22, leg: [0.5, 0.3], hipZ: 0.24, torso: [0.8, 0.8, 1.0], lean: 0.25, head: 0.26, arm: [0.85, 0.3], shoulderZ: 0.64, armRest: -1.25 },
  hinchado: { skin: PALETTE.hinchado, cloth: 0x5a4a3a, pants: 0x4a3a2a, leg: [0.38, 0.16], hipZ: 0.15, torso: [0.3, 0.42, 0.36], lean: -0.1, head: 0.22, arm: [0.32, 0.08], shoulderZ: 0.3, armRest: -0.6 },
};

/** Material propio (no compartido) con un pequeño cambio de tono para que no haya dos zombis iguales. */
function ownMat(color: number, vary: number, opts: { emissive?: number } = {}) {
  const c = new THREE.Color(color);
  c.offsetHSL(vary * 0.03, vary * 0.08, vary * 0.05);
  return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissive ? 1.6 : 0 });
}

// Volúmenes facetados reutilizados; la armadura articulada conserva el mando de la pose.
const cuerpoFacetas = new THREE.IcosahedronGeometry(.5, 1);
const craneoFacetas = new THREE.SphereGeometry(.5, 7, 5);
function volumen(geo: THREE.BufferGeometry, m: THREE.Material, x:number,y:number,z:number,
                 sx:number,sy:number,sz:number) {
  const mesh = new THREE.Mesh(geo,m);
  mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function makeZombie(kind: ZombieKind, seed = 0): ZombieRig {
  const b = BUILDS[kind];
  const vary = Math.sin(seed * 12.9898) * 0.5; // -0.5..0.5, fijo por zombi
  const skin = ownMat(b.skin, vary);
  const cloth = ownMat(b.cloth, -vary);
  const pants = ownMat(b.pants, vary);
  const eye = mat(PALETTE.ojos, { emissive: PALETTE.ojos });
  const mats = [skin, cloth, pants];

  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);

  // Piernas: pivotan en la cadera.
  const hipY = b.leg[0];
  const mkLeg = (z: number) => {
    const p = new THREE.Group();
    p.position.set(0, hipY, z);
    p.add(box(b.leg[1], b.leg[0] * 0.95, b.leg[1], pants, 0, -b.leg[0] / 2, 0));
    p.add(box(b.leg[1] * 1.5, 0.06, b.leg[1] * 1.1, mat(0x1d1f24), b.leg[1] * 0.25, -b.leg[0] + 0.03, 0)); // pie
    inner.add(p);
    return p;
  };
  const legL = mkLeg(b.hipZ);
  const legR = mkLeg(-b.hipZ);

  // Torso inclinado hacia delante (+X), con cabeza y brazos colgando de él.
  const torso = new THREE.Group();
  torso.position.y = hipY;
  torso.rotation.z = -b.lean;
  inner.add(torso);
  const [tx, ty, tz] = b.torso;
  torso.add(volumen(cuerpoFacetas, cloth, 0, ty*.51, 0, tx*1.25, ty*1.08, tz*1.13));
  // Camisa rota: se ve la piel por un lado.
  torso.add(box(tx * 1.02, ty * 0.35, tz * 0.4, skin, 0, ty * 0.3, tz * 0.25));
  const head = new THREE.Group();
  head.position.set(tx * 0.15, ty + b.head * 0.55, 0);
  head.add(volumen(craneoFacetas, skin, 0, 0, 0, b.head*1.06, b.head*1.1, b.head));
  head.add(box(0.04, 0.045, 0.04, eye, b.head / 2, b.head * 0.1, b.head * 0.22));
  head.add(box(0.04, 0.045, 0.04, eye, b.head / 2, b.head * 0.1, -b.head * 0.22));
  head.add(box(0.03, b.head * 0.2, b.head * 0.5, mat(0x2a0d0d), b.head / 2, -b.head * 0.28, 0)); // boca
  torso.add(head);

  const mkArm = (z: number) => {
    const p = new THREE.Group();
    p.position.set(0, ty * 0.88, z);
    p.add(box(b.arm[0], b.arm[1], b.arm[1], skin, b.arm[0] / 2, 0, 0));
    p.add(volumen(cuerpoFacetas, cloth, b.arm[0]*.2, 0, 0, b.arm[0]*.56, b.arm[1]*1.52, b.arm[1]*1.48)); // manga
    p.rotation.z = b.armRest;
    torso.add(p);
    return p;
  };
  const armL = mkArm(b.shoulderZ);
  const armR = mkArm(-b.shoulderZ);

  let belly: THREE.Object3D | undefined;
  if (kind === 'bruto') {
    // Dos hombros desiguales forman una silueta de yunque desde arriba.
    torso.add(batch('silueta-bruto',s=>{
      s.oval(0xb9a68d,[-.10,.77,.45],[.63,.32,.49],[.09,0,-.17]);
      s.oval(0x776b77,[-.02,.76,-.43],[.48,.29,.43]);
      for(const z of [.29,.50]) s.beam(0xe4c89e,[-.19,.87,z],[-.34,1.04,z+.05],.065,0);
      s.beam(0x9e8d77,[-.24,.67,-.29],[.16,.83,.31],.072);
    }));
    head.position.y=ty+.06; head.position.x=tx*.42;
  } else if (kind === 'hinchado') {
    const bg=new THREE.Group();
    bg.position.set(.10,ty*.45,0);
    bg.add(volumen(cuerpoFacetas,skin,0,0,0,.91,.85,.96));
    bg.add(batch('silueta-hinchado',s=>{
      // Pudrición en racimo, asimétrica y visible desde el techo.
      for(const [x,y,z,r] of [[-.19,.28,-.20,.19],[.04,.36,-.18,.16],[-.20,.36,.10,.14],[.26,.19,.25,.13],[.34,.04,-.24,.095]])
        s.oval(0xbee478,[x,y,z],[r*1.22,r,r*.93]);
    },undefined,true));
    torso.add(bg); belly=bg; head.position.y=ty+.20;
  } else if (kind === 'corredor') {
    // Cresta estrecha, con la punta barrida hacia atrás; contrasta con su torso.
    head.add(batch('silueta-corredor',s=>{
      s.oval(0x654534,[-.028,.084,0],[.24,.11,.115]);
      for(let i=0;i<3;i++) s.beam(0xe7be72,[-.026-i*.032,.111,-.003],
        [-.11-i*.069,.17-i*.014,-.006],.034-i*.003,0);
    }));
  } else {
    // Capucha desgastada y solapa en diagonal: figura redonda con un hombro caído.
    torso.add(batch('silueta-comun',s=>{
      s.oval(0x596c67,[-.064,.43,.105],[.26,.17,.23],[-.21,0,0]);
      s.beam(0x9ca58b,[-.128,.445,-.165],[.086,.40,.150],.033,.048);
    }));
  }
  return { group: g, inner, torso, head, legL, legR, armL, armR, armRest: b.armRest, mats, belly };
}

// ---------- Piezas ----------
export function makePiece(kind: PieceKind, materialOverride?: THREE.Material) {
  const g = new THREE.Group();
  const bo = (name:string, fn:Parameters<typeof batch>[1], glow=false) => batch(name,fn,materialOverride,glow);
  const wood=0xb38251, dark=0x423e37, iron=0x929fa6, straw=0xceae72;
  if (kind==='barricada') {
    // Solo la parte clavada se inclina con el daño; los sacos permanecen asentados.
    g.add(bo('tablones-y-estacas',s=>{
      for(const x of [-.35,0,.35]) {
        s.beam(wood,[x,.14,-.06],[x+.035,.87,.08],.071,.048,5);
        s.beam(straw,[x+.035,.87,.08],[x+.05,1.04,.11],.049,0,5);
      }
      s.beam(dark,[-.47,.36,.15],[.47,.72,-.10],.09,.075,4);
      s.beam(wood,[-.46,.78,-.13],[.45,.39,.19],.08,.075,4);
      s.box(PALETTE.peligro,[0,.82,.055],[.87,.09,.11],[0,.14,-.045]);
      for(const x of [-.27,.05,.35]) s.box(dark,[x,.865,.055],[.1,.015,.12],[0,.3,-.045]);
    }),bo('sacos-de-apoyo',s=>{
      for(let j=0;j<2;j++) for(let i=0;i<(j?2:3);i++)
        s.oval(j?0xa38d69:0x897957,[(i-(j?.5:1))*.31,.11+j*.15,0],[.40,.23,.55],[0,(i%2-.5)*.23,0]);
    }));
  } else if (kind==='pinchos') {
    g.add(bo('rastrillo-de-pinchos',s=>{
      for(const z of [-.27,.27]) s.box(dark,[0,.066,z],[.9,.13,.115]);
      for(const x of [-.32,0,.32]) {
        s.box(iron,[x,.12,0],[.095,.055,.82]);
        for(const z of [-.29,0,.29]) {
          const side=z<0?-1:1;
          s.beam(0xb9cbd1,[x,.12,z],[x+.06,.43+(z===0?.12:0),z+side*.075],.094,0,5);
        }
      }
      for(const x of [-.39,.39]) s.box(0xd98945,[x,.14,0],[.06,.04,.57]);
    }));
  } else if (kind==='torreta') {
    g.add(bo('tripode-giratorio',s=>{
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3, x=.39*Math.cos(a), z=.39*Math.sin(a);
        s.beam(0x899aa1,[x,.075,z],[0,.51,0],.065,.047);
        s.oval(dark,[x,.055,z],[.16,.11,.18]);
      }
      s.cylinder(0x617381,[0,.46,0],.14,.11,.39);
      s.box(0x86724f,[-.18,.24,.14],[.24,.22,.21],[0,.25,0]);
    }));
    const head=new THREE.Group(); head.name='cabeza'; head.position.y=.73;
    head.add(bo('carcasa-direccional',s=>{
      s.oval(0x76848d,[0,0,0],[.57,.32,.44]);
      s.box(PALETTE.peligro,[-.08,.145,0],[.17,.025,.27]);
      for(const z of [-.095,.095]) s.beam(0x46525b,[.15,.02,z],[.51,.02,z],.05,.047,8);
      s.oval(PALETTE.senal,[.19,.095,.13],[.13,.09,.10]);
    }));g.add(head);
  } else {
    g.add(bo('base-de-induccion',s=>{
      s.cylinder(0x394252,[0,.048,0],.38,.42,.09,8);
      for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
        const x=.38*Math.cos(a),z=.38*Math.sin(a);
        s.box(iron,[x,.085,z],[.16,.13,.16],[0,a,0]);
      }
      s.cylinder(iron,[0,.145,0],.075,.12,.19,7);
    }),bo('anillos-de-induccion',s=>{
      for(const r of [.17,.305])s.ring(0x69acff,[0,.13,0],r,.03);
    },true));
  }
  return g;
}

// ---------- Estación de radio ----------
export function makeRadio() {
  const g=new THREE.Group(), steel=0xabb9c2, deep=0x45535d, copper=0xd59d65;
  g.add(batch('consola-y-caseta',s=>{
    s.box(0x617080,[0,.55,0],[1.75,1.1,1.64]);
    s.box(0x424e5b,[0,1.15,0],[1.92,.1,1.85]);
    s.box(0x202c34,[.882,.39,.23],[.035,.74,.43]);
    // Ventilación en cubierta y consola inclinada, orientada al patio.
    s.cylinder(steel,[.42,1.25,-.4],.26,.27,.12,10);
    for(const z of [-.56,-.48,-.4,-.32,-.24]) s.box(deep,[.42,1.318,z],[.285,.022,.035]);
    s.box(deep,[.23,1.29,.48],[.83,.17,.48],[-.18,0,0]);
    s.box(0x33474a,[.10,1.4,.46],[.40,.03,.22],[-.18,0,0]);
    for(let i=0;i<3;i++) s.cylinder(i===0?copper:steel,[.40+i*.065,1.42,.51],.026,.026,.057);
    // Bajante y caja lateral: volumen distinto también desde primera persona.
    s.beam(copper,[-.78,.17,.84],[-.78,1.12,.84],.035);
    s.box(0x5d706f,[-.52,.62,.86],[.43,.44,.10]);
  }),batch('mastil-y-tirantes',s=>{
    const feet:[number,number][]=[[-.67,-.59],[-.13,-.54],[-.43,-.1]];
    const upper:[number,number][]=[[-.46,-.44],[-.34,-.43],[-.40,-.31]];
    for(let i=0;i<3;i++){
      const [x,z]=feet[i], [u,v]=upper[i], j=(i+1)%3;
      s.beam(steel,[x,1.19,z],[u,4.35,v],.052,.032);
      for(let lv=0;lv<3;lv++){
        const t=lv/3, e=(lv+1)/3;
        const [nx,nz]=feet[j], [nu,nv]=upper[j];
        s.beam(deep,[x+(u-x)*t,1.20+t*3.13,z+(v-z)*t],[nx+(nu-nx)*e,1.20+e*3.13,nz+(nv-nz)*e],.021);
      }
    }
    for(const [x,z] of [[.78,.74],[-.83,.73],[.78,-.74]]) {
      s.cylinder(copper,[x,1.24,z],.07,.10,.10);
      s.beam(0xb0a197,[x,1.28,z],[-.40,3.55,-.39],.022,.018,5);
    }
    s.beam(steel,[-.4,4.28,-.38],[-.4,5.22,-.38],.051,.023);
    // Rastrillo apuntando en diagonal: forma de flecha legible en la cubierta.
    s.beam(copper,[-.78,4.53,-.70],[.07,4.68,.04],.046);
    for(const [x,y,z,l] of [[-.67,4.55,-.60,.31],[-.46,4.60,-.42,.23],[-.23,4.64,-.22,.16]])
      s.beam(steel,[x-l,y,z+l],[x+l,y,z-l],.036);
  }));
  const panel=batch('pantallas-de-emision',s=>{
    s.box(0x81edcf,[.89,.79,-.41],[.045,.24,.38]);
    s.box(PALETTE.senal,[.1,1.423,.465],[.29,.023,.14],[-.18,0,0]);
  },undefined,true);
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xff3030}));
  beacon.position.set(-.4,5.28,-.38);
  g.add(panel,beacon);
  return {group:g,beacon,panel};
}

// ---------- Armas (apuntan hacia -Z, como la cámara) ----------
export function makeWeapon(kind: import('../config').WeaponKind) {
  const g = new THREE.Group();
  const dark = mat(0x1d2026, { metal: 0.6, rough: 0.45 });
  const steel = mat(0x6c7480, { metal: 0.8, rough: 0.3 });
  const zBox = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = box(w, h, d, m, x, y, z);
    b.castShadow = false;
    return b;
  };
  const tube = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number, seg = 10) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
    c.rotation.x = Math.PI / 2;
    c.position.set(x, y, z);
    return c;
  };
  if (kind === 'pistola') {
    g.add(zBox(0.07, 0.08, 0.3, dark, 0, 0.02, -0.1)); // corredera
    g.add(zBox(0.06, 0.16, 0.08, mat(0x2b2f36), 0, -0.08, 0.0)); // empuñadura
    g.add(zBox(0.072, 0.012, 0.22, mat(PALETTE.sodio, { emissive: PALETTE.sodio }), 0, 0.066, -0.1)); // franja
    g.add(tube(0.018, 0.06, steel, 0, 0.02, -0.28));
  } else if (kind === 'escopeta') {
    g.add(tube(0.028, 0.7, steel, -0.03, 0.03, -0.38));
    g.add(tube(0.028, 0.7, steel, 0.03, 0.03, -0.38));
    g.add(zBox(0.11, 0.07, 0.22, mat(0x6b4426), 0, -0.03, -0.3)); // corredera de bombeo
    g.add(zBox(0.1, 0.12, 0.22, dark, 0, 0.0, -0.02)); // cajón
    const stock = zBox(0.08, 0.13, 0.3, mat(0x7a4a28), 0, -0.07, 0.2);
    stock.rotation.x = -0.2;
    g.add(stock);
  } else {
    // Bazuca: tubo verde oliva con banda de peligro y cohete asomando.
    const olive = mat(0x4d5a2e, { rough: 0.7 });
    g.add(tube(0.085, 1.0, olive, 0, 0.04, -0.2, 12));
    g.add(tube(0.1, 0.12, mat(PALETTE.peligro), 0, 0.04, -0.55, 12));
    g.add(tube(0.11, 0.08, dark, 0, 0.04, 0.32, 12));
    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 10), mat(0xc0392b, { rough: 0.5 }));
    warhead.rotation.x = -Math.PI / 2;
    warhead.position.set(0, 0.04, -0.78);
    warhead.name = 'cohete';
    g.add(warhead);
    g.add(zBox(0.04, 0.08, 0.1, dark, 0.09, 0.12, -0.15)); // mira
    g.add(zBox(0.05, 0.16, 0.06, dark, 0, -0.09, -0.05)); // empuñadura
  }
  return g;
}

export function makeRocket() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 8), mat(0x4d5a2e));
  body.rotation.z = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), mat(0xc0392b));
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 0.25;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb040 }));
  flame.position.x = -0.22;
  g.add(body, tip, flame);
  return g;
}
