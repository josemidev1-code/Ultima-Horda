import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { MAPAS } from '../src/maps';
import { icon, mapIcons, upgradeIcons } from '../src/ui/icons';

describe('iconos originales de la interfaz', () => {
  it('distingue chatarra, residuos, equipo y defensas por su dibujo', () => {
    const ids = ['chatarra', 'residuos', 'pistola', 'escopeta', 'bazuca',
      'barricada', 'pinchos', 'ralentizador', 'torreta'] as const;
    expect(new Set(ids.map(id => icon(id).replace(/data-icon="[^"]+"/, ''))).size).toBe(ids.length);
    for (const id of ids) {
      expect(icon(id)).toContain('aria-hidden="true" focusable="false"');
      expect(icon(id)).toContain('viewBox="0 0 32 32"');
      expect(icon(id)).not.toMatch(/<image|href=|https?:|<script/);
    }
  });
  it('cubre todas las mejoras y mapas sin referencias vacías', () => {
    for (const id of Object.keys(CONFIG.mejoras) as (keyof typeof upgradeIcons)[]) {
      expect(icon(upgradeIcons[id])).toMatch(/<(path|circle|rect)/);
    }
    expect(upgradeIcons.chatarrero).toBe('residuos');
    for (const map of MAPAS) expect(mapIcons[map.id]).toBeDefined();
  });
});
