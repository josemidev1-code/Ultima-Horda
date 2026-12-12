import { expect, it } from 'vitest';
import { eyeNear } from '../src/render/eyeClearance';

it('mantiene esquinas del plano cercano y temblor dentro de la cápsula FPS', () => {
  for(const ratio of [0.35,1,16/9,4,12,24]) for(const fov of [55,72,100,105]) {
    const near=eyeNear(ratio,fov,0.32);
    const reach=near*Math.hypot(1,Math.hypot(1,ratio)*Math.tan(fov*Math.PI/360));
    expect(reach+0.042+0.008).toBeLessThan(0.32);
  }
  expect(eyeNear(16/9,72,0.32)).toBe(0.03);
});
