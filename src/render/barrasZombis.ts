import { DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';

/** Indicadores enfrentados a cámara: un único dibujo para todos los zombis heridos. */
export class BarrasZombis {
  readonly grupo = new Group();
  private readonly geometria = new PlaneGeometry(.7,.07);
  private readonly material = new MeshBasicMaterial({color:0xff4040,depthTest:false});
  private readonly matriz = new Matrix4();
  private readonly posicion = new Vector3();
  private readonly escala = new Vector3(1,1,1);
  private lote: InstancedMesh;
  constructor(capacidad=32) {
    this.lote=this.crear(Math.max(1,capacidad));
  }
  private crear(capacidad:number) {
    const mesh=new InstancedMesh(this.geometria,this.material,capacidad);
    mesh.name='barras-zombis';mesh.count=0;mesh.visible=false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);mesh.renderOrder=10;
    // Unidades pequeñas, repartidas por todo el tablero y en movimiento.
    mesh.frustumCulled=false;this.grupo.add(mesh);return mesh;
  }
  limpiar() {
    this.lote.count=0;this.lote.visible=false;
  }
  agregar(origen:Vector3,bruto:boolean,fraccion:number,camara:Quaternion) {
    if(fraccion>=.999||fraccion<=0)return;
    const i=this.lote.count;
    if(i===this.lote.instanceMatrix.count) {
      const viejo=this.lote;
      this.lote=this.crear(i*2);
      this.lote.instanceMatrix.array.set(viejo.instanceMatrix.array);
      this.grupo.remove(viejo);viejo.dispose();
    }
    this.posicion.copy(origen);this.posicion.y+=bruto?2.4:1.9;
    this.escala.x=fraccion;
    this.lote.setMatrixAt(i,this.matriz.compose(this.posicion,camara,this.escala));
    this.lote.count=i+1;
  }
  terminar() {
    this.lote.visible=this.lote.count>0;
    if(this.lote.visible)this.lote.instanceMatrix.needsUpdate=true;
  }
}
