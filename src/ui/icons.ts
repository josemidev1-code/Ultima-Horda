import type { UpgradeId } from '../config';

// Pictogramas vectoriales originales. El color viene de la interfaz; la silueta no depende de él.
const glyphs = {
  chatarra: '<path d="m3 11 8-7 12 3 6 10-6 10-14 1-7-8Z"/><path d="m8 13 3-3 4 4-2 2 3 4 4-3 1-4 3 4-1 5-6 3-6-3-3-5Z" class="icon-cut"/><path d="M5 18h3m12-8 3 1" class="icon-line"/>',
  residuos: '<path d="M6 10h20l-2 16-2 2H10l-2-2Z"/><path d="M4 6h8V3h8v3h8v3H4Z"/><path d="M12 14v9m4-9v9m4-9v9" class="icon-line"/>',
  radio: '<path d="M3 11h26v17H3ZM7 9 23 3l2 2-17 6Z"/><path d="M7 15h11v9H7Zm15 0h3v3h-3Zm0 6h3v3h-3Z" class="icon-cut"/><path d="M9 19h2l2-2 2 4 1-2" class="icon-line icon-bright"/>',
  oleada: '<path d="M2 23h6l6-14 5 8 3-5 8 11v4l-7-9-4 6-5-8-4 11H2Z"/><path d="M4 10h8M3 6h12" class="icon-line icon-bright"/>',
  zombi: '<path d="m6 11 4-6h12l4 6 3 4-2 8-5 2-1 4h-9l-1-4-5-2-2-8Z"/><path d="m8 15 6 2-1 4-5-2Zm16 0-5 2 1 4 5-3ZM12 25h8v2h-8Z" class="icon-cut"/>',
  equipo: '<circle cx="11" cy="10" r="5"/><circle cx="23" cy="12" r="4"/><path d="M2 27v-3c0-5 4-8 9-8s9 3 9 8v3Zm20-9h2c4 0 7 3 7 7v2h-9Z"/>',
  pistola: '<path d="M4 6h24l2 3-3 6H14l-2 5-1 7H4l2-13-3-3Z"/><path d="M8 9h15M7 20h4m-5 3h4" class="icon-line"/>',
  escopeta: '<path d="M2 16 11 11l4 1 3-5 13-1v6l-12 3-3 5-5 2-7 6-3-5 4-4Z"/><path d="m19 10 9-2m-11 5 1 3m2-4 1 3" class="icon-line"/>',
  bazuca: '<path d="M4 9h3V6h5v3h14l4 4-4 6H15l-2 7H8l1-7H4l-2-5Z"/><path d="M6 12v4m4-4v4m13-5v6m4-5v3" class="icon-line"/>',
  barricada: '<path d="M5 7 8 3l3 4v20H5Zm16 0 3-4 3 4v20h-6Z"/><path d="M2 12 28 8l2 5-26 5Zm1 10 24-7 3 5-26 7Z"/><path d="M7 14h2m14-3h2M8 23h2m12-4h2" class="icon-line"/>',
  pinchos: '<path d="M2 26h28v4H2ZM5 23 8 8l3 15Zm7 0 4-20 4 20Zm9 0 4-15 3 15Z"/><path d="M7 28h3m5 0h3m5 0h3" class="icon-line"/>',
  ralentizador: '<path d="m7 4 7 12-4-1 3 12-11-16 5 2Zm17 0-7 12 4-1-3 12 11-16-5 2Z"/><path d="M3 27h6m14 0h6M16 3v6" class="icon-line icon-bright"/>',
  torreta: '<path d="M6 8h17l4 3v7H12l-6-4Zm21 3h4v4h-4ZM13 17h6v5l8 6h-6l-5-4-5 4H5l8-6Z"/><path d="M10 11h10m-9 3h3" class="icon-line"/>',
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
