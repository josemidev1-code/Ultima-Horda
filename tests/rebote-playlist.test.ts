import {it,expect} from 'vitest';
import {CONFIG} from '../src/config';
import {CARRILES,pasoCarril,prepararCarril,type Carril} from '../herramientas/laboratorio-rebote/playlist/viabilidad';
const carriles:Carril[]=['norte','sur'];
it.each(carriles)('en %s compra una barricada normal y la pareja llega por su propio movimiento',c=>{
  const e=prepararCarril(c,c),{game:g}=e, [l,p]=g.state.zombies;
  const inicial=[l.x,l.y,p.x,p.y];
  expect(Math.floor(l.x)).not.toBe(Math.floor(p.x));expect(e.compra?.ok).toBe(true);
  expect(g.state.scrap).toBe(CONFIG.economia.chatarraInicial-CONFIG.piezas.barricada.coste);
  expect(g.pieceAt(9,CARRILES[c].y)?.builderId).toBe('local');
  while(e.tick<90&&e.inicio===null)pasoCarril(e);
  expect(e.inicio).toBe(c==='norte'?20:4);
  expect([l.x,l.y,p.x,p.y]).not.toEqual(inicial);
  expect([Math.floor(l.x),Math.floor(l.y)]).toEqual([Math.floor(p.x),Math.floor(p.y)]);
  expect(Math.hypot(l.x-p.x,l.y-p.y)).toBeGreaterThanOrEqual(CONFIG.zombis.bruto.radio+CONFIG.zombis.corredor.radio);
  const fases=new Set<string>();for(let t=0;t<109;t++){fases.add(g.state.ensayoRebote!.arco.fase);pasoCarril(e);}
  expect([...fases]).toEqual(['aviso','vuelo','aterrizado']);
  expect(g.state.ensayoRebote?.arco.destino).toEqual({x:10.5,y:CARRILES[c].y+.5});
});
it.each(carriles)('sin barrera o con la compra en la otra entrada no se inventa el salto (%s)',c=>{
  for(const mal of [null,c==='norte'?'sur':'norte'] as const){
    const e=prepararCarril(c,mal);for(let t=0;t<180;t++)pasoCarril(e);
    expect(e.inicio).toBeNull();expect(e.game.state.ensayoRebote).toBeUndefined();
    expect(e.game.state.scrap).toBe(CONFIG.economia.chatarraInicial-(mal?CONFIG.piezas.barricada.coste:0));
  }
});
