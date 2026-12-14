import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

function read(path) {
  const b = readFileSync(new URL('../public/models/' + path + '.glb', import.meta.url));
  const len = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + len));
  const primitive = j.meshes[0].primitives[0];
  const bytes = i => {
    const v = j.bufferViews[j.accessors[i].bufferView];
    const start = 28 + len + (v.byteOffset || 0);
    return b.subarray(start, start + v.byteLength);
  };
  return { j, primitive, bytes };
}

for (const kind of ['comun', 'corredor', 'bruto', 'hinchado']) {
  it(kind + ': LOD intercambiable sobre el esqueleto vivo', () => {
    const a = read(kind), b = read('lod/' + kind);
    for (const key of ['nodes', 'skins', 'animations', 'materials']) expect(b.j[key]).toEqual(a.j[key]);
    expect(b.j.animations).toHaveLength(6);
    expect(b.j.meshes).toHaveLength(1);
    expect(b.j.meshes[0].primitives).toHaveLength(1);
    expect(b.primitive).toEqual(a.primitive);
    const { indices, attributes } = b.primitive;
    expect(b.j.accessors[indices].count / a.j.accessors[indices].count).toBeLessThan(.40);
    const mutable = new Set([indices, ...Object.values(attributes)]);
    for (let i = 0; i < a.j.accessors.length; i++) {
      if (!mutable.has(i)) {
        expect(b.j.accessors[i]).toEqual(a.j.accessors[i]);
        expect(b.bytes(i).equals(a.bytes(i))).toBe(true);
      }
    }
    const weights = b.bytes(attributes.WEIGHTS_0), joints = b.bytes(attributes.JOINTS_0);
    for (let v = 0; v < b.j.accessors[attributes.POSITION].count; v++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        const w = weights.readFloatLE(16 * v + 4 * k);
        sum += w;
        if (w) expect(joints[4 * v + k]).toBeLessThan(b.j.skins[0].joints.length);
      }
      expect(sum).toBeCloseTo(1, 5);
    }
  });
}
