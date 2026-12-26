import type { WeaponKind } from '../config';

interface Motion {
  moving: boolean;
  yaw: number;
  pitch: number;
  reducedMotion: boolean;
  shake: number;
}

const shotWeight: Record<WeaponKind, number> = { metralleta: .41,granada:.68,pistola: 0.62, escopeta: 1.16, bazuca: 1.65 };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);

/** Coreografía de presentación. No produce entradas, no modifica el apuntado ni consume munición. */
export class FirstPersonFeel {
  readonly pose = { eyeY: 1.55, fov: 72, weaponX: 0.2, weaponY: -0.2, weaponZ: -0.34,
    tiltX: 0, tiltY: 0, tiltZ: 0, shakeX: 0, shakeY: 0 };
  private gait = 0;
  private stride = 0;
  private elapsed = 0;
  private swayX = 0;
  private swayY = 0;
  private yaw: number | null = null;
  private pitch = 0;
  private kick = 0;
  private draw = 0;
  private reload = 0;
  private lastWeapon: WeaponKind | null = null;
  private lastAmmo = -1;

  shot(kind: WeaponKind) {
    this.kick = Math.min(2, this.kick * 0.3 + shotWeight[kind]);
    this.reload = 0; // la animación nunca bloquea un disparo confirmado
  }

  observeWeapon(kind: WeaponKind, ammo: number) {
    if (this.lastWeapon !== kind) {
      this.draw = 1;
      this.reload = 0;
    } else if (this.lastAmmo >= 0 && ammo > this.lastAmmo) {
      this.reload = 1;
    }
    this.lastWeapon = kind;
    this.lastAmmo = ammo;
  }

  update(dt: number, m: Motion) {
    // Limita los saltos de tiempo cuando la pestaña vuelve de segundo plano.
    dt = clamp(dt, 0, 0.1);
    const turn = this.yaw === null ? 0 : m.yaw - this.yaw;
    const dy = this.yaw === null ? 0 : m.pitch - this.pitch;
    this.yaw = m.yaw;
    this.pitch = m.pitch;
    const inv = 1 / Math.max(dt, 1 / 240);
    const dx = Math.atan2(Math.sin(turn), Math.cos(turn)); // cruce de ±π
    this.swayX = damp(this.swayX, clamp(dx * inv * 0.006, -0.04, 0.04), 16, dt);
    this.swayY = damp(this.swayY, clamp(dy * inv * 0.004, -0.024, 0.024), 16, dt);
    this.gait = damp(this.gait, m.moving ? 1 : 0, m.moving ? 7 : 10, dt);
    this.stride = (this.stride + dt * this.gait * 8.5) % (Math.PI * 2);
    this.elapsed = (this.elapsed + dt) % (Math.PI * 2);
    this.kick *= Math.exp(-10 * dt);
    this.draw = Math.max(0, this.draw - dt / 0.26);
    this.reload = Math.max(0, this.reload - dt / 0.48);

    const motion = m.reducedMotion ? 0 : 1;
    const handling = m.reducedMotion ? 0.25 : 1;
    const g = this.gait * motion;
    const side = Math.sin(this.stride) * g;
    const step = Math.sin(2 * this.stride) * g;
    const reloadArc = Math.sin(Math.PI * this.reload) ** 2;
    const drawArc = this.draw ** 2 * (3 - 2 * this.draw);
    const p = this.pose;
    p.eyeY = 1.55 + step * 0.022;
    p.fov = 72 + 2.4 * g;
    p.shakeX = Math.sin(this.elapsed * 41) * clamp(m.shake, 0, 1) * 0.042 * motion;
    p.shakeY = Math.sin(this.elapsed * 53) * clamp(m.shake, 0, 1) * 0.024 * motion;
    p.weaponX = 0.2 + side * 0.014 + this.swayX * motion - reloadArc * 0.045 * handling;
    p.weaponY = -0.2 - step * 0.009 - this.swayY * motion
      - (this.kick * 0.015 + drawArc * 0.16 + reloadArc * 0.10) * handling;
    p.weaponZ = -0.34 + (this.kick * 0.061 + drawArc * 0.04) * handling;
    p.tiltX = (this.kick * 0.16 - drawArc * 0.42 - reloadArc * 0.22) * handling;
    p.tiltY = this.swayX * 1.2 * motion;
    p.tiltZ = (side * -0.018 + this.swayX * 0.7 * motion) + (drawArc * 0.12 + reloadArc * 0.42) * handling;
    return p;
  }
}
