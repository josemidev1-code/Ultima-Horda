import { describe, it, expect } from 'vitest';
import * as T from 'three';
import { makeRadio, makePiece, makeZombie } from '../src/render/models';
import type { PieceKind, ZombieKind } from '../src/config';

const meshes = (root: T.Object3D) => {
  const arr: T.Mesh[] = [];
  root.traverse(o=>{ if (o instanceof T.Mesh) arr.push(o) }); return arr;
};
describe('siluetas de la cámara elevada', () => {
  it('estación: tirantes y consola, baliza y panel independientes', () => {
    const {group,beacon,panel}=makeRadio();
    expect(group.getObjectByName('mastil-y-tirantes')).toBeDefined();
    expect(group.getObjectByName('consola-y-caseta')).toBeDefined();
    expect(meshes(group)).toContain(beacon); expect(meshes(group)).toContain(panel);
    expect(meshes(group).length).toBeLessThanOrEqual(5);
    expect(new T.Box3().setFromObject(group).max.y).toBeGreaterThan(4);
  });
  for (const kind of ['barricada','pinchos','torreta','ralentizador'] as PieceKind[]) {
    it(kind + ': pocos lotes compartidos, fantasma uniforme y pivote intacto', () => {
      const a=makePiece(kind), b=makePiece(kind), tint=new T.MeshBasicMaterial({transparent:true});
      const ghost=makePiece(kind,tint);
      const parts=meshes(a);
      expect(parts.length).toBeLessThanOrEqual(3);
      expect(parts[0].geometry).toBe(meshes(b)[0].geometry);
      expect(meshes(ghost).every(m=>m.material===tint)).toBe(true);
      if(kind==='torreta') expect(a.getObjectByName('cabeza')?.children.length).toBeGreaterThan(0);
      if(kind==='barricada') expect(a.children[0].name).toBe('tablones-y-estacas');
    });
  }
  for(const kind of ['comun','bruto','hinchado','corredor'] as ZombieKind[]) {
    it(kind + ': firma superior visible y articulaciones conservadas',()=>{
      const a=makeZombie(kind), b=makeZombie(kind);
      const signature=a.group.getObjectByName('silueta-'+kind) as T.Mesh;
      expect(signature).toBeDefined();
      expect(signature.geometry).toBe((b.group.getObjectByName('silueta-'+kind) as T.Mesh).geometry);
      expect(a.head.parent).toBe(a.torso); expect(a.armR.parent).toBe(a.torso);
      expect(a.mats[0]).not.toBe(b.mats[0]); expect(meshes(a.group).length).toBeLessThanOrEqual(20);
    });
  }
});
