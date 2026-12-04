// Modelos low-poly hechos solo con geometrías básicas de Three.js.
import * as THREE from 'three';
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
export function makeZombie(kind: ZombieKind) {
  const g = new THREE.Group();
  const inner = new THREE.Group(); // se anima (balanceo, embestida)
  g.add(inner);
  const eye = mat(PALETTE.ojos, { emissive: PALETTE.ojos });
  if (kind === 'comun') {
    const skin = mat(PALETTE.comun);
    const cloth = mat(0x4a4f3a);
    inner.add(box(0.3, 0.36, 0.24, cloth, 0, 0.18, 0));
    const torso = box(0.42, 0.5, 0.3, skin, 0.04, 0.62, 0);
    torso.rotation.z = -0.18;
    inner.add(torso);
    inner.add(box(0.28, 0.26, 0.26, skin, 0.14, 1.0, 0));
    inner.add(box(0.44, 0.09, 0.09, skin, 0.26, 0.74, 0.18));
    inner.add(box(0.44, 0.09, 0.09, skin, 0.26, 0.74, -0.18));
    inner.add(box(0.04, 0.04, 0.04, eye, 0.29, 1.03, 0.07));
    inner.add(box(0.04, 0.04, 0.04, eye, 0.29, 1.03, -0.07));
  } else if (kind === 'corredor') {
    // Alto, flaco e inclinado hacia delante.
    const skin = mat(PALETTE.corredor);
    inner.add(box(0.12, 0.5, 0.1, mat(0x3a3a2a), 0, 0.25, 0.08));
    inner.add(box(0.12, 0.5, 0.1, mat(0x3a3a2a), 0, 0.25, -0.08));
    const torso = box(0.22, 0.6, 0.2, skin, 0.12, 0.8, 0);
    torso.rotation.z = -0.55;
    inner.add(torso);
    inner.add(box(0.2, 0.2, 0.18, skin, 0.36, 1.08, 0));
    inner.add(box(0.5, 0.06, 0.06, skin, 0.4, 0.86, 0.13));
    inner.add(box(0.5, 0.06, 0.06, skin, 0.4, 0.86, -0.13));
    inner.add(box(0.04, 0.04, 0.04, eye, 0.47, 1.1, 0.05));
    inner.add(box(0.04, 0.04, 0.04, eye, 0.47, 1.1, -0.05));
  } else if (kind === 'hinchado') {
    // Hinchado: barriga enorme llena de pústulas que brillan; anda despacio y revienta.
    const skin = mat(PALETTE.hinchado);
    const pus = mat(PALETTE.pustula, { emissive: PALETTE.pustula });
    inner.add(box(0.16, 0.4, 0.16, mat(0x4a3a2a), 0, 0.2, 0.14));
    inner.add(box(0.16, 0.4, 0.16, mat(0x4a3a2a), 0, 0.2, -0.14));
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), skin);
    belly.position.set(0.06, 0.72, 0);
    belly.scale.set(1.05, 0.95, 1.1);
    belly.castShadow = true;
    belly.name = 'barriga';
    inner.add(belly);
    for (const [x, y, z, r] of [[0.4, 0.8, 0.1, 0.07], [0.3, 0.56, -0.24, 0.06], [0.2, 0.98, 0.22, 0.05], [0.36, 0.66, 0.26, 0.05], [-0.1, 0.9, -0.3, 0.06]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 4), pus);
      b.position.set(x, y, z);
      inner.add(b);
    }
    inner.add(box(0.22, 0.2, 0.22, skin, 0.12, 1.2, 0));
    inner.add(box(0.3, 0.08, 0.08, skin, 0.3, 0.86, 0.36));
    inner.add(box(0.3, 0.08, 0.08, skin, 0.3, 0.86, -0.36));
    inner.add(box(0.04, 0.04, 0.04, eye, 0.24, 1.23, 0.05));
    inner.add(box(0.04, 0.04, 0.04, eye, 0.24, 1.23, -0.05));
  } else {
    // Bruto: ancho, enorme, cabeza pequeña hundida.
    const skin = mat(PALETTE.bruto);
    const dark = mat(0x3c1a2a);
    inner.add(box(0.36, 0.5, 0.3, dark, 0, 0.25, 0.22));
    inner.add(box(0.36, 0.5, 0.3, dark, 0, 0.25, -0.22));
    inner.add(box(0.8, 0.8, 1.0, skin, 0, 0.9, 0));
    inner.add(box(0.5, 0.2, 0.7, mat(0x9aa3ad, { metal: 0.5, rough: 0.5 }), 0.05, 1.28, 0));
    inner.add(box(0.26, 0.24, 0.26, skin, 0.3, 1.38, 0));
    inner.add(box(0.34, 0.8, 0.3, skin, 0.15, 0.7, 0.62));
    inner.add(box(0.34, 0.8, 0.3, skin, 0.15, 0.7, -0.62));
    inner.add(box(0.05, 0.05, 0.05, eye, 0.44, 1.42, 0.07));
    inner.add(box(0.05, 0.05, 0.05, eye, 0.44, 1.42, -0.07));
  }
  return { group: g, inner };
}

// ---------- Piezas ----------
export function makePiece(kind: PieceKind, materialOverride?: THREE.Material) {
  const g = new THREE.Group();
  const m = (c: number, o?: Parameters<typeof mat>[1]) => materialOverride ?? mat(c, o);
  if (kind === 'barricada') {
    // Sacos terreros abajo, tablones clavados encima y franja de peligro: se lee como muro desde arriba.
    for (let i = 0; i < 3; i++) {
      g.add(box(0.31, 0.2, 0.62, m(0x8d8064), -0.32 + i * 0.32, 0.1, 0));
      g.add(box(0.31, 0.2, 0.56, m(0x7a6f56), -0.16 + i * 0.32 - (i === 2 ? 0.32 : 0), 0.3, 0));
    }
    g.add(box(0.12, 0.95, 0.12, m(0x5b3b22), -0.42, 0.48, 0));
    g.add(box(0.12, 0.95, 0.12, m(0x5b3b22), 0.42, 0.48, 0));
    for (let i = 0; i < 3; i++) {
      const p = box(1.0, 0.15, 0.1, m(i % 2 ? PALETTE.madera : 0x9c6a3c), 0, 0.5 + i * 0.17, i % 2 ? 0.05 : -0.05);
      p.rotation.z = (i % 2 ? 1 : -1) * 0.05;
      g.add(p);
    }
    g.add(box(1.0, 0.08, 0.3, m(PALETTE.peligro), 0, 0.92, 0));
  } else if (kind === 'pinchos') {
    g.add(box(0.9, 0.06, 0.9, m(0x2a2d33, { metal: 0.4 }), 0, 0.03, 0));
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 5), m(PALETTE.metal, { metal: 0.7, rough: 0.35 }));
        s.position.set(-0.28 + i * 0.28, 0.22, -0.28 + j * 0.28);
        s.castShadow = true;
        g.add(s);
      }
  } else if (kind === 'torreta') {
    // Torreta automática: trípode, caja de munición y cabeza giratoria con doble cañón.
    g.add(box(0.8, 0.12, 0.8, m(0x2a2d33, { metal: 0.4 }), 0, 0.06, 0));
    const post = cyl(0.1, 0.14, 0.55, m(0x4a5160, { metal: 0.5 }), 6);
    post.position.y = 0.4;
    g.add(post);
    g.add(box(0.26, 0.2, 0.3, m(0x56603a), -0.24, 0.22, 0.22));
    const head = new THREE.Group();
    head.name = 'cabeza';
    head.position.y = 0.75;
    head.add(box(0.42, 0.26, 0.36, m(0x5b6577, { metal: 0.5, rough: 0.5 }), 0, 0, 0));
    head.add(box(0.3, 0.05, 0.38, m(PALETTE.peligro), -0.02, 0.15, 0));
    for (const z of [-0.07, 0.07]) {
      const barrel = cyl(0.035, 0.035, 0.5, m(0x22252b, { metal: 0.7 }), 6);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.42, 0.02, z);
      head.add(barrel);
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), m(PALETTE.senal, { emissive: PALETTE.senal }));
    eye.position.set(0.21, 0.07, 0.12);
    head.add(eye);
    g.add(head);
  } else {
    // Ralentizador: placa con bobinas que zumban en azul.
    g.add(box(0.92, 0.05, 0.92, m(0x1f2838), 0, 0.025, 0));
    for (let i = 0; i < 2; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.18 + i * 0.16, 0.025, 4, 16), m(PALETTE.lento, { emissive: PALETTE.lento }));
      t.rotation.x = -Math.PI / 2;
      t.position.y = 0.07;
      g.add(t);
    }
    const core = cyl(0.07, 0.09, 0.14, m(0xcfd8e6, { metal: 0.6 }), 6);
    core.position.y = 0.1;
    g.add(core);
  }
  return g;
}

// ---------- Estación de radio ----------
export function makeRadio() {
  const g = new THREE.Group();
  const caseta = box(1.8, 1.1, 1.8, mat(0x4b5566), 0, 0.55, 0);
  const roof = box(2.0, 0.12, 2.0, mat(0x2b313b), 0, 1.16, 0);
  const door = box(0.05, 0.7, 0.5, mat(0x1a1e25), 0.91, 0.35, 0.2);
  const panel = box(0.05, 0.3, 0.6, mat(PALETTE.senal, { emissive: PALETTE.senal }), 0.91, 0.75, -0.45);
  g.add(caseta, roof, door, panel);
  // Torre de celosía.
  const tower = new THREE.Group();
  const leg = mat(0xb8c0cc, { metal: 0.6, rough: 0.4 });
  const H = 4.2;
  for (const [x, z] of [
    [-0.25, -0.25],
    [0.25, -0.25],
    [-0.25, 0.25],
    [0.25, 0.25],
  ]) {
    const l = cyl(0.03, 0.04, H, leg, 4);
    l.position.set(x * 0.6, H / 2, z * 0.6);
    l.rotation.set(z * 0.08, 0, -x * 0.08);
    tower.add(l);
  }
  for (let i = 1; i < 6; i++) {
    const r = box(0.42 - i * 0.04, 0.03, 0.42 - i * 0.04, leg, 0, i * 0.7, 0);
    r.castShadow = false;
    tower.add(r);
  }
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 10, 1, true), mat(0xdfe5ec, { metal: 0.3 }));
  dish.position.set(0.25, 2.6, 0);
  dish.rotation.z = Math.PI / 2;
  tower.add(dish);
  tower.position.set(-0.45, 1.2, -0.45);
  g.add(tower);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3030 }));
  beacon.position.set(-0.45, 1.2 + H + 0.08, -0.45);
  g.add(beacon);
  return { group: g, beacon, panel };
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
