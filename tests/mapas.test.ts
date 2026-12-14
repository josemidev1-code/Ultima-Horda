import { describe, expect, it } from 'vitest';
import { MAPAS, NIVELES, PATIO_CORRIMIENTO, buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { CONFIG } from '../src/config';
import { playLong } from './bot';

describe('mapas y niveles', () => {
  for (const m of MAPAS) {
    it(`${m.nombre}: desde todas las entradas se llega a la radio y nada pisa las entradas`, () => {
      const g = new Game(buildConfig(m.id, 2), 1);
      expect(g.map.spawns.length).toBe(m.entradas.reduce((a, e) => a + e.hasta - e.desde + 1, 0));
      for (const kind of ['comun', 'corredor', 'bruto', 'hinchado'] as const) {
        const dist = g.flowFor(kind);
        for (const sp of g.map.spawns) expect(Number.isFinite(dist[g.map.idx(sp.x, sp.y)])).toBe(true);
      }
      // La ruta prevista desde cada puerta acaba junto a la radio.
      for (const gt of g.map.gates) {
        const route = g.predictRoute('comun', gt.x, gt.y);
        const end = route[route.length - 1];
        expect(Math.hypot(end.x + 0.5 - g.map.radioCenter.x, end.y + 0.5 - g.map.radioCenter.y)).toBeLessThan(2.2);
      }
      // Ni la radio ni los obstáculos tapan una puerta ni su zona de entrada.
      for (const sp of g.map.spawns) expect(g.map.staticBlocked(sp.x, sp.y)).toBe(false);
    });

    it(`${m.nombre}: sin construir se pierde pronto`, () => {
      const g = new Game(buildConfig(m.id, 2), 3);
      g.addPlayer('a', 0);
      const s = playLong(g, ['a'], [], 3, 900);
      expect(s.phase).toBe('derrota');
      expect(s.wave).toBeLessThanOrEqual(3);
    }, 30000);
  }

  it('ninguna celda de Muelle u Hospital pertenece a dos obstáculos o a la radio y un obstáculo', () => {
    for(const id of ['muelle','hospital']) {
      const m = buildConfig(id,2).mapa, occupied = new Set<number>();
      for (const rect of [m.radio,...m.obstaculos])
        for(let y=rect.y;y<rect.y+rect.alto;y++) for(let x=rect.x;x<rect.x+rect.ancho;x++) {
          const key=y*m.ancho+x;
          expect(occupied.has(key),id+': '+x+','+y).toBe(false);
          occupied.add(key);
        }
    }
  });

  it('mantiene libres los dos puestos de operador y la franja de cada puerta en los cuatro mapas', () => {
    for (const map of MAPAS) {
      const g = new Game(buildConfig(map.id,2),1);
      g.addPlayer('a',0); g.addPlayer('b',1);
      const r = g.cfg.jugador.radio;
      for (const p of g.state.players) for (const dx of [-r,r]) for (const dy of [-r,r])
        expect(g.map.staticBlocked(Math.floor(p.x+dx),Math.floor(p.y+dy)), map.id).toBe(false);
      for (const sp of g.map.spawns) for(let d=0;d<map.zonaEntrada;d++) {
        const x=sp.x+(sp.lado==='oeste'?d:sp.lado==='este'?-d:0);
        const y=sp.y+(sp.lado==='norte'?d:sp.lado==='sur'?-d:0);
        expect(g.map.staticBlocked(x,y), map.id).toBe(false);
      }
    }
  });

  it('las rutas del Muelle recorren calles opuestas antes de girar hacia el centro', () => {
    const g = new Game(buildConfig('muelle',2),1);
    const [norte,sur] = g.map.gates.map(e => g.predictRoute('comun',e.x,e.y));
    expect(norte.some(c=>c.x>=6&&c.x<10&&c.y===10)).toBe(true);
    expect(sur.some(c=>c.x>=24&&c.x<28&&c.y===13)).toBe(true);
    expect(norte.at(-1)!.x).toBeLessThan(g.map.radioCenter.x);
    expect(sur.at(-1)!.x).toBeGreaterThan(g.map.radioCenter.x);
  });

  it('el pasillo oeste de urgencias admite trampas, mantiene el paso y deja la cara este abierta', () => {
    const g = new Game(buildConfig('hospital',2),1);
    // Las dos alas encuadran cuatro celdas de suelo transitable, sin un muro invisible.
    for(let x=6;x<=10;x++) {
      expect(g.map.staticBlocked(x,12)).toBe(true);
      expect(g.map.staticBlocked(x,17)).toBe(true);
      for(let y=13;y<=16;y++) expect(g.map.buildable[g.map.idx(x,y)]).toBe(1);
    }
    for(let y=10;y<=19;y++) expect(g.map.staticBlocked(24,y)).toBe(false);
  });

  it('Patio añade 224 casillas transitables y 208 construibles sin alargar la entrada', () => {
    const base = new Game(buildConfig('emisora', 2, false));
    const nuevo = new Game(buildConfig('emisora', 2));
    expect([base.map.w,base.map.h,nuevo.map.w,nuevo.map.h]).toEqual([30,22,30,30]);
    const walkable=(g:Game)=>Array.from(g.map.cells).filter(c=>c===0).length;
    const buildable=(g:Game)=>Array.from(g.map.buildable).reduce((a,c)=>a+c,0);
    expect(walkable(nuevo)-walkable(base)).toBe(224);
    expect(buildable(nuevo)-buildable(base)).toBe(208);
    for(const sy of [1,2,3,24,25,26,27,28]) for(let x=2;x<28;x++)
      expect(nuevo.map.buildable[nuevo.map.idx(x,sy)]).toBe(1);
    expect(nuevo.map.spawns).toEqual(base.map.spawns.map(g=>({...g,y:g.y+PATIO_CORRIMIENTO})));
    for(const kind of ['comun','corredor','bruto','hinchado','lanzador'] as const)
      expect(nuevo.map.spawns.map(g=>nuevo.flowFor(kind)[nuevo.map.idx(g.x,g.y)]))
        .toEqual(base.map.spawns.map(g=>base.flowFor(kind)[base.map.idx(g.x,g.y)]));
  });

  it('los niveles cambian la dificultad', () => {
    const [f, n, p] = NIVELES.map((l) => buildConfig('emisora', l.n));
    expect(f.zombis.bruto.vida).toBeLessThan(n.zombis.bruto.vida);
    expect(p.zombis.bruto.vida).toBeGreaterThan(n.zombis.bruto.vida);
    expect(f.economia.chatarraInicial).toBeGreaterThan(p.economia.chatarraInicial);
    expect(p.oleadas.zombisPorOleada).toBeGreaterThan(f.oleadas.zombisPorOleada);
    // Normal conserva reglas y balance; solo cambia el plano y activa sus novedades.
    expect({...n,mapa:CONFIG.mapa}).toEqual({...CONFIG,patio:true});
  });
});
