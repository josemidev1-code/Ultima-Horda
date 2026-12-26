import {minaFuerte} from './arsenal';
// Modelos low-poly hechos solo con geometrías básicas de Three.js.
import { SkeletalActor } from './skeletalActor';
import * as THREE from 'three';
import { crearBalizaPatio } from './balizaPatio';
export { poseBaliza } from './balizaPatio';
import { batch } from './modelBatch';
import { OperatorRig } from './operators';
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
  return new OperatorRig(slot, PALETTE.jugador[slot & 1]);
}

// ---------- Zombis: tamaño, silueta y color distintos ----------
export interface ZombieRig {
  group: THREE.Group;
  skin: SkeletalActor;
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
export function makeZombie(kind: ZombieKind, seed = 0, jefe=false): ZombieRig {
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
  const legL=leg(1), legR=leg(-1), armL=arm(1), armR=arm(-1);
  const originals:THREE.Object3D[]=[];
  inner.traverse(o=>{if((o as THREE.Mesh).isMesh)originals.push(o);});
  const skin=new SkeletalActor(jefe?'farero':kind,inner,paint,originals);
  group.addEventListener('removed',()=>{skin.dispose();paint.dispose();}); skin.load();
  return { group, inner, torso, head, legL, legR, armL, armR, skin, armRest:b.armRest, mats:[paint], belly };
}

// ---------- Piezas ----------
export function makePiece(kind: PieceKind|'baliza', materialOverride?: THREE.Material) {
  if(kind==='mina')return minaFuerte(materialOverride);
  if(kind==='baliza')return crearBalizaPatio(materialOverride);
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
      // Tablón recuperado de dos caras; la pequeña melladura solo recorta el
      // borde de la madera. Las estacas y los sacos conservan su propio perfil.
      const borde=new THREE.Shape();
      borde.moveTo(-.455,-.136); borde.lineTo(.455,-.136);
      borde.lineTo(.455,.077); borde.lineTo(.385,.135);
      borde.lineTo(.174,.135); borde.lineTo(.103,.070); borde.lineTo(.102,.135);
      borde.lineTo(-.399,.135); borde.lineTo(-.455,.096); borde.closePath();
      const espesor=.086, inclinacion=.105;
      s.shape(new THREE.ExtrudeGeometry(borde,{depth:espesor,bevelEnabled:false}),
        0xae643d,[0,.685,.04],[1,1,1],[0,0,inclinacion]);
      for(const cara of [-1,1]) {
        const z=cara===1?.04+espesor:.04;
        // Desconchones y veta en el propio plano del listón, también por detrás.
        const chapa=(color:number, puntos:number[][])=>{
          const forma=new THREE.Shape(puntos.map(([x,y])=>new THREE.Vector2(cara*x,y)));
          const geo=new THREE.ShapeGeometry(forma);
          s.shape(geo,color,[0,.685,z+cara*.003],[1,1,1],[0,cara<0?Math.PI:0,cara*inclinacion]);
        };
        for(const x of [-.25,-.06,.13])
          chapa(x===-.25?0xffdc92:x===.13?0xe2a961:0xf4cb81,[
            [x-.082,-.10],[x+.002,.10],[x+.078,.10],[x+.058,.047],
            [x+.014,.032],[x+.049,.026],[x-.006,-.10],
          ]);
        chapa(0x592e2c,[[.104,.075],[.111,.025],[.04,.008],[.088,.039],[.101,.103]]);
        chapa(0x572d2c,[[-.447,-.108],[-.17,-.118],[-.386,-.128]]);
        chapa(0xffac58,[[-.376,.113],[-.31,.085],[-.092,.118]]);
        for(const x of [-.367,.366]) {
          s.box(0x384254,[x,.685+x*inclinacion,z+cara*.006],[.092,.227,.014],[0,0,inclinacion]);
          s.cylinder(iron,[x,.686+x*inclinacion,z+cara*.019],.031,.031,.023,6,[Math.PI/2,0,0]);
        }
      }
    }),bo('sacos-de-apoyo',s=>{
      // Cuatro secciones de lona: vientre relleno, costura tirante y hombros planos.
      const aro=[[-.11,.26],[.11,.26],[.18,.15],[.18,-.15],[.11,-.26],[-.11,-.26],[-.18,-.15],[-.18,.15]];
      for(let j=0;j<2;j++) for(let i=0;i<(j?2:3);i++) {
        const centro:[number,number,number]=[(i-(j?.5:1))*.31,.11+j*.15,0];
        const giro:[number,number,number]=[0,(i%2-.5)*.23,0];
        const tela=(c:number,vertices:number[])=>{
          const geo=new THREE.BufferGeometry();
          geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
          geo.computeVertexNormals();
          s.shape(geo,c,centro,[1,1,1],giro);
        };
        const filas=[[-.11,.76],[-.026,1],[.006,1],[.106,.72]].map(([y,k])=>
          aro.map(([x,z])=>[x*k,y===-.11?y:y+z*x*.28,z*k]));
        for(let n=0;n<3;n++) {
          const puntos:number[]=[];
          const a=filas[n], b=filas[n+1];
          for(let k=0;k<8;k++) {
            const l=(k+1)%8;
            puntos.push(...a[k],...a[l],...b[l],...a[k],...b[l],...b[k]);
          }
          tela(n===1?0x705543:n===0?0x89644a:j?0xd4ad71:0xb38b5e,puntos);
        }
        const tapa:number[]=[], base:number[]=[];
        for(let k=0;k<8;k++) {
          tapa.push(...filas[3][k],...filas[3][(k+1)%8],0,.115,0);
          base.push(...filas[0][(k+1)%8],...filas[0][k],0,-.11,0);
        }
        tela(0x89644a,base);
        tela(j?0xe6c78c:0xc2a078,tapa);
        const puntadas:number[]=[];
        for(const lado of [-1,1]) for(const x of [-.073,0,.073]){
          const z=lado*.262, y=x*.262*.28;
          puntadas.push((x-.017)*lado,y-.025,z,(x+.008)*lado,y-.025,z,(x+.018)*lado,y+.005,z);
        }
        tela(0xffdf96,puntadas);
      }
    }));
  } else if (kind==='pinchos') {
    g.add(bo('rastrillo-de-pinchos',s=>{
      for(const z of [-.27,.27]) s.box(dark,[0,.066,z],[.9,.13,.115]);
      for(const x of [-.32,0,.32]) {
        s.box(iron,[x,.12,0],[.095,.055,.82]);
        for(const z of [-.29,0,.29]) {
          // Arista de cómic: reflejo fijo en una cara, sombra azul en la otra.
          // Cada anillo comparte contorno con el siguiente, sin tapas internas.
          const lado=Math.sign(x), frente=Math.sign(z), alto=z===0?.55:.41;
          const aro=(y:number,r:number,dx:number,dz:number)=>
            [[0,r],[r,0],[0,-r],[-r,0]].map(([u,v])=>[x+lado*dx+u,y,z+frente*dz+v]);
          const pie=aro(.118,.112,0,0), hombro=aro(.19,.097,.015,.017);
          const borde=aro(.22,.083,.026,.028);
          const punta=[x+lado*.077,alto,z+frente*.080];
          const caras=(color:number,vertices:number[])=>{
            const geo=new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
            geo.computeVertexNormals();
            s.shape(geo,color,[0,0,0],[1,1,1]);
          };
          const base:number[]=[], bisel:number[]=[];
          for(let i=0;i<4;i++) {
            const j=(i+1)%4;
            base.push(...pie[i],...pie[j],...hombro[j],...pie[i],...hombro[j],...hombro[i]);
            bisel.push(...hombro[i],...hombro[j],...borde[j],...hombro[i],...borde[j],...borde[i]);
            caras(i%2?0x98bcdc:0xfff2d2,[...borde[i],...borde[j],...punta]);
          }
          caras(0x26314b,base);
          caras(0xef9445,bisel);
        }
      }
      for(const x of [-.39,.39]) {
        s.box(0xde8746,[x,.14,0],[.085,.04,.65]);
        for(const z of [-.23,.23]) s.shape(new THREE.PlaneGeometry(.076,.070),0x50475a,[x,.161,z],[1,1,1],[-Math.PI/2,0,.24]);
      }
      // Dos testeros de chapa con franjas gastadas que doblan sobre el canto.
      for(const cara of [-1,1]) {
        const z=cara*.365;
        s.box(0x394560,[0,.15,z],[.78,.105,.088]);
        for(const x of [-.325,.325])
          s.cylinder(iron,[x,.15,cara*.412],.031,.031,.011,5,[Math.PI/2,0,0]);
        for(const x of [-.19,0,.19]) {
          const pintura=new THREE.Shape();
          pintura.moveTo(-.08,-.045); pintura.lineTo(.018,-.045);
          pintura.lineTo(.036,-.018); pintura.lineTo(.001,-.012);
          pintura.lineTo(.044,-.007); pintura.lineTo(.08,.045);
          pintura.lineTo(-.018,.045); pintura.closePath();
          s.shape(new THREE.ShapeGeometry(pintura),0xffbd49,[x,.15,cara*.411],[1,1,1],[0,cara<0?Math.PI:0,0]);
          s.shape(new THREE.PlaneGeometry(.10,.088),0xffda73,[x+cara*.031,.204,z],[1,1,1],[-Math.PI/2,0,0]);
        }
      }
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
      // Radio de sobremesa recuperada: esquinas recortadas, asa abierta y un
      // dial fijo en ambos costados. Todo pertenece al mismo lote/pivote.
      const perfil=new THREE.Shape();
      perfil.moveTo(-.31,-.08); perfil.lineTo(-.24,-.15); perfil.lineTo(.18,-.15);
      perfil.lineTo(.25,-.08); perfil.lineTo(.25,.095); perfil.lineTo(.17,.17);
      perfil.lineTo(-.23,.17); perfil.lineTo(-.31,.10); perfil.closePath();
      s.shape(new THREE.ExtrudeGeometry(perfil,{depth:.38,bevelEnabled:false}),
        0x318e92,[0,0,-.19],[1,1,1]);
      for(const cara of [-1,1]) {
        const z=cara*.195;
        s.box(0xf1dfae,[-.04,.012,z],[.405,.16,.018]);
        s.box(0x334955,[-.04,.024,z+cara*.014],[.31,.078,.016]);
        s.box(0xffbe61,[-.003,.026,z+cara*.028],[.023,.074,.016],[0,0,-.32]);
      }
      for(const x of [-.199,.099])
        s.box(0x354858,[x,.215,0],[.055,.15,.08],[0,0,x<0?-.15:.15]);
      s.box(0xe4b66e,[-.05,.282,0],[.36,.055,.091]);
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
      // Carrete de la emisora: los dos brazos de latón abrazan las bridas
      // pero dejan despejado el devanado. La loseta sigue siendo transitable.
      // Aislante mate y rebordes duros. Las bridas cierran el núcleo:
      // no se dibujan las dos tapas ocultas detrás del metal.
      s.shape(new THREE.CylinderGeometry(.166,.183,.196,6,1,true),0x182439,[0,.222,0],[1,1,1]);
      s.cylinder(0x8498ad,[0,.139,0],.245,.264,.05,8);
      s.cylinder(0xc3d7e3,[0,.315,0],.249,.217,.047,8);
      s.cylinder(0x202e3d,[0,.344,0],.187,.209,.029,8);
      for(const lado of [-1,1]) {
        s.box(0xc76331,[lado*.326,.213,0],[.102,.277,.167],[0,0,-lado*.21]);
        s.box(0xefaa49,[lado*.3,.341,0],[.192,.076,.184],[0,0,-lado*.12]);
        // Tornillo hexagonal con ranura oscura, visible también desde arriba.
        s.cylinder(0xd5dfe6,[lado*.323,.38,0],.052,.057,.024,6);
        s.box(0x213040,[lado*.323,.393,0],[.073,.003,.018],[0,lado*.42,0]);
      }
    }),bo('anillos-de-induccion',s=>{
      // El mismo lote luminoso marca la base y dibuja un único cable continuo,
      // que termina en una espiral sobre la tapa.
      s.shape(new THREE.TorusGeometry(.305,.032,3,12),0x579eff,[0,.128,0],[1,1,1],[Math.PI/2,0,0]);
      const puntos:THREE.Vector3[]=[];
      for(let i=0;i<=24;i++) {
        const a=i*Math.PI/4, t=Math.max(0,(i-16)/8);
        const r=i<14 ? .203 : i<=16 ? .251 : .205-.16*t;
        const y=i<14 ? .18+.0078*i : i<16 ? .283+.045*(i-14) : .374;
        puntos.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));
      }
      const cable=new THREE.CatmullRomCurve3(puntos);
      s.shape(new THREE.TubeGeometry(cable,24,.023,3,false),0x68ebff,[0,0,0],[1,1,1]);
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
    // Receptor de campaña: hombros biselados, asa hueca y dial de aguja.
    // Es mobiliario fijo de la cubierta, no una pantalla activa ni otro objeto de juego.
    const rx=-.40, rz=.38;
    s.box(charcoal,[rx,1.54,rz],[.86,.58,.41]);
    s.box(ivory,[rx,1.61,rz],[.74,.56,.42]);
    for(const lado of [-1,1]) {
      s.box(0x71928d,[rx+lado*.377,1.77,rz],[.13,.19,.42],[0,0,-lado*.52]);
      s.box(charcoal,[rx+lado*.25,1.97,rz],[.07,.20,.09]);
    }
    s.box(orange,[rx,2.06,rz],[.56,.078,.115]);
    const cara=rz+.225;
    s.box(deep,[rx+.15,1.71,cara],[.31,.16,.042]);
    s.box(0xbde5ca,[rx+.15,1.72,cara+.024],[.27,.09,.015]);
    s.box(0xac5731,[rx+.18,1.72,cara+.039],[.021,.096,.014],[0,0,-.32]);
    // Rejilla de lamas ante el cono y dos mandos grandes con índice marfil.
    s.cylinder(charcoal,[rx-.18,1.6,cara],.159,.159,.05,12,[Math.PI/2,0,0]);
    for(let i=-2;i<=2;i++)
      s.box(0x9caeaa,[rx-.18,1.6+i*.05,cara+.033],[.26-Math.abs(i)*.033,.016,.018]);
    for(const x of [rx+.075,rx+.25]) {
      s.cylinder(orange,[x,1.49,cara+.02],.065,.07,.07,8,[Math.PI/2,0,0]);
      s.box(ivory,[x+.01,1.512,cara+.06],[.014,.049,.015],[0,0,-.35]);
    }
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
    // Plato esmaltado de campaña: dos caras opacas y un borde continuo, en
    // el lote ya existente. El envés tiene gajos azulados y tres nervaduras.
    type Punto=[number,number,number];
    const n=12, centro:Punto=[-.37,3.98,-.28];
    const punto=(r:number,t:number,d:number):Punto=>{
      const u=r*Math.cos(t),v=r*Math.sin(t);
      return [centro[0]+u*.8-v*.27+d*.5367,centro[1]+v*.893+d*.45,
        centro[2]-u*.6-v*.36+d*.7156];
    };
    const vert:number[]=[],tri=(a:Punto,b:Punto,c:Punto)=>vert.push(...a,...b,...c);
    const capas=[[.09,.025],[.36,.063],[.64,.177]] as const;
    for(const espalda of [false,true]) {
      for(let i=0;i<n;i++){
        const t=i*Math.PI*2/n,q=(i+1)*Math.PI*2/n;
        const h=espalda?-.046:0;
        const cara=(a:Punto,b:Punto,c:Punto)=>espalda?tri(a,c,b):tri(a,b,c);
        cara(punto(0,t,h),punto(.09,t,.025+h),punto(.09,q,.025+h));
        for(let j=1;j<capas.length;j++){
          const [r,d]=capas[j-1],[R,D]=capas[j];
          const a=punto(r,t,d+h),b=punto(R,t,D+h),c=punto(R,q,D+h),e=punto(r,q,d+h);
          cara(a,b,c);cara(a,c,e);
        }
        if(espalda){
          const a=punto(.64,t,.131),b=punto(.64,q,.131),c=punto(.64,q,.177),e=punto(.64,t,.177);
          tri(a,b,c);tri(a,c,e);
        }
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vert,3));
      g.computeVertexNormals();s.shape(g,espalda?0x527b81:0xf2d597,[0,0,0],[1,1,1]);vert.length=0;
    }
    for(const t of [.5,2.6,4.7]){
      s.beam(deep,punto(.07,t,-.03),punto(.58,t,.095),.030,.020,5);
      s.beam(0xb67848,punto(.54,t,.144),punto(.04,t,.47),.019,.016,5);
    }
    s.beam(0x466573,punto(0,0,.427),punto(0,0,.535),.065,.084,8);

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
      // Magnetófono III: esmalte de la emisora, asa abierta y bobina de cinta.
      // El distintivo queda en el extremo visible, no debajo de la ficha del HUD.
      const petroleo=0x224656, esmalte=0x32908b, coral=0xf47b49, crema=0xffdf9a;
      s.oval(esmalte,[0,.033,-.18],[.237,.235,.96]);
      s.oval(petroleo,[0,.045,-.53],[.214,.22,.33]);
      for(const z of [-.54,-.22,.17])
        s.cylinder(z===-.54?coral:petroleo,[0,.036,z],.117,.117,.045,10,[Math.PI/2,0,0]);
      s.oval(goma,[0,-.09,.025],[.078,.17,.13],[-.17,0,0]);
      s.box(petroleo,[0,.14,-.383],[.118,.029,.204]);
      s.beam(coral,[-.061,.026,-.57],[-.174,.135,-.54],.018);
      s.beam(coral,[-.174,.135,-.54],[-.174,.135,-.307],.018);
      s.beam(coral,[-.174,.135,-.307],[-.078,.048,-.247],.018);
      // Carrete decorativo de tres calados; sin lectura de munición ni animación.
      const lado:[number,number,number]=[0,0,Math.PI/2];
      s.cylinder(petroleo,[-.12,.057,-.411],.083,.083,.045,12,lado);
      s.cylinder(crema,[-.145,.057,-.411],.069,.069,.009,12,lado);
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3;
        s.cylinder(petroleo,[-.151,.057+Math.cos(a)*.038,-.411+Math.sin(a)*.038],.017,.017,.007,6,lado);
      }
      s.cylinder(coral,[-.154,.057,-.411],.012,.012,.014,6,lado);
    }
  });
  const marks=batch('distintivo-'+kind,s=>{
    // Una, dos o tres bandas también comunican el hueco de inventario sin depender del tono.
    const count=kind==='pistola'?1:kind==='escopeta'?2:3;
    if(count===3) {
      for(const z of [-.315,-.383,-.451])s.box(0xffdf9a,[0,.159,z],[.087,.006,.020],[0,.32,0]);
      return;
    }
    const c=count===1?0xffc886:0xa4ddd4;
    const y=count===1?.079:.069;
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
