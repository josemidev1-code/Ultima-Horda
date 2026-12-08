// Posado original y procedural. Lee una foto del juego: nunca la modifica.
import type { ZombieKind } from '../config';
import type { ZombieState } from '../sim/types';
import type { ZombieRig } from './models';

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
function smooth(v: number) { const t = clamp(v); return t * t * (3 - 2 * t); }

// Compás por metro, amplitud de la pierna, balance lateral y amplitud de brazos.
const gait = {
  comun:    { stride: 3.6, swing: .51, sway: .12, arms: .24, bounce: .045, fall: .46 },
  corredor: { stride: 5.2, swing: .93, sway: .04, arms: .77, bounce: .073, fall: .34 },
  bruto:    { stride: 2.8, swing: .37, sway: .09, arms: .18, bounce: .058, fall: .57 },
  hinchado: { stride: 3.9, swing: .41, sway: .19, arms: .29, bounce: .031, fall: .49 },
} satisfies Record<ZombieKind, object>;

export function createZombieMotion(z: Readonly<ZombieState>) {
  return {
    phase: ((z.id * .61803398875) % 1) * TAU, age: 0,
    x: z.x, y: z.y, hp: z.hp, hit: 0, attack: 0, fallbackClock: 0, sawCooldown: false,
  };
}
export type ZombieMotion = ReturnType<typeof createZombieMotion>;

/** Durante la recuperación los brazos quedan abajo; se alzan antes del siguiente impacto. */
export function poseZombie(r: ZombieRig, m: ZombieMotion, z: Readonly<ZombieState>, cadence: number, dt: number) {
  const d = Math.min(.12, Math.max(0, dt));
  const style = gait[z.kind], walking = z.mode === 'andar';
  const x = r.group.position.x, y = r.group.position.z;
  if (walking) m.phase += Math.min(.5, Math.hypot(x - m.x, y - m.y)) * style.stride;
  m.x = x; m.y = y; m.age += d;
  const step = Math.sin(m.phase), counter = Math.cos(m.phase);
  const a = 1 - Math.exp(-13 * d); // independiente de fps
  m.attack = mix(m.attack, walking ? 0 : 1, a);
  const weight = m.attack;
  const period = Math.max(.1, cadence);
  if (z.attackCd > 0) m.sawCooldown = true;
  if (walking) m.fallbackClock = 0;
  else m.fallbackClock = (m.fallbackClock + d) % period;
  const phase = m.sawCooldown ? clamp(1 - z.attackCd / period) : m.fallbackClock / period;
  // El impacto coincide con el reinicio del contador de simulación. Al cargar, el bruto
  // alza ambos brazos; el corredor mueve uno antes que el otro.
  const wind = smooth((phase - .23) / .64) * (1 - smooth((phase - .9) / .1));
  const thump = 1 - smooth(phase / .22);
  const amp = z.kind === 'bruto' ? 1.94 : z.kind === 'corredor' ? 1.18 : 1.43;
  const limp = z.kind === 'comun' ? .56 : 1;
  r.legL.rotation.z = mix(step * style.swing, .22, weight);
  r.legR.rotation.z = mix(-step * style.swing * limp, -.18, weight);
  const armL = r.armRest + .1 - step * style.arms;
  const armR = r.armRest + .1 + step * style.arms;
  r.armL.rotation.z = mix(r.armL.rotation.z, mix(armL, r.armRest + .22 + amp * wind, weight), a);
  r.armR.rotation.z = mix(r.armR.rotation.z, mix(armR, r.armRest + .17 + amp * (z.kind === 'corredor' ? .64 : .93) * wind, weight), a);
  r.armL.rotation.y = mix(counter * .08, -.08 * wind, weight);
  r.armR.rotation.y = -r.armL.rotation.y;
  r.torso.rotation.x = mix(step * style.sway, wind * .045, weight);
  r.head.rotation.x = mix(-step * style.sway * .7, -.07 * wind, weight);
  r.head.rotation.z = mix(counter * style.sway * .37, .1 * thump, weight);

  const lost = m.hp - z.hp;
  m.hp = z.hp;
  m.hit = Math.max(0, m.hit - d / .16);
  if (lost > .01) m.hit = Math.min(1, .34 + 2.8 * lost / Math.max(1, z.maxHp));
  r.inner.rotation.z = m.hit * .22 + weight * (.08 * wind - .14 * thump);
  r.inner.position.x = weight * (.15 * thump - .055 * wind) - m.hit * .06;
  const rise = 1 - smooth(m.age / .6);
  r.inner.position.y = -1.2 * rise + (1 - rise) * (1 - weight) * (.5 - .5 * Math.cos(2 * m.phase)) * style.bounce;
  r.inner.rotation.x = step * style.sway * .45 * (1 - weight);
  // Solo materiales propios. La fase de paso se alimenta del desplazamiento ya
  // ralentizado: no se encoge al zombi ni se asignan objetos en cada fotograma.
  if (m.hit > 0 || r.mats[0].emissiveIntensity) {
    for (const mat of r.mats) {
      mat.emissive.setRGB(1, .30, .2);
      mat.emissiveIntensity = m.hit * .8;
    }
  }
  if (r.belly) r.belly.scale.setScalar(1 + .052 * Math.sin(m.age * 4.8 + z.id));
}

/** Un solo cierre por cadáver: conserva la última pose sin crear objetos por fotograma. */
export function beginZombieFall(r: ZombieRig, kind: ZombieKind, id: number) {
  const armL = r.armL.rotation.z, armR = r.armR.rotation.z;
  const legL = r.legL.rotation.z, legR = r.legR.rotation.z;
  const pitch = r.inner.rotation.z, roll = r.inner.rotation.x, y = r.inner.position.y;
  const side = id % 2 ? 1 : -1;
  for (const mat of r.mats) mat.emissiveIntensity = 0;
  return (lifeFraction: number) => {
    const t = 2.2 * (1 - clamp(lifeFraction));
    const u = clamp(t / gait[kind].fall);
    const fall = u*u;
    const settle = Math.sin(Math.PI * clamp((t - gait[kind].fall) / .15));
    r.inner.rotation.z = mix(pitch, 1.51, fall) - settle * .075;
    r.inner.rotation.x = mix(roll, side * .29, fall);
    r.inner.position.y = mix(y, .06, fall) - .72 * smooth((t - 1.4) / .8);
    r.armL.rotation.z = mix(armL, r.armRest + 1.2, fall);
    r.armR.rotation.z = mix(armR, r.armRest + .72, fall);
    r.legL.rotation.z = mix(legL, -.34, fall);
    r.legR.rotation.z = mix(legR, .16, fall);
  };
}
