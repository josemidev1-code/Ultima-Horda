import type { Phase } from '../sim/types';

export type MissionScreen = 'menu' | 'vestibulo' | 'pausa' | 'mejora' | Phase;
export function fieldState(phase: Phase, choosingUpgrade: boolean): MissionScreen {
  return phase === 'preparacion' && choosingUpgrade ? 'mejora' : phase;
}

export function pausePanel(online: boolean): string {
  return `<section class="card panel mission-break">
    <div class="panel-tag">CONTROL DE MISIÓN</div>
    <h1>${online ? 'CONTROL EN' : 'PARTIDA EN'} <span>PAUSA</span></h1>
    <p class="panel-lead">${online ? 'La partida sigue en curso. Tu compañero puede seguir jugando.' : 'El tiempo de la partida está detenido.'}</p>
    <button class="btn" type="button" id="resume">${online ? 'Reanudar controles' : 'Reanudar partida'}</button>
    <small class="panel-hint">P o Esc: volver. En primera persona, haz clic en el juego para recuperar el ratón.</small>
    <div id="breakSettings"></div>
    <button class="btn alt" type="button" id="leaveMatch">${online ? 'Abandonar sala y volver al menú' : 'Terminar partida y volver al menú'}</button>
  </section>`;
}
