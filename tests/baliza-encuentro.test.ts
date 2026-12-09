import {it,expect} from 'vitest';
import {avanzarBaliza,crearEnsayoBaliza,elegirBaliza,emitirBaliza,fotoBaliza,restaurarBaliza,SITIOS,type SitioBaliza} from '../herramientas/laboratorio-baliza/ensayo';
import {emitirSOS,nuevaBaliza} from '../src/sim/baliza';
const correr=(sitio:SitioBaliza,t:number)=>{
  const e=crearEnsayoBaliza();elegirBaliza(e,sitio);
  for(let i=0;i<1000&&e.fase!=='fin';i++){
    if(i===t)expect(emitirBaliza(e)).toBe(true);
    avanzarBaliza(e);
    for(const z of e.game.state.zombies)
      if(e.game.map.staticBlocked(Math.floor(z.x),Math.floor(z.y)))throw Error('Entidad dentro de muro');
  }
  expect(e.fase).toBe('fin');return e;
};
it('desviar a tiempo retrasa 160 ticks al común sin cambiar la llegada del bruto',()=>{
  const base=correr('desvio',-1),d=correr('desvio',180),c=correr('cruce',180);
  expect([base.llegadaComun,c.llegadaComun,d.llegadaComun]).toEqual([448,448,608]);
  expect([base.llegadaBruto,c.llegadaBruto,d.llegadaBruto]).toEqual([484,484,484]);
  expect([d.objetivosAlEmitir,c.objetivosAlEmitir]).toEqual([[1],[1]]);
});
it.each([0,350])('el pulso en tick %i gasta la única carga sin beneficio',t=>{
  const e=correr('desvio',t);expect(e.objetivosAlEmitir).toEqual([]);expect(e.llegadaComun).toBe(448);
  expect(emitirBaliza(e)).toBe(false);expect(elegirBaliza(e,'cruce')).toBe(false);
});
it('el bruto presente en alcance se excluye por tipo, no por una pared o distancia',()=>{
  const e=crearEnsayoBaliza();for(let i=0;i<180;i++)avanzarBaliza(e);
  const pesado=e.game.state.zombies.find(z=>z.kind==='bruto')!, sitio=SITIOS.desvio;
  const campo={mapa:e.game.map,bloqueada:e.game.isBarricade};
  const prueba=emitirSOS(campo,nuevaBaliza(sitio.x,sitio.y),[{...pesado,kind:'comun'}],new Set());
  expect(prueba.ids).toEqual([pesado.id]);emitirBaliza(e);expect(e.objetivosAlEmitir).not.toContain(pesado.id);
});
it('un snapshot en mitad del pulso reproduce las acciones y la llegada',()=>{
  const e=crearEnsayoBaliza();for(let i=0;i<180;i++)avanzarBaliza(e);emitirBaliza(e);
  for(let i=0;i<34;i++)avanzarBaliza(e);
  const f=fotoBaliza(e),c=restaurarBaliza(JSON.parse(JSON.stringify(f)));
  while(e.fase!=='fin'){avanzarBaliza(e);avanzarBaliza(c);}
  expect(fotoBaliza(c)).toEqual(fotoBaliza(e));expect(f.tick).toBe(214);expect(crearEnsayoBaliza().tick).toBe(0);
});
