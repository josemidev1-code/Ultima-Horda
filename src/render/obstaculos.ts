// Cada lote se ajusta al rectángulo de la simulación. No añade colisiones ni caminos.
import type { MapDef } from '../config';
import {batch, type Sculpture} from './modelBatch';

const metal=0x9ca8a7, steel=0x4e5e62, dark=0x353c3e;
function base(s:Sculpture) {
  // Patín continuo: incluso las patas o ruedas se leen como una celda ocupada.
  s.box(dark,[0,.065,0],[.94,.13,.92]);
}
function fan(s:Sculpture,x:number,z:number,y:number,r:number) {
  s.cylinder(steel,[x,y,z],r,r,.07,12);
  for(let i=0;i<4;i++) s.box(0xb3b6a4,[x,y+.045,z],[r*1.72,.03,r*.20],[0,i*Math.PI/4,0]);
  s.cylinder(dark,[x,y+.064,z],r*.25,r*.28,.045,7);
}
function profile(map:string,i:number) {
  if(map==='gasolinera')return i<2?'surtidor':i===2?'tienda':i===3?'coche':'tolva';
  if(map==='muelle')return i<4?'carga':i<6?'tubos':'cabrestante';
  if(map==='hospital')return i>=4?'camilla':i%2?'climatizador':'depositos';
  return ['generador','bobina','depositos','climatizador'][i%4];
}
export function obstaculoVisual(map:MapDef,i:number) {
  const rect=map.obstaculos[i], k=profile(map.id,i), c=map.tema.contenedores[i%map.tema.contenedores.length];
  const mesh=batch('obstaculo:'+k+':'+c,s=>{
    base(s);
    switch(k) {
      case 'surtidor':
        for(const x of [-.24,.24]){
          s.cylinder(c,[x,.51,0],.14,.2,.77,8);
          s.box(0xdfcfb7,[x,1.02,0],[.34,.40,.48]);
          s.box(0x456a69,[x,1.02,.246],[.22,.19,.018]);
          s.beam(dark,[x+.13,.98,.17],[x+.175,.43,.22],.026);
          s.beam(dark,[x+.175,.43,.22],[x+.11,.60,.25],.026);
        }break;
      case 'coche':
        s.oval(c,[0,.43,0],[.94,.55,.80]);
        s.oval(0x5e7d82,[-.07,.72,0],[.54,.55,.66]);
        s.box(0xadb3a7,[-.07,.969,0],[.23,.035,.28]);
        for(const x of [-.27,.26])for(const z of [-.345,.345])
          s.cylinder(dark,[x,.26,z],.128,.128,.10,8,[Math.PI/2,0,0]);
        break;
      case 'tienda':
        s.box(0xb6a38b,[0,.56,0],[.87,.88,.77]);
        s.box(c,[0,1.10,-.04],[.92,.17,.76],[-.09,0,0]);
        for(const x of [-.32,-.1,.12,.34])s.box(0x567475,[x,.68,.39],[.16,.46,.025]);
        s.box(0xbe6944,[0,.94,.33],[.92,.10,.26],[-.22,0,0]);break;
      case 'tolva':
        s.cylinder(c,[0,.52,0],.44,.32,.78,6);
        for(const x of [-.19,.19])s.box(steel,[x,.92,0],[.34,.06,.65],[0,0,x*.55]);
        break;
      case 'carga':
        s.box(c,[0,.69,0],[.92,1.12,.86]);
        // Acanalado, cornisas blancas y dos cierres de las puertas cortas.
        for(let j=0;j<10;j++){const x=-.40+j*.088;s.box(0xb2c3c4,[x,1.26,0],[.024,.047,.80]);}
        for(const z of [-.31,.31])s.beam(metal,[.466,.23,z],[.466,1.17,z],.013);
        break;
      case 'tubos':
        for(const [z,y] of [[-.23,.36],[.23,.36],[0,.72]]){
          s.beam(steel,[-.41,y,z],[.41,y,z],.17);
          s.beam(0xbdced1,[-.36,y,z],[-.335,y,z],.18);
          s.beam(0xbdced1,[.335,y,z],[.36,y,z],.18);
        }break;
      case 'camilla':
        for(const x of [-.3,.3])for(const z of [-.30,.30]) s.beam(steel,[x,.13,z],[x*.86,.64,z*.88],.035);
        s.box(metal,[0,.65,0],[.91,.09,.7]);
        s.oval(0x829c8c,[0,.73,0],[.86,.19,.62]);s.oval(0xe4ddc9,[-.27,.82,0],[.25,.12,.58]);
        for(const z of [-.36,.36])s.beam(metal,[-.32,.81,z],[.31,.81,z],.03);break;
      case 'depositos':
        for(const x of [-.235,.235]){
          s.cylinder(x<0?c:steel,[x,.55,0],.202,.202,.80,10);
          s.oval(metal,[x,.95,0],[.40,.23,.40]);
          s.cylinder(0x756d59,[x,1.09,0],.06,.092,.10,6);
          s.ring(0xc5ac70,[x,.39,0],.20,.016);
        }break;
      case 'cabrestante': case 'bobina':
        // Tambor horizontal y dos pestañas; el cable enrollado se lee desde arriba.
        for(const x of [-.33,.33])s.box(steel,[x,.32,0],[.12,.42,.55]);
        s.beam(k==='bobina'?0xa17354:0x8c9283,[-.30,.62,0],[.30,.62,0],.30);
        for(const x of [-.28,-.17,-.06,.06,.17,.28])
          s.beam(x===-.28||x===.28?metal:0x5c6358,[x-.016,.62,0],[x+.016,.62,0],Math.abs(x)>.2?.37:.321);
        break;
      default: // generador o ventilación: capota baja, ventiladores y rejilla frontal.
        s.box(c,[0,.53,0],[.88,.75,.80]);
        s.box(steel,[0,.925,0],[.90,.06,.81]);
        fan(s,-.18,0,.99,.20);
        if(k==='climatizador')fan(s,.22,0,.99,.16);
        else {
          s.cylinder(steel,[.24,1.13,-.09],.073,.092,.42,8);
          s.cylinder(0x9c7658,[.24,1.35,-.09],.095,.09,.05,8);
        }
        for(const x of [-.31,-.15,.01,.17,.33])s.box(dark,[x,.59,.409],[.071,.39,.021]);break;
    }
  });
  mesh.position.set(rect.x+rect.ancho/2,0,rect.y+rect.alto/2);
  mesh.scale.set(rect.ancho,1,rect.alto);
  if(k==='carga' && map.id==='muelle' && rect.alto>rect.ancho) {
    // Coloca los cierres en la cabecera y las diez nervaduras a lo largo.
    // El patín y los cierres no son simétricos: conserva la caja original, no solo el centro de celda.
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    const {min,max}=mesh.geometry.boundingBox!, dx=max.x-min.x, dz=max.z-min.z;
    const cx=(min.x+max.x)/2, cz=(min.z+max.z)/2;
    mesh.rotation.y=Math.PI/2;
    mesh.scale.set(rect.alto*dz/dx,1,rect.ancho*dx/dz);
    mesh.position.x+=cx*rect.ancho-cz*mesh.scale.z;
    mesh.position.z+=cz*rect.alto+cx*mesh.scale.x;
  }
  return mesh;
}
