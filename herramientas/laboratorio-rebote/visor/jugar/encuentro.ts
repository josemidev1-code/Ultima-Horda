import type {Game} from '../../../../src/sim/game';
import type {PlayerInput} from '../../../../src/sim/types';
import {iniciar,pasoConInput} from '../ensayo';

export type ModoEncuentro='disparo'|'bobina';
export type ResultadoEncuentro='enCurso'|'interrumpido'|'interceptado'|'escapado'|'fallido';
export interface Encuentro {game:Game; modo:ModoEncuentro; resultado:ResultadoEncuentro}

/** Crear solo tras el gesto de inicio. Reintentar crea un mundo limpio con la
 * misma semilla; no toca la sesión, el progreso ni las tablas de campaña. */
export function crearEncuentro(modo:ModoEncuentro):Encuentro {
  return {game:iniciar(modo==='bobina'),modo,resultado:'enCurso'};
}

/** Un tick confirmado, no una animación. Una cancelación genérica (p.ej. paso
 * obstruido) no es un acierto. La victoria por bobina espera a que el pasajero
 * vuelva al suelo, para que se vea el arco completo. */
export function avanzarEncuentro(e:Encuentro,input:PlayerInput):ResultadoEncuentro {
  if(e.resultado!=='enCurso')return e.resultado;
  const g=e.game, antes=g.state.ensayoRebote;
  if(!antes)return e.resultado='fallido';
  const fase=antes.arco.fase, id=antes.arco.lanzador;
  const vida=g.state.zombies.find(z=>z.id===id)?.hp??0;
  pasoConInput(g,input);
  const ahora=g.state.ensayoRebote;
  if(!ahora||g.state.phase==='derrota')return e.resultado='fallido';
  if(ahora.arco.fase==='aterrizado')return e.resultado='escapado';
  if(ahora.arco.fase==='cancelado') {
    const pasajeroVivo=g.state.zombies.some(z=>z.id===ahora.arco.pasajero&&z.hp>0);
    if(!pasajeroVivo)return e.resultado='fallido';
    if(fase==='retorno'&&ahora.bobina&&!ahora.bobina.cargada)return e.resultado='interceptado';
    const impacto=g.state.events.some(ev=>ev.t==='disparo'&&ev.slot===0&&ev.hit);
    const vidaActual=g.state.zombies.find(z=>z.id===id)?.hp??0;
    return e.resultado=fase==='aviso'&&impacto&&vidaActual<vida?'interrumpido':'fallido';
  }
  return e.resultado;
}
