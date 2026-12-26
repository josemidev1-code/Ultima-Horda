import type { Game } from '../sim/game';
import type { PieceKind } from '../config';

/** Pronóstico de las rutas actuales de comunes. Nunca valida, compra ni impide construir. */
export function guiaTrampas(game: Game, tipo: PieceKind, x: number, y: number): string {
  if (tipo !== 'pinchos' && tipo !== 'ralentizador') return '';
  const primero = tipo === 'ralentizador';
  const pareja = primero ? 'pinchos' : 'ralentizador';
  let enRuta = false, inversa = false;
  for (const inicio of game.map.spawns) {
    const camino = game.predictRoute('comun', inicio.x, inicio.y);
    const i = camino.findIndex(c => c.x === x && c.y === y);
    if (i < 0) continue;
    enRuta = true;
    const paso = primero ? 1 : -1;
    const buena = camino[i + paso], otra = camino[i - paso];
    if (buena && game.pieceAt(buena.x,buena.y)?.kind === pareja)
      return 'Buen orden · +25 % de daño mientras dure el pegamento.';
    if (otra && game.pieceAt(otra.x,otra.y)?.kind === pareja) inversa = true;
  }
  if (!enRuta) return 'Por aquí no pasan los comunes según la ruta prevista.';
  if (inversa) return 'Orden invertido · el freno debe ir antes de los pinchos.';
  return primero ? 'En ruta · pon pinchos justo después, hacia la radio.'
    : 'En ruta · pon el ralentizador justo antes, hacia la entrada.';
}
