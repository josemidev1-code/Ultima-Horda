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

/** Poder de compra del fondo común, no inventario ni permiso de colocación. */
export function buildBudget(cfg: GameConfig, kind: PieceKind, scrap: number, upgrades: GameState['upgrades']) {
  const piece = cfg.piezas[kind];
  if (piece.requiere && !upgrades[piece.requiere]) {
    return { price: 'mejora', badge: '', label: 'Desbloquea: ' + cfg.mejoras[piece.requiere].nombre, locked: true };
  }
  const missing = piece.coste - scrap;
  if (missing > 0) {
    const price = (missing === 1 ? 'Falta ' : 'Faltan ') + missing;
    return { price, badge: '', label: price + ' de chatarra', locked: false };
  }
  const count = Math.floor(scrap / piece.coste);
  return {
    price: String(piece.coste), badge: count > 99 ? '×99+' : '×' + count,
    label: 'Saldo para ' + count + (count === 1 ? ' pieza' : ' piezas'), locked: false,
  };
}

export function equipmentLine(cfg: GameConfig, active: WeaponKind | PieceKind, scrap: number, upgrades: GameState['upgrades'], ammo?: Partial<PlayerState['ammo']>): string {
  if (active in cfg.armas) {
    const rounds = ammo?.[active as WeaponKind];
    if (rounds === undefined) return 'Esperando estado del jugador';
    if(cfg.fuerte && active==='metralleta')return rounds+' en cargador · R recargar';
    if(cfg.fuerte && rounds===0)return 'Sin munición · 1 para metralleta';
    return rounds < 0 ? '∞ · Munición ilimitada' : rounds === 0 ? 'Sin munición · 1 para pistola' : rounds + (rounds === 1 ? ' disparo' : ' disparos');
  }
  const budget = buildBudget(cfg, active as PieceKind, scrap, upgrades);
  return budget.badge ? budget.price + ' de chatarra · Clic para colocar' : budget.label;
}
