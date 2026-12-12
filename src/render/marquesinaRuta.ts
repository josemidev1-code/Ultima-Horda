// Señal original de la nacional: una rueda alada, con el vacío central atravesado
// por la aguja del dial. Sólo emite piezas a los dos lotes del horizonte.
type Caja=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,luz?:boolean)=>void;
type Viga=(ax:number,ay:number,az:number,bx:number,by:number,bz:number,ancho:number,color:number,luz?:boolean)=>void;
export function marquesinaRuta(x:number,z:number,caja:Caja,viga:Viga){
  const marino=0x284958, crema=0xffdb9f, cobre=0xba5c42, sombra=0x623e46, turquesa=0x81c9bf;
  // Techo de esmalte con dos aleros escalonados, cenefa y remates curvos por facetas.
  caja(x,3.8,z,10.4,.48,4.3,cobre);
  caja(x,4.12,z,9.98,.16,4.0,crema);
  caja(x,3.51,z,9.96,.14,4.0,marino);
  caja(x,3.88,z+2.17,10.22,.11,.08,crema,true);
  for(const s of [-1,1]){
    caja(x+s*5.29,3.81,z,.28,.32,3.74,cobre);
    caja(x+s*5.48,3.84,z,.18,.23,3.1,crema);
  }
  // Soportes, travesaño y alas descendentes: sin letras ni mapa de textura.
  const cz=z+.78,cy=5.8;
  for(const s of [-1,1]){
    viga(x+s*.70,4.17,cz-.16,x+s*.50,5.25,cz-.16,.16,marino);
    for(let i=0;i<3;i++){
      const altura=cy+.46-i*.39,fin=3.33-i*.66;
      viga(x+s*.92,altura,cz,x+s*fin,altura+.57,cz,.30,marino);
      viga(x+s*.94,altura+.06,cz+.18,x+s*(fin-.07),altura+.58,cz+.18,.13,i===1?turquesa:crema,true);
    }
  }
  // Corona octogonal con hueco real: se reconoce en contraluz, no sólo por luces.
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4,b=a+Math.PI/4;
    const ax=x+1.14*Math.cos(a),ay=cy+1.14*Math.sin(a),bx=x+1.14*Math.cos(b),by=cy+1.14*Math.sin(b);
    viga(ax,ay,cz,bx,by,cz,.33,marino);
    viga(ax,ay,cz+.185,bx,by,cz+.185,.15,crema,true);
  }
  viga(x-.47,cy-.43,cz+.24,x+.46,cy+.46,cz+.24,.19,cobre);
  caja(x,cy,cz+.26,.30,.30,.22,turquesa,true);
  // Sombra en la cara del faldón: confiere espesor a la franja clara.
  caja(x,3.69,z+2.16,9.96,.08,.07,sombra);
}
