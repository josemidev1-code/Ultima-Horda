// Renderizado con Three.js. Solo LEE el estado de partida: no decide nada de las reglas.
import * as THREE from 'three';
import type { GameConfig, PieceKind, ZombieKind } from '../config';
import { Cell, YardMap } from '../sim/grid';
import type { BuildBlock, GameEvent, GameState } from '../sim/types';
import type { WeaponKind } from '../config';
import { FirstPersonFeel } from './firstPersonFeel';
import { makePiece, makePlayer, makeRadio, makeRocket, makeWeapon, makeZombie, mat, PALETTE, type ZombieRig } from './models';

interface Fx {
  obj: THREE.Object3D;
  life: number;
  max: number;
  update?: (k: number, dt: number) => void;
}

export class Renderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  private players = new Map<string, THREE.Group>();
  private zombies = new Map<
    number,
    { rig: ZombieRig; bar: THREE.Mesh; slow: THREE.Mesh; maxHp: number; lastHp: number; flash: number; kind: ZombieKind; phase: number; rise: number }
  >();
  /** Zombis que han muerto este fotograma (para animar su caída en vez de borrarlos sin más). */
  private dying = new Set<number>();
  private pieces = new Map<number, { obj: THREE.Group; kind: PieceKind; bar?: THREE.Mesh }>();
  private fx: Fx[] = [];
  private radio: ReturnType<typeof makeRadio>;
  private gridLines: THREE.LineSegments;
  /** Todo lo que depende del mapa (suelo, muros, luces, decorado). */
  private world = new THREE.Group();
  private ghost = new THREE.Group();
  private ghostKind: PieceKind | null = null;
  private ghostMatOk = new THREE.MeshBasicMaterial({ color: 0x48ff7a, transparent: true, opacity: 0.5, depthWrite: false });
  private ghostMatBad = new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.5, depthWrite: false });
  private ghostTile: THREE.Mesh;
  private routeDots = new THREE.Group();
  private routeKey = '';
  private ringTimer = 0;
  private shake = 0;
  private camBase = new THREE.Vector3();
  private lookShift = 0.8;
  // Primera persona
  viewMode: 'fps' | 'top' = 'fps';
  localId: string | null = null;
  private fp = { x: 0, z: 0, yaw: 0, pitch: 0, moving: false, reducedMotion: false, shake: 0 };
  private viewmodel = new THREE.Group();
  private viewWeapon: WeaponKind | null = null;
  private feel = new FirstPersonFeel();
  private systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private muzzle: THREE.PointLight;
  private rockets = new Map<number, THREE.Group>();
  private time = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private map: YardMap,
    private cfg: GameConfig,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene.background = new THREE.Color();
    this.scene.fog = new THREE.Fog(0, 28, 60);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.03, 200);

    this.radio = makeRadio();
    this.gridLines = new THREE.LineSegments();
    this.scene.add(this.world);
    this.buildWorld();

    this.ghostTile = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), this.ghostMatOk);
    this.ghostTile.rotation.x = -Math.PI / 2;
    this.ghostTile.position.y = 0.03;
    this.ghost.add(this.ghostTile);
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.scene.add(this.routeDots);

    // Arma en la mano: cuelga de la cámara.
    this.scene.add(this.camera);
    this.camera.add(this.viewmodel);
    this.muzzle = new THREE.PointLight(0xffc070, 0, 6, 2);
    this.muzzle.position.set(0.25, -0.15, -1.1);
    this.camera.add(this.muzzle);

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // ---------- Escenario ----------

  /** Cambia de mapa: rehace el escenario y olvida todo lo dibujado del anterior. */
  setMap(cfg: GameConfig) {
    if (cfg.mapa.id === this.cfg.mapa.id) return;
    this.cfg = cfg;
    this.map = new YardMap(cfg);
    this.scene.remove(this.world);
    this.world.remove(this.radio.group);
    this.world.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
    this.world = new THREE.Group();
    this.scene.add(this.world);
    for (const e of this.pieces.values()) this.scene.remove(e.obj);
    this.pieces.clear();
    for (const o of this.players.values()) this.scene.remove(o);
    this.players.clear();
    this.clearTransient();
    this.routeKey = '';
    this.buildWorld();
    this.resize();
  }

  private buildWorld() {
    const t = this.cfg.mapa.tema;
    (this.scene.background as THREE.Color).setHex(t.cielo);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.setHex(t.niebla);
    fog.near = t.nieblaCerca;
    fog.far = t.nieblaCerca + 32;
    this.fires = [];
    this.ash = null;
    this.buildLights();
    this.buildYard();
    this.buildDecor();
    const r = this.cfg.mapa.radio;
    this.radio.group.position.set(r.x + r.ancho / 2, 0, r.y + r.alto / 2);
    this.world.add(this.radio.group);
    this.gridLines = this.buildGridLines();
    this.world.add(this.gridLines);
  }

  private buildLights() {
    this.world.add(new THREE.HemisphereLight(0x8fa6d8, 0x2a1e1a, 1.1));
    const moon = new THREE.DirectionalLight(this.cfg.mapa.tema.luna, 1.5);
    moon.position.set(8, 22, 4);
    moon.target.position.set(this.map.w / 2, 0, this.map.h / 2);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    const s = moon.shadow.camera;
    s.left = -20;
    s.right = 20;
    s.top = 20;
    s.bottom = -20;
    s.far = 60;
    this.world.add(moon, moon.target);
    // Farolas de sodio: el tono naranja cálido del patio.
    const lamps = [
      [3, 3],
      [this.map.w - 3, 3],
      [3, this.map.h - 3],
      [this.map.w - 3, this.map.h - 3],
    ];
    for (const [x, z] of lamps) {
      const l = new THREE.PointLight(this.cfg.mapa.tema.farola, 14, 12, 1.6);
      l.position.set(x, 3.2, z);
      this.world.add(l);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), mat(0x2a2e36));
      pole.position.set(x, 1.6, z);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.25), new THREE.MeshBasicMaterial({ color: 0xffc27a }));
      bulb.position.set(x, 3.2, z);
      this.world.add(pole, bulb);
    }
    const radioLight = new THREE.PointLight(PALETTE.senal, 10, 7, 1.5);
    radioLight.position.set(this.map.radioCenter.x, 2, this.map.radioCenter.y);
    this.world.add(radioLight);
  }

  private buildYard() {
    const W = this.map.w;
    const H = this.map.h;
    // Suelo de hormigón con textura procedural (grietas y manchas).
    const tex = new THREE.CanvasTexture(concreteCanvas(W, H, this.map, this.cfg));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(W / 2, 0, H / 2);
    ground.receiveShadow = true;
    this.world.add(ground);
    // Tierra exterior.
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mat(0x161a20));
    outside.rotation.x = -Math.PI / 2;
    outside.position.set(W / 2, -0.02, H / 2);
    outside.receiveShadow = true;
    this.world.add(outside);

    const wallMat = mat(this.cfg.mapa.tema.muro);
    const capMat = mat(this.cfg.mapa.tema.muroTapa);
    const crate = this.cfg.mapa.tema.contenedores.map((c) => mat(c));
    let ci = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = this.map.cells[this.map.idx(x, y)];
        if (c === Cell.Muro) {
          const hgt = 1.1 + ((x * 7 + y * 13) % 5) * 0.06;
          const m = new THREE.Mesh(new THREE.BoxGeometry(1, hgt, 1), wallMat);
          m.position.set(x + 0.5, hgt / 2, y + 0.5);
          m.castShadow = m.receiveShadow = true;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 1.04), capMat);
          cap.position.set(x + 0.5, hgt + 0.04, y + 0.5);
          this.world.add(m, cap);
        }
      }
    }
    for (const o of this.cfg.mapa.obstaculos) {
      // Contenedores oxidados.
      const m = new THREE.Mesh(new THREE.BoxGeometry(o.ancho - 0.06, 1.3, o.alto - 0.06), crate[ci++ % crate.length]);
      m.position.set(o.x + o.ancho / 2, 0.65, o.y + o.alto / 2);
      m.castShadow = m.receiveShadow = true;
      this.world.add(m);
      const band = new THREE.Mesh(new THREE.BoxGeometry(o.ancho - 0.02, 0.1, o.alto - 0.02), mat(PALETTE.peligro));
      band.position.set(o.x + o.ancho / 2, 1.1, o.y + o.alto / 2);
      this.world.add(band);
    }
    // Luces de aviso a los lados de cada puerta.
    for (const e of this.cfg.mapa.entradas) {
      for (const i of [e.desde - 1, e.hasta + 1]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4a2a }));
        const gx = e.lado === 'oeste' ? 0 : e.lado === 'este' ? W - 1 : i;
        const gy = e.lado === 'norte' ? 0 : e.lado === 'sur' ? H - 1 : i;
        lamp.position.set(gx + 0.5, 1.5, gy + 0.5);
        this.world.add(lamp);
      }
    }
  }

  /** Detalles fuera del patio: coches calcinados, bidones ardiendo, árboles secos y ceniza en el aire. */
  private buildDecor() {
    const W = this.map.w;
    const H = this.map.h;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const add = (o: THREE.Object3D) => (this.world.add(o), o);
    const around = (min: number, max: number) => {
      // Punto aleatorio en el anillo exterior (fuera de los muros y lejos de las puertas).
      for (;;) {
        const x = -max + rnd() * (W + max * 2);
        const z = -max + rnd() * (H + max * 2);
        const dx = Math.max(-x, 0, x - W);
        const dz = Math.max(-z, 0, z - H);
        const d = Math.hypot(dx, dz);
        const nearGate = this.map.gates.some((g) => Math.hypot(g.x + 0.5 - x, g.y + 0.5 - z) < 6);
        if (d >= min && d <= max && !nearGate) return { x, z };
      }
    };
    // Coches calcinados.
    for (let i = 0; i < 5; i++) {
      const p = around(2.5, 9);
      const car = new THREE.Group();
      const body = mat([0x3a2a22, 0x2a3036, 0x4a3a2a][i % 3], { rough: 0.95 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 1.1), body);
      b1.position.y = 0.45;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 1.0), body);
      b2.position.set(-0.15, 0.95, 0);
      b1.castShadow = b2.castShadow = true;
      car.add(b1, b2);
      for (const [wx, wz] of [[0.7, 0.55], [-0.7, 0.55], [0.7, -0.55], [-0.7, -0.55]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 8), mat(0x111214));
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.2, wz);
        car.add(w);
      }
      car.position.set(p.x, 0, p.z);
      car.rotation.y = rnd() * Math.PI;
      car.rotation.z = (rnd() - 0.5) * 0.12;
      add(car);
    }
    // Árboles secos.
    for (let i = 0; i < 14; i++) {
      const p = around(4, 16);
      const tree = new THREE.Group();
      const bark = mat(0x2a221c);
      const h = 2.5 + rnd() * 2.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, h, 5), bark);
      trunk.position.y = h / 2;
      tree.add(trunk);
      for (let j = 0; j < 4; j++) {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.2 + rnd(), 4), bark);
        br.position.y = h * (0.55 + j * 0.1);
        br.rotation.z = (j % 2 ? 1 : -1) * (0.6 + rnd() * 0.5);
        br.rotation.y = rnd() * Math.PI * 2;
        br.position.x = Math.sin(br.rotation.z) * -0.4;
        tree.add(br);
      }
      tree.position.set(p.x, 0, p.z);
      tree.rotation.y = rnd() * 6;
      add(tree);
    }
    // Bidones con fuego: luz cálida que parpadea.
    for (let i = 0; i < 4; i++) {
      const p = around(1.2, 4);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 10), mat(0x5a3a28, { metal: 0.3 }));
      barrel.position.set(p.x, 0.4, p.z);
      barrel.castShadow = true;
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9 }));
      fire.position.set(p.x, 1.0, p.z);
      const light = new THREE.PointLight(0xff7a2a, 8, 7, 1.6);
      light.position.set(p.x, 1.4, p.z);
      add(barrel);
      add(fire);
      add(light);
      this.fires.push({ fire, light, seed: rnd() * 10 });
    }
    // Ceniza flotando.
    const N = this.cfg.mapa.tema.nieve ? 900 : 260;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = -6 + rnd() * (W + 12);
      pos[i * 3 + 1] = rnd() * 6;
      pos[i * 3 + 2] = -6 + rnd() * (H + 12);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = this.cfg.mapa.tema.nieve;
    this.ash = new THREE.Points(geo, new THREE.PointsMaterial({ color: this.cfg.mapa.tema.particulas, size: snow ? 0.07 : 0.04, transparent: true, opacity: snow ? 0.8 : 0.4, depthWrite: false }));
    add(this.ash);
  }

  private fires: { fire: THREE.Mesh; light: THREE.PointLight; seed: number }[] = [];
  private ash: THREE.Points | null = null;

  private updateDecor(dt: number) {
    for (const f of this.fires) {
      const n = Math.sin(this.time * 13 + f.seed) * 0.5 + Math.sin(this.time * 7.3 + f.seed * 2) * 0.5;
      f.light.intensity = 7 + n * 2.5;
      f.fire.scale.set(1 + n * 0.1, 1 + n * 0.25, 1 + n * 0.1);
      f.fire.rotation.y += dt * 2;
    }
    if (this.ash) {
      const p = this.ash.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * (this.cfg.mapa.tema.nieve ? 0.9 : 0.25);
        if (y < 0) y = 6;
        p.setY(i, y);
        let x = p.getX(i) + Math.sin(this.time * 0.6 + i) * dt * 0.15 + dt * 0.12;
        if (x > this.map.w + 6) x = -6;
        p.setX(i, x);
      }
      p.needsUpdate = true;
    }
  }

  private buildGridLines() {
    const pts: number[] = [];
    const add = (x1: number, z1: number, x2: number, z2: number) => pts.push(x1, 0.02, z1, x2, 0.02, z2);
    for (let y = 0; y < this.map.h; y++) {
      for (let x = 0; x < this.map.w; x++) {
        if (!this.map.buildable[this.map.idx(x, y)]) continue;
        add(x, y, x + 1, y);
        add(x, y, x, y + 1);
        if (!this.map.buildable[this.map.idx(x + 1, y)]) add(x + 1, y, x + 1, y + 1);
        if (!this.map.inside(x, y + 1) || !this.map.buildable[this.map.idx(x, y + 1)]) add(x, y + 1, x + 1, y + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: PALETTE.senal, transparent: true, opacity: 0.08 }));
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // Encuadre fijo que muestra todo el patio, más lejos en pantallas estrechas.
    const sc = Math.max(1, this.map.w / 30, this.map.h / 22);
    const fit = Math.max(1, 1.45 / this.camera.aspect) * sc * (sc > 1 ? 1.06 : 1);
    const cx = this.map.w / 2;
    const cz = this.map.h / 2;
    this.camBase.set(cx, 25 * fit, cz + 17 * fit);
    this.lookShift = 0.8 + (sc - 1) * 5;
    this.placeCamera();
  }

  /** Vista en primera persona desde los ojos del jugador local. */
  setFirstPerson(x: number, z: number, yaw: number, pitch: number, moving: boolean, reducedMotion = this.systemMotion.matches) {
    Object.assign(this.fp, { x, z, yaw, pitch, moving, reducedMotion });
  }

  private setFov(value: number) {
    if (Math.abs(this.camera.fov - value) < 0.001) return;
    this.camera.fov = value;
    this.camera.updateProjectionMatrix();
  }

  private placeCamera() {
    if (this.viewMode === 'fps') {
      const pose = this.feel.pose;
      this.setFov(pose.fov);
      const eye = pose.eyeY;
      this.camera.position.set(this.fp.x, eye, this.fp.z);
      const cp = Math.cos(this.fp.pitch);
      this.camera.lookAt(
        this.fp.x + Math.cos(this.fp.yaw) * cp,
        eye + Math.sin(this.fp.pitch),
        this.fp.z + Math.sin(this.fp.yaw) * cp,
      );
    } else {
      this.setFov(40);
      this.camera.position.copy(this.camBase);
      this.camera.lookAt(this.map.w / 2, 0, this.map.h / 2 + this.lookShift);
    }
    this.viewmodel.visible = this.viewMode === 'fps' && !!this.viewWeapon;
  }

  private setViewWeapon(kind: WeaponKind) {
    if (this.viewWeapon === kind) return;
    this.viewWeapon = kind;
    this.viewmodel.clear();
    const w = makeWeapon(kind);
    w.traverse((o) => {
      // Que el arma no se meta dentro de las paredes cercanas.
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) {
        (o as THREE.Mesh).castShadow = false;
      }
    });
    w.scale.setScalar(kind === 'bazuca' ? 0.48 : 0.62);
    if (kind === 'bazuca') w.position.set(0.06, -0.02, 0.05);
    this.viewmodel.add(w);
  }

  project(x: number, z: number) {
    return new THREE.Vector3(x, 0, z).project(this.camera);
  }

  /** Casilla y punto del suelo bajo el ratón (coordenadas de pantalla normalizadas). */
  pick(ndcX: number, ndcY: number) {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const p = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, p)) return null;
    return { x: p.x, y: p.z, cx: Math.floor(p.x), cy: Math.floor(p.z) };
  }

  // ---------- Vista previa de construcción ----------

  setGhost(kind: PieceKind | null, cx: number, cy: number, block: BuildBlock | null) {
    if (!kind || !this.map.inside(cx, cy)) {
      this.ghost.visible = false;
      (this.gridLines.material as THREE.LineBasicMaterial).opacity = 0.08;
      return;
    }
    (this.gridLines.material as THREE.LineBasicMaterial).opacity = 0.32;
    const m = block ? this.ghostMatBad : this.ghostMatOk;
    if (this.ghostKind !== kind || (this.ghost.userData.bad ?? false) !== !!block) {
      this.ghost.clear();
      this.ghostTile.material = m;
      this.ghost.add(this.ghostTile);
      this.ghost.add(makePiece(kind, m));
      this.ghostKind = kind;
      this.ghost.userData.bad = !!block;
    }
    this.ghost.visible = true;
    this.ghost.position.set(cx + 0.5, 0, cy + 0.5);
  }

  /** Dibuja la ruta prevista de los zombis comunes desde cada puerta. */
  updateRoutes(routes: { x: number; y: number; breaks: boolean }[][], visible: boolean, key: string) {
    this.routeDots.visible = visible;
    if (key === this.routeKey) return;
    this.routeKey = key;
    this.routeDots.clear();
    const dot = new THREE.CircleGeometry(0.08, 8);
    const okM = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.55 });
    const brM = new THREE.MeshBasicMaterial({ color: 0xffd02a, transparent: true, opacity: 0.95 });
    for (const route of routes) {
      for (let i = 0; i < route.length; i++) {
        const p = route[i];
        if (p.breaks) {
          const x = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 4), brM);
          x.rotation.x = -Math.PI / 2;
          x.position.set(p.x + 0.5, 1.15, p.y + 0.5);
          this.routeDots.add(x);
          continue;
        }
        const d = new THREE.Mesh(dot, okM);
        d.rotation.x = -Math.PI / 2;
        d.position.set(p.x + 0.5, 0.04, p.y + 0.5);
        this.routeDots.add(d);
      }
    }
  }

  // ---------- Sincronización con el estado ----------

  sync(state: GameState, dt: number, smooth: number) {
    this.time += dt;
    this.updateDecor(dt);
    const k = 1 - Math.pow(1 - smooth, dt * 60);

    // Jugadores
    const seenP = new Set<string>();
    for (const p of state.players) {
      seenP.add(p.id);
      let obj = this.players.get(p.id);
      if (!obj) {
        obj = makePlayer(p.slot);
        obj.scale.setScalar(1.3);
        obj.position.set(p.x, 0, p.y);
        this.players.set(p.id, obj);
        this.scene.add(obj);
      }
      obj.position.x += (p.x - obj.position.x) * k;
      obj.position.z += (p.y - obj.position.z) * k;
      obj.rotation.y = -p.aim;
      const mine = p.id === this.localId;
      obj.visible = !(mine && this.viewMode === 'fps');
      // Arma en la mano del modelo (lo que ve el compañero).
      const holder = obj.getObjectByName('arma')!;
      if (holder.userData.kind !== p.weapon) {
        holder.clear();
        const w = makeWeapon(p.weapon);
        w.rotation.y = -Math.PI / 2;
        w.scale.setScalar(0.85);
        holder.add(w);
        holder.userData.kind = p.weapon;
      }
      if (mine) {
        this.setViewWeapon(p.weapon);
        this.feel.observeWeapon(p.weapon, p.ammo[p.weapon]);
      }
    }
    for (const [id, obj] of this.players) if (!seenP.has(id)) (this.scene.remove(obj), this.players.delete(id));

    // Zombis
    const seenZ = new Set<number>();
    for (const z of state.zombies) {
      seenZ.add(z.id);
      let e = this.zombies.get(z.id);
      if (!e) {
        const rig = makeZombie(z.kind, z.id);
        rig.inner.scale.setScalar(1.3);
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.07), new THREE.MeshBasicMaterial({ color: 0xff4040, depthTest: false }));
        bar.renderOrder = 10;
        bar.position.y = z.kind === 'bruto' ? 2.4 : 1.9;
        rig.group.add(bar);
        const slow = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 16), new THREE.MeshBasicMaterial({ color: PALETTE.lento, transparent: true, opacity: 0.8 }));
        slow.rotation.x = -Math.PI / 2;
        slow.position.y = 0.06;
        rig.group.add(slow);
        rig.group.position.set(z.x, 0, z.y);
        rig.group.rotation.y = -z.heading;
        // Aparece saliendo del suelo.
        rig.inner.position.y = -1.2;
        e = { rig, bar, slow, maxHp: z.maxHp, lastHp: z.hp, flash: 0, kind: z.kind, phase: Math.random() * 6, rise: 1 };
        this.zombies.set(z.id, e);
        this.scene.add(rig.group);
      }
      const { rig } = e;
      e.rig.group.position.x += (z.x - rig.group.position.x) * k;
      e.rig.group.position.z += (z.y - rig.group.position.z) * k;
      // Gira con suavidad hacia donde va.
      let dh = -z.heading - rig.group.rotation.y;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      rig.group.rotation.y += dh * Math.min(1, dt * 10);

      // Ciclo de paso: la velocidad de la animación sigue a la del zombi.
      const speed = this.cfg.zombis[z.kind].velocidad * (z.slowed ? 0.4 : 1);
      const stride = z.kind === 'corredor' ? 5.2 : z.kind === 'bruto' ? 2.6 : z.kind === 'hinchado' ? 3.6 : 3.4;
      const walking = z.mode === 'andar';
      if (walking) e.phase += dt * speed * stride;
      const t = e.phase;
      const swing = z.kind === 'corredor' ? 0.85 : z.kind === 'bruto' ? 0.4 : 0.5;
      const ease = (target: number, cur: number, r = 12) => cur + (target - cur) * Math.min(1, dt * r);
      if (walking) {
        rig.legL.rotation.z = Math.sin(t) * swing;
        rig.legR.rotation.z = -Math.sin(t) * swing;
        // Cojera: una pierna arrastra un poco (los comunes).
        if (z.kind === 'comun') rig.legR.rotation.z *= 0.6;
        rig.armL.rotation.z = ease(rig.armRest + Math.sin(t * 0.5 + 1) * 0.18, rig.armL.rotation.z);
        rig.armR.rotation.z = ease(rig.armRest + Math.sin(t * 0.5 + 2.4) * 0.18, rig.armR.rotation.z);
        rig.armL.rotation.y = Math.sin(t * 0.5) * 0.12;
        rig.armR.rotation.y = -Math.sin(t * 0.5) * 0.12;
        rig.inner.position.x = ease(0, rig.inner.position.x);
        rig.head.rotation.x = Math.sin(t * 0.5 + e.phase * 0.1) * 0.25; // cabeza ladeada
        rig.torso.rotation.x = Math.sin(t) * (z.kind === 'bruto' ? 0.1 : 0.06);
        if (e.rise <= 0) rig.inner.position.y = Math.abs(Math.sin(t)) * (z.kind === 'corredor' ? 0.09 : 0.05);
      } else {
        // Ataque: levanta los brazos y los deja caer sobre la barricada o la radio.
        const cyc = this.cfg.zombis[z.kind].cadenciaGolpe;
        const a = (this.time + z.id * 0.37) % cyc / cyc; // 0..1
        const lift = a < 0.7 ? a / 0.7 : 1 - (a - 0.7) / 0.3; // sube despacio, baja de golpe
        rig.armL.rotation.z = rig.armRest + 0.4 + lift * 1.6;
        rig.armR.rotation.z = rig.armRest + 0.4 + lift * 1.5;
        rig.armL.rotation.y = rig.armR.rotation.y = 0;
        rig.legL.rotation.z = ease(0.25, rig.legL.rotation.z);
        rig.legR.rotation.z = ease(-0.2, rig.legR.rotation.z);
        rig.inner.position.x = (1 - lift) * 0.14;
        rig.torso.rotation.x = 0;
        rig.head.rotation.x = 0;
      }
      if (e.rise > 0) {
        e.rise = Math.max(0, e.rise - dt * 1.6);
        rig.inner.position.y = -1.2 * e.rise * e.rise;
      }
      rig.inner.rotation.x = walking ? Math.sin(t * 0.5) * 0.08 : 0;

      // Destello rojo y retroceso al recibir daño.
      if (z.hp < e.lastHp - 0.01) e.flash = 0.14;
      e.lastHp = z.hp;
      if (e.flash > 0) {
        e.flash -= dt;
        const f = Math.max(0, e.flash / 0.14);
        for (const m of rig.mats) {
          m.emissive.setRGB(1, 0.25, 0.2);
          m.emissiveIntensity = f * 0.9;
        }
        rig.inner.rotation.z = f * 0.12;
      } else if (rig.mats[0].emissiveIntensity) {
        for (const m of rig.mats) m.emissiveIntensity = 0;
        rig.inner.rotation.z = 0;
      }

      const sc = z.slowed ? 1.2 : 1.3;
      rig.inner.scale.setScalar(sc);
      if (rig.belly) {
        // La barriga late; más deprisa cuando está a punto de reventar.
        const near = z.selfDestruct !== undefined;
        rig.belly.scale.setScalar(1 + Math.sin(this.time * (near ? 22 : 5) + z.id) * (near ? 0.14 : 0.05));
      }
      e.slow.visible = z.slowed;
      const frac = Math.max(0, z.hp / e.maxHp);
      e.bar.visible = frac < 0.999;
      e.bar.scale.x = frac;
      e.bar.quaternion.copy(this.camera.quaternion);
      e.bar.quaternion.premultiply(rig.group.quaternion.clone().invert());
    }
    for (const [id, e] of this.zombies) {
      if (seenZ.has(id)) continue;
      this.zombies.delete(id);
      if (!this.dying.has(id) || e.kind === 'hinchado') {
        this.scene.remove(e.rig.group);
        continue;
      }
      // Muerte: se desploma hacia atrás, se queda en el suelo un momento y se hunde.
      this.dying.delete(id);
      e.bar.visible = false;
      e.slow.visible = false;
      const g = e.rig.group;
      const inner = e.rig.inner;
      const side = Math.random() < 0.5 ? 1 : -1;
      for (const m of e.rig.mats) m.emissiveIntensity = 0;
      this.fx.push({
        obj: g,
        life: 2.2,
        max: 2.2,
        update: (kk) => {
          const t = 2.2 * (1 - kk);
          const fall = Math.min(1, t / 0.45);
          inner.rotation.z = fall * fall * 1.45; // de espaldas
          inner.rotation.x = fall * 0.25 * side;
          inner.position.y = t > 1.4 ? -(t - 1.4) * 0.7 : 0;
          e.rig.armL.rotation.z = e.rig.armRest + fall * 1.2;
          e.rig.armR.rotation.z = e.rig.armRest + fall * 0.8;
          e.rig.legL.rotation.z = -fall * 0.3;
        },
      });
    }
    this.dying.clear();

    // Piezas
    const seenC = new Set<number>();
    for (const key in state.pieces) {
      const cell = Number(key);
      const pc = state.pieces[cell];
      seenC.add(cell);
      let e = this.pieces.get(cell);
      if (!e || e.kind !== pc.kind) {
        if (e) this.scene.remove(e.obj);
        const obj = makePiece(pc.kind);
        const x = cell % this.map.w;
        const y = Math.floor(cell / this.map.w);
        obj.position.set(x + 0.5, 0, y + 0.5);
        let bar: THREE.Mesh | undefined;
        if (this.cfg.piezas[pc.kind].bloquea) {
          bar = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.07), new THREE.MeshBasicMaterial({ color: PALETTE.peligro, depthTest: false }));
          bar.renderOrder = 10;
          bar.position.y = 1.3;
          obj.add(bar);
        }
        obj.scale.setScalar(0.01);
        e = { obj, kind: pc.kind, bar };
        this.pieces.set(cell, e);
        this.scene.add(obj);
      }
      if (e.obj.scale.x < 1) e.obj.scale.setScalar(Math.min(1, e.obj.scale.x + dt * 6));
      if (pc.kind === 'torreta' && pc.aim !== undefined) {
        const head = e.obj.getObjectByName('cabeza');
        if (head) {
          const want = -pc.aim;
          let d = want - head.rotation.y;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          head.rotation.y += d * Math.min(1, dt * 12);
        }
      }
      if (pc.kind === 'barricada') {
        // Orienta la barricada según sus vecinas para que formen un muro continuo.
        const x = cell % this.map.w;
        const isB = (c: number) => state.pieces[c]?.kind === 'barricada';
        const vert = isB(cell - this.map.w) || isB(cell + this.map.w);
        const horiz = (x > 0 && isB(cell - 1)) || (x < this.map.w - 1 && isB(cell + 1));
        e.obj.rotation.y = vert && !horiz ? Math.PI / 2 : 0;
      }
      if (e.bar) {
        const frac = Math.min(1, pc.hp / Math.round(this.cfg.piezas[pc.kind].vida * (1 + 0.4 * (state.upgrades.barricadas ?? 0))));
        e.bar.visible = frac < 0.999;
        e.bar.scale.x = Math.max(0.01, frac);
        e.bar.quaternion.copy(this.camera.quaternion).premultiply(e.obj.quaternion.clone().invert());
        // la barricada se va inclinando según se daña
        if (pc.kind === 'barricada') e.obj.children[0].rotation.z = (1 - frac) * 0.25;
      }
    }
    for (const [cell, e] of this.pieces) if (!seenC.has(cell)) (this.scene.remove(e.obj), this.pieces.delete(cell));

    // Radio: baliza parpadeante y ondas de señal cuyo color depende de la vida.
    const hpFrac = state.radioHp / state.radioMax;
    (this.radio.beacon.material as THREE.MeshBasicMaterial).color.setHSL(0, 1, Math.sin(this.time * 4) > 0 ? 0.55 : 0.2);
    this.ringTimer -= dt;
    if (this.ringTimer <= 0 && state.phase !== 'derrota') {
      this.ringTimer = 1.6;
      this.spawnSignalRing(hpFrac);
    }

    // Cohetes en vuelo
    const seenR = new Set<number>();
    for (const r of state.rockets ?? []) {
      seenR.add(r.id);
      let m = this.rockets.get(r.id);
      if (!m) {
        m = makeRocket();
        m.position.set(r.x, 1.1, r.y);
        this.rockets.set(r.id, m);
        this.scene.add(m);
      }
      m.position.x += (r.x - m.position.x) * k;
      m.position.z += (r.y - m.position.z) * k;
      m.rotation.y = -Math.atan2(r.dy, r.dx);
      if (Math.random() < 0.6) this.burst(m.position.x, 1.1, m.position.z, 0x8a8f99, 1, 0.15);
    }
    for (const [id, m] of this.rockets) if (!seenR.has(id)) (this.scene.remove(m), this.rockets.delete(id));

    // La simulación ya confirmó movimiento, arma y disparos; aquí sólo se presentan.
    this.shake = Math.max(0, this.shake - dt * 2);
    this.fp.shake = this.shake;
    const pose = this.feel.update(dt, this.fp);
    this.viewmodel.position.set(pose.weaponX, pose.weaponY, pose.weaponZ);
    this.viewmodel.rotation.set(pose.tiltX, pose.tiltY, pose.tiltZ);
    this.muzzle.intensity = Math.max(0, this.muzzle.intensity - dt * 120);
    this.updateFx(dt);
    this.placeCamera();
    // Se traslada la cámara, no su orientación ni el ángulo de disparo.
    this.camera.position.x += pose.shakeX;
    this.camera.position.y += pose.shakeY;
  }

  private spawnSignalRing(hpFrac: number) {
    const color = new THREE.Color().setHSL(0.47 * hpFrac, 0.85, 0.55);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.0, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.map.radioCenter.x, 0.05, this.map.radioCenter.y);
    this.scene.add(ring);
    this.fx.push({
      obj: ring,
      life: 2.4,
      max: 2.4,
      update: (kk) => {
        ring.scale.setScalar(1 + (1 - kk) * 7);
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.5 * kk;
      },
    });
  }

  // ---------- Efectos a partir de eventos ----------

  handleEvents(events: GameEvent[]) {
    for (const ev of events) {
      if (ev.t === 'disparo') {
        const mine = this.isMine(ev.slot);
        if (mine) {
          this.feel.shot(ev.weapon);
          this.muzzle.intensity = this.fp.reducedMotion ? 8 : 30;
          if (ev.weapon === 'bazuca') this.shake = Math.min(1, this.shake + 0.25);
        }
        if (ev.weapon === 'bazuca') continue; // el cohete se dibuja aparte
        // En primera persona la bala sale del arma (abajo a la derecha), no de los ojos.
        const start = mine && this.viewMode === 'fps'
          ? new THREE.Vector3(0.2, -0.16, -0.75).applyMatrix4(this.camera.matrixWorld)
          : new THREE.Vector3(ev.x1, 1.0, ev.y1);
        const geo = new THREE.BufferGeometry().setFromPoints([start, new THREE.Vector3(ev.x2, 1.0, ev.y2)]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: ev.hit ? 0xfff0b0 : PALETTE.jugador[ev.slot % 2], transparent: true }));
        this.scene.add(line);
        this.fx.push({ obj: line, life: 0.07, max: 0.07, update: (kk) => ((line.material as THREE.LineBasicMaterial).opacity = kk) });
        if (ev.hit) this.burst(ev.x2, 1.0, ev.y2, 0x9be05a, 3, 0.25);
      } else if (ev.t === 'explosion') {
        this.explosion(ev.x, ev.y, ev.r);
      } else if (ev.t === 'revienta') {
        this.explosion(ev.x, ev.y, ev.r, 0xb6ff3a);
      } else if (ev.t === 'torreta') {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ev.x1, 0.8, ev.y1), new THREE.Vector3(ev.x2, 0.9, ev.y2)]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: PALETTE.senal, transparent: true }));
        this.scene.add(line);
        this.fx.push({ obj: line, life: 0.06, max: 0.06, update: (kk) => ((line.material as THREE.LineBasicMaterial).opacity = kk) });
        if (ev.hit) this.burst(ev.x2, 0.9, ev.y2, 0x9be05a, 2, 0.2);
      } else if (ev.t === 'muerte') {
        this.dying.add(ev.id);
        const color = PALETTE[ev.kind];
        this.burst(ev.x, 0.6, ev.y, color, ev.kind === 'bruto' ? 14 : 6, 0.5);
        // Mancha en el suelo.
        const stain = new THREE.Mesh(new THREE.CircleGeometry(ev.kind === 'bruto' ? 0.6 : 0.35, 9), new THREE.MeshBasicMaterial({ color: 0x1a2412, transparent: true, opacity: 0.7, depthWrite: false }));
        stain.rotation.x = -Math.PI / 2;
        stain.position.set(ev.x, 0.025, ev.y);
        this.scene.add(stain);
        this.fx.push({ obj: stain, life: 8, max: 8, update: (kk) => ((stain.material as THREE.MeshBasicMaterial).opacity = 0.7 * Math.min(1, kk * 3)) });
      } else if (ev.t === 'golpe') {
        if (ev.target === 'barricada') this.burst(ev.x, 0.6, ev.y, PALETTE.madera, 4, 0.4);
        else {
          this.burst(ev.x, 0.8, ev.y, 0xff5050, 4, 0.4);
          this.shake = Math.min(1, this.shake + 0.25);
        }
      } else if (ev.t === 'roto') {
        const x = ev.cell % this.map.w;
        const y = Math.floor(ev.cell / this.map.w);
        this.burst(x + 0.5, 0.5, y + 0.5, PALETTE.madera, 14, 0.9);
        this.shake = Math.min(1, this.shake + 0.3);
      } else if (ev.t === 'construido') {
        const x = ev.cell % this.map.w;
        const y = Math.floor(ev.cell / this.map.w);
        this.burst(x + 0.5, 0.2, y + 0.5, PALETTE.senal, 6, 0.35);
      }
    }
  }

  /** slot del jugador local, para saber qué disparos son míos. */
  localSlot = 0;
  private isMine(slot: number) {
    return slot === this.localSlot;
  }

  private explosion(x: number, z: number, r: number, tint?: number) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: tint ?? 0xffa030, transparent: true, depthWrite: false }));
    ball.position.set(x, 0.6, z);
    this.scene.add(ball);
    const light = new THREE.PointLight(0xff9a40, 60, r * 5, 2);
    light.position.set(x, 1.2, z);
    this.scene.add(light);
    this.fx.push({
      obj: ball,
      life: 0.45,
      max: 0.45,
      update: (kk) => {
        ball.scale.setScalar(r * (1.1 - kk * 0.8));
        (ball.material as THREE.MeshBasicMaterial).opacity = kk;
        if (tint === undefined) (ball.material as THREE.MeshBasicMaterial).color.setHSL(0.08 * kk, 1, 0.4 + kk * 0.2);
      },
    });
    this.fx.push({ obj: light, life: 0.35, max: 0.35, update: (kk) => (light.intensity = 60 * kk) });
    this.burst(x, 0.5, z, tint ?? 0xff7a20, 16, 1.2);
    this.burst(x, 0.3, z, 0x3a3d44, 12, 0.9);
    const scorch = new THREE.Mesh(new THREE.CircleGeometry(r * 0.7, 16), new THREE.MeshBasicMaterial({ color: 0x0b0c0e, transparent: true, opacity: 0.6, depthWrite: false }));
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(x, 0.026, z);
    this.scene.add(scorch);
    this.fx.push({ obj: scorch, life: 10, max: 10, update: (kk) => ((scorch.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.min(1, kk * 3)) });
    this.shake = Math.min(1, this.shake + 0.5);
  }

  private burst(x: number, y: number, z: number, color: number, n: number, power: number) {
    const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true });
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(geo, m);
      p.position.set(x, y, z);
      const v = new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4).multiplyScalar(power);
      this.scene.add(p);
      this.fx.push({
        obj: p,
        life: 0.6,
        max: 0.6,
        update: (kk, dt) => {
          v.y -= 12 * dt;
          p.position.addScaledVector(v, dt);
          if (p.position.y < 0.04) {
            p.position.y = 0.04;
            v.set(0, 0, 0);
          }
          m.opacity = Math.min(1, kk * 2);
        },
      });
    }
  }

  private updateFx(dt: number) {
    const keep: Fx[] = [];
    for (const f of this.fx) {
      f.life -= dt;
      if (f.life <= 0) {
        this.scene.remove(f.obj);
        continue;
      }
      f.update?.(f.life / f.max, dt);
      keep.push(f);
    }
    this.fx = keep;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  /** Limpia restos visuales al reiniciar. */
  clearTransient() {
    this.feel = new FirstPersonFeel();
    this.shake = 0;
    this.muzzle.intensity = 0;
    for (const f of this.fx) this.scene.remove(f.obj);
    this.fx = [];
    for (const e of this.zombies.values()) this.scene.remove(e.rig.group);
    this.zombies.clear();
  }
}

// Textura del suelo: hormigón, manchas, zona de entrada con franjas de peligro.
function concreteCanvas(W: number, H: number, map: YardMap, cfg: GameConfig) {
  const S = 32;
  const c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext('2d')!;
  g.fillStyle = cfg.mapa.tema.suelo;
  g.fillRect(0, 0, c.width, c.height);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2400; i++) {
    const v = 50 + Math.floor(rnd() * 22);
    g.fillStyle = `rgba(${v},${v + 3},${v + 8},0.35)`;
    g.fillRect(rnd() * c.width, rnd() * c.height, 2 + rnd() * 6, 2 + rnd() * 6);
  }
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(20,24,20,${0.12 + rnd() * 0.15})`;
    g.beginPath();
    g.ellipse(rnd() * c.width, rnd() * c.height, 20 + rnd() * 60, 14 + rnd() * 40, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(15,17,20,0.6)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    let x = rnd() * c.width;
    let y = rnd() * c.height;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += (rnd() - 0.5) * 50;
      y += (rnd() - 0.5) * 50;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // Losas
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 1;
  for (let x = 0; x <= W; x += 3) (g.beginPath(), g.moveTo(x * S, 0), g.lineTo(x * S, c.height), g.stroke());
  for (let y = 0; y <= H; y += 3) (g.beginPath(), g.moveTo(0, y * S), g.lineTo(c.width, y * S), g.stroke());
  // Zona de entrada (no construible): franjas amarillas y negras.
  const ze = cfg.mapa.zonaEntrada;
  for (const lado of new Set(cfg.mapa.entradas.map((e) => e.lado))) {
    const vertical = lado === 'oeste' || lado === 'este';
    const rx = lado === 'oeste' ? 0 : lado === 'este' ? W - ze : 1;
    const ry = lado === 'norte' ? 0 : lado === 'sur' ? H - ze : 1;
    const rw = vertical ? ze : W - 2;
    const rh = vertical ? H - 2 : ze;
    g.save();
    g.beginPath();
    g.rect(rx * S, ry * S, rw * S, rh * S);
    g.clip();
    g.fillStyle = 'rgba(30,26,10,0.6)';
    g.fillRect(rx * S, ry * S, rw * S, rh * S);
    g.strokeStyle = 'rgba(242,194,48,0.35)';
    g.lineWidth = 8;
    for (let k = -c.width - c.height; k < c.width + c.height; k += 28) (g.beginPath(), g.moveTo(k, 0), g.lineTo(k + c.height, c.height), g.stroke());
    g.restore();
  }
  // Círculo pintado alrededor de la radio.
  const r = cfg.mapa.radio;
  g.strokeStyle = 'rgba(79,240,208,0.35)';
  g.lineWidth = 3;
  g.setLineDash([10, 8]);
  g.beginPath();
  g.arc((r.x + r.ancho / 2) * S, (r.y + r.alto / 2) * S, 2.6 * S, 0, Math.PI * 2);
  g.stroke();
  void map;
  return c;
}
