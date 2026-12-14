import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {MAPAS,buildConfig} from '../src/maps';
import {Cell,YardMap} from '../src/sim/grid';
import {crearPerimetro} from '../src/render/perimetro';
import {makeWeapon} from '../src/render/models';
describe('fortificación y equipo legible en FPS',()=>{
  for(const mapa of MAPAS)it(mapa.id+': marca cada entrada sin cerrar su paso',()=>{
    const grid=new YardMap(buildConfig(mapa.id,1));
    const hash=Array.from(grid.cells);const group=crearPerimetro(grid,mapa);
    expect(group.children).toHaveLength(2);
    for(const o of group.children as T.Mesh[]){
      const p=o.geometry.getAttribute('position');
      for(let j=0;j<p.count;j++){
        const x=Math.floor(p.getX(j)),y=Math.floor(p.getZ(j));
        expect(grid.cells[grid.idx(x,y)]).toBe(Cell.Muro);
      }
    }
    const markers=(group.children[1] as T.Mesh).geometry.getAttribute('position');
    for(const e of mapa.entradas)for(const edge of [e.desde-1,e.hasta+1]){
      const x=e.lado==='oeste'?0:e.lado==='este'?mapa.ancho-1:edge;
      const z=e.lado==='norte'?0:e.lado==='sur'?mapa.alto-1:edge;
      let lit=false;
      for(let i=0;i<markers.count;i++) if(Math.floor(markers.getX(i))===x&&Math.floor(markers.getZ(i))===z&&markers.getY(i)>2.0)lit=true;
      expect(lit).toBe(true);
    }
    expect(Array.from(grid.cells)).toEqual(hash);
  });
  it('no reutiliza el muro antiguo al abrir el Patio ampliado con el mismo id',()=>{
    const old = buildConfig('emisora',1,false), next = buildConfig('emisora',1);
    const base=crearPerimetro(new YardMap(old),old.mapa);
    const grande=crearPerimetro(new YardMap(next),next.mapa);
    const ray=new T.Raycaster(new T.Vector3(15.5,.5,20.5),new T.Vector3(0,0,1));
    expect(ray.intersectObject(base,true)[0]?.point.z).toBeLessThan(22);
    expect(ray.intersectObject(grande,true)[0]?.point.z).toBeGreaterThan(29);
    expect((base.children[0] as T.Mesh).geometry).not.toBe((grande.children[0] as T.Mesh).geometry);
  });
  for(const kind of ['pistola','escopeta','bazuca'] as const)it(kind+': carcasa escénica y código luminoso reutilizables',()=>{
    const a=makeWeapon(kind),b=makeWeapon(kind);
    for(const prefix of ['carcasa-','distintivo-']){
      const one=a.getObjectByName(prefix+kind) as T.Mesh;
      expect(one).toBeDefined(); expect(one.geometry).toBe((b.getObjectByName(prefix+kind) as T.Mesh).geometry);
    }
    expect(a.children.length).toBeLessThanOrEqual(3);
    if(kind==='bazuca')expect(a.getObjectByName('cohete')).toBeDefined();
  });
});
