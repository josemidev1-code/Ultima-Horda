// La Llamona. Utilería original de la emisora: sin textura ni geometría externa.
import { Group, type Material } from 'three';
import { batch } from './modelBatch';

type Fase='lista'|'pulso'|'agotada';
export function crearBalizaPatio(material?:Material){
  const g=new Group();g.name='Baliza pirata · La Llamona';
  g.add(batch('baliza-maleta',s=>{
    const goma=0x293848, metal=0x9caab2, coral=0xbc633c;
    s.box(goma,[0,.09,0],[.70,.16,.50]);s.box(0x387478,[0,.245,0],[.64,.24,.46]);
    for(const x of [-.29,.29])for(const z of [-.2,.2])
      s.box(coral,[x,.255,z],[.092,.218,.088]);
    s.box(0xb78d64,[0,.377,0],[.67,.039,.49]);
    for(const l of [-1,1]){
      s.box(goma,[0,.233,l*.234],[.48,.15,.018]);
      for(const x of [-.16,-.08,0])s.box(metal,[x,.232,l*.246],[.034,.112,.014],[0,0,-.25]);
      s.beam(0xf4ca75,[.146,.23,l*.23],[.146,.23,l*.259],.057,.053,8);
      s.beam(goma,[l*.17,.40,-.11],[l*.17,.55,-.11],.024);
    }
    s.beam(0xe0b278,[-.17,.55,-.11],[.17,.55,-.11],.029,.029,6);
    s.cylinder(metal,[0,.429,.106],.062,.083,.086,8);
  },material));
  // Dos pivotes independientes; la geometría se comparte también con los fantasmas.
  for(const lado of [-1,1]){
    const f=new Group();f.name=lado===1?'bandera-derecha':'bandera-izquierda';f.position.set(lado*.039,.45,.106);
    f.add(batch('baliza-flecha-'+lado,s=>{
      s.beam(0x465964,[0,0,0],[0,.39,0],.025,.018,6);
      s.box(0x234953,[0,.299,0],[.175,.105,.055]);
      for(const z of [-.035,.035]){
        s.beam(0xffcf70,[-.062,.286,z],[0,.342,z],.024,.024,4);
        s.beam(0xffcf70,[0,.342,z],[.062,.286,z],.024,.024,4);
      }
    },material));g.add(f);
  }
  poseBaliza(g);return g;
}
export function poseBaliza(g:Group,fase:Fase='lista'){
  const angulo=fase==='pulso'?.82:fase==='agotada'?1.66:.23;
  for(const [nombre,lado] of [['bandera-izquierda',-1],['bandera-derecha',1]] as const){
    const p=g.getObjectByName(nombre);if(p)p.rotation.z=-lado*angulo;
  }
}
