// Posado original y procedural. Lee una foto del juego: nunca la modifica.
import type { ZombieKind } from '../config';
import type { ZombieState } from '../sim/types';
import type { ZombieRig } from './models';

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
function smooth(v: number) { const t = clamp(v); return t * t * (3 - 2 * t); }

// Cada cuerpo tiene un ritmo y una preparación que funcionan aun sin ver el color.
const gait = {
  lanzador: { stride:3.1, swing:.52, sway:.13, arms:.42, bounce:.036, fall:.48, reach:.83, limp:.79, prep:.34, draw:.13, strike:.19, compress:.075 },
  comun:    { stride:3.7, swing:.57, sway:.17, arms:.32, bounce:.044, fall:.46, reach:.89, limp:.52, prep:.34, draw:.085, strike:.15, compress:.055 },
  corredor: { stride:5.7, swing:1.04,sway:.06, arms:.89, bounce:.088, fall:.34, reach:2.55,limp:.85, prep:.56, draw:.069, strike:.19, compress:.045 },
  bruto:    { stride:2.75,swing:.44, sway:.15, arms:.26, bounce:.071, fall:.57, reach:.58, limp:.96, prep:.19, draw:.162, strike:.23, compress:.090 },
  hinchado: { stride:4.1, swing:.47, sway:.24, arms:.32, bounce:.041, fall:.49, reach:.8,  limp:.81, prep:.28, draw:.096, strike:.13, compress:.071 },
} satisfies Record<ZombieKind|'lanzador', object>;

// Acentos en el pivote que comparten la piel, su LOD y la geometría de respaldo.
// Inclinación hacia +X, torsión de hombros, asimetría del apoyo y velocidad de caída.
const accent = {
  comun:    { lean:.045, twist:.095, drag:.70, drop:1.04 },
  corredor: { lean:.145, twist:.155, drag:.08, drop:1.27 },
  bruto:    { lean:.080, twist:.070, drag:.04, drop:.85 },
  hinchado: { lean:-.04, twist:.105, drag:.21, drop:.93 },
  lanzador: { lean:.055, twist:.175, drag:.35, drop:1 },
} satisfies Record<ZombieKind, object>;

type PoseState = Readonly<ZombieState> & {
  readonly windup?: { readonly remaining:number; readonly duration:number; readonly target:number };
};

export function createZombieMotion(z: Readonly<ZombieState>) {
  return {
    phase: ((z.id * .61803398875) % 1) * TAU, age: 0,
    x: z.x, y: z.y, hp: z.hp, hit: 0, attack: 0, pace: 0, fallbackClock: 0, sawCooldown: false, telegraphed: false,
  };
}
export type ZombieMotion = ReturnType<typeof createZombieMotion>;

/** La pose acompaña al reloj autoritativo; no adelanta el daño ni cambia la posición del juego. */
export function poseZombie(
  r: ZombieRig, m: ZombieMotion, z: PoseState, cadence: number, dt: number, reducedMotion = false, avisoLanzador?:number, conAviso = false,
) {
  const d = Math.min(.12, Math.max(0, dt));
  const style = gait[z.kind], body = accent[z.kind], walking = z.mode === 'andar';
  const heavy=z.kind==='bruto', runner=z.kind==='corredor';
  const x = r.group.position.x, y = r.group.position.z;
  const traveled = Math.min(.5, Math.hypot(x - m.x, y - m.y));
  if (walking) m.phase += traveled * style.stride;
  m.x = x; m.y = y; m.age += d;

  const response = 1 - Math.exp(-13 * d);
  m.pace = mix(m.pace, walking && d > 0 ? clamp(traveled / (d * style.reach)) : 0, 1 - Math.exp(-10*d));
  m.attack = mix(m.attack, walking ? 0 : 1, response);
  const weight = m.attack;
  const step = Math.sin(m.phase), counter = Math.cos(m.phase);
  const moving = m.pace * (1 - weight);
  const period = Math.max(.1, cadence);
  if (z.attackCd > 0) m.sawCooldown = true;
  if (walking) m.fallbackClock = 0;
  else m.fallbackClock = (m.fallbackClock + d) % period;
  // Separar preparación de recuperación: en Patio el primer aviso tiene CD=0.
  // El clip de Blender contiene contacto en 0 y 1, con retroceso entre .90 y 1.
  const cue = walking ? undefined : z.windup;
  if (cue) m.telegraphed = true;
  const timed = m.telegraphed || (conAviso && z.kind !== 'hinchado');
  const progress = cue ? clamp(1 - cue.remaining / Math.max(.001, cue.duration)) : 0;
  const recovery = z.attackCd > 0 ? Math.min(.22, clamp(1 - z.attackCd / period)) : .22;
  const phase = timed ? (cue ? (heavy ? .23 : .45) + (heavy ? .65 : .43) * progress : recovery)
    : m.sawCooldown ? clamp(1 - z.attackCd / period) : m.fallbackClock / period;
  // El bruto recoge ambos puños y sostiene la pose hasta que el contador vuelve al comienzo.
  // El corredor prepara un solo brazo tarde; el común tira de un hombro antes que del otro.
  const wind = timed ? smooth(progress / .85) : smooth((phase - style.prep) / (1 - style.prep));
  const thump = cue || (timed && walking) ? 0 : 1 - smooth(phase / (heavy ? (timed ? .22 : .24) : .17));
  const amp = heavy ? 2.03 : runner ? 1.26 : 1.38;
  const support=heavy?.24:.16;
  r.legL.rotation.z = moving * step * style.swing + support * weight;
  r.legR.rotation.z = -moving * step * style.swing * style.limp - support * .8 * weight;
  r.legL.rotation.x = moving * counter * style.sway * .38;
  r.legR.rotation.x = moving * counter * style.sway * .31;
  const armL = r.armRest + .07 - step * style.arms * m.pace;
  const armR = r.armRest + .07 + step * style.arms * m.pace * style.limp;
  const quick = 1 - Math.exp(-(phase < .16 ? 27 : 13) * d);
  r.armL.rotation.z = mix(r.armL.rotation.z, mix(armL, r.armRest + .26 + amp * wind, weight), quick);
  r.armR.rotation.z = mix(r.armR.rotation.z, mix(armR, r.armRest + .22 + amp * (runner ? .45 : heavy ? .96 : .70) * wind, weight), quick);
  r.armL.rotation.y = moving * counter * .12 - weight * (heavy ? .22 : .10) * wind;
  r.armR.rotation.y = -r.armL.rotation.y * (runner ? .7 : 1);
  r.torso.rotation.x = moving * step * style.sway + weight * wind * (heavy ? .084 : .055);
  r.torso.rotation.y = moving * counter * (runner ? .22 : heavy ? .055 : .13) + weight * wind * (heavy ? .12 : -.09);
  r.head.rotation.x = -moving * step * style.sway * .7 - .09 * wind * weight;
  r.head.rotation.z = moving * counter * style.sway * .39 + weight * (heavy ? -.16 * wind + .19 * thump : -.095 * wind + .11 * thump);

  const lost = m.hp - z.hp;
  m.hp = z.hp;
  m.hit = Math.max(0, m.hit - d / .16);
  if (lost > .01) m.hit = Math.min(1, .34 + 2.8 * lost / Math.max(1, z.maxHp));
  const acting = reducedMotion ? .39 : 1;
  const compress = acting * (style.compress * weight * wind + (heavy ? .07 : .04) * m.hit);
  r.torso.scale.set(1 + .38 * compress, 1 - compress, 1 + .46 * compress);
  // El apoyo corto pierde altura; en el contrario el hombro arrastra el cuerpo.
  // La torsión y el retroceso no alteran el rumbo ni el centro de colisión.
  const side = z.id % 2 ? 1 : -1;
  const supportStep = 1 - body.drag * Math.max(0, side * step);
  const travel = moving * acting;
  const recoil = smooth(m.hit);
  r.inner.rotation.y = travel * body.twist * counter + acting * side * recoil * .12;
  r.inner.rotation.z = -travel * body.lean * (.8 + .2 * supportStep)
    + acting * recoil * (heavy ? .14 : .22) + weight * ((heavy ? .25 : .13) * wind - .18 * thump);
  r.inner.position.x = weight * (style.strike * thump - style.draw * wind) - acting * m.hit * .06;
  const rise = 1 - smooth(m.age / .6);
  const landing = step * step * style.bounce * supportStep;
  r.inner.position.y = -1.2 * rise + (1 - rise) * (travel * landing - (heavy ? .095 : .045) * wind * weight);
  r.inner.rotation.x = step * style.sway * (1 - .5 * supportStep) * travel;

  // El destello y las transformaciones son locales y no crean objetos cada fotograma.
  if (m.hit > 0 || r.mats[0].emissiveIntensity) {
    for (const mat of r.mats) {
      mat.emissive.setRGB(1, .30, .2);
      mat.emissiveIntensity = m.hit * (reducedMotion ? .29 : .78);
    }
  }
  // El ataque del GLB recoge ambas manos hasta el 60%; sólo el arco
  // confirmado permite superar ese punto. Una cancelación no simula un envío.
  const preparando=avisoLanzador!==undefined && Number.isFinite(avisoLanzador);
  const carga=preparando?clamp(avisoLanzador!):0;
  if(preparando && !r.skin.ready){
    const amplitud=reducedMotion?.48:1;
    r.armL.rotation.z=r.armRest+(1.02+.26*carga)*amplitud;
    r.armR.rotation.z=r.armRest+(.95+.28*carga)*amplitud;
    r.torso.rotation.y+=(.13+.20*carga)*amplitud;
    r.head.rotation.z-=.18*carga*amplitud;
  }
  if(r.skin.ready){
    const clip=preparando || cue || (timed && !walking && thump > 0) ? 'Attack':m.hit>.035?'Hit':!walking?'Attack':m.pace<.10?'Idle':runner?'Run':'Walk';
    // El reloj de pisadas existe incluso antes de cargar el GLB. Caminar, recibir
    // un golpe y volver a caminar no reinicia el pie de apoyo. Contra un muro,
    // sin desplazamiento, la fase se congela mientras la mezcla vuelve a Idle.
    const locomocion=clip==='Walk'||clip==='Run';
    const faseClip=preparando ? .16+.44*carga : locomocion ? (m.phase % TAU)/TAU : clip==='Attack' ? phase : undefined;
    r.skin.play(clip,1,faseClip,reducedMotion);
    r.skin.step(d);
  }
  if (r.belly) {
    const swell = acting * (.058 * Math.sin(m.age * 4.8 + z.id) + .05 * moving * counter);
    r.belly.scale.set(1 + swell, 1 - swell * .45, 1 + swell * .92);
  }
}

/** Un solo cierre por cadáver: conserva la última pose sin crear objetos por fotograma. */
export function beginZombieFall(r: ZombieRig, kind: ZombieKind, id: number) {
  const armL = r.armL.rotation.z, armR = r.armR.rotation.z;
  const legL = r.legL.rotation.z, legR = r.legR.rotation.z;
  const pitch = r.inner.rotation.z, roll = r.inner.rotation.x, y = r.inner.position.y;
  const side = id % 2 ? 1 : -1;
  const twist = r.inner.rotation.y, offset = r.inner.position.x;
  const sx=r.torso.scale.x, sy=r.torso.scale.y, sz=r.torso.scale.z;
  for (const mat of r.mats) mat.emissiveIntensity = 0;
  if(r.skin.ready){
    r.skin.play('Die', accent[kind].drop);
    let elapsed=0;
    return (lifeFraction:number)=>{
      const t=2.2*(1-clamp(lifeFraction));
      r.skin.step(Math.max(0,t-elapsed)); elapsed=t;
      // Blender anima la caída completa; no duplicarla con la inclinación del fallback.
      const level=smooth(t/.2);
      r.inner.rotation.set(roll*(1-level),twist*(1-level),pitch*(1-level));
      r.inner.position.x=offset*(1-level);
      r.inner.position.y=y*(1-level)-.72*smooth((t-1.4)/.8);
    };
  }
  // Si muere durante la descarga, no sustituir el cadáver por una piel en reposo.
  r.skin.dispose();
  return (lifeFraction: number) => {
    const t = 2.2 * (1 - clamp(lifeFraction));
    const u = clamp(t / gait[kind].fall);
    const fall = u*u;
    const settle = Math.sin(Math.PI * clamp((t - gait[kind].fall) / .15));
    r.inner.rotation.y = mix(twist, 0, fall);
    r.inner.position.x = mix(offset, 0, fall);
    r.inner.rotation.z = mix(pitch, 1.51, fall) - settle * .075;
    r.torso.scale.set(mix(sx,1,fall),mix(sy,.98,fall),mix(sz,1,fall));
    r.inner.rotation.x = mix(roll, side * .29, fall);
    r.inner.position.y = mix(y, .06, fall) - .72 * smooth((t - 1.4) / .8);
    r.armL.rotation.z = mix(armL, r.armRest + 1.2, fall);
    r.armR.rotation.z = mix(armR, r.armRest + .72, fall);
    r.legL.rotation.z = mix(legL, -.34, fall);
    r.legR.rotation.z = mix(legR, .16, fall);
  };
}
