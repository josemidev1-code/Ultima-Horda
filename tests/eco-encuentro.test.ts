import {describe,expect,it} from 'vitest';
import {avanzarEco,crearEco,fotoEco,restaurarEco,type EnsayoEco} from '../herramientas/laboratorio-eco/ensayo';
import {ECO_TICKS} from '../src/sim/eco';
const quieto={mx:0,my:0,aim:0,shoot:false};
function apuntar(e:EnsayoEco,i:number){
  const z=e.game.state.zombies[i],p=e.game.state.players[0];
  return avanzarEco(e,{...quieto,aim:Math.atan2(z.y-p.y,z.x-p.x),shoot:true});
}
function pasar(e:EnsayoEco,n:number){for(let i=0;i<n;i++)avanzarEco(e,quieto);}
describe('Clavadora: dos disparos realmente simulados',()=>{
  it('concentrar confirma; repartir deja dos marcas sin descarga',()=>{
    for(const segundo of [0,1]){
      const e=crearEco(),primero=apuntar(e,0);expect(primero.ultimo?.tipo).toBe('marca');
      const prematuro=apuntar(e,segundo);expect(prematuro.cartuchos).toBe(1);expect(prematuro.eventos).toEqual([]);
      pasar(e,12);const fin=apuntar(e,segundo);expect(fin.cartuchos).toBe(0);
      expect(fin.fase).toBe(segundo?'sinDescarga':'descarga');expect(fin.eco.marcas).toHaveLength(segundo?2:0);
    }
  });
  it('un fallo cuesta cartucho y ni pulsar ni cambiar arma fabrica una marca',()=>{
    const e=crearEco();const fallo=avanzarEco(e,{...quieto,aim:Math.PI,shoot:true,weapon:'bazuca'});
    expect(fallo.cartuchos).toBe(1);expect(fallo.ultimo?.tipo).toBe('fallo');expect(fallo.eco.marcas).toHaveLength(0);
    pasar(e,12);expect(apuntar(e,0).fase).toBe('sinDescarga');
  });
  it('el límite de 120 ticks distingue confirmar de volver a marcar; copia y reintento son independientes',()=>{
    const e=crearEco();apuntar(e,0);pasar(e,ECO_TICKS-2);
    const f=fotoEco(e);const copia=restaurarEco(JSON.parse(JSON.stringify(f)));
    expect(apuntar(e,0).fase).toBe('descarga');
    pasar(copia,1);const limite=apuntar(copia,0);
    expect(limite.eventos.map(v=>v.tipo)).toEqual(['caducidad','marca']);expect(limite.fase).toBe('sinDescarga');
    expect(f.cartuchos).toBe(1);expect(fotoEco(crearEco()).cartuchos).toBe(2);
  });
  it('ambos blancos y el hueco siguen diferenciables tras cinco segundos de espera',()=>{
    const e=crearEco(),antes=e.game.state.zombies.map(z=>[z.x,z.y]);
    pasar(e,300);expect(e.game.state.zombies.map(z=>[z.x,z.y])).toEqual(antes);
    const f=avanzarEco(e,{...quieto,shoot:true});expect(f.ultimo?.tipo).toBe('fallo');
  });
  it('el host y una copia continúan igual, sin transformar una espera en disparo',()=>{
    const e=crearEco();apuntar(e,1);const clon=restaurarEco(fotoEco(e));
    pasar(e,12);pasar(clon,12);expect(apuntar(clon,1)).toEqual(apuntar(e,1));
  });
});
