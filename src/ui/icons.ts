import type { UpgradeId } from '../config';

// Pictogramas vectoriales originales. El color viene de la interfaz; la silueta no depende de él.
const glyphs = {
  granada:'<path d="M12 7h8v4l5 4 2 7-5 7H10l-5-7 2-7 5-4Z"/><circle cx="22" cy="6" r="4" class="icon-line icon-bright"/><path d="M7 18h18M10 24h13m-10-10v12m6-12v12" class="icon-line"/>',
  metralleta:'<path d="M1 9h7V7h11v2h5v2h7v4h-8v2H11l-2 7H4l2-9H1Z"/><circle cx="18" cy="21" r="6"/><path d="M11 12h8m-3 9h4" class="icon-line"/>',
  mina:'<path d="M3 16 8 11h16l5 5v8l-5 3H8l-5-3ZM12 3h8v6h-8Z"/><path d="M6 17h20M10 22h12" class="icon-line"/>',
  chatarra: '<path d="m3 11 8-7 12 3 6 10-6 10-14 1-7-8Z"/><path d="m8 13 3-3 4 4-2 2 3 4 4-3 1-4 3 4-1 5-6 3-6-3-3-5Z" class="icon-cut"/><path d="M5 18h3m12-8 3 1" class="icon-line"/>',
  residuos: '<path d="M6 10h20l-2 16-2 2H10l-2-2Z"/><path d="M4 6h8V3h8v3h8v3H4Z"/><path d="M12 14v9m4-9v9m4-9v9" class="icon-line"/>',
  radio: '<path d="M3 11h26v17H3ZM7 9 23 3l2 2-17 6Z"/><path d="M7 15h11v9H7Zm15 0h3v3h-3Zm0 6h3v3h-3Z" class="icon-cut"/><path d="M9 19h2l2-2 2 4 1-2" class="icon-line icon-bright"/>',
  oleada: '<path d="M2 23h6l6-14 5 8 3-5 8 11v4l-7-9-4 6-5-8-4 11H2Z"/><path d="M4 10h8M3 6h12" class="icon-line icon-bright"/>',
  zombi: '<path d="m6 11 4-6h12l4 6 3 4-2 8-5 2-1 4h-9l-1-4-5-2-2-8Z"/><path d="m8 15 6 2-1 4-5-2Zm16 0-5 2 1 4 5-3ZM12 25h8v2h-8Z" class="icon-cut"/>',
  equipo: '<circle cx="11" cy="10" r="5"/><circle cx="23" cy="12" r="4"/><path d="M2 27v-3c0-5 4-8 9-8s9 3 9 8v3Zm20-9h2c4 0 7 3 7 7v2h-9Z"/>',
  pistola: '<path fill-rule="evenodd" d="M3 9 7 5h11l3 2h8v6l-4 3H15l-4 12H4l2-13-3-2Z M15 10a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z M11 7.5l1 3.6-2.6.7Z"/>',
  escopeta: '<path fill-rule="evenodd" d="M2 14l4-3h4V8l3-3h8l3 3v3h4l3 3v8l-3 3H12l-5 3-5-3Z M13 11h8V9l-1-1h-6l-1 1Z M7 15l-2 2v3l3-2 3-3Z M15 16h12v3H15Z"/>',
  bazuca: '<path fill-rule="evenodd" d="M2 9l4-4h14l4 4 5-2 2 3v11l-3 2-4-2-3 5H8l-6-5Z M6 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z M15 16a3.6 3.6 0 1 0 7.2 0 3.6 3.6 0 1 0-7.2 0Z"/>',
  // Perfiles macizos y recortes anchos: legibles también a 24 px y en monocromo.
  barricada: '<path fill-rule="evenodd" d="M4 3h5v5h14V3h5v5h2v5h-2v7h2v5h-2v5h-5v-5H9v5H4v-5H2v-5h2v-7H2V8h2Z M9 13v7h3l8-7Z M23 15l-6 5h6Z"/>',
  pinchos: '<path fill-rule="evenodd" d="M1 22l3-13 6 11L16 2l4 17 7-14-1 15 4-2 1 5-5 5H7l-6-3Z M6 23l3 2h15l2-2Z"/>',
  ralentizador: '<path fill-rule="evenodd" d="M10 3h12l2 3-2 2H10L8 6Z M21 9l4 2-1 3-16 5-2-3 1-3Z M22 16l3 2-1 3-6 2v2h7l4 4H3l4-4h7v-2l-5 1-2-3Z"/>',
  torreta: '<path fill-rule="evenodd" d="M4 7l4-4h11l4 4h7v5l-7 2-3 4H9l-5-4Z M9 10a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0Z M12 19h8v3l9 5v3h-5l-7-5v5h-4v-5l-6 5H2v-3l10-6Z"/>',
  baliza: '<path fill-rule="evenodd" d="M2 5h4v11H2Zm24 0h4v11h-4ZM8 8h4v6H8Zm12 0h4v6h-4ZM14 3h4v16l7 6v4H7v-4l7-6Zm2 20-3 3h6Z"/>',
  antena: '<path d="m15 8-4 19H6v3h20v-3h-5L17 8Z"/><path d="M10 5C5 9 5 16 9 20M22 5c5 4 5 11 1 15m-4-12c3 2 3 6 1 9m-8-9c-3 2-3 6-1 9" class="icon-line icon-bright"/>',
  reparacion: '<path d="m21 3-2 6 4 4 6-2-1 7-5 3-5-1L9 29l-6-5 10-10-1-5 3-5Z"/><path d="m7 25 8-8" class="icon-line"/>',
  municion: '<path d="M5 11 10 3l5 8v15h-2v3H7v-3H5Zm12 5 5-8 5 8v10h-2v3h-6v-3h-2Z"/><path d="M7 14h6m6 6h6" class="icon-line"/>',
  rapidez: '<path d="M15 2 7 18h7l-2 12 13-18h-8l3-10Z"/><path d="M3 9h6m-7 5h4m18 10h5" class="icon-line icon-bright"/>',
  botas: '<path d="M8 4h13l-2 11 9 5 2 5-3 3H4v-8l4-7Z"/><path d="M10 9h7m-8 4h7M5 24h21" class="icon-line"/>',
  cartuchera: '<path d="M5 9h22l2 4v13H3V13Zm7-5h8v5h-3V7h-3v2h-2Z"/><path d="M3 15h26m-8 0v7m-10-7v7" class="icon-line"/>',
  gasolinera: '<path d="M5 4h15v23h3v3H3v-3h2Zm15 7h3l4 5v8h2v-9l-5-7 2-2 5 7v13l-3 3-4-2v-9l-4-3Z"/><path d="M8 7h9v9H8Z" class="icon-cut"/>',
  muelle: '<path d="m6 29 5-24h15v3H15l-3 21Z"/><path d="M23 7v9l3 3v4l-3 2-4-3M2 29h28m-25-3 4-3" class="icon-line icon-bright"/>',
  hospital: '<path d="M4 5h24v22H4Z"/><path d="M12 9h8v4h4v7h-4v4h-8v-4H8v-7h4Z" class="icon-cut"/>',
  escudo: '<path d="M16 2 29 7v12l-5 7-8 5-8-5-5-7V7Z"/><path d="m9 15 5 5 9-10" class="icon-line"/>',
  candado: '<path d="M7 14h18v15H7Z"/><path d="M11 14V9a5 5 0 0 1 10 0v5" class="icon-line icon-bright"/><circle cx="16" cy="21" r="2" class="icon-cut"/>',
} as const;

export type IconId = keyof typeof glyphs;
export const upgradeIcons = {
  escarcha:'mina',perforante:'metralleta',racimo:'granada',
  barricadas: 'barricada', pinchos: 'pinchos', ralentizador: 'ralentizador',
  antena: 'antena', reparacion: 'reparacion', calibre: 'municion', gatillo: 'rapidez',
  botas: 'botas', chatarrero: 'residuos', cartuchera: 'cartuchera',
  torreta: 'torreta', torretaPlus: 'torreta',
} as const satisfies Record<UpgradeId, IconId>;
export const mapIcons: Readonly<Record<string, IconId>> = {
  emisora: 'radio', gasolinera: 'gasolinera', muelle: 'muelle', hospital: 'hospital',
};

export function icon(id: IconId) {
  return `<svg class="game-icon" data-icon="${id}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${glyphs[id]}</svg>`;
}
