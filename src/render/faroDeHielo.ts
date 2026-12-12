import { Quaternion, Vector3 } from 'three';

type Pieza = (x:number,y:number,z:number,w:number,h:number,d:number,color:number,luz?:boolean,q?:Quaternion)=>void;

/** Baliza del espigón sur, enfrente de la grúa. Solo aporta instancias al horizonte. */
export function faroDeHielo(x:number,z:number,pieza:Pieza) {
  const coral=0xf15f43, hielo=0xe6f7ff, tinta=0x203951, laton=0xf5a943;
  const vertical=new Vector3(0,1,0), vuelco=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),-.075);
  // El fuste se inclina como una sola pieza. Cuatro listones cruzados recortan
  // las ocho caras de cada franja, sin añadir otra geometría ni otro material.
  function bloque(dx:number,y:number,dz:number,w:number,h:number,d:number,color:number,giro=0,luz=false) {
    const p=new Vector3(dx,y,dz).applyQuaternion(vuelco);
    const q=new Quaternion().setFromAxisAngle(vertical,giro).premultiply(vuelco);
    pieza(x+p.x,p.y,z+p.z,w,h,d,color,luz,q);
  }
  function aro(y:number,h:number,radio:number,color:number,luz=false) {
    for(let i=0;i<4;i++)
      bloque(0,y,0,2*radio,h-i*.006,2*radio*Math.tan(Math.PI/8),color,i*Math.PI/4,luz);
  }
  aro(.63,1.52,2.1,tinta);
  for(let i=0;i<4;i++) aro(2.16+i*1.56,1.59,1.75-i*.16,i%2?coral:hielo);
  // Pasarela oscura con un aro de nieve, ocho postes y barandilla de latón.
  aro(7.72,.38,1.94,tinta);
  aro(7.95,.11,1.97,hielo);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=a+Math.PI/8;
    bloque(1.86*Math.cos(a),8.35,-1.86*Math.sin(a),.085,.76,.085,tinta,a);
    bloque(1.72*Math.cos(b),8.72,-1.72*Math.sin(b),.10,.10,1.47,laton,b);
  }
  aro(8.82,1.67,1.08,0xffd77f,true);
  for(const s of [-1,1]) for(const t of [-1,1]) bloque(s*.775,8.82,t*.775,.15,1.70,.15,tinta);
  aro(9.71,.23,1.62,tinta);
  aro(9.96,.29,1.40,coral);
  aro(10.24,.32,.94,hielo);
  bloque(0,10.81,0,.14,1.02,.14,tinta);
  bloque(.51,11.02,0,.97,.45,.10,coral);
}
