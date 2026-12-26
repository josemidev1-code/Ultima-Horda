// Tipos del estado de partida. Todo es JSON serializable para poder enviarlo por red.
import type { AlijoId, AlijoPatio } from './alijoPatio';
import type { PieceKind, UpgradeId, WeaponKind, ZombieKind } from '../config';

export type Phase = 'preparacion' | 'oleada' | 'victoria' | 'derrota';

export interface PlayerState {
  id: string;
  slot: number; // 0 = anfitrión / jugador 1, 1 = invitado / jugador 2
  x: number;
  y: number;
  aim: number; // ángulo en radianes sobre el plano (x, y)
  cooldown: number;
  weapon: WeaponKind;
  /** Munición de cada arma (-1 = infinita). */
  ammo: Record<WeaponKind, number>;
  recarga?: number;
}

export interface RocketState {
  id: number;
  slot: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  dist: number;
}

export interface ZombieState {
  lanzamientoUsado?: true;
  id: number;
  kind: ZombieKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackCd: number;
  /** Preparación de golpe en segundos. -1 = radio; si no, índice de la pieza bloqueante. */
  windup?: { remaining: number; duration: number; target: number };
  /** Qué está haciendo: andar, golpear barricada o golpear radio. */
  mode: 'andar' | 'barricada' | 'radio';
  slowed: boolean;
  /** Segundos de ralentización que le quedan (sigue pegajoso al salir de la trampa). */
  slowTimer: number;
  heading: number;
  /** Un hinchado que ha reventado solo (no da chatarra). */
  selfDestruct?: boolean;
}

export interface PieceState {
  sos?: import('./baliza').BalizaSOS;
  kind: PieceKind;
  hp: number;
  /** Jugador que la colocó (slot). */
  owner: number;
  /** Identidad efímera de sala; una plaza reutilizada no hereda la propiedad. */
  builderId?: string;
  /** Torreta: tiempo hasta el siguiente disparo y hacia dónde apunta. */
  cd?: number;
  aim?: number;
}

export type GameEvent =
  | { t: 'explosivo'; origen:'granada'|'mina'|'racimo'|'farero'; x:number; y:number; r:number; impactos:number }
  | { t: 'racha'; cantidad:number }
  | { t: 'minaArmada'; x:number; y:number }
  | { t: 'jefe'; estado:'llega'|'carga'|'aturdido'|'cae'; x:number; y:number }
  | { t: 'recarga'; slot:number; fin:boolean }
  | { t: 'avisoLanzador'; x: number; y: number }
  | { t: 'alijo'; id: AlijoId; slot: number }
  | { t: 'disparo'; slot: number; weapon: WeaponKind; x1: number; y1: number; x2: number; y2: number; hit: boolean }
  | { t: 'explosion'; x: number; y: number; r: number }
  | { t: 'sinMunicion'; slot: number }
  | { t: 'muerte'; id: number; kind: ZombieKind; x: number; y: number }
  | { t: 'golpe'; target: 'radio' | 'barricada'; x: number; y: number }
  | { t: 'construido'; cell: number; kind: PieceKind; slot: number }
  | { t: 'desmontado'; cell: number; kind: PieceKind; slot: number; refund: number }
  | { t: 'roto'; cell: number }
  | { t: 'oleada'; n: number; jefe: boolean }
  | { t: 'mejora'; id: UpgradeId; slot: number }
  | { t: 'torreta'; x1: number; y1: number; x2: number; y2: number; hit: boolean }
  | { t: 'revienta'; x: number; y: number; r: number }
  | { t: 'fin'; victoria: boolean };

export interface GameState {
  fuerte?: import('./fuerte').EstadoFuerte;
  alijo?: AlijoPatio;
  /** Solo encuentro de laboratorio optativo; ausente en campaña. */
  ensayoRebote?: {
    arco: import('./rebote').Rebote;
    vidaLanzador: number;
    bobina: { id: number; x: number; y: number; cargada: boolean } | null;
  };
  time: number;
  phase: Phase;
  phaseTimer: number;
  /** Índice de la oleada actual (en preparación: la próxima). */
  wave: number;
  scrap: number;
  radioHp: number;
  radioMax: number;
  /** Nivel de cada mejora de equipo. */
  upgrades: Partial<Record<UpgradeId, number>>;
  /** Mejoras ofrecidas ahora (null si no hay que elegir). */
  offer: UpgradeId[] | null;
  /** Slots de los jugadores que han pulsado "listo" en esta preparación. */
  ready: number[];
  players: PlayerState[];
  zombies: ZombieState[];
  rockets: RocketState[];
  /** Piezas colocadas, indexadas por número de casilla (y * ancho + x). */
  pieces: Record<number, PieceState>;
  spawnQueue: ZombieKind[];
  spawnTimer: number;
  nextZombieId: number;
  rng: number;
  kills: number;
  /** Aumenta cada vez que cambia lo que bloquea el paso; invalida los caminos. */
  gridVersion: number;
  events: GameEvent[];
}

export interface PlayerInput {
  /** Dirección de movimiento en el plano, sin normalizar. */
  mx: number;
  my: number;
  aim: number;
  shoot: boolean;
  weapon?: WeaponKind;
  alcanceGranada?: number;
}

export type Command =
  | { t:'recargar'; slot:number }
  | { t: 'alijo'; slot: number; wave: number; id: AlijoId }
  | { t: 'desmontar'; slot: number; cx: number; cy: number }
  | { t: 'construir'; slot: number; kind: PieceKind; cx: number; cy: number }
  | { t: 'listo'; slot: number } // empezar la oleada sin esperar (cuando todos están listos)
  | { t: 'mejora'; slot: number; id: UpgradeId }
  | { t: 'reiniciar' };

export type BuildBlock = 'fuera' | 'ocupado' | 'chatarra' | 'fase' | 'bloqueada' | 'vacia' | 'ajena' | 'lejos';
