// Laboratorio optativo de Game, no conectado a las oleadas. El host es el único escritor.
// Un estado activo reserva su pasajero, el suelo de origen y el de destino: la integración deberá excluir
// ese id de movimiento, empujones, ataques y activaciones de casilla hasta el final.
// Los clientes dibujan poseRebote(snapshot); nunca vuelven a elegir el pasajero.
import type { YardMap } from './grid';
import type { ZombieState } from './types';

export const REBOTE = { aviso: 72, vuelo: 36, altura: 1.65, alcanceBobina: 2, hz: 60 } as const;
type Punto = { x: number; y: number };
type Actor = Pick<ZombieState, 'id' | 'hp' | 'kind' | 'x' | 'y'>;
export interface CampoRebote {
  mapa: YardMap;
  barricada(x: number, y: number): boolean;
  ocupado(x: number, y: number): boolean; // incluye otras reservas y estructuras, excluye la reserva propia
}
export interface Rebote {
  fase: 'aviso' | 'vuelo' | 'retorno' | 'cancelado' | 'aterrizado';
  tick: number;
  lanzador: number;
  pasajero: number;
  origen: Punto;
  destino: Punto;
}
function libre(c: CampoRebote, x: number, y: number) {
  return x > 0 && y > 0 && x < c.mapa.w - 1 && y < c.mapa.h - 1 && !c.mapa.staticBlocked(x, y);
}
function corredor(c: CampoRebote, origen: Punto, destino: Punto) {
  const x = Math.floor(origen.x), y = Math.floor(origen.y);
  const a = Math.floor(destino.x), b = Math.floor(destino.y);
  const m = (x + a) / 2, n = (y + b) / 2;
  return libre(c,x,y) && libre(c,m,n) && libre(c,a,b) && c.barricada(m,n) && !c.ocupado(a,b) && !c.barricada(a,b);
}
/** El director de IA proporciona dirección cardinal, hacia una defensa concreta. */
export function prepararRebote(c: CampoRebote, lanzador: Punto & { id: number }, candidatos: readonly Actor[],
  dx: number, dy: number, reservados: ReadonlySet<number>, cercano=false): Rebote | null {
  if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return null;
  let elegido: Rebote | null = null;
  for (const z of candidatos) {
    if (z.hp <= 0 || z.id === lanzador.id || reservados.has(z.id) || (z.kind !== 'comun' && z.kind !== 'corredor')) continue;
    // Ambos deben compartir suelo, no alcanzarse a través de una pared.
    const ax=Math.floor(lanzador.x),ay=Math.floor(lanzador.y),bx=Math.floor(z.x),by=Math.floor(z.y);
    if(ax!==bx||ay!==by){
      // Ayuda de campaña: un corredor de suelo conectado, sin atravesar el obstáculo.
      // El ayudante debe estar en el mismo lado de la defensa que el pasajero.
      if(!cercano||Math.hypot(z.x-lanzador.x,z.y-lanzador.y)>2.6||
        Math.abs(ax-bx)+Math.abs(ay-by)>2||(ax-bx)*dx+(ay-by)*dy>0)continue;
      const libreAyuda=(x:number,y:number)=>libre(c,x,y)&&!c.ocupado(x,y)&&!c.barricada(x,y);
      const mx=ax+Math.sign(bx-ax),my=ay+Math.sign(by-ay);
      if(!libreAyuda(bx,by)||!(ax!==bx&&libreAyuda(mx,ay)||ay!==by&&libreAyuda(ax,my)))continue;
    }
    const origen = { x: z.x, y: z.y };
    const destino = { x: Math.floor(z.x) + 2 * dx + .5, y: Math.floor(z.y) + 2 * dy + .5 };
    if (corredor(c, origen, destino) && (!elegido || z.id < elegido.pasajero))
      elegido = { fase: 'aviso', tick: 0, lanzador: lanzador.id, pasajero: z.id, origen, destino };
  }
  return elegido;
}
/** Paso fijo host. Un impacto no letal también interrumpe el aviso. En vuelo
 * una bobina cargada cubre su columna vertical; al interceptar, el pasajero
 * recorre el mismo arco al revés hasta el origen reservado. El host consume el
 * ID devuelto una vez, antes de avanzar otro lanzamiento. Si muere el pasajero,
 * el host lo retira en su pose actual (no dibujar otro cuerpo en el origen).
 * Conserva ambas reservas hasta estado terminal; aplicar movimiento terrestre
 * y efectos de casilla de nuevo solo a partir del tick siguiente. */
export function pasoRebote(r: Rebote, c: CampoRebote, lanzadorVivo: boolean, pasajeroVivo: boolean,
  bobinas: readonly (Punto & { id: number })[], impactoEnLanzador = false): { estado: Rebote; consume: number | null } {
  if (r.fase === 'cancelado' || r.fase === 'aterrizado') return { estado: r, consume: null };
  if (!pasajeroVivo || (r.fase === 'aviso' && (!lanzadorVivo || impactoEnLanzador || !corredor(c,r.origen,r.destino))))
    return { estado: { ...r, fase: 'cancelado' }, consume: null };
  if (r.fase === 'retorno') {
    const tick = Math.max(0, r.tick - 1);
    return { estado: { ...r, fase: tick ? 'retorno' : 'cancelado', tick }, consume: null };
  }
  const tick = r.tick + 1;
  if (r.fase === 'aviso' && tick === REBOTE.aviso) return { estado: { ...r, fase: 'vuelo', tick: 0 }, consume: null };
  if (r.fase === 'vuelo') {
    if (tick === REBOTE.vuelo) {
      const x = Math.floor(r.destino.x), y = Math.floor(r.destino.y);
      if (!libre(c,x,y) || c.ocupado(x,y) || c.barricada(x,y)) return { estado: { ...r, fase: 'retorno' }, consume: null };
      return { estado: { ...r, fase: 'aterrizado', tick }, consume: null };
    }
    const siguiente = { ...r, tick };
    const pos = poseRebote(siguiente);
    let consume: number | null = null;
    for (const b of bobinas) if ((consume === null || b.id < consume) &&
      Math.hypot(b.x-pos.x,b.y-pos.y) <= REBOTE.alcanceBobina) consume = b.id;
    if (consume !== null) return { estado: { ...siguiente, fase: 'retorno' }, consume };
  }
  return { estado: { ...r, tick }, consume: null };
}
export function poseRebote(r: Rebote) {
  const t = (r.fase === 'vuelo' || r.fase === 'retorno') ? r.tick / REBOTE.vuelo : r.fase === 'aterrizado' ? 1 : 0;
  return { x: r.origen.x + (r.destino.x-r.origen.x)*t, y: r.origen.y + (r.destino.y-r.origen.y)*t,
    altura: 4 * REBOTE.altura * t * (1-t) };
}
