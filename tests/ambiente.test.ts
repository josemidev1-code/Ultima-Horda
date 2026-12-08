import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MAPAS } from '../src/maps';
import { crearAmbiente } from '../src/render/ambiente';

describe('escenografía exclusivamente visual', () => {
  for (const map of MAPAS) {
    it(map.id + ': hito legible, lotes limitados y ciclo de vida independiente', () => {
      const world = new THREE.Group();
      const original = JSON.stringify(map);
      const decor = crearAmbiente(world, map);
      const group = world.getObjectByName('ambiente:' + map.id)!;
      expect(group).toBeDefined();
      const batches = group.children.filter(c => c instanceof THREE.InstancedMesh);
      const dust = group.children.find(c => c instanceof THREE.Points) as THREE.Points;
      expect(batches.length).toBeGreaterThan(0);
      expect(group.children.length).toBeLessThanOrEqual(4);
      expect(group.getObjectByProperty('isLight', true)).toBeUndefined();
      for (const obj of batches) {
        const batch = obj as THREE.InstancedMesh;
        for (let i = 0; i < batch.count; i++) {
          const m = new THREE.Matrix4(); batch.getMatrixAt(i, m);
          const box = new THREE.Box3(new THREE.Vector3(-0.5,-0.5,-0.5), new THREE.Vector3(0.5,0.5,0.5)).applyMatrix4(m);
          expect(box.max.x < 0 || box.min.x > map.ancho || box.max.z < 0 || box.min.z > map.alto).toBe(true);
        }
      }
      expect(dust.geometry.getAttribute('position').count).toBeLessThanOrEqual(300);
      const released: string[] = [];
      for (const o of group.children as THREE.Mesh[]) {
        o.geometry.addEventListener('dispose', () => released.push('geo'));
        (o.material as THREE.Material).addEventListener('dispose', () => released.push('mat'));
      }
      decor.update(1 / 60);
      decor.dispose();
      expect(released.length).toBeGreaterThanOrEqual(4);
      expect(world.children).toHaveLength(0);
      expect(JSON.stringify(map)).toBe(original);
    });
  }
});
