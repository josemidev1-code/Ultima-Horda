import { describe, expect, it } from 'vitest';
import { FirstPersonFeel } from '../src/render/firstPersonFeel';

const idle = { moving: false, yaw: 0, pitch: 0, reducedMotion: false, shake: 0 };
function rest(feel: FirstPersonFeel, seconds = 2) {
  for (let i = 0; i < seconds * 60; i++) feel.update(1 / 60, idle);
}

describe('presentación FPS (sin modificar la simulación)', () => {
  it('suaviza el paso al empezar y al detenerse; la cámara recupera su centro', () => {
    const feel = new FirstPersonFeel();
    const walk = { ...idle, moving: true };
    const fov1 = feel.update(1 / 60, walk).fov;
    for (let i = 0; i < 60; i++) feel.update(1 / 60, walk);
    expect(feel.pose.fov).toBeGreaterThan(fov1);
    expect(feel.pose.fov).toBeLessThanOrEqual(75);
    rest(feel);
    expect(feel.pose.fov).toBeCloseTo(72, 3);
    expect(feel.pose.eyeY).toBeCloseTo(1.55, 4);
  });

  it('distingue el impulso visual de cada arma y lo amortigua igual a 30 y 120 Hz', () => {
    const pulse = (kind: 'pistola' | 'escopeta' | 'bazuca', fps: number) => {
      const f = new FirstPersonFeel();
      f.shot(kind);
      for (let i = 0; i < fps / 10; i++) f.update(1 / fps, idle);
      return f.pose.weaponZ;
    };
    expect(pulse('escopeta', 60)).toBeGreaterThan(pulse('pistola', 60));
    expect(pulse('bazuca', 60)).toBeGreaterThan(pulse('escopeta', 60));
    expect(pulse('escopeta', 30)).toBeCloseTo(pulse('escopeta', 120), 4);
  });

  it('muestra el cambio de arma y un reabastecimiento sólo al subir la munición del arma equipada', () => {
    const f = new FirstPersonFeel();
    f.observeWeapon('escopeta', 2);
    expect(f.update(1 / 60, idle).weaponY).toBeLessThan(-0.2);
    rest(f);
    f.observeWeapon('escopeta', 1);
    expect(f.update(1 / 60, idle).weaponY).toBeCloseTo(-0.2, 4);
    f.observeWeapon('escopeta', 9);
    for (let i = 0; i < 10; i++) f.update(1 / 60, idle);
    expect(f.pose.weaponY).toBeLessThan(-0.23);
    rest(f);
    expect(f.pose.weaponY).toBeCloseTo(-0.2, 4);
  });

  it('inercia acotada al girar y sin giro fantasma al cruzar el ángulo ±π', () => {
    const f = new FirstPersonFeel();
    f.update(1 / 60, { ...idle, yaw: Math.PI - 0.001 });
    const across = f.update(1 / 60, { ...idle, yaw: -Math.PI + 0.001 }).weaponX;
    expect(Math.abs(across - 0.2)).toBeLessThan(0.002);
    const turn = f.update(1 / 60, { ...idle, yaw: -Math.PI + 1 }).weaponX;
    expect(Math.abs(turn - 0.2)).toBeGreaterThan(0.002);
    expect(Math.abs(turn - 0.2)).toBeLessThan(0.05);
    rest(f);
    expect(f.pose.weaponX).toBeCloseTo(0.2, 4);
  });

  it('movimiento reducido: cámara fija y sin balanceo aunque camine, dispare o haya una explosión', () => {
    const f = new FirstPersonFeel();
    f.shot('bazuca');
    const pose = f.update(1 / 60, { ...idle, moving: true, reducedMotion: true, shake: 1 });
    expect([pose.eyeY, pose.fov, pose.shakeX, pose.shakeY]).toEqual([1.55, 72, 0, 0]);
    expect(pose.weaponZ).toBeGreaterThan(-0.34); // queda una pequeña confirmación visual sin mover la cámara
  });
});
