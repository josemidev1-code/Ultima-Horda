// Renderizado con Three.js. Solo LEE el estado de partida: no decide nada de las reglas.
import * as THREE from 'three';
import type { GameConfig, PieceKind } from '../config';
import { Cell, type YardMap } from '../sim/grid';
import type { BuildBlock, GameEvent, GameState } from '../sim/types';
import { makePiece, makePlayer, makeRadio, makeZombie, mat, PALETTE } from './models';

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
  private zombies = new Map<number, { group: THREE.Group; inner: THREE.Group; bar: THREE.Mesh; slow: THREE.Mesh; maxHp: number }>();
  private pieces = new Map<number, { obj: THREE.Group; kind: PieceKind; bar?: THREE.Mesh }>();
  private fx: Fx[] = [];
  private radio: ReturnType<typeof makeRadio>;
  private gridLines: THREE.LineSegments;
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

    this.scene.background = new THREE.Color(PALETTE.cielo);
    this.scene.fog = new THREE.Fog(PALETTE.niebla, 28, 60);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

    this.buildLights();
    this.buildYard();
    this.radio = makeRadio();
    const r = cfg.mapa.radio;
    this.radio.group.position.set(r.x + r.ancho / 2, 0, r.y + r.alto / 2);
    this.scene.add(this.radio.group);

    this.gridLines = this.buildGridLines();
    this.scene.add(this.gridLines);

    this.ghostTile = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), this.ghostMatOk);
    this.ghostTile.rotation.x = -Math.PI / 2;
    this.ghostTile.position.y = 0.03;
    this.ghost.add(this.ghostTile);
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.scene.add(this.routeDots);

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // ---------- Escenario ----------

  private buildLights() {
    this.scene.add(new THREE.HemisphereLight(0x8fa6d8, 0x2a1e1a, 1.1));
    const moon = new THREE.DirectionalLight(0xbcd0ff, 1.5);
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
    this.scene.add(moon, moon.target);
    // Farolas de sodio: el tono naranja cálido del patio.
    const lamps = [
      [3, 3],
      [this.map.w - 3, 3],
      [3, this.map.h - 3],
      [this.map.w - 3, this.map.h - 3],
    ];
    for (const [x, z] of lamps) {
      const l = new THREE.PointLight(PALETTE.sodio, 14, 12, 1.6);
      l.position.set(x, 3.2, z);
      this.scene.add(l);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), mat(0x2a2e36));
      pole.position.set(x, 1.6, z);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.25), new THREE.MeshBasicMaterial({ color: 0xffc27a }));
      bulb.position.set(x, 3.2, z);
      this.scene.add(pole, bulb);
    }
    const radioLight = new THREE.PointLight(PALETTE.senal, 10, 7, 1.5);
    radioLight.position.set(this.map.radioCenter.x, 2, this.map.radioCenter.y);
    this.scene.add(radioLight);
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
    this.scene.add(ground);
    // Tierra exterior.
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mat(0x161a20));
    outside.rotation.x = -Math.PI / 2;
    outside.position.set(W / 2, -0.02, H / 2);
    outside.receiveShadow = true;
    this.scene.add(outside);

    const wallMat = mat(PALETTE.muro);
    const capMat = mat(PALETTE.muroTapa);
    const crate = [mat(0x8a4b2a), mat(0x2f5f63), mat(0x6b6f3a), mat(0x7a2f2f)];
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
          this.scene.add(m, cap);
        }
      }
    }
    for (const o of this.cfg.mapa.obstaculos) {
      // Contenedores oxidados.
      const m = new THREE.Mesh(new THREE.BoxGeometry(o.ancho - 0.06, 1.3, o.alto - 0.06), crate[ci++ % crate.length]);
      m.position.set(o.x + o.ancho / 2, 0.65, o.y + o.alto / 2);
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
      const band = new THREE.Mesh(new THREE.BoxGeometry(o.ancho - 0.02, 0.1, o.alto - 0.02), mat(PALETTE.peligro));
      band.position.set(o.x + o.ancho / 2, 1.1, o.y + o.alto / 2);
      this.scene.add(band);
    }
    // Luces de aviso en las puertas.
    for (const gx of [0, W - 1]) {
      for (const gy of [this.cfg.mapa.puertas[0] - 1, this.cfg.mapa.puertas[this.cfg.mapa.puertas.length - 1] + 1]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4a2a }));
        lamp.position.set(gx + 0.5, 1.5, gy + 0.5);
        this.scene.add(lamp);
      }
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
    // Encuadre fijo que muestra todo el patio, más lejos en pantallas estrechas.
    const fit = Math.max(1, 1.45 / this.camera.aspect);
    const cx = this.map.w / 2;
    const cz = this.map.h / 2;
    this.camBase.set(cx, 25 * fit, cz + 17 * fit);
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(cx, 0, cz + 0.8);
    this.camera.updateProjectionMatrix();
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
    }
    for (const [id, obj] of this.players) if (!seenP.has(id)) (this.scene.remove(obj), this.players.delete(id));

    // Zombis
    const seenZ = new Set<number>();
    for (const z of state.zombies) {
      seenZ.add(z.id);
      let e = this.zombies.get(z.id);
      if (!e) {
        const { group, inner } = makeZombie(z.kind);
        inner.scale.setScalar(1.3);
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.07), new THREE.MeshBasicMaterial({ color: 0xff4040, depthTest: false }));
        bar.renderOrder = 10;
        bar.position.y = z.kind === 'bruto' ? 2.3 : 1.8;
        group.add(bar);
        const slow = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 16), new THREE.MeshBasicMaterial({ color: PALETTE.lento, transparent: true, opacity: 0.8 }));
        slow.rotation.x = -Math.PI / 2;
        slow.position.y = 0.06;
        group.add(slow);
        group.position.set(z.x, 0, z.y);
        e = { group, inner, bar, slow, maxHp: this.cfg.zombis[z.kind].vida };
        this.zombies.set(z.id, e);
        this.scene.add(group);
      }
      e.group.position.x += (z.x - e.group.position.x) * k;
      e.group.position.z += (z.y - e.group.position.z) * k;
      e.group.rotation.y = -z.heading;
      const t = this.time * (z.kind === 'corredor' ? 14 : z.kind === 'bruto' ? 4 : 7) + z.id;
      if (z.mode === 'andar') {
        e.inner.position.y = Math.abs(Math.sin(t)) * 0.06;
        e.inner.rotation.x = Math.sin(t) * 0.08;
        e.inner.position.x = 0;
      } else {
        e.inner.position.x = Math.max(0, Math.sin(this.time * 9 + z.id)) * 0.18; // embestida
        e.inner.rotation.x = 0;
      }
      e.inner.scale.setScalar(z.slowed ? 1.2 : 1.3);
      e.slow.visible = z.slowed;
      const frac = Math.max(0, z.hp / e.maxHp);
      e.bar.visible = frac < 0.999;
      e.bar.scale.x = frac;
      e.bar.quaternion.copy(this.camera.quaternion);
      e.bar.quaternion.premultiply(e.group.quaternion.clone().invert());
    }
    for (const [id, e] of this.zombies) if (!seenZ.has(id)) (this.scene.remove(e.group), this.zombies.delete(id));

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
        if (pc.kind === 'barricada') {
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
      if (pc.kind === 'barricada') {
        // Orienta la barricada según sus vecinas para que formen un muro continuo.
        const x = cell % this.map.w;
        const isB = (c: number) => state.pieces[c]?.kind === 'barricada';
        const vert = isB(cell - this.map.w) || isB(cell + this.map.w);
        const horiz = (x > 0 && isB(cell - 1)) || (x < this.map.w - 1 && isB(cell + 1));
        e.obj.rotation.y = vert && !horiz ? Math.PI / 2 : 0;
      }
      if (e.bar) {
        const frac = pc.hp / this.cfg.piezas[pc.kind].vida;
        e.bar.visible = frac < 0.999;
        e.bar.scale.x = Math.max(0.01, frac);
        e.bar.quaternion.copy(this.camera.quaternion).premultiply(e.obj.quaternion.clone().invert());
        // la barricada se va inclinando según se daña
        e.obj.children[0].rotation.z = (1 - frac) * 0.25;
      }
    }
    for (const [cell, e] of this.pieces) if (!seenC.has(cell)) (this.scene.remove(e.obj), this.pieces.delete(cell));

    // Radio: baliza parpadeante y ondas de señal cuyo color depende de la vida.
    const hpFrac = state.radioHp / this.cfg.radio.vida;
    (this.radio.beacon.material as THREE.MeshBasicMaterial).color.setHSL(0, 1, Math.sin(this.time * 4) > 0 ? 0.55 : 0.2);
    this.ringTimer -= dt;
    if (this.ringTimer <= 0 && state.phase !== 'derrota') {
      this.ringTimer = 1.6;
      this.spawnSignalRing(hpFrac);
    }

    this.updateFx(dt);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2);
    }
    this.camera.position.set(
      this.camBase.x + (Math.random() - 0.5) * this.shake * 0.3,
      this.camBase.y + (Math.random() - 0.5) * this.shake * 0.3,
      this.camBase.z,
    );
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
        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(ev.x1, 0.68, ev.y1),
          new THREE.Vector3(ev.x2, 0.68, ev.y2),
        ]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: ev.hit ? 0xfff0b0 : PALETTE.jugador[ev.slot % 2], transparent: true }));
        this.scene.add(line);
        this.fx.push({ obj: line, life: 0.07, max: 0.07, update: (kk) => ((line.material as THREE.LineBasicMaterial).opacity = kk) });
        if (ev.hit) this.burst(ev.x2, 0.7, ev.y2, 0x9be05a, 3, 0.25);
      } else if (ev.t === 'muerte') {
        const color = ev.kind === 'comun' ? PALETTE.comun : ev.kind === 'corredor' ? PALETTE.corredor : PALETTE.bruto;
        this.burst(ev.x, 0.6, ev.y, color, ev.kind === 'bruto' ? 18 : 9, 0.6);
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
    for (const f of this.fx) this.scene.remove(f.obj);
    this.fx = [];
  }
}

// Textura del suelo: hormigón, manchas, zona de entrada con franjas de peligro.
function concreteCanvas(W: number, H: number, map: YardMap, cfg: GameConfig) {
  const S = 32;
  const c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3a3f47';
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
  for (const x0 of [0, W - ze]) {
    g.save();
    g.beginPath();
    g.rect(x0 * S, S, ze * S, (H - 2) * S);
    g.clip();
    g.fillStyle = 'rgba(30,26,10,0.6)';
    g.fillRect(x0 * S, 0, ze * S, c.height);
    g.strokeStyle = 'rgba(242,194,48,0.35)';
    g.lineWidth = 8;
    for (let k = -c.height; k < c.height; k += 28) (g.beginPath(), g.moveTo(x0 * S, k), g.lineTo(x0 * S + ze * S, k + ze * S), g.stroke());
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
