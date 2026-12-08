// Modelos low-poly hechos solo con geometrías básicas de Three.js.
import * as THREE from 'three';
import { batch } from './modelBatch';
import { inkMaterial, zombieColors } from './cartoon';
import { sculptArm, sculptBody, sculptFace, sculptLeg, zombieProfiles } from './zombieSculpt';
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
  jugador: [0xff8736, 0x21c8ee],
  ...zombieColors,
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

// ---------- Superviviente (operador de radio) ----------
export function makePlayer(slot: number) {
  const g = new THREE.Group();
  const c = PALETTE.jugador[slot % 2];
  const visor = slot % 2 === 0 ? 0xfabe66 : 0x7ccbdc;
  const equipment = batch('operador-equipado-' + c, (m) => {
    const boot = 0x292c33, suit = 0x475159, vest = 0x323d46;
    for (const z of [-.135, .135]) {
      m.oval(boot, [.075,.095,z], [.265,.19,.205]);
      m.beam(suit, [-.045,.16,z], [0,.48,z], .085,.105,7);
      m.oval(0x687680, [.035,.285,z], [.16,.14,.17]);
      m.box(0x9ea5a8, [.152,.105,z], [.068,.04,.143]);
      m.beam(c, [-.04,.81,z*1.52], [.15,.73,z*1.78], .119,.08,7);
      m.beam(suit, [.15,.73,z*1.78], [.33,.68,z*.9], .071,.062,7);
      m.oval(boot, [.35,.681,z*.82], [.125,.106,.12]);
    }
    m.oval(suit, [-.015,.64,0], [.35,.5,.49]);
    m.oval(c, [-.021,.76,0], [.37,.32,.49]);
    m.oval(vest, [.104,.64,0], [.19,.33,.41]);
    for (const z of [-.125,0,.125]) m.box(0x667065,[.187,.60,z],[.067,.14,.099]);
    for (const z of [-.131,.131]) m.beam(0x9d8b63,[-.17,.54,z],[-.12,.91,z],.05);
    m.box(0xb9a382,[.172,.477,0],[.15,.058,.31]);
    m.oval(0xbd8b72,[.06,1.012,0],[.284,.30,.275]);
    m.oval(vest,[.018,1.112,0],[.346,.253,.34]);
    m.oval(0x4b6269,[.145,1.058,0],[.137,.129,.284]);
    m.oval(visor,[.199,1.076,0],[.047,.082,.222]);
    m.oval(0x363821,[-.23,.69,0],[.262,.443,.36]);
    m.box(0x5c6950,[-.333,.713,0],[.05,.29,.269]);
    m.box(0x797f64,[-.362,.748,0],[.03,.095,.193]);
    m.beam(0x9d9c80,[-.29,.87,-.105],[-.29,1.275,-.115],.022,.011,5);
    m.beam(0xa6a090,[-.276,.75,.11],[-.16,1.03,.161],.024);
    if (slot % 2 === 0) {
      // Operador de campo: casco ancho, auriculares y mochila corta de baterías.
      for (const z of [-.173,.173]) {
        m.oval(0x5f6556,[.023,1.073,z],[.151,.166,.094]);
        m.oval(0x2d3d45,[.035,1.073,z*1.16],[.09,.109,.04]);
      }
      m.beam(0x5b5e56,[.046,1.023,.196],[.204,1.001,.094],.013);
      m.box(0xd0a361,[-.352,.644,-.113],[.047,.17,.04]);
      m.box(0xd0a361,[-.352,.644,.113],[.047,.17,.04]);
    } else {
      // Técnico de señal: dos antenas, transmisor lateral y pantalla alta.
      m.beam(0xcfd2ae,[-.267,.89,.142],[-.291,1.46,.191],.026,.009,5);
      m.oval(visor,[-.292,1.463,.193],[.045,.049,.043]);
      m.oval(vest,[-.22,.943,.1],[.24,.19,.177]);
      m.box(0x90d1d1,[-.316,.967,.129],[.054,.081,.099],[0,0,-.17]);
      m.oval(0x526d7a,[-.043,1.193,0],[.231,.117,.26]);
    }
  }); // Geometría cacheada; cada operador conserva su arma por separado.
  equipment.name = 'operador-equipado';
  g.add(equipment);
  const id = batch('identificacion-del-operador-' + c, (m) => {
    for (const z of [-.257,.257]) m.box(c,[.01,.883,z],[.161,.031,.114],[.12,0,0]);
    m.box(0xe4fce4,[-.361,.795,-.048],[.018,.027,.039]);
    m.oval(c,[-.291,1.281,-.115],[.054,.058,.054]);
  },undefined,true);
  id.name = 'identificacion-del-operador';
  g.add(id);
  // Arma apuntando a +X local.
  const gun = new THREE.Group();
  gun.name = 'arma';
  gun.position.set(0.22, 0.72, 0.14);
  g.add(gun);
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
  mats: THREE.MeshToonMaterial[];
  belly?: THREE.Object3D;
}

/**
 * Seis lotes por enemigo: torso, cara, dos brazos y dos piernas.
 * Los pivotes, el destello de daño y la pulsación conservan el contrato de animación.
 */
export function makeZombie(kind: ZombieKind, seed = 0): ZombieRig {
  const b=zombieProfiles[kind];
  const tint=new THREE.Color(0xffffff);
  const vary=(Math.sin(seed*12.9898)+1)*.5;
  tint.lerp(new THREE.Color(0xf1dfef),vary*.38);
  const paint=inkMaterial({color:tint, vertexColors:true, emissiveIntensity:0});

  const group=new THREE.Group(), inner=new THREE.Group(), torso=new THREE.Group();
  group.add(inner); inner.add(torso);
  torso.position.y=b.leg[0];
  torso.rotation.z=-b.tilt;
  const body=batch('silueta-'+kind,m=>sculptBody(m,kind),paint);
  const belly=kind==='hinchado'?new THREE.Group():undefined;
  if(belly) { belly.add(body); torso.add(belly); }
  else torso.add(body);

  const head=new THREE.Group();
  head.position.set(b.headOffset[0],b.headOffset[1],0);
  head.scale.set(1.13,1.14,1.08);
  head.add(batch('rostro-'+kind,m=>sculptFace(m,kind),paint)); torso.add(head);

  const leg = (side:number) => {
    const pivot=new THREE.Group();
    pivot.position.set(0,b.leg[0],b.hip*side);
    pivot.add(batch('pierna-'+kind+'-'+side,m=>sculptLeg(m,kind,side),paint));
    inner.add(pivot); return pivot;
  };
  const arm = (side:number) => {
    const pivot=new THREE.Group();
    pivot.position.set(.007,b.torso[1]*.83,b.shoulder*side);
    pivot.rotation.z=b.armRest;
    pivot.add(batch('brazo-'+kind+'-'+side,m=>sculptArm(m,kind,side),paint));
    torso.add(pivot); return pivot;
  };
  return {
    group, inner, torso, head, legL:leg(1), legR:leg(-1),
    armL:arm(1), armR:arm(-1), armRest:b.armRest, mats:[paint], belly,
  };
}

// ---------- Piezas ----------
export function makePiece(kind: PieceKind, materialOverride?: THREE.Material) {
  const g = new THREE.Group();
  const bo = (name:string, fn:Parameters<typeof batch>[1], glow=false) => batch(name,fn,materialOverride,glow);
  const wood=0xdd9650, dark=0x584255, iron=0xaac6de, straw=0xf5c777;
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
      for(const x of [-.35,0,.35]) {
        s.box(x === 0 ? 0x9da098 : iron,[x,.56,.204],[.19,.13,.033],[0,0,-.13]);
        for(const y of [.37,.76]) s.beam(0xc1b7a5,[x-.052,y,.15],[x+.062,y+.06,.21],.032,.023,6);
      }
      s.box(0xe4be75,[.235,.71,.212],[.325,.109,.024],[0,0,-.13]);
      s.box(0x935135,[.235,.71,.229],[.215,.065,.016],[0,0,-.13]);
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
      for(const x of [-.39,.39]) {
        s.box(0xd98945,[x,.14,0],[.085,.04,.65]);
        for(const z of [-.25,0,.25]) s.cylinder(0xe5ca86,[x,.171,z],.037,.041,.035,6);
      }
      for(const z of [-.31,.31]) s.beam(0x648282,[-.41,.117,z],[.41,.117,z],.039);
      s.box(0xa35a3c,[0,.135,.365],[.36,.055,.094]);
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
      for(const z of [-.121,0,.121]) s.box(0x3c5961,[-.102,.165,z],[.28,.031,.038]);
      s.oval(0xb6b8a2,[-.24,.063,0],[.17,.19,.29]);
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
      for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]) {
        const x=.37*Math.cos(a), z=.37*Math.sin(a);
        s.box(0xb9bdc2,[x,.171,z],[.106,.084,.093],[0,a,0]);
        s.beam(0xaa8e56,[x,.109,z],[x*.36,.109,z*.36],.021);
      }
    }),bo('anillos-de-induccion',s=>{
      for(const r of [.17,.305])s.ring(0x69acff,[0,.13,0],r,.03);
    },true));
  }
  return g;
}

// ---------- Estación de radio ----------
export function makeRadio() {
  const g=new THREE.Group(), steel=0xc2d7ee, deep=0x324b72, copper=0xf5aa56;
  g.add(batch('consola-y-caseta',s=>{
    const charcoal=0x293941, ivory=0xb3b6a3, orange=0xc47837;
    s.box(charcoal,[0,.16,0],[1.83,.32,1.76]);
    for(const z of [-.66,.66]) s.beam(0x697778,[-.95,.11,z],[.95,.11,z],.12,.12,6);
    s.box(0x489c9e,[0,.662,0],[1.67,.824,1.56]);
    for(const x of [-.735,.735]) for(const z of [-.685,.685]) {
      s.beam(0x95a3a0,[x,.16,z],[x,1.21,z],.101,.073,5);
      s.cylinder(0x525643,[x,1.212,z],.105,.12,.064,6);
    }
    s.box(0xa69374,[0,.96,.80],[1.53,.125,.043]);
    for(const x of [-.4,-.08,.24,.56]) {
      s.box(orange,[x,.96,.826],[.16,.114,.023],[0,0,-.30]);
      s.box(charcoal,[x,.475,.795],[.223,.42,.041]);
      for(const y of [.39,.48,.57]) s.box(0x668188,[x,y,.823],[.181,.037,.018]);
    }
    s.box(ivory,[-.31,1.243,.17],[.48,.025,.42],[0,-.10,0]);
    s.box(0x54756f,[-.31,1.260,.17],[.30,.022,.28],[0,-.10,0]);
    for(const x of [-.393,-.238]) s.box(0xc8d7bb,[x,1.273,.17],[.034,.022,.215]);
    s.box(0x5479ad,[0,1.15,0],[1.92,.1,1.85]);
    s.box(0x202c34,[.882,.39,.23],[.035,.74,.43]);
    // Ventilación en cubierta y consola inclinada, orientada al patio.
    s.cylinder(steel,[.42,1.25,-.4],.26,.27,.12,10);
    for(const z of [-.56,-.48,-.4,-.32,-.24]) s.box(deep,[.42,1.318,z],[.285,.022,.035]);
    s.box(deep,[.23,1.29,.48],[.83,.17,.48],[-.18,0,0]);
    s.box(0x33474a,[.10,1.4,.46],[.40,.03,.22],[-.18,0,0]);
    for(let i=0;i<3;i++) s.cylinder(i===0?copper:steel,[.40+i*.065,1.42,.51],.026,.026,.057);
    // Teclado, cableado externo y baterías del módulo, legibles en planta.
    for(const x of [.15,.245,.34]) for(const z of [.63,.70])
      s.box(0xaec4ae,[x,1.438,z],[.055,.026,.043]);
    for(const z of [-.65,-.42,-.19]) {
      s.cylinder(0x384b56,[-.7,1.25,z],.077,.092,.13,7);
      s.cylinder(0xdb954f,[-.7,1.33,z],.058,.064,.043,7);
    }
    for(const [x,z] of [[.66,.66],[-.66,-.48]]) {
      s.beam(0xa9724a,[x,.305,z],[x,.32,z*.55],.040);
      s.beam(0xa9724a,[x,.32,z*.55],[x,1.16,z*.55],.040);
    }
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
  // Tres accesorios ficticios de la emisora: carcasas de instrumentos recuperados.
  // Los perfiles y las marcas se distinguen sin color; nada de esto interviene en la simulación.
  const metal=0x9ca6a2, goma=0x39464d;
  const main=batch('carcasa-'+kind,s=>{
    if(kind==='pistola') {
      // Corto, esmaltado y con una chapita de calibración.
      s.oval(0x466465,[0,.02,-.14],[.116,.123,.36]);
      s.box(0x466465,[0,.021,-.11],[.094,.083,.22]);
      s.box(0xd0a361,[0,.005,-.014],[.092,.085,.064],[.16,0,0]);
      s.oval(goma,[0,-.077,.007],[.069,.186,.08],[-.19,0,0]);
      s.box(metal,[0,.071,-.142],[.068,.011,.106]);
    } else if(kind==='escopeta') {
      // Cuña larga de cobre con aletas decorativas; nada se mueve en su interior.
      s.oval(0xb27951,[0,.003,-.33],[.138,.108,.69]);
      s.oval(0x637681,[0,.032,-.51],[.115,.085,.39]);
      s.oval(0x805642,[0,-.052,.107],[.105,.132,.38],[-.16,0,0]);
      s.box(goma,[0,.003,-.014],[.112,.105,.18]);
      for(const z of [-.26,-.33,-.40]) s.box(metal,[0,.038,z],[.132,.064,.023],[-.15,0,0]);
    } else {
      // Tambor grande y bandas de taller: lectura de masas, no de componentes.
      s.oval(0x738a65,[0,.033,-.18],[.237,.235,.96]);
      s.oval(0x9c9b73,[0,.045,-.53],[.214,.22,.33]);
      for(const z of [-.46,-.08,.17])
        s.cylinder(z===-.46?0xcbb273:goma,[0,.036,z],.117,.117,.045,10,[Math.PI/2,0,0]);
      s.oval(goma,[0,-.09,.025],[.078,.17,.13],[-.17,0,0]);
      s.box(0x545e68,[0,.145,-.12],[.095,.025,.155]);
    }
  });
  const marks=batch('distintivo-'+kind,s=>{
    // Una, dos o tres bandas también comunican el hueco de inventario sin depender del tono.
    const count=kind==='pistola'?1:kind==='escopeta'?2:3;
    const c=count===1?0xffc886:count===2?0xa4ddd4:0xd9c38b;
    const y=count===1?.079:count===2?.069:.16;
    for(let i=0;i<count;i++)s.box(c,[0,y,-.09-i*.041],[.053,.009,.017],[0,-.27,0]);
  },undefined,true);
  main.castShadow=marks.castShadow=false; g.add(main,marks);
  if(kind==='bazuca') {
    // Etiqueta del accesorio ficticio conservada para las presentaciones existentes.
    const cap=batch('cohete',s=>s.oval(0xd68d72,[0,.042,-.686],[.124,.126,.165]));
    cap.castShadow=false; g.add(cap);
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
