import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { teammateLine } from '../src/ui/feedback';
import { spatialPan } from '../src/audio';
import { MAPAS } from '../src/maps';
import { frameYard, tacticalMove, TACTICAL_FOV, TACTICAL_FORWARD } from '../src/render/tacticalCamera';

function camera(w: number, h: number, aspect: number) {
  const shot = frameYard(w, h, aspect);
  const c = new PerspectiveCamera(TACTICAL_FOV, aspect, 0.03, shot.far);
  c.position.copy(shot.eye);
  c.lookAt(shot.target);
  c.updateMatrixWorld();
  return c;
}

describe('cámara táctica', () => {
  for (const map of MAPAS) {
    for (const aspect of [21 / 9, 16 / 9, 4 / 3, 390 / 844, 320 / 900]) {
      it(`incluye tablero, puertas y altura de figuras: ${map.id} a ${aspect.toFixed(2)}`, () => {
        const c = camera(map.ancho, map.alto, aspect);
        for (const x of [0, map.ancho]) for (const z of [0, map.alto]) for (const y of [0, 3]) {
          const ndc = new Vector3(x, y, z).project(c);
          expect(Math.abs(ndc.x)).toBeLessThan(0.94);
          expect(Math.abs(ndc.y)).toBeLessThan(0.90);
          expect(ndc.z).toBeGreaterThan(-1);
          expect(ndc.z).toBeLessThan(1);
        }
      });
    }
  }

  it('recupera por raycast la misma casilla que se ve al apuntar en horizontal o vertical', () => {
    const floor = new Plane(new Vector3(0, 1, 0), 0);
    for (const aspect of [16 / 9, 9 / 16]) {
      const c = camera(32, 24, aspect);
      for (const [x, z] of [[0.5, 0.5], [31.5, 23.5], [8.5, 19.5], [16.5, 12.5]]) {
        const p = new Vector3(x, 0, z).project(c);
        const ray = new Raycaster();
        ray.setFromCamera(new Vector2(p.x, p.y), c);
        const hit = ray.ray.intersectPlane(floor, new Vector3())!;
        expect(hit.x).toBeCloseTo(x, 5);
        expect(hit.z).toBeCloseTo(z, 5);
      }
    }
  });

  it('HUD y audio usan la misma derecha de pantalla aunque el jugador apunte hacia otro lado', () => {
    const me = { x: 16, y: 12, aim: Math.PI / 2 };
    const right = tacticalMove(6, 0), up = tacticalMove(0, -6);
    const teammate = { x: me.x + right.x, y: me.y + right.y };
    expect(teammateLine(me, teammate, TACTICAL_FORWARD)).toBe('Derecha · 6 casillas');
    expect(spatialPan(teammate, me, TACTICAL_FORWARD)).toBeCloseTo(0.8);
    expect(teammateLine(me, { x: me.x + up.x, y: me.y + up.y }, TACTICAL_FORWARD)).toBe('Delante · 6 casillas');
  });

  it('W/S y A/D se mueven arriba/abajo e izquierda/derecha respecto a pantalla', () => {
    const c = camera(32, 24, 16 / 9);
    const origin = new Vector3(16, 0, 12);
    const center = origin.clone().project(c);
    for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const m = tacticalMove(x, y);
      const screen = origin.clone().add(new Vector3(m.x, 0, m.y)).project(c).sub(center);
      if (x) { expect(Math.sign(screen.x)).toBe(x); expect(screen.y).toBeCloseTo(0, 5); }
      if (y) { expect(Math.sign(screen.y)).toBe(-y); expect(screen.x).toBeCloseTo(0, 5); }
      expect(Math.hypot(m.x, m.y)).toBeCloseTo(1);
    }
    const ahead = tacticalMove(0, -1);
    expect(Math.atan2(ahead.y, ahead.x)).toBeCloseTo(TACTICAL_FORWARD);
  });
});
