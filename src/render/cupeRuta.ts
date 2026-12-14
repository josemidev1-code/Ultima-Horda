import { BufferGeometry, Float32BufferAttribute, CylinderGeometry } from 'three';
import type { Sculpture } from './modelBatch';

type Anillo = [x:number, bajo:number, alto:number, semiancho:number];

/** Cupé de la nacional. El pivote de la celda se escala a 3 × 2 al colocarlo. */
export function cupeRuta(s:Sculpture) {
  const azul=0x187883, sombra=0x233640, crema=0xffdb9a, goma=0x18202d, cristal=0x3e6474;
  // Secciones de chapa con chaflán a ambos lados, cosidas en el mismo lote
  // que las ruedas: capó largo, maletero corto y parabrisas inclinado.
  function carroceria(color:number, secciones:Anillo[]) {
    const p:number[]=[], indices:number[]=[];
    for(const [x,a,b,r] of secciones) {
      const bisel=(b-a)*.22;
      p.push(x,a,-r*.78, x,a,r*.78, x,a+bisel,r, x,b-bisel,r,
             x,b,r*.78, x,b,-r*.78, x,b-bisel,-r, x,a+bisel,-r);
    }
    const fin=(secciones.length-1)*8;
    for(let i=0;i<fin;i++) {
      const j=i%8===7?i-7:i+1;
      indices.push(i,i+8,j,j,i+8,j+8);
    }
    for(let i=1;i<7;i++) indices.push(0,i,i+1,fin,fin+i+1,fin+i);
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(p,3));
    geo.setIndex(indices);
    const plana=geo.toNonIndexed();
    geo.dispose(); plana.computeVertexNormals();
    s.shape(plana,color,[0,0,0],[1,1,1]);
  }
  carroceria(azul,[[-.446,.30,.57,.29],[-.37,.25,.64,.356],[-.19,.25,.635,.37],
                   [.17,.25,.61,.364],[.388,.29,.585,.346],[.453,.32,.49,.30]]);
  carroceria(cristal,[[-.313,.587,.66,.29],[-.178,.61,.94,.278],
                       [.04,.608,.95,.277],[.203,.593,.641,.291]]);
  s.box(crema,[-.068,.959,0],[.252,.072,.46]);
  for(const lado of [-1,1]) {
    const z=lado*.289;
    s.beam(sombra,[-.102,.625,z],[-.114,.944,z*.91],.017);
    s.beam(crema,[.195,.634,z],[.057,.947,z*.80],.017);
    s.beam(crema,[-.301,.637,z],[-.176,.943,z*.82],.017);
    s.box(crema,[0,.501,lado*.365],[.40,.04,.018]);
    s.box(sombra,[-.043,.568,lado*.363],[.06,.029,.023]);
    s.box(0xffc15e,[.442,.477,lado*.208],[.036,.096,.134]);
    s.box(0xe25238,[-.444,.482,lado*.21],[.024,.117,.123]);
    for(const x of [-.282,.282]) {
      // El diámetro visual se mantiene circular después de estirar la celda.
      for(const [r,d,c,ancho] of [[.205,.353,goma,.12],[.123,.418,crema,.025],[.062,.436,sombra,.016]]) {
        s.shape(new CylinderGeometry(r,r,ancho,10),c,[x,.335,lado*d],[1/3,1,1],[Math.PI/2,0,0]);
      }
    }
    s.box(crema,[lado*.446,.319,0],[.042,.079,.60]);
  }
  s.box(sombra,[.454,.42,0],[.024,.09,.234]);
}
