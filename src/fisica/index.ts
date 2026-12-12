// La sesión del invitado no carga el WASM ni mantiene una segunda autoridad de colisiones.
import type { Game, PlayerResolver } from '../sim/game';

export interface PlayerPhysics { move: PlayerResolver; dispose(): void }
export type PhysicsFactory = (game: Game) => PlayerPhysics;

let ready: Promise<PhysicsFactory> | undefined;
export function loadPhysics(): Promise<PhysicsFactory> {
  return ready ??= import('./world').then(m => m.initialize()).catch(e => { ready = undefined; throw e; });
}
