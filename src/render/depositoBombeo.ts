import { Quaternion, Vector3 } from 'three';

type Pieza=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,luz?:boolean,q?:Quaternion)=>void;
type Viga=(x:number,y:number,z:number,x2:number,y2:number,z2:number,g:number,c:number,luz?:boolean)=>void;

/** Torre del agua al norte. Los dos lotes del horizonte reciben todas las piezas. */
export function depositoBombeo(x:number,z:number,pieza:Pieza,viga:Viga) {
  const azul=0x1e5266, crema=0xffebbd, metal=0x284456, coral=0xea7147, agua=0x82ffef;
  const vertical=new Vector3(0,1,0);
  // Los tablones cruzados recortan ocho caras de la cuba sin otra geometría.
  function anillo(y:number,radio:number,h:number,c:number,luz=false) {
    for(let i=0;i<4;i++)pieza(x,y,z,radio*2,h-.006*i,radio*2*Math.tan(Math.PI/8),c,luz,
      new Quaternion().setFromAxisAngle(vertical,i*Math.PI/4));
  }
  for(const a of [-1,1]) {
    for(const b of [-1,1]) {
      viga(x+a*2.85,.22,z+b*1.72,x+a*1.55,5.46,z+b*1.18,.32,metal);
      pieza(x+a*2.85,.30,z+b*1.72,.87,.60,.87,coral);
    }
    viga(x+a*2.59,1.28,z+1.6,x-a*1.72,4.87,z+1.23,.155,crema);
  }
  anillo(5.18,1.92,.56,metal);
  anillo(5.63,2.44,.45,coral);
  anillo(6.93,2.72,2.24,azul);
  anillo(6.04,2.79,.16,crema,true);
  anillo(7.86,2.79,.16,crema,true);
  anillo(8.15,3.05,.34,metal);
  anillo(8.43,2.67,.27,coral);
  anillo(8.71,2.01,.31,coral);
  anillo(9.01,1.12,.32,crema);
  pieza(x,9.42,z,.88,.53,.88,metal);
  // Gota de contorno luminoso con un reflejo oblicuo sobre la cara norte del patio.
  const gota=[[0,.82],[-.50,.10],[-.48,-.31],[-.27,-.55],[.23,-.55],[.50,-.31],[.5,.1],[0,.82]];
  for(let i=1;i<gota.length;i++) {
    const [xa,ya]=gota[i-1],[xb,yb]=gota[i];
    viga(x+xa,6.91+ya,z+2.80,x+xb,6.91+yb,z+2.80,.14,agua,true);
  }
  viga(x-.22,6.95,z+2.81,x-.12,7.14,z+2.81,.095,crema,true);
  // Bajante y codo facetado hacia el colector. Las bridas separan cada tramo.
  const tuberia=[[2.6,6.90],[3.82,6.90],[4.36,6.36],[4.36,2.12],[4.94,1.54],[7.60,1.54]];
  for(let i=1;i<tuberia.length;i++){
    const [xa,ya]=tuberia[i-1],[xb,yb]=tuberia[i];
    viga(x+xa,ya,z,x+xb,yb,z,.52,coral);
    pieza(x+xb,yb,z,.52,.52,.52,coral);
  }
  for(const y of [2.65,5.82])pieza(x+4.36,y,z,.74,.21,.74,metal);
  pieza(x+7.61,1.04,z,1.87,2.08,1.20,azul);
  pieza(x+7.61,2.18,z,2.08,.22,1.36,crema);
}
