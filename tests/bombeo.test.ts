import { Box3, Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import { crearAmbiente } from '../src/render/ambiente';
import { describe, expect, it } from 'vitest';
import { configBombeo } from '../src/dev/bombeo';
import { MAPAS } from '../src/maps';
import { Game } from '../src/sim/game';
import { INF } from '../src/sim/pathing';
import { playOut } from './bot';

describe('Bombeo · escenario local de dos flancos',()=>{
  it('las seis rutas óptimas pasan por su abertura y terminan en lados opuestos de la radio',()=>{
    const g=new Game(configBombeo()), m=g.map, d=g.flowFor('comun');
    expect(MAPAS.map(m=>m.id)).not.toContain('bombeo');
    expect(m.spawns).toHaveLength(6);
    expect(new Set(m.spawns.map(s=>s.lado))).toEqual(new Set(['oeste','este']));
    for(const s of m.spawns){
      const oeste=s.lado==='oeste';
      expect(d[m.idx(s.x,s.y)]).toBeLessThan(INF);
      const ruta=g.predictRoute('comun',s.x,s.y);
      expect(ruta.some(({x,y})=>oeste ? x===7&&y>=11&&y<=13 : x===18&&y>=6&&y<=8)).toBe(true);
      const final=ruta[ruta.length-1];
      expect(d[m.idx(final.x,final.y)]).toBe(0);
      expect(oeste ? final.x<13 : final.x>=13).toBe(true);
    }
    for(const [x,y] of [[8,12],[17,7]])expect(g.canBuild('pinchos',x,y)).toBeNull();
  });
  it('empieza sobre suelo libre y se puede ganar con el bot sin editar la simulación',()=>{
    const g=new Game(configBombeo());
    g.addPlayer('local',0);
    const p=g.state.players[0];
    expect(g.map.staticBlocked(Math.floor(p.x),Math.floor(p.y))).toBe(false);
    const estado=playOut(g,['local'],[],1,150);
    expect(estado.phase).toBe('victoria');
    expect(estado.kills).toBe(14);
  });
});

it('la torre y la tubería quedan fuera del patio y comparten los dos lotes de horizonte',()=>{
  const mundo=new Group(), mapa=configBombeo().mapa;
  const ambiente=crearAmbiente(mundo,mapa);
  const lotes=mundo.getObjectByName('ambiente:bombeo')!.children.filter((o):o is InstancedMesh=>o instanceof InstancedMesh);
  expect(lotes.length).toBe(2);
  let norte=0;
  for(const lote of lotes) for(let i=0;i<lote.count;i++){
    const matriz=new Matrix4();lote.getMatrixAt(i,matriz);
    const b=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)).applyMatrix4(matriz);
    expect(b.max.x<0||b.min.x>mapa.ancho||b.max.z<0||b.min.z>mapa.alto).toBe(true);
    if(b.max.z<0){expect(b.max.z).toBeLessThan(-2);norte++;}
  }
  expect(norte).toBeGreaterThan(50);
  expect(norte).toBeLessThanOrEqual(90);
  ambiente.dispose();
});
