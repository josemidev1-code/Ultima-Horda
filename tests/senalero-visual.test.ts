import { expect,it } from 'vitest';
import { Group,Mesh } from 'three';
import { crearSenalero } from '../herramientas/laboratorio-agujas/senalero';

it('avisa alzando el farol y acciona la palanca, sin acumular poses ni materiales',()=>{
  const a=crearSenalero(),b=crearSenalero(),grupo=new Group();grupo.add(a.objeto,b.objeto);
  let lotes=0,tri=0;a.objeto.traverse(o=>{if(o instanceof Mesh){lotes++;tri+=o.geometry.attributes.position.count/3;
    expect((b.objeto.getObjectByName(o.name) as Mesh).geometry).toBe(o.geometry);}});
  expect(lotes).toBe(4);expect(tri).toBeLessThan(2600);
  const farol=a.objeto.getObjectByName('guardavia-farol-v1')!.parent!;
  const palanca=a.objeto.getObjectByName('guardavia-manivela-v1')!.parent!;
  a.posar('aviso',2);const aviso=farol.rotation.z;expect(aviso).toBeGreaterThan(1.4);
  a.posar('corte',3);expect(farol.rotation.z).toBeLessThan(aviso);expect(palanca.rotation.x).toBeGreaterThan(.2);
  a.posar('aviso',2);expect(farol.rotation.z).toBe(aviso);
  a.dispose();expect(grupo.children).toEqual([b.objeto]);b.dispose();
});
