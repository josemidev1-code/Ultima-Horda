// Modelado y partículas originales: solo primitivas de Three.js; sin texturas externas.
import * as THREE from 'three';
import { marquesinaRuta } from './marquesinaRuta';
import { faroDeHielo } from './faroDeHielo';
import { montarSubestacion } from './subestacion';
import { depositoBombeo } from './depositoBombeo';
import { completarGrua, accesoUrgencias, agujaDeGuardia } from './hitosDeMapa';
import type { MapDef } from '../config';

interface Parte { matriz: THREE.Matrix4; color: number }
const identidad = new THREE.Quaternion();
const arriba = new THREE.Vector3(0, 1, 0);

/** Siluetas fuera del perímetro y polvo en una sola llamada de dibujo. No toca la simulación. */
export function crearAmbiente(world: THREE.Group, mapa: MapDef) {
  const grupo = new THREE.Group();
  grupo.name = 'ambiente:' + mapa.id;
  const solidos: Parte[] = [], acentos: Parte[] = [];
  const { ancho: w, alto: h } = mapa;
  const metal = 0x48586a, sombra = 0x27323e, claro = 0x859591;
  const acento = mapa.tema.farola;
  function pieza(x: number, y: number, z: number, sx: number, sy: number, sz: number,
                 color: number, luz = false, q = identidad) {
    (luz ? acentos : solidos).push({ color, matriz: new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz)) });
  }
  function viga(x: number, y: number, z: number, x2: number, y2: number, z2: number,
                grosor: number, color: number, luz = false) {
    const d = new THREE.Vector3(x2 - x, y2 - y, z2 - z);
    const largo = d.length();
    pieza((x+x2)/2, (y+y2)/2, (z+z2)/2, grosor, largo, grosor, color, luz,
      new THREE.Quaternion().setFromUnitVectors(arriba, d.normalize()));
  }
  const x = w * 0.52, z = -6;
  if (import.meta.env.DEV && mapa.id === 'subestacion') {
    montarSubestacion(x,z,pieza,viga);
  } else if (import.meta.env.DEV && mapa.id === 'bombeo') {
    depositoBombeo(x,z,pieza,viga);
  } else switch (mapa.id) {
    case 'gasolinera': {
      // La visera ribeteada y el tótem de precios se leen incluso a contraluz.
      marquesinaRuta(x,z,pieza,viga);
      for (const dx of [-3.6, 0, 3.6]) {
        pieza(x+dx, 1.8, z, .25, 3.6, .25, claro);
        pieza(x+dx, .64, z+.6, .78, 1.28, .52, 0xb05139);
        pieza(x+dx, .89, z+.88, .53, .3, .04, 0xc3dbc8, true);
      }
      const lejos = h+4;
      pieza(w*.23, 2.4, lejos, .36, 4.8, .35, metal);
      pieza(w*.23, 4, lejos, 2, 2.5, .5, 0x803e32);
      for (let i=0;i<3;i++) pieza(w*.23, 4.65-i*.47, lejos-.26, 1.42-i*.16, .12, .04, acento, true);
      break;
    }
    case 'muelle': {
      // Pórtico con carro y cable; las pilas de carga contrastan con sus tapas de hielo.
      for (const dx of [-5,5]) {
        pieza(x+dx, 4, z, .55, 8, .6, 0x8b6954);
        viga(x+dx,5.1,z,x+dx*.5,7.8,z,.32,0xad8060);
        pieza(x+dx, .3, z, 1.3, .6, 1.4, sombra);
      }
      pieza(x,8.1,z,12,.62,.7,0xb08463);
      pieza(x,8.46,z,12,.1,.76,0xd4e6ed);
      pieza(x+1.6,7.65,z,.85,.56,.8,metal);
      pieza(x+1.6,5.96,z,.045,2.85,.045,sombra);
      pieza(x+1.6,4.52,z,.29,.12,.17,0xfab765,true);
      completarGrua(x,z,pieza,viga);
      faroDeHielo(w*.147,h+8.5,pieza);
      for (let i=0;i<5;i++) {
        const xx = w*.30+(i%3)*3.95, yy = i<3 ? .85 : 2.53;
        pieza(xx,yy,h+4.4,3.8,1.67,1.75,mapa.tema.contenedores[i%mapa.tema.contenedores.length]);
        pieza(xx,yy+.85,h+4.4,3.84,.08,1.78,0xc0d1db);
      }
      break;
    }
    case 'hospital': {
      // Ventanas por alas y una H blanca: símbolo independiente del color.
      pieza(x,2.75,z,11,5.5,3.2,0x59716e);
      pieza(x,5.52,z,11.3,.22,3.45,0x9caea8);
      for (let col=0;col<7;col++) for(let fila=0;fila<2;fila++) {
        pieza(x-4.2+col*1.4,2.0+fila*1.65,z+1.62,.83,.57,.055,
          (col+fila)%3===0 ? 0xb4dec5 : 0x344c51, (col+fila)%3===0);
      }
      pieza(x,4.5,z+1.67,1.5,1.65,.16,sombra);
      for(const dx of [-.32,.32]) pieza(x+dx,4.5,z+1.77,.16,1.02,.04,0xc9f0e2,true);
      pieza(x,4.5,z+1.77,.65,.16,.04,0xc9f0e2,true);
      accesoUrgencias(x,z,pieza,viga);
      agujaDeGuardia(x,z,pieza,viga);
      const wx = w*.67;
      pieza(wx,1.05,h+4.2,3.1,2.08,1.35,0x9eaca5);
      pieza(wx,1.45,h+3.5,2.8,.51,.04,0x405e60);
      pieza(wx,2.18,h+4.2,.72,.18,.32,0x8bb8d1,true);
      break;
    }
    default: {
      // Mástil de retransmisión triangulado y naves de mantenimiento.
      for(const dx of [-1,1]) {
        viga(x+dx*1.35,0,z,x+dx*.28,8,z,.17,metal);
        for(let i=0;i<4;i++) {
          const ancho = 1.35-i*.268, prox=ancho-.268;
          viga(x+dx*ancho,i*2,z,x-dx*prox,(i+1)*2,z,.085,claro);
        }
      }
      pieza(x,8.65,z,.15,1.4,.15,claro);
      pieza(x,9.42,z,.21,.2,.21,0xffa87b,true);
      for(let i=0;i<3;i++) {
        pieza(x,6.65+i*.37,z,1.8-i*.33,.065,.09,claro);
        const xx = w*.18+i*3.3;
        pieza(xx,1.3,h+4.5,3.2,2.6,2.8,sombra);
        pieza(xx,2.61,h+4.5,3.35,.17,3.05,metal);
        pieza(xx,1.8,h+3.07,1.3,.35,.035,0x9aa88a,true);
      }
    }
  }

  // Horizonte lateral: a ras de suelo también se reconoce el lugar detrás de las puertas.
  // Los bordes oscuros enmarcan la entrada, dejando el centro libre para las siluetas enemigas.
  for(const lado of [-1,1]){
    // Deja el encuadre de la marquesina y del mástil a los modelos de guardia.
    if(lado<0 && (mapa.id==='gasolinera'||mapa.id==='emisora'))continue;
    const xx=lado<0?-7:w+7;
    for(const [j,zz] of [h*.27,h*.75].entries()){
      if(mapa.id==='muelle' && lado===1 && j===1)continue;
      const alto=2.4+j*.65;
      pieza(xx,alto/2,zz,2.4,alto,4.4,0x414d5c);
      pieza(xx,alto+.11,zz,2.56,.22,4.56,0x798384);
      for(const desplaz of [-1.40,-.66,.08,.82,1.56]){
        pieza(xx-lado*1.22,alto*.66,zz+desplaz,.055,.34,.43,
          desplaz<.1?0xb7af89:0x758d9c,true);
      }
      const y=alto+.22;
      if(mapa.id==='emisora'){
        viga(xx-.2,y,zz-.60,xx,y+2.35,zz,.07,claro);
        viga(xx+.2,y,zz+.60,xx,y+2.35,zz,.07,claro);
        pieza(xx,y+2.2,zz,.09,.08,1.15,0xc4a788);
        for(const d of [-.38,0,.38])pieza(xx,y+2.22,zz+d,.66,.05,.06,claro);
      }else if(mapa.id==='gasolinera'){
        pieza(xx,y+.46,zz,.13,.92,.19,metal);
        pieza(xx,y+.98,zz,.34,.42,2.85,0xb98968);
        pieza(xx-lado*.19,y+.99,zz,.035,.075,2.29,acento,true);
      }else if(mapa.id==='muelle'){
        pieza(xx,y+.52,zz,.22,1.05,.23,metal);
        viga(xx,y+1.02,zz,xx,y+2.10,zz+2.30,.20,0xa38d78);
        pieza(xx,y+1.65,zz+2.30,.04,.84,.04,metal);
      }else{
        pieza(xx,y+.43,zz,1.20,.85,1.8,0x687a79);
        for(const d of [-.56,-.19,.18,.55])pieza(xx-lado*.61,y+.43,zz+d,.04,.5,.12,claro);
      }
    }
  }

  // Tendido exterior y faroles de acceso, siempre fuera de la zona transitada.
  if(['emisora','gasolinera','muelle','hospital'].includes(mapa.id))for(const e of mapa.entradas){
    const oeste=e.lado==='oeste', norte=e.lado==='norte';
    const horizontal=norte||e.lado==='sur';
    const l=oeste||norte?-1:1;
    const fondo=horizontal?h:w;
    const pt=(a:number,b:number,c:number):[number,number,number]=>{
      const v=(l<0?0:fondo)+c*l;
      return horizontal?[a,b,v]:[v,b,a];
    };
    for(const d of [-1,1]){
      const u=(e.desde+e.hasta+1)*.5+d*4.85;
      pieza(...pt(u,2.1,1.45),.17,4.2,.17,sombra);
      viga(...pt(u,4.15,1.45),...pt(u-d*.38,4.53,.39),.105,metal);
      pieza(...pt(u-d*.38,4.55,.39),.57,.14,.53,sombra);
      pieza(...pt(u-d*.38,4.455,.39),.47,.085,.45,0xffbb60,true);
      for(const y of [.51,.83,1.15])pieza(...pt(u,y,1.45),.19,.13,.19,0xe68c43);
      pieza(...pt(u+d*7.7,2.05,2.99),.14,4.1,.14,sombra);
      for(let j=0;j<7;j++){
        const q=(i:number)=>pt(u+d*1.1*i,4.05-.97*Math.sin(i*Math.PI/7),1.45+.22*i);
        viga(...q(j),...q(j+1),.033,sombra);
      }
    }
  }

  const geo = new THREE.BoxGeometry(1,1,1);
  const base = new THREE.MeshStandardMaterial({ roughness:.92 });
  const tinta = new THREE.MeshBasicMaterial();
  function lote(partes: Parte[], material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(geo,material,partes.length);
    for(let i=0;i<partes.length;i++) {
      mesh.setMatrixAt(i,partes[i].matriz);
      mesh.setColorAt(i,new THREE.Color(partes[i].color));
    }
    mesh.computeBoundingSphere();
    grupo.add(mesh);
    return mesh;
  }
  const lotes = [lote(solidos,base), lote(acentos,tinta)];

  // Una nube estática en la GPU: el único dato que cambia por fotograma es el reloj.
  const nieve = mapa.tema.nieve, n = nieve ? 248 : 92;
  const posiciones = new Float32Array(n*3);
  let seed = 41;
  const aleatorio = () => (seed = seed*16807%2147483647)/2147483647;
  for(let i=0;i<n;i++) {
    posiciones[i*3] = -3+aleatorio()*(w+6);
    posiciones[i*3+1] = aleatorio()*7;
    posiciones[i*3+2] = -3+aleatorio()*(h+6);
  }
  const nubeGeo = new THREE.BufferGeometry();
  nubeGeo.setAttribute('position',new THREE.BufferAttribute(posiciones,3));
  const polvo = new THREE.PointsMaterial({ size:nieve ? .055 : .035, color:mapa.tema.particulas,
    opacity:nieve ? .53 : .30, transparent:true, depthWrite:false });
  const reloj = {value:0};
  polvo.onBeforeCompile = shader => {
    shader.uniforms.uTiempoAmbiente = reloj;
    // Un ciclo vertical entero por 7 unidades: la caída no acumula error ni toca el buffer.
    shader.vertexShader = 'uniform float uTiempoAmbiente;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = mod(position.y-uTiempoAmbiente,7.0);
      transformed.x += .30*sin(position.z+.897598*uTiempoAmbiente);
      `);
  };
  const aire = new THREE.Points(nubeGeo,polvo);
  // El centro de la nube cruza el mapa completo; una sola llamada, no se recorta por su altura inicial.
  aire.frustumCulled = false;
  grupo.add(aire);
  world.add(grupo);
  return {
    // Al alejarse la cámara, la niebla deja visibles puntas sueltas de las torres.
    vistaTactica(activa: boolean) { grupo.visible = !activa; },
    update(dt: number) { reloj.value=(reloj.value+Math.min(.1,Math.max(0,dt))*(nieve ? .78 : .18))%7; },
    dispose() {
      world.remove(grupo);
      for(const mesh of lotes) mesh.dispose();
      geo.dispose(); base.dispose(); tinta.dispose(); nubeGeo.dispose(); polvo.dispose();
    },
  };
}
