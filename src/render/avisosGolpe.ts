import {
  BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Group,
  InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3,
} from 'three';

// Punta orientada hacia el centro. El borde comparte plano y no solapa el relleno.
function punta() {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute([
    0,0,0, -.22,.175,0, -.22,-.175,0,
    -.055,0,0, -.19,.11,0, -.19,-.11,0,
  ], 3));
  const borde = new Color(0x291832).toArray();
  const ambar = new Color(0xffbf35).toArray();
  geo.setAttribute('color', new Float32BufferAttribute([
    ...borde,...borde,...borde, ...ambar,...ambar,...ambar,
  ], 3));
  geo.setIndex([0,1,4,0,4,3, 1,2,5,1,5,4, 2,0,3,2,3,5, 3,4,5]);
  return geo;
}

/** Dos señales por preparación confirmada, un único dibujo para toda la horda. */
export class AvisosGolpe {
  readonly grupo = new Group();
  private readonly geometria = punta();
  private readonly material = new MeshBasicMaterial({
    vertexColors: true, toneMapped: false, depthTest: true, depthWrite: false,
  });
  private readonly matriz = new Matrix4();
  private readonly posicion = new Vector3();
  private readonly giro = new Quaternion();
  private readonly mediaVuelta = new Quaternion(0,0,1,0);
  private readonly escala = new Vector3(1,1,1);
  private lote = this.crear(64);

  private crear(capacidad: number) {
    const mesh = new InstancedMesh(this.geometria, this.material, capacidad);
    mesh.name = 'avisos-golpe';
    mesh.count = 0;
    mesh.visible = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.renderOrder = 9;
    this.grupo.add(mesh);
    return mesh;
  }

  limpiar() {
    this.lote.count = 0;
    this.lote.visible = false;
  }

  agregar(origen: Vector3, bruto: boolean, progreso: number, camara: Quaternion, reducido: boolean) {
    if (!Number.isFinite(progreso)) return;
    const i = this.lote.count;
    if (i === this.lote.instanceMatrix.count) {
      const viejo = this.lote;
      this.lote = this.crear(i * 2);
      this.lote.instanceMatrix.array.set(viejo.instanceMatrix.array);
      this.grupo.remove(viejo);
      viejo.dispose();
    }
    const t = reducido ? 1 : Math.max(0, Math.min(1, progreso));
    // Dejar libre la barra de vida (±0,35) y el rostro en ambas cámaras.
    const distancia = .40 + .19 * (1 - t*t);
    for (let lado = 0; lado < 2; lado++) {
      this.posicion.set(lado ? distancia : -distancia, 0, 0).applyQuaternion(camara).add(origen);
      this.posicion.y += bruto ? 2.4 : 1.9;
      this.giro.copy(camara);
      if (lado) this.giro.multiply(this.mediaVuelta);
      this.lote.setMatrixAt(i + lado, this.matriz.compose(this.posicion, this.giro, this.escala));
    }
    this.lote.count = i + 2;
  }

  terminar() {
    this.lote.visible = this.lote.count > 0;
    if (this.lote.visible) this.lote.instanceMatrix.needsUpdate = true;
  }
}
