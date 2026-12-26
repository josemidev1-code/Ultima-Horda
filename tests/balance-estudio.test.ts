import { expect, it } from 'vitest';
import { type PieceKind } from '../src/config';
import { MAPAS, buildConfig, PATIO_CORRIMIENTO } from '../src/maps';
import { Game } from '../src/sim/game';
import { waveDef } from '../src/sim/waves';
import { EMBUDO, EXPANSION, makeBot, playLong } from './bot';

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
  if (m.id === MAPAS[0].id) {
    // Las plantillas también se usan en las pruebas del patio clásico, sin desplazar.
    const delta = g.cfg.patio ? PATIO_CORRIMIENTO : 0;
    return (expand ? EXPANSION : EMBUDO).map(([k,x,y]) => [k,x,y+delta]);
  }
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

it('alinea las dos filas del embudo con el centro de cada puerta en ambos patios', () => {
  for (const patio of [true,false]) for (const expand of [true,false]) {
    const g = new Game(buildConfig('emisora',2,patio),1);
    const plan = defenses(g,expand);
    for (const gate of g.map.gates) {
      const x = gate.lado === 'oeste' ? 3 : g.map.w-4;
      for (const y of [gate.y-1,gate.y]) {
        expect(plan).toContainEqual(['ralentizador',x,y]);
        expect(plan).toContainEqual(['pinchos',x+(x===3?1:-1),y]);
      }
    }
  }
});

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

// Carga de diagnóstico, no campaña: se parte directamente de la preparación de la 30.
// Las defensas reproducen la disposición de scripts/auditar-render.mjs; no se inyectan enemigos.
it.runIf(study === 'pico-30')('mide todos los pasos hasta el fin de la última oleada a 60 Hz', () => {
  const hz = 60;
  const kinds: PieceKind[] = ['barricada', 'pinchos', 'ralentizador', 'torreta'];
  for (const map of MAPAS) for (const nivel of [2,3]) for (const seed of [1,2,3]) {
    const g = new Game(buildConfig(map.id,nivel), seed), s = g.state;
    const ids = ['a','b'];
    ids.forEach((id,slot) => g.addPlayer(id,slot));
    s.wave = g.cfg.oleadas.total - 1;
    const cells: number[] = [];
    for (let y=2;y<g.map.h-2;y++) for (let x=2;x<g.map.w-2;x++) {
      const cell = g.map.idx(x,y);
      if (g.map.buildable[cell] && !g.map.staticBlocked(x,y)) cells.push(cell);
    }
    for (let i=0;i<16;i++) {
      const cell = cells[Math.floor((i+.25)*cells.length/16)], kind = kinds[i%4];
      s.pieces[cell] = {kind,hp:g.cfg.piezas[kind].vida,owner:i%2,cd:.5,aim:i*.2};
    }
    expect(Object.keys(s.pieces)).toHaveLength(16);
    s.gridVersion++;
    ids.forEach((_,slot) => g.apply({t:'listo',slot}));
    const bot = makeBot(seed);
    let peak = 0, tick = 0, composition = {}, snapshot = '', queueAtPeak=0;
    const dump = import.meta.env.VITE_PEAK_DUMP === '1';
    for (let n=1;n<=hz*300;n++) {
      g.step(1/hz,{a:bot(g,'a'),b:bot(g,'b')});
      if (s.zombies.length > peak) {
        peak=s.zombies.length;
        tick=n;
        queueAtPeak=s.spawnQueue.length;
        const counts = {comun:0,corredor:0,bruto:0,hinchado:0,lanzador:0};
        for (const z of s.zombies) counts[z.kind]++;
        composition=counts;
        if (dump) snapshot=JSON.stringify(s);
      }
      if (s.phase==='derrota' || s.phase==='victoria') break;
    }
    expect(['derrota','victoria']).toContain(s.phase);
    expect(peak).toBeGreaterThan(0);
    const metrics = {map:map.id,nivel,seed,hz,peak,tick,seconds:tick/hz,composition,queueAtPeak,
      end:s.phase,endSeconds:s.time,queueAtEnd:s.spawnQueue.length};
    console.log('PICO30',JSON.stringify(metrics));
    if (dump) console.log('FOTO30',JSON.stringify({metrics,state:JSON.parse(snapshot)}));
  }
}, 180000);
