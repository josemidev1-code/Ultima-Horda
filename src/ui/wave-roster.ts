import type { WaveDef, ZombieKind } from '../config';
import { icon, type IconId } from './icons';

const roster = {
  comun: ['Común', 'Comunes', 'zombi'],
  corredor: ['Corredor', 'Corredores', 'corredor'],
  bruto: ['Bruto', 'Brutos', 'bruto'],
  hinchado: ['Hinchado', 'Hinchados', 'hinchado'],
  lanzador: ['Lanzador', 'Lanzadores', 'lanzador'],
} as const satisfies Record<ZombieKind, readonly [string, string, IconId]>;

// Los datos proceden del presupuesto real del anfitrión; la UI no recalcula cuotas.
export function waveRosterMarkup(groups: WaveDef['grupos']): string {
  const items = Object.keys(roster).flatMap(key => {
    const kind = key as ZombieKind;
    const count = groups.reduce((sum, group) => sum + (group.tipo === kind ? group.cantidad : 0), 0);
    if (count < 1) return [];
    const [one, many, glyph] = roster[kind];
    return [`<li data-threat="${kind}" data-count="${count}">${icon(glyph)}<b>${count}</b> ${count === 1 ? one : many}</li>`];
  });
  return items.length ? `<ul class="wave-roster" role="list" aria-label="Composición de la oleada">${items.join('')}</ul>` : '';
}
