import { expect,it } from 'vitest';
import { buildConfig } from '../src/maps';
import { Game } from '../src/sim/game';
import { guiaTrampas } from '../src/ui/guiaTrampas';
it('el consejo tiene en cuenta la dirección de cada entrada, también en filas secundarias',()=>{
  const g=new Game(buildConfig('emisora',2),1);
  g.addPlayer('a',0);
  for(const [x,y,d] of [[8,13,1],[21,14,-1]]){
    g.apply({t:'construir',slot:0,kind:'ralentizador',cx:x,cy:y});
    const antes=structuredClone(g.state);
    expect(guiaTrampas(g,'pinchos',x+d,y)).toContain('+25 %');
    expect(guiaTrampas(g,'pinchos',x-d,y)).toContain('invertido');
    expect(guiaTrampas(g,'pinchos',x,9)).toContain('no pasan');
    expect(guiaTrampas(g,'barricada',x,9)).toBe('');
    expect(g.state).toEqual(antes);
  }
});
it('las nuevas barricadas cambian la predicción',()=>{
  const g=new Game(buildConfig('emisora',2),2);
  g.addPlayer('a',0);
  g.apply({t:'construir',slot:0,kind:'pinchos',cx:9,cy:13});
  expect(guiaTrampas(g,'ralentizador',8,13)).toContain('+25 %');
  for(const cy of [12,13,14,15])g.apply({t:'construir',slot:0,kind:'barricada',cx:7,cy});
  expect(guiaTrampas(g,'ralentizador',8,13)).not.toContain('+25 %');
});