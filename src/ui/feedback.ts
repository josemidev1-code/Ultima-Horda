import type { GameConfig, PieceKind, WeaponKind } from '../config';
import type { GameState, PlayerState } from '../sim/types';

const directions = ['Delante', 'Delante a la derecha', 'Derecha', 'Detrás a la derecha', 'Detrás', 'Detrás a la izquierda', 'Izquierda', 'Delante a la izquierda'];

export function teammateLine(me: Pick<PlayerState, 'x' | 'y' | 'aim'>, other: Pick<PlayerState, 'x' | 'y'>, viewYaw = me.aim): string {
  const dx = other.x - me.x, dy = other.y - me.y;
  const distance = Math.round(Math.hypot(dx, dy));
  if (distance <= 1) return 'A tu lado';
  const sector = Math.round((Math.atan2(dy, dx) - viewYaw) / (Math.PI / 4));
  return directions[((sector % 8) + 8) % 8] + ' · ' + distance + ' casillas';
}

export function equipmentLine(cfg: GameConfig, active: WeaponKind | PieceKind, scrap: number, upgrades: GameState['upgrades'], ammo?: PlayerState['ammo']): string {
  if (active in cfg.armas) {
    const rounds = ammo?.[active as WeaponKind];
    if (rounds === undefined) return 'Esperando estado del jugador';
    return rounds < 0 ? '∞ · Munición ilimitada' : rounds === 0 ? 'Sin munición · 1 para pistola' : rounds + (rounds === 1 ? ' disparo' : ' disparos');
  }
  const piece = cfg.piezas[active as PieceKind];
  if (piece.requiere && !upgrades[piece.requiere]) return 'Desbloquea: ' + cfg.mejoras[piece.requiere].nombre;
  return scrap < piece.coste ? 'Faltan ' + (piece.coste - scrap) + ' de chatarra' : piece.coste + ' de chatarra · Clic para colocar';
}
