import type { Sculpture } from './modelBatch';

const goma=0x202c38, acero=0x52667a, esmalte=0xffefbf, cobre=0xca673b;

// Unidades de la huella, salvo altura en metros. Las palas inclinadas se
// solapan con el cubo central; el aro negro separa el rotor de la carcasa.
function rotor(s:Sculpture,x:number,r:number) {
  s.cylinder(goma,[x,.969,0],r,r,.045,14);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    s.box(0x9dc6cb,[x+r*.49*Math.cos(a),1.004,-r*.49*Math.sin(a)],
      [r*.75,.018,r*.29],[0,a,.13]);
  }
  s.cylinder(cobre,[x,1.04,0],r*.19,r*.25,.07);
}

// Dos equipos originales de la emisora: grupo electrógeno con cuadro
// de servicio y chimenea, y unidad de frío con dos turbinas y serpentín.
export function maquinasPatio(s:Sculpture,grupo:boolean) {
  const pintura=grupo?0xffac29:0x28b2ae;
  s.box(acero,[0,.51,0],[.85,.78,.77]);
  s.box(pintura,[0,.55,0],[.88,.64,.8]);
  s.box(goma,[0,.878,0],[.89,.034,.805]);
  s.box(grupo?pintura:esmalte,[0,.925,0],[.9,.06,.81]);
  for(const lado of [-1,1]) {
    const z=lado*.405;
    s.box(goma,[grupo?-.12:0,.56,z],[grupo?.46:.68,.47,.02]);
    for(let i=0;i<4;i++) s.box(acero,[grupo?-.12:0,.397+i*.1,z*1.04],
      [grupo?.42:.64,.044,.036],[lado*.32,0,0]);
    // Cantoneras dobladas y remaches, visibles desde ambos accesos.
    for(const x of [-.39,.39]) {
      s.box(acero,[x,.525,z],[.055,.79,.055]);
      s.box(esmalte,[x,.78,z*1.08],[.025,.045,.009]);
    }
    if(grupo) {
      s.box(goma,[.24,.57,z],[.19,.43,.045]);
      s.box(0x5ffadb,[.24,.65,z*1.063],[.13,.098,.018]);
      for(const x of [.2,.275]) s.box(x===.2?cobre:esmalte,[x,.47,z*1.063],[.044,.061,.018]);
    }
    const x=lado*.453;
    for(const y of [.36,.54,.72]) s.beam(grupo?goma:cobre,[x,y,-.245],[x,y,.245],.015);
  }
  if(grupo) {
    rotor(s,-.18,.2);
    s.cylinder(goma,[.24,1.13,-.09],.073,.092,.42);
    s.cylinder(acero,[.24,1.15,-.09],.085,.085,.22);
    s.cylinder(cobre,[.24,1.349,-.09],.095,.09,.05);
    s.cylinder(goma,[.24,1.3745,-.09],.065,.065,.001);
    for(let i=0;i<4;i++) s.box(goma,[.075+i*.075,.96,.23],[.035,.012,.2],[0,-.3,0]);
  } else {
    rotor(s,-.21,.19);
    rotor(s,.21,.19);
    for(const z of [-.295,.295]) s.box(pintura,[0,.967,z],[.76,.025,.048]);
  }
}
