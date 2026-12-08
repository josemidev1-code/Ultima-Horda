import { describe, expect, it } from 'vitest';
import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { FpsBuildSight } from '../src/render/fpsBuildSight';

function scenario(height: number, x = 4) {
  const sight = new FpsBuildSight(20, 20);
  const object = new Mesh(new BoxGeometry(0.9, height, 0.9), new MeshBasicMaterial());
  object.position.set(x + .5, height / 2, 5.5);
  object.updateMatrixWorld();
  sight.add(object, x, 5);
  return sight;
}
const from = new Vector3(1.5, 1.55, 5.5);
describe('línea de visión de construcción FPS', () => {
  it('un cuerpo intermedio opaco bloquea suelo situado detrás, no el suelo anterior', () => {
    const s = scenario(1.6);
    expect(s.blocked(from, 6.5, 5.5)).toBe(true);
    expect(s.blocked(from, 3.5, 5.5)).toBe(false);
  });
  it('el rayo puede pasar por encima de un obstáculo bajo, y a su lado', () => {
    expect(scenario(.25, 2).blocked(from, 7.5, 5.5)).toBe(false);
    expect(scenario(2).blocked(from, 6.5, 1.5)).toBe(false);
  });
  it('la casilla final sigue sujeta al motivo de rechazo de la simulación', () => {
    expect(scenario(2).blocked(from, 4.5, 5.5)).toBe(false);
  });
});
