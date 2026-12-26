import * as T from 'three';
/** Nubes facetadas, ráfagas y ondas. El daño se decide en la simulación. */
type Estallido={x:number;z:number;r:number;t:number;color:number;giro:number;reducido:boolean};
function malla(g:T.BufferGeometry,n:number,opacidad:number) {
  const b=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:false,transparent:opacidad<1,
    depthWrite:opacidad===1,opacity:opacidad,side:T.DoubleSide,toneMapped:false}),n);
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.frustumCulled=false;b.count=0;b.visible=false;
  b.setColorAt(0,new T.Color());b.instanceColor!.setUsage(T.DynamicDrawUsage);
  return b;
}
const MAXIMOS=10;
const luz=new T.Color(0xffe6a3),limon=new T.Color(0xfff5aa),humo=[new T.Color(0x393553),new T.Color(0x694861)];
const eje=new T.Vector3(0,1,0);
export class Estallidos {
  readonly root=new T.Group();
  private bolas=malla(new T.IcosahedronGeometry(1,0),MAXIMOS*11,.93);
  private rayos=malla(new T.ConeGeometry(1,1,5),MAXIMOS*13,1);
  private anillos=malla(new T.RingGeometry(.947,1,36).rotateX(-Math.PI/2),MAXIMOS*2,.8);
  private destello=new T.PointLight(0xff9a40,0,9,2);
  private eventos:Estallido[]=[];
  private tono=new T.Color();
  private tmp=new T.Object3D();
  private direccion=new T.Vector3();
  private lotes=[this.bolas,this.rayos,this.anillos];
  constructor(){this.root.add(...this.lotes,this.destello)}
  emitir(x:number,z:number,r:number,tinte:number,reducido:boolean){
    if(this.eventos.length===MAXIMOS)this.eventos.shift();
    this.eventos.push({x,z,r,color:tinte,t:0,giro:(x*3.54+z*2.7)%6.28,reducido});
  }
  private pintar(m:T.InstancedMesh,c:T.Color){
    this.tmp.updateMatrix();m.setMatrixAt(m.count,this.tmp.matrix);m.setColorAt(m.count++,c);
  }
  avanzar(dt:number){
    for(const lote of this.lotes)lote.count=0;
    this.destello.intensity=0;
    for(let i=this.eventos.length-1;i>=0;i--){
      const e=this.eventos[i],t=e.t;e.t+=dt;
      if(t>=.74){this.eventos.splice(i,1);continue}
      const {x,z,r,color,giro}=e;
      const obj=this.tmp,cc=this.tono;
      const vida=t/.74,ancho=Math.min(1,t/.36);
      obj.quaternion.identity();
      if(t<.42){
        const s=(1-(1-ancho)**3)*r;
        cc.setHex(color).lerp(luz,.55*(1-ancho));
        obj.position.set(x,.072,z);obj.scale.set(s,1,s);
        this.pintar(this.anillos,cc);
        if(t<.21){
          obj.position.y=.081;obj.scale.multiplyScalar(.75);this.pintar(this.anillos,cc.setHex(0xfff8b5));
        }
      }
      if(e.reducido)continue;
      if(t<.29&&this.destello.intensity<23*(1-t/.29)){
        this.destello.position.set(x,1.05,z);
        this.destello.intensity=23*(1-t/.29);this.destello.distance=3.5*r;this.destello.color.setHex(color);
      }
      if(t<.26)for(let k=0;k<13;k++){
        const a=giro+k*2.4,va=k%3,fx=Math.cos(a),fz=Math.sin(a);
        const d=r*(.19+ancho*(.71+.12*va));
        this.direccion.set(fx,.19+.21*va,fz).normalize();
        obj.quaternion.setFromUnitVectors(eje,this.direccion);
        obj.position.set(x+fx*d,.34+d*(.18+.17*va),z+fz*d);
        const l=(1-t/.26)*r;
        obj.scale.set(.066*l,.83*l,.066*l);
        this.pintar(this.rayos,cc.setHex(va===1?color:0xffe77a));
      }
      obj.quaternion.identity();
      for(let j=0;j<11;j++){
        const u=(vida-.034*(j%4))*1.13;
        if(u<0||u>=1)continue;
        const a=j*2.399+giro,d=r*(.103+.14*(j%3)+.49*u);
        const y=.38+r*(.092+.18*(j%3))*Math.sin(u*Math.PI*.71)+u*.96;
        const scale=r*(.09+.24*(1-u))*(.62+.19*(j%4))*Math.min(1,3.8*(1-u));
        obj.position.set(x+Math.cos(a)*d,y,z+Math.sin(a)*d);
        obj.rotation.set(u*.8+a,a+u,0);obj.scale.set(scale,scale*1.16,scale);
        cc.setHex(color);
        if(u<.23)cc.lerp(limon,1-u/.23);
        else cc.lerp(humo[j%2],Math.min(1,(u-.23)*2.8));
        this.pintar(this.bolas,cc);
      }
    }
    for(const mesh of this.lotes){
      mesh.visible=mesh.count>0;
      if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true}
    }
  }
  limpiar(){this.eventos.length=0;this.avanzar(0)}
  liberar(){
    this.limpiar();
    for(const lote of this.lotes){lote.dispose();lote.geometry.dispose();lote.material.dispose()}
    this.destello.dispose();
  }
}
