// Señalización optativa del ensayo: no crea personajes, colisiones ni eventos.
import { Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial,
  Quaternion, Vector3, type Scene } from 'three';
import { ModeloLanzador, type AnclaLanzador } from './reboteModelo';
import { poseRebote, REBOTE } from '../sim/rebote';
import type { GameState } from '../sim/types';

const up = new Vector3(0, 1, 0);
const amber = new Color(0xffcb70), outward = new Color(0x75eeff), back = new Color(0xfca6e0);
const coil = new Color(0x97ffbc), spent = new Color(0x87919b);
const base = .055;

/** Actualizar después de sincronizar el renderer; su reloj es exclusivamente el snapshot.
 * Una sola llamada de dibujo y cero modelos/cuerpos superpuestos a los del renderer. */
export class ReboteVisual {
  private readonly mesh = new InstancedMesh(new CylinderGeometry(1,1,1,6),
    new MeshBasicMaterial({toneMapped:false}), 72);
  private readonly mid = new Vector3();
  private readonly axis = new Vector3();
  private readonly size = new Vector3();
  private readonly rot = new Quaternion();
  private readonly matrix = new Matrix4();
  private count = 0;
  private disposed = false;

  private readonly lanzador?: ModeloLanzador;
  constructor(scene: Scene, ancla?:AnclaLanzador) {
    if(ancla)this.lanzador=new ModeloLanzador(ancla);
    this.mesh.name = 'ensayo-rebote-senales';
    this.mesh.count = 0; this.mesh.visible = false;
    // Un lote diminuto con bounds que cambian al reinstanciar un ensayo.
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  private line(x:number,y:number,z:number,X:number,Y:number,Z:number,r:number,c:Color) {
    this.axis.set(X-x,Y-y,Z-z);
    const length=this.axis.length();
    if(length<.0001)return;
    this.rot.setFromUnitVectors(up,this.axis.multiplyScalar(1/length));
    this.matrix.compose(this.mid.set((x+X)/2,(y+Y)/2,(z+Z)/2),this.rot,this.size.set(r,length,r));
    this.mesh.setMatrixAt(this.count,this.matrix);
    this.mesh.setColorAt(this.count++,c);
  }

  /** Opciones de preparación: objetivo y bobina son índices de casilla (sin +.5). */
  update(state: GameState, opciones?: { objetivo?: {x:number;y:number}; bobina?: {x:number;y:number}|null; lanzador?:number }) {
    if(this.disposed)return;
    this.lanzador?.update(state,opciones?.lanzador);
    const e=state.ensayoRebote;
    this.count=0;
    const targetCell=opciones?.objetivo;
    if(!e&&targetCell){
      const x=targetCell.x+.5,z=targetCell.y+.5;
      for(const sx of [-1,1])for(const sz of [-1,1]){
        const X=x+sx*.43,Z=z+sz*.43;
        this.line(X-.22*sx,base,Z,X,base,Z,.032,amber);
        this.line(X,base,Z-.22*sz,X,base,Z,.032,amber);
      }
    }
    if(e){
      const r=e.arco, o=r.origen, d=r.destino, returning=r.fase==='retorno';
      const dx=d.x-o.x, dz=d.y-o.y, length=Math.hypot(dx,dz)||1;
      const ux=dx/length, uz=dz/length, tint=r.fase==='aviso'?amber:returning?back:outward;
      const live=r.fase==='vuelo'||returning||r.fase==='aviso';
      if(live){
        // La proyección de la parábola es discontinua para no parecer un obstáculo sólido.
        for(let i=0;i<12;i++){
          const a=i/12,b=(i+.66)/12;
          this.line(o.x+a*dx,base+4*REBOTE.altura*a*(1-a),o.y+a*dz,
            o.x+b*dx,base+4*REBOTE.altura*b*(1-b),o.y+b*dz,.022,tint);
        }
        const target=returning?o:d;
        // Destino marcado por cuatro esquinas bajas: se sigue viendo el suelo.
        for(const x of [-1,1])for(const z of [-1,1]){
          const X=target.x+x*.34,Z=target.y+z*.34;
          this.line(X-x*.15,base,Z,X,base,Z,.025,tint);
          this.line(X,base,Z-z*.15,X,base,Z,.025,tint);
        }
        const p=poseRebote(r), sign=returning?-1:1, h=base+p.altura;
        if(r.fase!=='aviso'){
          // Retorno = chevrón doble en el sentido inverso. Se distingue sin ver color.
          for(let i=0;i<(returning?2:1);i++){
            const X=p.x-i*.18*ux*sign,Z=p.y-i*.18*uz*sign;
            for(const s of [-1,1])this.line(X-.19*ux*sign+s*.13*uz,h,Z-.19*uz*sign-s*.13*ux,
              X,h,Z,.035,tint);
          }
        }
      }
    }
    const pre=opciones?.bobina;
    const b=e?e.bobina:pre?{x:pre.x+.5,y:pre.y+.5,cargada:true}:null;
    if(b){
      const c=b.cargada?coil:spent;
      for(const sign of [-1,1]){
        const x=b.x+.21*sign;
        this.line(x,base,b.y,x,.38,b.y,.041,c);
        this.line(x,.38,b.y,x-sign*.09,.44,b.y,.029,c);
      }
      if(b.cargada){
        // Espira ascendente + pulso vertical estático, sin destellos rápidos.
        for(let i=0;i<12;i++){
          const a=i*Math.PI/4,beta=a+Math.PI/4;
          this.line(b.x+.16*Math.cos(a),base+i*.021,b.y+.16*Math.sin(a),
            b.x+.16*Math.cos(beta),base+(i+1)*.021,b.y+.16*Math.sin(beta),.02,c);
        }
        this.line(b.x,.43,b.y,b.x,.85,b.y,.017,c);
      }
    }
    this.mesh.count=this.count; this.mesh.visible=this.count>0;
    this.mesh.instanceMatrix.needsUpdate=true;
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
  }

  dispose() {
    if(this.disposed)return;
    this.disposed=true;this.lanzador?.dispose();this.mesh.removeFromParent();this.mesh.dispose();
    this.mesh.geometry.dispose();this.mesh.material.dispose();
  }
}
