import { crearFortin,parapeto } from './fortin';
import { Asedio } from './asedio';
import { armaFuerte } from './arsenal';
import { Estallidos } from './estallidos';
import { FUERTE } from '../config';
import { patioFuerte } from './patioFuerte';
import { AvisosGolpe } from './avisosGolpe';
import { poseRebote, REBOTE } from '../sim/rebote';
import { poseBaliza } from './models';
import { reservaDeCinta } from './reservaDeCinta';
import { maletaDeGuardia } from './maletaDeGuardia';
import { PistolaDeCampo } from './pistolaDeCampo';
import { BarrasZombis } from './barrasZombis';
import { sombrasDeHorda } from './sombrasDeHorda';
import { eyeNear } from './eyeClearance';
// Renderizado con Three.js. Solo LEE el estado de partida: no decide nada de las reglas.
import * as THREE from 'three';
import { PanelRendimiento } from './metricas';
import { EstelasDeEmisora } from './estelasDeEmisora';
import { ParticulasImpacto } from './particulasImpacto';
import { LotesDefensas } from './lotesDefensas';
import { marcasRuta, liberarMarcas } from './marcasRuta';
import type { OperatorRig } from './operators';
import { inkMaterial } from './cartoon';
import { crearGuardia } from './guardia';
import { resplandores } from './resplandores';
import { cieloGuardia } from './cieloGuardia';
import { asfalto } from './asfalto';
import { crearAmbiente } from './ambiente';
import { obstaculoVisual } from './obstaculos';
import { crearPerimetro } from './perimetro';
import { FpsBuildSight } from './fpsBuildSight';
import type { GameConfig, PieceKind, ZombieKind } from '../config';
import { YardMap } from '../sim/grid';
import type { BuildBlock, GameEvent, GameState } from '../sim/types';
import type { WeaponKind } from '../config';
import { FirstPersonFeel } from './firstPersonFeel';
import { frameYard, TACTICAL_FOV } from './tacticalCamera';
import { makePiece, makePlayer, makeRadio, makeRocket, makeWeapon, makeZombie, mat, PALETTE, type ZombieRig } from './models';

import { beginZombieFall, createZombieMotion, poseZombie, type ZombieMotion } from './zombieMotion';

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
  private buildSight!: FpsBuildSight;
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  /** El laboratorio muestra la altura en el mismo rig, sin duplicar la malla. */
  alturaEnsayo(id:number,altura:number){
    if(!import.meta.env.DEV)return;
    const z=this.zombies.get(id);
    if(z)z.rig.group.position.y=altura;
  }

  anclaLanzadorEnsayo(id:number):THREE.Group|undefined{
    if(import.meta.env.DEV)return this.zombies.get(id)?.rig.inner;
  }

  private mapaEnsayo=false;
  private players = new Map<string, OperatorRig>();
  private zombies = new Map<
    number,
    { rig: ZombieRig; slow: THREE.Mesh; maxHp: number; kind: ZombieKind; motion: ZombieMotion }
  >();
  /** Zombis que han muerto este fotograma (para animar su caída en vez de borrarlos sin más). */
  private dying = new Set<number>();
  private pieces = new Map<number, { obj: THREE.Group; kind: PieceKind; bar?: THREE.Mesh }>();
  private readonly barrasZombis = new BarrasZombis();
  private readonly avisosGolpe = new AvisosGolpe();
  private readonly lotesDefensas = new LotesDefensas();
  private readonly barraDefensa = new THREE.PlaneGeometry(0.8, 0.07);
  private readonly matBarraDefensa = new THREE.MeshBasicMaterial({ color: PALETTE.peligro, depthTest: false });
  private readonly estelas = new EstelasDeEmisora();
  private readonly particulasImpacto = new ParticulasImpacto();
  private fx: Fx[] = [];
  private radio: ReturnType<typeof makeRadio>;
  private gridLines: THREE.LineSegments;
  /** Todo lo que depende del mapa (suelo, muros, luces, decorado). */
  private world = new THREE.Group();
  private fortin?:ReturnType<typeof crearFortin>;
  asedio?:Asedio;
  construyendo=false;
  private disparoFuerte=0;
  private estallidos?:Estallidos;
  private guardia?: ReturnType<typeof crearGuardia>;
  private cielo?: THREE.Mesh;
  private ambiente?: ReturnType<typeof crearAmbiente>;
  private ghost = new THREE.Group();
  private ghostKind: PieceKind | null = null;
  private ghostMatOk = new THREE.MeshBasicMaterial({ color: 0x48ff7a, transparent: true, opacity: 0.5, depthWrite: false });
  private ghostMatBad = new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.5, depthWrite: false });
  private ghostTile: THREE.Mesh;
  private routeDots = new THREE.Group();
  private routeKey = '';
  private ringTimer = 0;
  // Un único aviso en suelo: no añade dibujadas fuera de un lanzamiento activo.
  private saltoAviso = new THREE.Mesh(new THREE.RingGeometry(.35,.47,24),
    new THREE.MeshBasicMaterial({ color:0xffbe55, transparent:true, opacity:.88, depthWrite:false }));

  private shake = 0;
  private tactical!: ReturnType<typeof frameYard>;
  // Primera persona
  viewMode: 'fps' | 'top' = 'top';
  localId: string | null = null;
  private fp = { x: 0, z: 0, yaw: 0, pitch: 0, moving: false, reducedMotion: false, shake: 0, fov: 72 };
  private viewmodel = new THREE.Group();
  private viewWeapon: WeaponKind | null = null;
  private lecturaDeCinta?: (municion:number)=>void;
  private pistolaDeCampo?: PistolaDeCampo;
  private feel = new FirstPersonFeel();
  private systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private muzzle: THREE.PointLight;
  private rockets = new Map<number, THREE.Group>();
  private time = 0;
  private readonly metricas = new PanelRendimiento();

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
    this.saltoAviso.rotation.x=-Math.PI/2;
    this.saltoAviso.visible=false;
    this.scene.add(this.ghost,this.saltoAviso);
    this.scene.add(this.estelas.mesh, this.barrasZombis.grupo, this.avisosGolpe.grupo, this.routeDots, this.lotesDefensas.grupo, this.particulasImpacto.mesh);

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
  setMap(cfg: GameConfig, modoEnsayo=false) {
    // El patio dev usa el mismo id pero distinta geometría/oclusión.
    const ensayo=import.meta.env.DEV&&modoEnsayo;
    if (cfg.fuerte===this.cfg.fuerte && cfg.mapa.id === this.cfg.mapa.id && ensayo===this.mapaEnsayo &&
        cfg.mapa.ancho===this.map.w && cfg.mapa.alto===this.map.h) {
      this.cfg=cfg;
      return;
    }
    this.mapaEnsayo=ensayo;
    if(cfg.fuerte!==this.cfg.fuerte){this.viewWeapon=null;this.viewmodel.clear();this.ghostKind=null}
    this.cfg = cfg;
    this.asedio?.liberar();this.asedio=undefined;this.fortin=undefined;
    this.estallidos?.liberar();this.estallidos=undefined;
    this.map = new YardMap(cfg);
    this.ambiente?.dispose();
    this.scene.remove(this.world);
    this.world.remove(this.radio.group);
    this.world.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.lotesDefensas.limpiar();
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
    this.buildLights();
    this.buildYard();
    this.ambiente = crearAmbiente(this.world, this.cfg.mapa);
    this.guardia=crearGuardia(this.cfg.mapa.id);
    this.cielo=this.guardia ? cieloGuardia(this.cfg.mapa.id) : undefined;
    if(this.guardia && this.cielo){
      this.guardia.root.add(resplandores(this.cfg.mapa,this.guardia.root));
      this.world.add(this.guardia.root,this.cielo);
    }
    const r = this.cfg.mapa.radio;
    this.radio.group.position.set(r.x + r.ancho / 2, 0, r.y + r.alto / 2);
    if(this.cfg.fuerte){
      this.fortin=crearFortin(this.cfg.mapa);
      this.asedio=new Asedio(this.cfg,this.map);
      this.estallidos=new Estallidos();
      this.world.add(this.fortin.root,this.asedio.root,this.estallidos.root);
      this.buildSight.add(this.fortin.root,r.x,r.y,r.ancho,r.alto);
      for(const q of this.cfg.mapa.obstaculos.slice(-4))this.buildSight.add(this.fortin.root,q.x,q.y,1,1);
      this.fortin.root.updateMatrixWorld(true);
    }else this.world.add(this.radio.group);
    this.gridLines = this.buildGridLines();
    this.world.add(this.gridLines);
  }

  private buildLights() {
    // Relleno suave: respeta la paleta local sin teñir las señales del combate.
    const cielo = new THREE.Color(0xf1e3ff).lerp(new THREE.Color(this.cfg.mapa.tema.luna), 0.30);
    this.world.add(new THREE.HemisphereLight(cielo, this.cfg.mapa.tema.muro, 1.45));
    const moon = new THREE.DirectionalLight(this.cfg.mapa.tema.luna, 1.75);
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
    const postes=new THREE.InstancedMesh(new THREE.CylinderGeometry(.06,.08,3.2,6),mat(0x2a2e36),lamps.length);
    const bombillas=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,.12,.25),
      new THREE.MeshBasicMaterial({color:this.cfg.mapa.tema.farola}),lamps.length);
    postes.name='farolas:postes';bombillas.name='farolas:bombillas';
    // Ninguno de los dos lotes proyecta ni recibe sombras, igual que las piezas originales.
    const transform=new THREE.Matrix4();
    lamps.forEach(([x,z],i)=>{
      const luz=new THREE.PointLight(this.cfg.mapa.tema.farola,14,12,1.6);
      luz.position.set(x,3.2,z);this.world.add(luz);
      postes.setMatrixAt(i,transform.makeTranslation(x,1.6,z));
      bombillas.setMatrixAt(i,transform.makeTranslation(x,3.2,z));
    });
    for(const lote of [postes,bombillas]){
      lote.computeBoundingBox();lote.computeBoundingSphere();
      // buildWorld crea estos recursos por mapa; liberar también el buffer de instancias.
      lote.geometry.addEventListener('dispose',()=>lote.dispose());
      this.world.add(lote);
    }
    bombillas.geometry.addEventListener('dispose',()=>bombillas.material.dispose());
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
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
    const sueloMat = inkMaterial({ map: tex });
    const sueloGeo = new THREE.PlaneGeometry(W, H);
    // El suelo no comparte ni el lienzo ni el material entre mapas.
    sueloGeo.addEventListener('dispose',()=>{tex.dispose();sueloMat.dispose();});
    const ground = new THREE.Mesh(sueloGeo, sueloMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(W / 2, 0, H / 2);
    ground.receiveShadow = true;
    this.world.add(ground);
    // Tierra exterior.
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mat(this.cfg.mapa.id==='muelle'?0x65819e:0x242437));
    outside.rotation.x = -Math.PI / 2;
    outside.position.set(W / 2, -0.02, H / 2);
    outside.receiveShadow = true;
    this.world.add(outside);

    this.buildSight = new FpsBuildSight(W, H);
    const perimeter = crearPerimetro(this.map, this.cfg.mapa);
    this.world.add(perimeter);
    // El perímetro es un único lote por mapa; sólo se prueba cerca de sus cuatro bordes.
    this.buildSight.add(perimeter, 0, 0, W, 1);
    this.buildSight.add(perimeter, 0, H - 1, W, 1);
    this.buildSight.add(perimeter, 0, 1, 1, H - 2);
    this.buildSight.add(perimeter, W - 1, 1, 1, H - 2);
    this.cfg.mapa.obstaculos.forEach((r, i) => {
      if(this.cfg.fuerte && i>=this.cfg.mapa.obstaculos.length-4)return;
      const o = obstaculoVisual(this.cfg.mapa, i);
      this.world.add(o);
      this.buildSight.add(o, r.x, r.y, r.ancho, r.alto);
    });
    this.world.updateMatrixWorld(true);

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
    this.pistolaDeCampo?.encuadrar(w,h);
    this.camera.aspect = w / h;
    this.tactical = frameYard(this.map.w, this.map.h, this.camera.aspect);
    this.camera.far = this.tactical.far;
    this.camera.updateProjectionMatrix();
    this.prepareView(this.viewMode);
  }

  /** Actualiza orientación y matrices antes del raycast, incluso el fotograma en que cambia C. */
  prepareView(mode: 'fps' | 'top') {
    this.viewMode = mode;
    this.placeCamera();
    this.camera.updateMatrixWorld();
  }

  /** Vista en primera persona desde los ojos del jugador local. */
  setFirstPerson(x: number, z: number, yaw: number, pitch: number, moving: boolean, reducedMotion = this.systemMotion.matches, fov = 72) {
    Object.assign(this.fp, { x, z, yaw, pitch, moving, reducedMotion, fov });
  }

  private setFov(value: number) {
    const near = this.viewMode === 'fps' ? eyeNear(this.camera.aspect, value, this.cfg.jugador.radio) : 0.03;
    if (Math.abs(this.camera.fov - value) < 0.001 && Math.abs(this.camera.near - near) < 0.00001) return;
    this.camera.near = near;
    this.camera.fov = value;
    this.camera.updateProjectionMatrix();
  }

  private placeCamera() {
    const fog = this.scene.fog as THREE.Fog;
    // La cámara táctica conserva el perímetro entero incluso mirando desde el sur.
    this.ambiente?.vistaTactica(this.viewMode==='top');
    if(this.cielo)this.cielo.visible=this.viewMode==='fps';
    if(this.guardia)this.guardia.root.visible=this.viewMode==='fps';
    const fogBase = this.cfg.mapa.tema.nieblaCerca;
    if (this.viewMode === 'fps') {
      fog.near = fogBase;
      fog.far = fogBase + 32;
      const pose = this.feel.pose;
      this.setFov(this.fp.fov + (pose.fov - 72));
      const eye = pose.eyeY;
      this.camera.position.set(this.fp.x, eye, this.fp.z);
      const cp = Math.cos(this.fp.pitch);
      this.camera.lookAt(
        this.fp.x + Math.cos(this.fp.yaw) * cp,
        eye + Math.sin(this.fp.pitch),
        this.fp.z + Math.sin(this.fp.yaw) * cp,
      );
    } else {
      this.setFov(TACTICAL_FOV);
      this.camera.position.copy(this.tactical.eye);
      this.camera.lookAt(this.tactical.target);
      // Al alejar la cámara en retrato, la niebla no puede tragarse el propio tablero.
      fog.near = this.tactical.distance - 8 + fogBase * 0.18;
      fog.far = fog.near + 40;
    }
    this.viewmodel.visible = this.viewMode === 'fps' && !!this.viewWeapon && (!this.cfg.fuerte || !this.construyendo);
    this.fortin?.animar(this.fp.reducedMotion ? 0 : this.time,this.viewMode==='top');
  }

  private setViewWeapon(kind: WeaponKind) {
    if (this.viewWeapon === kind) return;
    this.viewWeapon = kind;
    this.viewmodel.clear();
    this.pistolaDeCampo = kind === 'pistola' ? new PistolaDeCampo() : undefined;
    this.pistolaDeCampo?.encuadrar(this.canvas.clientWidth,this.canvas.clientHeight);
    const w = this.cfg.fuerte && kind!=='pistola'?armaFuerte(kind,true):
      this.pistolaDeCampo ?? (kind === 'escopeta' ? maletaDeGuardia() : makeWeapon(kind));
    w.traverse((o) => {
      // Que el arma no se meta dentro de las paredes cercanas.
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) {
        (o as THREE.Mesh).castShadow = false;
      }
    });
    w.scale.setScalar(kind === 'bazuca' ? 0.48 : 0.62);
    this.lecturaDeCinta=!this.cfg.fuerte&&kind==='bazuca' ? reservaDeCinta(w) : undefined;
    // Margen de lectura FPS: la ficha de equipo no pisa el extremo de la ventanilla.
    if (!this.cfg.fuerte&&kind === 'bazuca') w.position.set(-0.055, -0.02, 0.05);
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

  /** Oclusión del puntero, no una regla de colocación del anfitrión. */
  buildOccluded(x: number, z: number) {
    return this.viewMode === 'fps' && this.buildSight.blocked(this.camera.position, x, z);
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
      this.ghost.add(this.cfg.fuerte&&kind==='barricada'?parapeto(this.cfg.mapa.id,m):makePiece(kind, m));
      this.ghostKind = kind;
      this.ghost.userData.bad = !!block;
    }
    this.ghost.visible = true;
    this.ghost.position.set(cx + 0.5, 0, cy + 0.5);
    this.ghost.rotation.y=this.cfg.fuerte&&kind==='barricada'&&Math.abs(cx+.5-this.map.radioCenter.x)===4.5?Math.PI/2:0;
  }

  /** Dibuja la ruta prevista de los zombis comunes desde cada puerta. */
  updateRoutes(routes: { x: number; y: number; breaks: boolean }[][], visible: boolean, key: string) {
    this.routeDots.visible = visible;
    if (key === this.routeKey) return;
    this.routeKey = key;
    liberarMarcas(this.routeDots);
    const nueva = marcasRuta(routes);
    // Mueve los lotes al grupo persistente; la visibilidad depende de la acción del usuario.
    this.routeDots.add(...nueva.children.slice());

  }

  // ---------- Sincronización con el estado ----------

  sync(state: GameState, dt: number, smooth: number) {
    this.time += dt;
    this.ambiente?.update(this.fp.reducedMotion ? 0 : dt);
    this.guardia?.animar(this.fp.reducedMotion ? 0 : this.time);
    this.asedio?.paso(state,this.fp.reducedMotion ? 0 : this.time,this.viewMode==='top');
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
      obj.animate(dt, this.fp.reducedMotion);
      const holder = obj.weapon;
      if (holder.userData.kind !== p.weapon) {
        holder.clear();
        const w = this.cfg.fuerte&&p.weapon!=='pistola'?armaFuerte(p.weapon):makeWeapon(p.weapon);
        w.rotation.y = -Math.PI / 2;
        w.scale.setScalar(0.85);
        holder.add(w);
        holder.userData.kind = p.weapon;
      }
      if (mine) {
        this.setViewWeapon(p.weapon);
        this.feel.observeWeapon(p.weapon, p.ammo[p.weapon]);
        this.lecturaDeCinta?.(p.ammo.bazuca);
      }
    }
    for (const [id, obj] of this.players) if (!seenP.has(id)) (this.scene.remove(obj), this.players.delete(id));

    // La sombra se prioriza en suelo, nunca por altura de cámara táctica.
    const local=state.players.find(p=>p.id===this.localId);
    const foco=this.viewMode==='fps'?{x:this.camera.position.x,y:this.camera.position.z}:(local??this.map.radioCenter);
    const sombras=sombrasDeHorda(state.zombies,foco,this.map.radioCenter,id=>this.zombies.get(id)?.rig.skin?.mesh?.castShadow===true);
    // Zombis
    this.barrasZombis.limpiar();
    this.avisosGolpe.limpiar();
    const seenZ = new Set<number>();
    const arco = this.mapaEnsayo ? undefined : state.ensayoRebote?.arco;
    const salto = arco && (arco.fase==='aviso' || arco.fase==='vuelo' || arco.fase==='retorno') ? arco : undefined;
    this.saltoAviso.visible=!!salto;
    if (salto) {
      this.saltoAviso.position.set(salto.destino.x,.05,salto.destino.y);
      this.saltoAviso.scale.setScalar(this.fp.reducedMotion ? 1 : .9+.18*(salto.fase==='aviso' ? salto.tick/REBOTE.aviso : 1));
    }
    const altura = salto ? poseRebote(salto).altura : 0;
    for (const z of state.zombies) {
      seenZ.add(z.id);
      let e = this.zombies.get(z.id);
      if (!e) {
        const rig = makeZombie(z.kind, z.id, state.fuerte?.jefe===z.id);
        rig.inner.scale.setScalar(state.fuerte?.jefe===z.id ? 1.74 : 1.3);
        const slow = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 16), new THREE.MeshBasicMaterial({ color: PALETTE.lento, transparent: true, opacity: 0.8 }));
        slow.rotation.x = -Math.PI / 2;
        slow.position.y = 0.06;
        rig.group.add(slow);
        rig.group.addEventListener('removed',()=>{slow.geometry.dispose();slow.material.dispose()});
        rig.group.position.set(z.x, 0, z.y);
        rig.group.rotation.y = -z.heading;
        // Aparece saliendo del suelo.
        rig.inner.position.y = -1.2;
        e = { rig, slow, maxHp: z.maxHp, kind: z.kind, motion: createZombieMotion(z) };
        this.zombies.set(z.id, e);
        this.scene.add(rig.group);
      }
      const { rig } = e;
      if(rig.skin?.ready)rig.skin.mesh.castShadow=!sombras||sombras.has(z.id);
      e.rig.group.position.x += (z.x - rig.group.position.x) * k;
      e.rig.group.position.z += (z.y - rig.group.position.z) * k;
      if(!this.mapaEnsayo) {
        const vuelo=salto?.pasajero===z.id;
        rig.group.position.y=vuelo ? altura : 0;
        if(vuelo) {
          // El arco usa el mismo progreso para XYZ; no arrastrar el pasajero con el filtro terrestre.
          const p=poseRebote(salto);
          rig.group.position.x=p.x;
          rig.group.position.z=p.y;
        }
      }
      if(rig.skin?.ready){
        const p=rig.group.position,c=this.camera.position;
        rig.skin.usarDistancia((p.x-c.x)**2+(p.y+1-c.y)**2+(p.z-c.z)**2);
      }
      // Gira con suavidad hacia donde va.
      let dh = -z.heading - rig.group.rotation.y;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      rig.group.rotation.y += dh * Math.min(1, dt * 10);

      const farero=state.fuerte?.jefe===z.id?state.fuerte:undefined;
      const aviso = farero&&farero.carga>0 ? 1-farero.carga/FUERTE.cargaJefe :
        salto?.fase==='aviso' && salto.lanzador===z.id ? salto.tick/REBOTE.aviso : undefined;
      poseZombie(rig, e.motion, z, this.cfg.zombis[z.kind].cadenciaGolpe, dt, this.fp.reducedMotion, aviso, this.cfg.patio && z.kind!=='hinchado');
      e.slow.visible = z.slowed;
      const frac = Math.max(0, z.hp / e.maxHp);
      if(state.fuerte?.jefe===z.id){
        if(!this.fp.reducedMotion){
          const h=state.fuerte;
          if(h.aturdido>0)rig.inner.rotation.z=-.215+.038*Math.cos(this.time*9);
          else if(h.carga>0)rig.inner.rotation.z=.19*(1-h.carga/FUERTE.cargaJefe);
        }
      } else this.barrasZombis.agregar(rig.group.position,z.kind==='bruto',frac,this.camera.quaternion);
      if(z.windup && z.mode!=='andar' && z.id!==salto?.pasajero && aviso===undefined)
        this.avisosGolpe.agregar(rig.group.position,z.kind==='bruto',1-z.windup.remaining/z.windup.duration,
          this.camera.quaternion,this.fp.reducedMotion);
    }
    this.barrasZombis.terminar();
    this.avisosGolpe.terminar();
    for (const [id, e] of this.zombies) {
      if (seenZ.has(id)) continue;
      this.zombies.delete(id);
      if (!this.dying.has(id) || e.kind === 'hinchado') {
        this.scene.remove(e.rig.group);
        continue;
      }
      // Muerte: se desploma hacia atrás, se queda en el suelo un momento y se hunde.
      this.dying.delete(id);
      e.slow.visible = false;
      this.fx.push({
        obj: e.rig.group, life: 2.2, max: 2.2,
        update: beginZombieFall(e.rig, e.kind, id),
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
        if (e) this.lotesDefensas.olvidar(e.obj);
        const obj = this.cfg.fuerte&&pc.kind==='barricada'?parapeto(this.cfg.mapa.id):makePiece(pc.kind);
        const x = cell % this.map.w;
        const y = Math.floor(cell / this.map.w);
        obj.position.set(x + 0.5, 0, y + 0.5);
        let bar: THREE.Mesh | undefined;
        if (this.cfg.piezas[pc.kind].bloquea) {
          bar = new THREE.Mesh(this.barraDefensa, this.matBarraDefensa);
          bar.renderOrder = 10;
          bar.position.y = 1.3;
          obj.add(bar);
        }
        obj.scale.setScalar(0.01);
        e = { obj, kind: pc.kind, bar };
        this.pieces.set(cell, e);
        this.lotesDefensas.registrar(obj);
      }
      if (e.obj.scale.x < 1) e.obj.scale.setScalar(Math.min(1, e.obj.scale.x + dt * 6));
      if (pc.kind==='mina'){
        const ojo=e.obj.children[1];
        ojo.visible=pc.aim===1||!pc.cd||pc.cd<.01;
        ojo.scale.setScalar(pc.aim===1?1.32:1);
      }
      if (pc.kind === 'baliza') poseBaliza(e.obj,pc.sos?.fase);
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
        const lateral=this.cfg.fuerte&&Math.abs(x+.5-this.map.radioCenter.x)===4.5;
        e.obj.rotation.y = (lateral||vert&&!horiz) ? Math.PI / 2 : 0;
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
    for (const [cell, e] of this.pieces) if (!seenC.has(cell)) (this.lotesDefensas.olvidar(e.obj), this.pieces.delete(cell));

    this.lotesDefensas.refrescar();

    // Radio: baliza parpadeante y ondas de señal cuyo color depende de la vida.
    const hpFrac = state.radioHp / state.radioMax;
    (this.radio.beacon.material as THREE.MeshBasicMaterial).color.setHSL(0, 1, Math.sin(this.time * 4) > 0 ? 0.55 : 0.2);
    this.ringTimer -= dt;
    if (!this.cfg.fuerte&&this.ringTimer <= 0 && state.phase !== 'derrota') {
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
    this.pistolaDeCampo?.actualizar(dt,this.fp.reducedMotion);
    this.viewmodel.position.set(pose.weaponX, pose.weaponY, pose.weaponZ);
    this.viewmodel.rotation.set(pose.tiltX, pose.tiltY, pose.tiltZ);
    if(this.cfg.fuerte&&local){
      const recarga=local.weapon==='metralleta'&&!this.fp.reducedMotion?Math.sin((local.recarga??0)/FUERTE.recarga*Math.PI):0;
      const margen=Math.max(0,Math.min(1,(1.34-this.camera.aspect)/.77));
      this.viewmodel.position.x-=.113*margen;
      this.viewmodel.position.y-=recarga*.038;

      this.viewmodel.rotation.z+=recarga*.55;
      this.viewmodel.rotation.x-=recarga*.23;
      this.disparoFuerte*=Math.exp(-5*dt);
      const tambor=this.viewmodel.getObjectByName('fort:arma:metralleta:tambor');
      if(tambor)tambor.rotation.x=local.ammo.metralleta*.26+3.4*recarga;
      const bombeo=this.viewmodel.getObjectByName('fort:arma:escopeta:bomba');
      if(bombeo&&!this.fp.reducedMotion)bombeo.position.z=-.49+Math.sin(this.disparoFuerte*Math.PI)*.145;
    }
    this.muzzle.intensity = Math.max(0, this.muzzle.intensity - dt * 120);
    this.updateFx(dt);
    this.placeCamera();
    // Se traslada la cámara, no su orientación ni el ángulo de disparo.
    if (this.viewMode === 'fps') {
      this.camera.position.x += pose.shakeX;
      this.camera.position.y += pose.shakeY;
    } // En vista táctica, el cursor y la casilla de construcción no se mueven al explotar algo.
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
        for (const p of this.players.values()) if (p.slot === ev.slot) p.fire();
        const mine = this.isMine(ev.slot);
        if (mine) {
          this.feel.shot(ev.weapon);
          if(this.cfg.fuerte)this.disparoFuerte=1;
          if (ev.weapon==='pistola') this.pistolaDeCampo?.confirmarPulso();
          this.muzzle.intensity = this.fp.reducedMotion||ev.weapon==='granada' ? 0 : this.cfg.fuerte ? 6 : 20;
          if (ev.weapon === 'bazuca') this.shake = Math.min(1, this.shake + 0.25);
        }
        // En primera persona la bala sale del arma (abajo a la derecha), no de los ojos.
        const start = mine && this.viewMode === 'fps'
          ? (ev.weapon==='pistola' && this.pistolaDeCampo
            ? this.pistolaDeCampo.localToWorld(new THREE.Vector3(0,.043,-.533))
            : new THREE.Vector3(0.2, -0.16, -0.75).applyMatrix4(this.camera.matrixWorld))
          : new THREE.Vector3(ev.x1, 1.0, ev.y1);
        if (ev.weapon === 'bazuca') {
          const jugador=Array.from(this.players.values()).find(p=>p.slot===ev.slot);
          const rumbo=mine && this.viewMode==='fps' ? this.camera.getWorldDirection(new THREE.Vector3())
            : new THREE.Vector3(Math.cos(jugador?.rotation.y ?? 0),0,-Math.sin(jugador?.rotation.y ?? 0));
          this.estelas.onda(start,rumbo.x,rumbo.z,this.fp.reducedMotion);
          continue;
        }
        if (ev.weapon==='granada')continue;
        this.estelas.trazar(ev.weapon==='metralleta'?'pistola':ev.weapon,start,new THREE.Vector3(ev.x2,1.0,ev.y2),this.fp.reducedMotion);
        if (ev.hit) this.burst(ev.x2, 1.0, ev.y2, 0x9be05a, 3, 0.25);
      } else if (ev.t==='explosivo'){
        this.explosion(ev.x,ev.y,ev.r,ev.origen==='mina'?0xff4640:ev.origen==='farero'?0xf452ff:0xffac20);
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
          // La señal golpeada llega del anfitrión, no de la intención de ataque.
          if (!this.fp.reducedMotion) this.shake = Math.max(this.shake, 0.32);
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
    if(this.estallidos){
      this.estallidos.emitir(x,z,r,tint??0xff7720,this.fp.reducedMotion);
      this.burst(x,.58,z,tint??0xffb835,12,1.14);
      this.burst(x,.4,z,0x513f72,7,.87);
      if(!this.fp.reducedMotion)this.shake=Math.min(1,this.shake+.27);
      return;
    }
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
    this.particulasImpacto.emitir(x, y, z, color, n, power);
  }

  private retirarFx(obj:THREE.Object3D){
    this.scene.remove(obj);
    // Las mallas sueltas son efectos de un solo uso. Los personajes comparten mallas GLB.
    if(obj instanceof THREE.Mesh||obj instanceof THREE.Line){
      obj.geometry.dispose();
      if(Array.isArray(obj.material))obj.material.forEach(m=>m.dispose());
      else obj.material.dispose();
    }else if(obj instanceof THREE.PointLight)obj.dispose();
  }

  private updateFx(dt: number) {
    this.estallidos?.avanzar(dt);
    this.estelas.avanzar(dt);
    this.particulasImpacto.avanzar(dt);
    const keep: Fx[] = [];
    for (const f of this.fx) {
      f.life -= dt;
      if (f.life <= 0) {
        this.retirarFx(f.obj);
        continue;
      }
      f.update?.(f.life / f.max, dt);
      keep.push(f);
    }
    this.fx = keep;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
    this.metricas.frame(performance.now(), this.renderer.info.render);
  }

  /** Limpia restos visuales al reiniciar. */
  clearTransient() {
    this.saltoAviso.visible=false;
    this.barrasZombis.limpiar();
    this.avisosGolpe.limpiar();
    this.estelas.limpiar();
    this.particulasImpacto.limpiar();
    this.feel = new FirstPersonFeel();
    this.shake = 0;
    this.asedio?.predecir(undefined,0,null);
    this.muzzle.intensity = 0;
    this.estallidos?.limpiar();
    for (const f of this.fx) this.retirarFx(f.obj);
    this.fx = [];
    for (const e of this.zombies.values()) this.scene.remove(e.rig.group);
    this.zombies.clear();
  }
}

// Textura del suelo: hormigón, manchas, zona de entrada con franjas de peligro.
function concreteCanvas(W: number, H: number, map: YardMap, cfg: GameConfig) {
  const S = 56;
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
  asfalto(g,cfg.mapa,S,rnd);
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
  // Serigrafía propia en la textura, sin mallas. Ambos flancos quedan abiertos:
  // cable con pulsos al norte y marcas de giro al sur, no recintos ni rutas.
  if (cfg.fuerte) patioFuerte(g,cfg.mapa,S,rnd);
  if (cfg.patio&&!cfg.fuerte) {
    // Letras en coordenadas de losa: mismo estarcido aunque no haya fuentes locales.
    const norte = new Path2D(
      'M-3.1 .8 V-.8 L-2.3 .8 V-.8 M-1.6 -.8 h.56 l.16 .16 V.64 l-.16 .16 h-.56 l-.16 -.16 V-.64 Z ' +
      'M-.36 .8 V-.8 h.68 l.14 .14 V-.1 L.32 .04 h-.68 M.03 .04 L.5 .8 ' +
      'M.9 -.8 h.94 M1.37 -.8 V.8 M3.1 -.8 h-.8 V.8 h.8 M2.3 0 h.67'
    );
    const sur = new Path2D(
      'M-.92 -.8 h-.72 l-.16 .16 V-.16 l.16 .16 h.56 l.16 .16 V.64 l-.16 .16 h-.72 ' +
      'M-.44 -.8 V.62 l.18 .18 h.52 l.18 -.18 V-.8 ' +
      'M.98 .8 V-.8 h.68 l.14 .14 V-.1 L1.66 .04 H.98 M1.37 .04 L1.84 .8'
    );
    const cable = new Path2D('M3.9 0 H6.4 l.28 -.4 .38 1.04 .48 -1.32 .34 .68 H10 l.55 -.55 h.95');
    const giro = new Path2D('M2.65 .55 H8 Q10.35 .55 11.45 -1.45 M2.65 .94 H8 Q10.65 .94 11.8 -1.26');
    for (const [y, color, texto, marca] of [
      [3.4, '#93d6ff', norte, cable],
      [H - 4.5, '#ffc078', sur, giro],
    ] as const) {
      g.save();
      g.scale(S, S);
      g.translate(W / 2, y);
      g.globalAlpha = .78;
      g.strokeStyle = color;
      g.lineWidth = .23;
      g.lineCap = 'square';
      g.lineJoin = 'bevel';
      g.stroke(texto);
      g.lineWidth = .14;
      g.lineCap = 'butt';
      if (marca === giro) g.setLineDash([.68, .2]);
      g.stroke(marca);
      g.scale(-1, 1);
      g.stroke(marca);
      g.restore();
    }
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
