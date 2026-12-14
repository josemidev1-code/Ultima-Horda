import { describe, expect, it } from 'vitest';
import { makeZombie } from '../src/render/models';
import { createZombieMotion, poseZombie, beginZombieFall } from '../src/render/zombieMotion';
import type { ZombieKind } from '../src/config';
import type { ZombieState } from '../src/sim/types';

const zombie = (kind: ZombieKind): ZombieState => ({
  id: 12, kind, x: 1, y: 1, hp: 100, maxHp: 100, attackCd: 0,
  mode: 'andar', slowed: false, slowTimer: 0, heading: 0,
});
function walker(kind: ZombieKind, hz = 60) {
  const z = zombie(kind), rig = makeZombie(kind, z.id), m = createZombieMotion(z);
  for (let i = 0; i < hz; i++) {
    rig.group.position.x = z.x += 1 / hz;
    rig.group.position.z = z.y;
    poseZombie(rig, m, z, 1, 1 / hz);
  }
  return { z, rig, m };
}
describe('movimiento procedural de la horda', () => {
  it('conserva una zancada consistente a 30 y 120 Hz sin alterar la simulación', () => {
    const a = walker('corredor', 30), b = walker('corredor', 120);
    expect(a.rig.legL.rotation.z).toBeCloseTo(b.rig.legL.rotation.z, 1);
    expect(a.z.hp).toBe(100);
    expect(a.z.mode).toBe('andar');
  });
  it('las cuatro siluetas no caminan al mismo compás', () => {
    const left = (['comun', 'corredor', 'bruto', 'hinchado'] as const).map(k =>
      walker(k).rig.legL.rotation.z.toFixed(2));
    expect(new Set(left).size).toBe(4);
  });
  it('amortigua la transición al ataque y lee el golpe de la foto autoritativa', () => {
    const early = walker('bruto'), late = walker('bruto');
    const before = early.rig.armL.rotation.z;
    for (const [w, cd] of [[early, 0.1], [late, 0.9]] as const) {
      w.z.mode = 'radio';
      w.z.attackCd = cd;
      poseZombie(w.rig, w.m, w.z, 1, 1 / 60);
      if (w === early) expect(Math.abs(w.rig.armL.rotation.z - before)).toBeLessThan(0.35);
      for (let i=0; i<25; i++) poseZombie(w.rig, w.m, w.z, 1, 1 / 60);
    }
    expect(Math.abs(early.rig.armL.rotation.z - late.rig.armL.rotation.z)).toBeGreaterThan(0.55);
  });
  it('reacciona al daño, limpia el destello y no escala el cuerpo por estar ralentizado', () => {
    const { z, rig, m } = walker('comun');
    rig.inner.scale.setScalar(1.3);
    z.hp -= 20;
    z.slowed = true;
    poseZombie(rig, m, z, 1, 1 / 60);
    expect(rig.mats[0].emissiveIntensity).toBeGreaterThan(0.2);
    for(let i=0;i<30;i++) poseZombie(rig, m, z, 1, 1 / 60);
    expect(rig.mats[0].emissiveIntensity).toBe(0);
    expect(rig.inner.scale.x).toBe(1.3);
  });
  it('la muerte conserva la pose del último fotograma y acaba en el suelo', () => {
    const { rig, z } = walker('corredor');
    const arm = rig.armL.rotation.z, leg = rig.legL.rotation.z, y = rig.inner.position.y;
    const fall = beginZombieFall(rig, z.kind, z.id);
    fall(1);
    expect(rig.armL.rotation.z).toBeCloseTo(arm);
    expect(rig.legL.rotation.z).toBeCloseTo(leg);
    expect(rig.inner.position.y).toBeCloseTo(y);
    fall(0);
    expect(Math.abs(rig.inner.rotation.z)).toBeGreaterThan(1.2);
    expect(rig.inner.position.y).toBeLessThan(-0.3);
  });
});

describe('actuación cartoon sin cambiar colisiones', () => {
  it('recoge la zancada y descansa aunque el modo siga siendo andar', () => {
    const { z, rig, m }=walker('corredor',60);
    for(let i=0;i<80;i++) poseZombie(rig,m,z,1,1/60);
    expect(rig.legL.rotation.z).toBeCloseTo(0,2);
    expect(rig.legR.rotation.z).toBeCloseTo(0,2);
    expect(rig.inner.position.y).toBeCloseTo(0,2);
    expect(rig.head.rotation.z).toBeCloseTo(0,2);
  });
  it('el bruto carga hombros y brazos antes de que el reloj de ataque se reinicie', () => {
    const z=zombie('bruto'), rig=makeZombie('bruto',1), m=createZombieMotion(z);
    z.mode='barricada';
    z.attackCd=.08;
    for(let i=0;i<30;i++) poseZombie(rig,m,z,1.4,1/60);
    const poised=rig.armL.rotation.z;
    expect(rig.inner.position.x).toBeLessThan(-.10);
    expect(rig.torso.scale.y).toBeLessThan(.95);
    z.attackCd=1.4;
    poseZombie(rig,m,z,1.4,1/60);
    expect(rig.inner.position.x).toBeGreaterThan(.13);
    expect(rig.armL.rotation.z).toBeLessThan(poised);
    expect(rig.inner.scale.x).toBe(1);
  });
  it('movimiento reducido contiene destello y deformación sin borrar el aviso de ataque', () => {
    const normal=walker('bruto'), reduced=walker('bruto');
    for(const a of [normal,reduced]) {
      a.z.mode='radio'; a.z.attackCd=.09; a.z.hp-=60;
      poseZombie(a.rig,a.m,a.z,1.4,1/60,a===reduced);
    }
    expect(reduced.rig.mats[0].emissiveIntensity).toBeLessThan(normal.rig.mats[0].emissiveIntensity);
    expect(reduced.rig.mats[0].emissiveIntensity).toBeGreaterThan(0);
    expect(reduced.rig.inner.position.x).toBeLessThan(0);
    expect(Math.abs(reduced.rig.torso.scale.y-1)).toBeLessThan(Math.abs(normal.rig.torso.scale.y-1));
  });
});
