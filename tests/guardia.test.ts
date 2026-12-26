import {expect, it} from 'vitest';
import {Mesh,Vector3} from 'three';
import {MAPAS} from '../src/maps';
import {crearGuardia} from '../src/render/guardia';
import {PistolaDeCampo} from '../src/render/pistolaDeCampo';

it.each(MAPAS)('$id · los tres lotes se reutilizan y el pivote gira fuera de la zona jugable',mapa=>{
  const a=crearGuardia(mapa.id)!, b=crearGuardia(mapa.id)!;
  const partes=a.root.children as Mesh[];
  expect(partes.length).toBe(3);
  const pose=partes[2].quaternion.clone();
  a.animar(1.3);
  expect(partes[2].quaternion.equals(pose)).toBe(false);
  expect(b.root.children[2].quaternion.equals(pose)).toBe(true);
  a.root.updateMatrixWorld(true);
  let tris=0;
  partes.forEach((m,i)=>{
    expect(m.geometry).toBe((b.root.children[i] as Mesh).geometry);
    const pos=m.geometry.getAttribute('position');
    tris+=pos.count/3;
    const point=new Vector3();
    let dentro=0;
    for(let j=0;j<pos.count;j++){
      point.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld);
      if(point.x>=0&&point.x<=mapa.ancho&&point.z>=0&&point.z<=mapa.alto)dentro++;
    }
    expect(dentro).toBe(0);
  });
  expect(tris).toBeLessThan(11000);
  a.animar(0);
  expect(partes[2].quaternion.equals(pose)).toBe(true);
});
it('la carcasa no corta los trazos del dial',()=>{
  const arma=new PistolaDeCampo();
  const geo=(arma.children[0] as Mesh).geometry;
  const color=geo.getAttribute('color'),p=geo.getAttribute('position');
  let sobreEsfera=0;
  for(let i=0;i<p.count;i++){
    if(color.getX(i)>.08||color.getZ(i)<.008)continue;
    const y=p.getY(i)-.108,z=p.getZ(i)-.039;
    const r=Math.hypot(p.getX(i),z*Math.cos(.82)-y*Math.sin(.82));
    if(r<.061&&y*Math.cos(.82)+z*Math.sin(.82)>.021)sobreEsfera++;
  }
  expect(sobreEsfera).toBe(0);
});