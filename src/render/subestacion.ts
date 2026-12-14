import { Quaternion, Vector3 } from 'three';

type Pieza = (x:number,y:number,z:number,w:number,h:number,d:number,color:number,luz?:boolean,q?:Quaternion)=>void;
type Viga = (x:number,y:number,z:number,x2:number,y2:number,z2:number,grosor:number,color:number,luz?:boolean)=>void;

/** Pórtico del ramal norte de la Subestación, únicamente para el ensayo DEV.
 * Todas las piezas se incorporan a los dos lotes del horizonte, no al patio. */
export function montarSubestacion(x:number,z:number,pieza:Pieza,viga:Viga) {
  const acero=0x51677b, tinta=0x203347, cobre=0xca6841, coral=0xff7858;
  const porcelana=0xd5ece6, crema=0xffe6a3, verde=0x57b8b2;
  for(const lado of [-1,1]) {
    const pie=x+lado*6;
    pieza(pie,.35,z,2.1,.7,1.7,tinta);
    pieza(pie,.80,z,1.93,.2,1.58,cobre);
    // Perfiles inclinados con tres cruces de celosía, huecos a contraluz.
    for(const signo of [-1,1]) {
      viga(pie+signo*.83,.83,z,pie+signo*.37,7.44,z,.22,acero);
      for(let i=0;i<3;i++) {
        const a=.83-i*.15;
        viga(pie+signo*a,.88+i*2.15,z+.13,pie-signo*(a-.15),3.03+i*2.15,z+.13,.10,verde);
      }
    }
    pieza(pie,7.67,z,1.32,.42,1.12,cobre);
    pieza(pie,8.35,z,.26,1.13,.26,tinta);
    for(let i=0;i<3;i++) pieza(pie,8.03+i*.29,z,.74-i*.08,.14,.68-i*.08,porcelana);
    pieza(pie,8.98,z,.31,.2,.31,coral,true);
  }
  // Ala y alma de la viga central. Los aisladores sostienen dos vanos de cable.
  pieza(x,7.34,z,14.55,.47,.52,acero);
  for(const y of [7.05,7.63]) pieza(x,y,z,14.8,.15,.86,tinta);
  for(const lado of [-1,1]) {
    const eje=x+lado*3.86;
    pieza(eje,6.21,z,.19,1.67,.19,tinta);
    for(let i=0;i<4;i++) pieza(eje,6.74-i*.32,z,.86-i*.06,.135,.84-i*.06,verde,true);
    const puntos=[[3.86,5.40],[4.54,4.84],[5.50,4.65],[6.68,4.79],[8.65,5.37]];
    for(let i=1;i<puntos.length;i++) {
      const [a,ya]=puntos[i-1],[b,yb]=puntos[i];
      viga(x+lado*a,ya,z,x+lado*b,yb,z,.094,tinta);
    }
    const centro=x+lado*8.65;
    pieza(centro,1.78,z,2.83,3.54,1.98,acero);
    pieza(centro,3.62,z,3.08,.21,2.17,verde);
    for(let i=-2;i<=2;i++) pieza(centro+i*.50,1.88,z+1,.18,2.72,.38,tinta);
    pieza(centro,4.58,z,.23,1.72,.23,cobre);
    for(let i=0;i<3;i++) pieza(centro,3.94+i*.42,z,.74,.18,.74,porcelana);
  }
  // Señal esmaltada a dos alturas: borde iluminado, cara remetida y rayo en relieve.
  const diamante=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),Math.PI/4);
  pieza(x,6.83,z+.57,3.07,3.07,.42,coral,true,diamante);
  pieza(x,6.83,z+.82,2.78,2.78,.13,tinta,false,diamante);
  const rayo=[[.28,1.24],[-.54,-.06],[.49,.12],[-.32,-1.16]];
  for(let i=1;i<rayo.length;i++) {
    const [a,h]=rayo[i-1],[b,k]=rayo[i];
    viga(x+a,6.83+h,z+.99,x+b,6.83+k,z+.99,.28,crema,true);
  }
}
