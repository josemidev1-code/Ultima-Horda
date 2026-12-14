import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { PistolaDeCampo } from '../src/render/pistolaDeCampo';
import { makeWeapon } from '../src/render/models';
const aguja=(p:PistolaDeCampo)=>p.getObjectByName('fps-instrumento-indice')!;
it('utilería FPS: dos lotes cacheados, sin sombras ni cambios en la pistola táctica',()=>{
  const a=new PistolaDeCampo(), b=new PistolaDeCampo(), meshes:Mesh[]=[];
  a.traverse(o=>{if(o instanceof Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(2); expect(meshes.every(m=>!m.castShadow&&!m.receiveShadow)).toBe(true);
  for(const m of meshes)expect((b.getObjectByName(m.name) as Mesh).geometry).toBe(m.geometry);
  expect(makeWeapon('pistola').getObjectByName('fps-instrumento-indice')).toBeUndefined();
});
it('la aguja solo responde al pulso, atenúa movimiento reducido y vuelve a reposo sin afectar otras instancias',()=>{
  const a=new PistolaDeCampo(),b=new PistolaDeCampo(), base=aguja(a).rotation.y;
  a.actualizar(.1,false);expect(aguja(a).rotation.y).toBe(base);
  a.confirmarPulso();a.actualizar(1/60,false);const giro=base-aguja(a).rotation.y;
  expect(giro).toBeGreaterThan(1); expect(aguja(b).rotation.y).toBe(base);
  b.confirmarPulso();b.actualizar(1/60,true);expect(base-aguja(b).rotation.y).toBeLessThan(giro*.25);
  for(let i=0;i<120;i++)a.actualizar(1/60,false);
  expect(aguja(a).rotation.y).toBeCloseTo(base,5);
});
it('reserva margen a la izquierda de la ficha en compacto y recupera el encuadre ancho al redimensionar',()=>{
  const p=new PistolaDeCampo();p.encuadrar(960,640);const inicial=p.position.clone();
  p.encuadrar(760,570);expect(p.position.x).toBeLessThan(inicial.x);expect(p.position.y).toBeGreaterThan(inicial.y);
  p.encuadrar(960,640);expect(p.position.equals(inicial)).toBe(true);
});
