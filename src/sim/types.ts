// Tipos del estado de partida. Todo es JSON serializable para poder enviarlo por red.
import type { PieceKind, ZombieKind } from '../config';

export type Phase = 'preparacion' | 'oleada' | 'victoria' | 'derrota';

export interface PlayerState {
  id: string;
  slot: number; // 0 = anfitrión / jugador 1, 1 = invitado / jugador 2
  x: number;
  y: number;
  aim: number; // ángulo en radianes sobre el plano (x, y)
  cooldown: number;
}

export interface ZombieState {
  id: number;
  kind: ZombieKind;
  x: number;
  y: number;
  hp: number;
  attackCd: number;
  /** Qué está haciendo: andar, golpear barricada o golpear radio. */
  mode: 'andar' | 'barricada' | 'radio';
  slowed: boolean;
  /** Segundos de ralentización que le quedan (sigue pegajoso al salir de la trampa). */
  slowTimer: number;
  heading: number;
}

export interface PieceState {
  kind: PieceKind;
  hp: number;
  /** Jugador que la colocó (slot). */
  owner: number;
}

export type GameEvent =
  | { t: 'disparo'; slot: number; x1: number; y1: number; x2: number; y2: number; hit: boolean }
  | { t: 'muerte'; id: number; kind: ZombieKind; x: number; y: number }
  | { t: 'golpe'; target: 'radio' | 'barricada'; x: number; y: number }
  | { t: 'construido'; cell: number; kind: PieceKind; slot: number }
  | { t: 'roto'; cell: number }
  | { t: 'oleada'; n: number }
  | { t: 'fin'; victoria: boolean };

export interface GameState {
  time: number;
  phase: Phase;
  phaseTimer: number;
  /** Índice de la oleada actual (en preparación: la próxima). */
  wave: number;
  scrap: number;
  radioHp: number;
  players: PlayerState[];
  zombies: ZombieState[];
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
}

export type Command =
  | { t: 'construir'; slot: number; kind: PieceKind; cx: number; cy: number }
  | { t: 'listo' } // empezar la oleada sin esperar
  | { t: 'reiniciar' };

export type BuildBlock = 'fuera' | 'ocupado' | 'chatarra' | 'fase';
