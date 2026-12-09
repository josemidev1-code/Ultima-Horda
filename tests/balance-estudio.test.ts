import { expect, it } from 'vitest';
import { type PieceKind } from '../src/config';
import { MAPAS, buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { waveDef } from '../src/sim/waves';
import { EMBUDO, EXPANSION, playLong } from './bot';

it('reparte exactamente el presupuesto de enemigos en las oleadas generadas de cada nivel', () => {
  for (const nivel of [1, 2, 3]) {
    const cfg = buildConfig(MAPAS[0].id, nivel);
    const o = cfg.oleadas;
    for (let n = o.primeras.length; n < o.total; ++n) {
      const expected = Math.round(o.zombisBase + o.zombisPorOleada * (n - o.primeras.length + 1));
      const actual = waveDef(cfg, n).grupos.reduce((sum, group) => sum + group.cantidad, 0);
      expect(actual, 'nivel ' + nivel + ', oleada ' + (n + 1)).toBe(expected);
    }
  }
});

// Plantilla local de cada puerta: eje longitudinal hacia dentro, lateral respecto al centro.
function defenses(g: Game, expand: boolean): [PieceKind, number, number][] {
  const m = g.cfg.mapa;
  if (m.id === MAPAS[0].id) return expand ? EXPANSION : EMBUDO;
  const plans = m.entradas.map(e => {
    const cells: [PieceKind, number, number][] = [];
    const put = (kind: PieceKind, depth: number, offset: number) => {
      const lateral = Math.floor((e.desde + e.hasta) / 2) + offset;
      const x = e.lado === 'oeste' ? depth : e.lado === 'este' ? m.ancho - 1 - depth : lateral;
      const y = e.lado === 'norte' ? depth : e.lado === 'sur' ? m.alto - 1 - depth : lateral;
      if (g.map.buildable[g.map.idx(x,y)]) cells.push([kind,x,y]);
    };
    for (const a of [-2,-1,2,3]) put('barricada',3,a);
    for(let d=3;d<11;d++) for(const a of [0,1]) put((d-3)%3===0?'ralentizador':'pinchos',d,a);
    if(expand) for(const d of [6,8,10,12]) for(const a of [-2,3]) put('torreta',d,a);
    return cells;
  });
  // Repartir el presupuesto inicial entre todas las puertas.
  const ordered: [PieceKind,number,number][] = [];
  for(let n=0;n<Math.max(...plans.map(p=>p.length));n++) for(const p of plans) if(p[n]) ordered.push(p[n]);
  return ordered;
}

const study = import.meta.env.VITE_BALANCE_STUDY;
it.runIf(study === '1' || study === 'patio-60')('estudio reproducible por mapa, estrategia y jugadores', () => {
  const control = study === 'patio-60';
  const levels = control ? [1] : String(import.meta.env.VITE_BALANCE_LEVELS ?? '2').split(',').map(Number);
  if (!levels.length || levels.some(n => ![1, 2, 3].includes(n)) || new Set(levels).size !== levels.length)
    throw Error('VITE_BALANCE_LEVELS: usa 1, 2 o 3 sin repetir, separados por comas.');
  const hz = control ? 60 : 30;
  console.log('mapa,nivel,hz,semilla,jugadores,estrategia,oleada_alcanzada,fase,vida_radio,segundos_simulados');
  for (const nivel of levels) for (const m of (control ? MAPAS.filter(m => m.id === 'emisora') : MAPAS)) {
    for (const seed of [1,2,3]) for (const count of (control ? [1] : [1,2])) {
      const ids = ['a','b'].slice(0,count);
      for (const mode of (control ? ['expansion'] : ['solo-disparos','embudo','expansion'])) {
        const game = new Game(buildConfig(m.id,nivel),seed);
        ids.forEach((id,slot)=>game.addPlayer(id,slot));
        const result = playLong(game,ids,mode==='solo-disparos'?[]:defenses(game,mode==='expansion'),seed,4000,hz);
        console.log([m.id,nivel,hz,seed,count,mode,result.wave+1,result.phase,result.radioHp,result.time.toFixed(2)].join(','));
        expect(['derrota','victoria']).toContain(result.phase);
      }
    }
  }
}, 3_600_000);
