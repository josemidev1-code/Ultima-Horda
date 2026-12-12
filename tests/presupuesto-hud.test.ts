import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { buildBudget, equipmentLine } from '../src/ui/feedback';

describe('presupuesto de defensas del equipo', () => {
  it('muestra el precio unitario y solo las piezas enteras que caben en el saldo', () => {
    const price = CONFIG.piezas.pinchos.coste;
    expect(buildBudget(CONFIG, 'pinchos', price, {})).toMatchObject({
      badge: '×1', label: 'Saldo para 1 pieza', price: String(price),
    });
    expect(buildBudget(CONFIG, 'pinchos', 3 * price - 1, {})).toMatchObject({
      badge: '×2', label: 'Saldo para 2 piezas', price: String(price),
    });
  });
  it('no confunde el déficit con un coste ni una mejora pendiente con saldo cero', () => {
    const price = CONFIG.piezas.torreta.coste;
    expect(buildBudget(CONFIG, 'torreta', price * 3, {})).toMatchObject({ locked: true, badge: '', price: 'mejora' });
    expect(buildBudget(CONFIG, 'torreta', price - 1, { torreta: 1 })).toMatchObject({ locked: false, badge: '', price: 'Falta 1' });
    expect(equipmentLine(CONFIG, 'torreta', price - 1, { torreta: 1 })).toBe('Falta 1 de chatarra');
    expect(buildBudget(CONFIG, 'torreta', price, { torreta: 1 }).badge).toBe('×1');
  });
  it('acota el ancho de la insignia sin perder la cifra exacta accesible', () => {
    const price = CONFIG.piezas.barricada.coste;
    expect(buildBudget(CONFIG, 'barricada', price * 120, {})).toMatchObject({ badge: '×99+', label: 'Saldo para 120 piezas' });
  });
});
