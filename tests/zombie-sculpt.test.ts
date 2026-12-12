import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { makeZombie } from '../src/render/models';
import { zombieProfiles } from '../src/render/zombieSculpt';

const kinds = ['comun', 'corredor', 'bruto', 'hinchado'] as const;
describe('elenco cartoon', () => {
  it('define cuatro proporciones de cuerpo, no trajes recoloreados', () => {
    expect(new Set(kinds.map(kind => JSON.stringify(zombieProfiles[kind].torso))).size).toBe(4);
    expect(zombieProfiles.bruto.torso[2]).toBeGreaterThan(zombieProfiles.comun.torso[2] * 1.6);
    expect(zombieProfiles.corredor.leg[0]).toBeGreaterThan(zombieProfiles.hinchado.leg[0]);
    expect(zombieProfiles.hinchado.torso[0]).toBeGreaterThan(zombieProfiles.corredor.torso[0] * 1.8);
  });
  for (const kind of kinds) it(kind + ' utiliza seis mallas, conserva pivotes y comparte geometría', () => {
    const a=makeZombie(kind, 1), b=makeZombie(kind, 2);
    const meshes: Mesh[]=[];
    a.group.traverse(o=>{if(o instanceof Mesh) meshes.push(o);});
    expect(meshes).toHaveLength(6);
    expect(a.head.parent).toBe(a.torso);
    expect(a.legL.parent).toBe(a.inner);
    expect(a.armR.parent).toBe(a.torso);
    for(const mesh of meshes) {
      expect(mesh.geometry).toBe((b.group.getObjectByName(mesh.name) as Mesh).geometry);
      expect(mesh.material).toBe(a.mats[0]);
    }
    const size=new Box3().setFromObject(a.group).getSize(new Vector3());
    expect(size.y).toBeGreaterThan(.85);
    expect(size.y).toBeLessThan(2.4);
    if (kind==='hinchado') expect(a.belly?.getObjectByName('silueta-hinchado')).toBeDefined();
    else expect(a.belly).toBeUndefined();
  });
});
