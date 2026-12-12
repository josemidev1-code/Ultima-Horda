import { describe, expect, it } from 'vitest';
import { readStick, StandardPad, TouchStick } from '../src/controls/controller';
type Pad = Parameters<StandardPad['sample']>[0];
const pad = (axes: number[] = [0,0,0,0], down: number[] = []): Pad => ({
  mapping: 'standard', index: 0, axes, buttons: Array.from({length: 17}, (_, i) => ({pressed: down.includes(i)})),
});
describe('R9 · entradas alternativas', () => {
  it('elimina deriva, normaliza diagonales y no propaga ejes no numéricos', () => {
    expect(readStick(.05, 0)).toEqual({ x:0, y:0 });
    const v = readStick(1,1); expect(Math.hypot(v.x,v.y)).toBeCloseTo(1);
    expect(readStick(NaN, Infinity)).toEqual({x:0,y:0});
  });
  it('entrega pulsos únicos y separa el gatillo mantenido; al desconectar libera todo', () => {
    const p = new StandardPad();
    const first = p.sample(pad([1,0,0,.8],[0,5,7]),1/60);
    expect(first.move.x).toBe(1); expect(first.look.y).toBeGreaterThan(0);
    expect(first.keys).toEqual(['enter']); expect(first.wheel).toBe(1);
    expect(first.click && first.held).toBe(true);
    const held=p.sample(pad(undefined,[0,5,7]),1/60);
    expect(held.keys).toEqual([]); expect(held.wheel).toBe(0);
    expect(held.click).toBe(false); expect(held.held).toBe(true);
    expect(p.sample(null,1/60).held).toBe(false);
  });
  it('da el mismo giro en un segundo a 30 y 120 Hz, sin ráfaga al volver de segundo plano', () => {
    const total = (hz:number) => {const p=new StandardPad(); let dx=0;
      for(let i=0;i<hz;i++) dx+=p.sample(pad([0,0,.7,0]),1/hz).look.x; return dx;};
    expect(total(30)).toBeCloseTo(total(120),5);
    expect(new StandardPad().sample(pad([0,0,.7,0]),5).look.x).toBeLessThan(total(30)/10);
  });
  it('ignora disposiciones no estándar en lugar de disparar por botones ajenos', () => {
    const p=new StandardPad(); expect(p.sample({...pad(undefined,[7])!,mapping:''},1/60).held).toBe(false);
  });
  it('joystick táctil queda asociado al dedo correcto y se libera al cancelar', () => {
    const s=new TouchStick();s.start(3,10,20,40);s.drag(4,100,100);
    expect(s.move).toEqual({x:0,y:0});s.drag(3,70,20); expect(s.move.x).toBeCloseTo(1);
    s.end(4); expect(s.move.x).toBeCloseTo(1);s.end(3);expect(s.move).toEqual({x:0,y:0});
  });
});
