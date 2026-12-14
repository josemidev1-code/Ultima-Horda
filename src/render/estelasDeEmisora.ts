import { BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, LineBasicMaterial, LineSegments, Vector3 } from 'three';

// Partitura visual: las marcas no buscan blancos ni deciden impactos.
const LIMITE = 96;
type Punto = { x:number; y:number; z:number };
export class EstelasDeEmisora {
  readonly mesh: LineSegments;
  private readonly geo = new BufferGeometry();
  private readonly pos = new Float32BufferAttribute(new Float32Array(LIMITE*6),3).setUsage(DynamicDrawUsage);
  private readonly col = new Float32BufferAttribute(new Float32Array(LIMITE*6),3).setUsage(DynamicDrawUsage);
  private readonly fin = new Float32Array(LIMITE);
  private n = 0;
  private readonly tinta = new Color();
  constructor() {
    this.geo.setAttribute('position',this.pos).setAttribute('color',this.col).setDrawRange(0,0);
    this.mesh = new LineSegments(this.geo,new LineBasicMaterial({vertexColors:true,transparent:true,opacity:.85,depthWrite:false}));
    this.mesh.name='Estelas confirmadas'; this.mesh.visible=false; this.mesh.frustumCulled=false;
  }
  private marca(a:Punto,b:Punto,desde:number,hasta:number,color:number,vida:number) {
    if(this.n===LIMITE) return;
    const i=this.n++, dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    this.pos.setXYZ(i*2,a.x+dx*desde,a.y+dy*desde,a.z+dz*desde);
    this.pos.setXYZ(i*2+1,a.x+dx*hasta,a.y+dy*hasta,a.z+dz*hasta);
    this.tinta.setHex(color);
    for(let j=0;j<2;j++) this.col.setXYZ(i*2+j,this.tinta.r,this.tinta.g,this.tinta.b);
    this.fin[i]=vida;
    this.actualizar(true);
  }
  trazar(arma:'pistola'|'escopeta',a:Punto,b:Punto,reducido:boolean) {
    if(arma==='pistola') this.marca(a,b,reducido?.48:.12,1,0xffe6a3,.13);
    else {
      this.marca(a,b,.30,.48,0xffa277,.15);
      if(!reducido) this.marca(a,b,.67,.91,0xffcf9a,.15);
    }
  }
  onda(origen:Punto,dx:number,dz:number,reducido:boolean) {
    const l=Math.hypot(dx,dz); if(l<.001)return;
    const a=new Vector3(), b=new Vector3();
    const punto=(v:Vector3,angulo:number)=>v.set(origen.x+Math.cos(angulo)*.21*dz/l,origen.y+Math.sin(angulo)*.21,origen.z-Math.cos(angulo)*.21*dx/l);
    // Dos paréntesis turquesa, abiertos alrededor del centro. Sin expansión ni destello.
    const pasos=reducido?2:4;
    for(const lado of [0,Math.PI]) for(let j=0;j<pasos;j++) {
      const t=lado-.82+1.64*j/pasos;
      this.marca(punto(a,t),punto(b,t+1.64/pasos),0,1,0x71ece1,.20);
    }
  }
  avanzar(dt:number) {
    let dst=0;
    for(let i=0;i<this.n;i++) {
      const restante=this.fin[i]-dt;
      if(restante<=0) continue;
      if(dst!==i) for(const buf of [this.pos,this.col]) buf.array.copyWithin(dst*6,i*6,i*6+6);
      this.fin[dst++]=restante;
    }
    const cambio=this.n!==dst; this.n=dst;
    if(cambio)this.actualizar(true);
  }
  limpiar(){this.n=0;this.actualizar(false);}
  private actualizar(sucio:boolean) {
    this.mesh.visible=this.n>0; this.geo.setDrawRange(0,this.n*2);
    if(sucio) this.pos.needsUpdate=this.col.needsUpdate=true;
  }
}
