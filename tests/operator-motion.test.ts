import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { makePlayer } from '../src/render/models';

describe('supervivientes articulados', () => {
  it('distinto cuerpo y cara y mismo anclaje en cada compañero', () => {
    const field=makePlayer(0), signal=makePlayer(1);
    expect(field.face.geometry).not.toBe(signal.face.geometry);
    expect(field.weapon.parent).toBe(field.upper);
    expect(signal.weapon.name).toBe('arma');
    expect(field.groundMark.parent).toBe(field);
    expect(field.upper.getObjectByName('operador-equipado')).toBeDefined();
    for(const a of [field,signal]){
      const size=new Box3().setFromObject(a).getSize(new Vector3());
      expect(size.y).toBeGreaterThan(1.25);
      expect(size.y).toBeLessThan(1.86);
    }
  });
  it('anima a partir de la posición, no mueve el aro y vuelve al reposo', () => {
    const a=makePlayer(0);
    a.animate(1/60);
    for(let i=0;i<31;i++){a.position.x+=.028; a.animate(1/60);}
    expect(Math.abs(a.legL.rotation.z)+Math.abs(a.legR.rotation.z)).toBeGreaterThan(.15);
    expect(a.groundMark.position.y).toBeCloseTo(.03);
    for(let i=0;i<100;i++)a.animate(1/60);
    expect(a.legL.rotation.z).toBeCloseTo(0,2);
    expect(a.legR.rotation.z).toBeCloseTo(0,2);
    expect(a.position.x).toBeCloseTo(.868,3);
  });
  it('movimiento reducido suaviza el vaivén sin borrar la zancada', () => {
    const a=makePlayer(1), b=makePlayer(1);
    a.animate(1/60); b.animate(1/60,true);
    for(let i=0;i<31;i++){a.position.x+=.021;b.position.x+=.021;a.animate(1/60);b.animate(1/60,true);}
    expect(Math.abs(a.upper.rotation.x)).toBeGreaterThan(Math.abs(b.upper.rotation.x));
    expect(Math.abs(b.legL.rotation.z)+Math.abs(b.legR.rotation.z)).toBeGreaterThan(.1);
  });
});
