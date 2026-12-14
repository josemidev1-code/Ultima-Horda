import { Raycaster, Vector3, type Object3D, type Intersection } from 'three';

/** Consulta de presentación: sólo en FPS al llevar una pieza y apuntar dentro del alcance.
 * Una caché espacial evita probar el patio entero. El rayo fino prueba las mallas reales. */
export class FpsBuildSight {
  private cells = new Map<number, Object3D[]>();
  private candidates = new Set<Object3D>();
  private hits: Intersection[] = [];
  private dir = new Vector3();
  private ray = new Raycaster();
  constructor(private width: number, private height: number) {}

  add(o: Object3D, x: number, z: number, w = 1, h = 1) {
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) {
      const key = j * this.width + i;
      const list = this.cells.get(key);
      if (list) list.push(o); else this.cells.set(key, [o]);
    }
  }

  blocked(eye: Vector3, x: number, z: number) {
    const tx = Math.floor(x), tz = Math.floor(z);
    const ex = Math.floor(eye.x), ez = Math.floor(eye.z);
    const fromX = Math.max(0, Math.min(tx, ex)), toX = Math.min(this.width - 1, Math.max(tx, ex));
    const fromZ = Math.max(0, Math.min(tz, ez)), toZ = Math.min(this.height - 1, Math.max(tz, ez));
    this.candidates.clear();
    for (let j = fromZ; j <= toZ; j++) for (let i = fromX; i <= toX; i++) {
      if (i === tx && j === tz) continue; // canBuild explica la casilla apuntada
      const list = this.cells.get(j * this.width + i);
      if (list) for (const o of list) this.candidates.add(o);
    }
    if (!this.candidates.size) return false;
    this.dir.set(x - eye.x, -eye.y, z - eye.z);
    this.ray.far = this.dir.length() - 0.001;
    this.ray.set(eye, this.dir.normalize());
    for (const o of this.candidates) {
      this.hits.length = 0;
      this.ray.intersectObject(o, true, this.hits);
      if (this.hits.length) return true;
    }
    return false;
  }
}
