import { describe,it,expect } from 'vitest';
import { configSubestacion } from '../src/dev/subestacion';
import { MAPAS } from '../src/maps';
import { Game } from '../src/sim/game';
import { INF } from '../src/sim/pathing';
import { playOut } from './bot';

describe('Subestación: turno local',()=>{
  it('conecta seis puntos de entrada y mantiene el cruce entre los dos bancos',()=>{
    const g=new Game(configSubestacion()), m=g.map, d=g.flowFor('comun');
    expect(MAPAS.map(m=>m.id)).not.toContain('subestacion');
    expect(m.spawns).toHaveLength(6);
    for(const s of m.spawns) expect(d[m.idx(Math.floor(s.x),Math.floor(s.y))]).toBeLessThan(INF);
    expect(m.staticBlocked(8,9)).toBe(true);
    expect(m.staticBlocked(10,9)).toBe(false);
    expect(m.staticBlocked(12,9)).toBe(true);
  });
  it('un jugador del bot puede ganar las dos oleadas sin alterar vidas ni eliminar enemigos',()=>{
    const g=new Game(configSubestacion());g.addPlayer('local',0);
    const st=playOut(g,['local'],[],1,150);
    expect(st.phase).toBe('victoria');
    expect(st.kills).toBe(13);
  });
});
