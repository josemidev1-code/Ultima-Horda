import {expect,it} from 'vitest';
import {iniciar,tick,muestra} from '../herramientas/laboratorio-rebote/visor/ensayo';
import {poseRebote} from '../src/sim/rebote';
it.each([false,true])('muestrea la trayectoria del encuentro de Game, con bobina %s',b=>{
  const g=iniciar(b);const fases=new Set<string>();let ultimo=-1;
  for(let i=0;i<130;i++){
    const a=g.state.ensayoRebote!.arco,p=muestra(a),v=poseRebote(a);
    fases.add(a.fase);expect([p.x,p.z,p.altura]).toEqual([v.x,v.y,v.altura]);
    if(a.fase==='retorno'&&ultimo!==-1)expect(p.altura).toBeLessThanOrEqual(ultimo);
    if(a.fase==='retorno')ultimo=p.altura;
    if(a.fase==='vuelo'&&a.tick===0)expect(p.attack).toBe(.64);tick(g);
  }
  expect(fases.has('aterrizado')).toBe(!b);expect(fases.has('retorno')).toBe(b);
});
it('un disparo real durante la carga cancela antes de cualquier extensión o aterrizaje',()=>{
  const g=iniciar(true);for(let i=0;i<22;i++)tick(g);tick(g,true);
  expect(g.state.events.some(e=>e.t==='disparo'&&e.hit)).toBe(true);
  expect(g.state.ensayoRebote!.arco.fase).toBe('cancelado');
  expect(muestra(g.state.ensayoRebote!.arco)).toMatchObject({altura:0,attack:null});
});
