import {expect,it} from 'vitest';
import {CONFIG,type ZombieKind} from '../src/config';
import {YardMap} from '../src/sim/grid';
import {emitirSOS,nuevaBaliza,pasoSOS,SOS} from '../src/sim/baliza';
const mapa=new YardMap({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}});
const libre={mapa,bloqueada:()=>false};
const z=(id:number,x:number,y:number,kind:ZombieKind='comun')=>({id,x:x+.5,y:y+.5,kind,hp:3});
const b=nuevaBaliza(8,8), ninguno=new Set<number>();
it('elige solo comunes por distancia caminable e id; límites y reservas no dependen del orden',()=>{
  const zs=[z(5,8,7),z(8,8,9),z(3,9,8),z(9,8,6),z(4,8,9,'corredor'),z(10,9,8,'bruto'),z(12,9,8,'hinchado'),z(2,7,8)];
  const r=new Set([2]);const e=emitirSOS(libre,b,zs,r);
  expect(e.ids).toEqual([3,5,8]);expect(emitirSOS(libre,b,[...zs].reverse(),r)).toEqual(e);
});
it('no atraviesa muros ni esquinas; recalcula el siguiente paso sin mutar posiciones',()=>{
  const muro={mapa,bloqueada:(x:number,y:number)=>x===9&&y===8};
  const zs=[z(1,10,8)];const e=emitirSOS(muro,b,zs,ninguno);expect(e.ids).toEqual([1]);
  const d=pasoSOS(muro,e,zs,ninguno).destinos[0];expect(d.celda).not.toEqual({x:9,y:8});expect(Math.abs(d.celda.x-10)+Math.abs(d.celda.y-8)).toBe(1);
  const cerrado={mapa,bloqueada:(x:number)=>x===9};
  expect(pasoSOS(cerrado,e,zs,ninguno).estado.ids).toEqual([]);expect(zs[0].x).toBe(10.5);
});
it('expira al tick 90 y no repesca bajas, no se rearma ni cambia tras serializar',()=>{
  const zs=[z(1,8,7),z(2,8,9)];let e=emitirSOS(libre,b,zs,ninguno);
  e=pasoSOS(libre,e,zs,new Set([2])).estado;expect(e.ids).toEqual([1]);
  for(let i=1;i<SOS.duracionTicks;i++)e=pasoSOS(libre,JSON.parse(JSON.stringify(e)),zs,ninguno).estado;
  expect(e.fase).toBe('agotada');expect(emitirSOS(libre,e,zs,ninguno)).toEqual(e);expect(pasoSOS(libre,e,zs,ninguno).destinos).toEqual([]);
});
it('radio física, paredes y duración no se sustituyen por distancia en línea recta',()=>{
  const cercado={mapa,bloqueada:(x:number)=>x===9};
  expect(emitirSOS(cercado,b,[z(1,10,8),z(2,2,8)],ninguno).ids).toEqual([]);
  expect(emitirSOS(libre,nuevaBaliza(-1,4),[],ninguno).fase).toBe('lista');
  expect(pasoSOS(libre,emitirSOS(libre,b,[z(1,8,7)],ninguno),[z(1,8,8)],ninguno).estado.ids).toEqual([]);
});
