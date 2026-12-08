import { Vector3 } from 'three';

export const TACTICAL_FOV = 40;
// Desde el sureste: suficiente sesgo para ver dos caras, sin ocultar el tablero tras los muros.
const azimuth = Math.PI / 8;
const elevation = 53 * Math.PI / 180;
const sx = Math.sin(azimuth), cz = Math.cos(azimuth);
const away = new Vector3(sx * Math.cos(elevation), Math.sin(elevation), cz * Math.cos(elevation));
const right = new Vector3(cz, 0, -sx);
const up = new Vector3().crossVectors(away, right);
export const TACTICAL_FORWARD = Math.atan2(-cz, -sx);

export function tacticalMove(x: number, y: number) {
  return { x: x * cz + y * sx, y: -x * sx + y * cz };
}

/** Encuadre de las ocho esquinas del volumen jugable; se calcula sólo al cambiar de tamaño/mapa. */
export function frameYard(w: number, h: number, aspect: number) {
  const target = new Vector3(w / 2, 1.5, h / 2);
  const tanY = Math.tan(TACTICAL_FOV * Math.PI / 360);
  const tanX = tanY * Math.max(0.05, aspect);
  let distance = 1;
  for (const x of [0, w]) for (const z of [0, h]) for (const y of [0, 3]) {
    const off = new Vector3(x, y, z).sub(target);
    const depth = off.dot(away);
    // z de cámara = distancia - proyección en la dirección del ojo.
    distance = Math.max(distance, depth + Math.abs(off.dot(right)) / (tanX * 0.92),
      depth + Math.abs(off.dot(up)) / (tanY * 0.87));
  }
  return { target, eye: target.clone().addScaledVector(away, distance), distance,
    far: Math.max(200, distance + Math.hypot(w, h) + 32) };
}
