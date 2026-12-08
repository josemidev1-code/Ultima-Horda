import { expect, it } from 'vitest';
import { ConfirmedStride } from '../src/render/confirmedStride';

it('W contra un muro no camina; deslizar por la pared sí', () => {
  const gait = new ConfirmedStride();
  expect(gait.observe(1/60,true,0.038,0)).toBe(true);
  for(let i=0;i<8;i++) gait.observe(1/60,true,0,0.000001);
  expect(gait.moving).toBe(false);
  expect(gait.observe(1/60,true,0,-0.009)).toBe(true);
});
it('mantiene el paso entre ticks fijos y descarta empujones, teletransporte o cambio de partida', () => {
  const gait = new ConfirmedStride();
  expect(gait.observe(1/144,true,0.02,0)).toBe(true);
  expect(gait.observe(1/144,true,0,0)).toBe(true);
  expect(gait.observe(1/144,false,0.2,0)).toBe(false);
  expect(gait.observe(1/60,true,10,5)).toBe(false);
  gait.observe(1/60,true,.03,0); gait.reset(); expect(gait.moving).toBe(false);
});
