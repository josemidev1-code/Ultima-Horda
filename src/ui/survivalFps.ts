import type { YardMap } from '../sim/grid';

type Point = { x: number; y: number };
export const BUILD_REACH = 7; // límite de interacción existente; no altera las reglas de la simulación
export const OPENING_PITCH = -0.32;

/** Nunca convertir en disparo/orden el gesto físico que dio permiso al ratón. */
export class FirstClickGate {
  private capturedPress = -1;
  read(fps: boolean, looking: boolean, press: number, clicked: boolean, held: boolean) {
    const capture = fps && !looking && clicked;
    if (capture) this.capturedPress = press;
    const consumed = (fps && !looking) || press === this.capturedPress;
    return { capture, clicked: !consumed && clicked, held: !consumed && held };
  }
}

/** Enfoca una entrada real. Evita mirar a una pared inmediata; entre empates prefiere la más cercana. */
export function openingHeading(map: YardMap, me: Point) {
  let best = -Infinity, yaw = -Math.PI / 2;
  for (const gate of map.gates) {
    const dx = gate.x + 0.5 - me.x, dy = gate.y + 0.5 - me.y;
    const dist = Math.hypot(dx, dy);
    if (!dist) continue;
    let clear = 0;
    for (let d = 0.5; d <= Math.min(7, dist); d += 0.5) {
      if (map.staticBlocked(Math.floor(me.x + d * dx / dist), Math.floor(me.y + d * dy / dist))) break;
      clear = d;
    }
    const score = clear * 100 - dist;
    if (score > best) { best = score; yaw = Math.atan2(dy, dx); }
  }
  return yaw;
}

/** Clasifica el punto real del raycast, sin acercar ni sustituir el objetivo. */
export function buildAim(pick: Point | null, me: Point | undefined) {
  if (!me) return { state: 'waiting' as const };
  if (!pick) return { state: 'no-ground' as const };
  const distance = Math.hypot(pick.x - me.x, pick.y - me.y);
  return { state: distance > BUILD_REACH ? 'too-far' as const : 'target' as const, distance };
}

export function rangeLabel(distance: number) {
  // Evita que una distancia apenas superior al máximo se anuncie como una casilla válida.
  return Math.min(999, Math.ceil(distance * 10) / 10).toLocaleString('es') + ' / ' + BUILD_REACH + ' casillas';
}
