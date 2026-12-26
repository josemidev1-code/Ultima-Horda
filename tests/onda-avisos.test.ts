import { describe, expect, it } from 'vitest';
import { BroadcastGame, fresh, idle, pendingCall, updatePresence, type Action } from '../src/sim/emision';
import { cases } from '../src/vallepino';
import { RadioWarning } from '../src/ui/onda/aviso';

const send=(...cmd:Action[])=>({...idle(),orders:cmd.map(a=>({a}))});
const team=()=>{
  const s=fresh();
  updatePresence(s,1,true);
  return new BroadcastGame(s);
};

describe('V · petición y respuesta entre compañeros',()=>{
  it('un jugador señala y otro contesta sin borrar el punto ni sumar puntos',()=>{
    const g=team(),s=g.s;
    g.step([send('marca')]);
    const [a,b]=s.crew;
    const mark=[a.pingX,a.pingZ];
    expect(pendingCall(s,a)).toBeUndefined();
    expect(pendingCall(s,b)).toBe(a);
    g.step([idle(),send('marca')]);
    expect(a.coveredBy).toBe(1);
    expect([a.pingX,a.pingZ]).toEqual(mark);
    expect(b.ping).toBe(0);
    expect(g.fx.filter(e=>e.kind==='marca').map(e=>[e.id,e.receiver])).toEqual([[0,undefined],[1,0]]);
    expect(s.score).toBe(0);
    expect(s.spare).toBe(2);
    expect(pendingCall(s,b)).toBeUndefined();
  });
  it('limita el rebote de teclas, también si se combinan ratón y teclado',()=>{
    const g=team();
    g.step([send('marca','marca'),send('marca','marca')]);
    for(let i=0;i<42;i++)g.step([send('marca'),send('marca')]);
    expect(g.fx.filter(e=>e.kind==='marca')).toHaveLength(2);
  });
  it('una señal caduca y la siguiente se puede mover',()=>{
    const g=team(),s=g.s;
    g.step([send('marca')]);const first=s.crew[0].pingX;
    for(let i=0;i<310;i++)g.step([]);
    expect(pendingCall(s,s.crew[1])).toBeUndefined();
    g.step([{...send('marca'),yaw:Math.PI*.5}]);
    expect(s.crew[0].pingX).not.toBe(first);
    expect(s.crew[0].coveredBy).toBe(-1);
  });
  it('la petición pendiente vuelve a abrirse si se marcha quien la cubría',()=>{
    const g=team(),s=g.s;
    updatePresence(s,2,true);
    g.step([idle(),send('marca')]);g.step([send('marca')]);
    updatePresence(s,0,false);
    expect(pendingCall(s,s.crew[2])?.id).toBe(1);
    const other=new BroadcastGame(structuredClone(s));
    other.step([idle(),idle(),send('marca')]);
    expect(other.s.crew[1].coveredBy).toBe(2);
  });
  it('ni los avisos ni las peticiones del día se arrastran a la noche',()=>{
    const g=team(),s=g.s;
    g.step([send('marca','listo'),send('listo')]);expect(s.phase).toBe('noche');
    expect(s.crew[0].signalWait).toBe(0);
    expect(pendingCall(s,s.crew[1])).toBeUndefined();
  });
  it('un pase anterior no convierte una entrega individual en otro pase',()=>{
    const g=team(),s=g.s,p=s.crew[0];
    Object.assign(p,cases[0]);g.step([send('usar')]);g.step([send('volver')]);
    expect(p.passes).toBe(1);
    // Segundo disco, esta vez sin compañero en la plaza.
    s.track=-1;s.round=1;
    Object.assign(p,cases[1]);Object.assign(s.crew[1],cases[4]);
    g.step([send('usar')]);g.step([send('volver')]);
    expect(g.fx.filter(e=>e.kind==='temazo').map(e=>e.receiver)).toEqual([1,undefined]);
    expect(p.passes).toBe(1);
  });
});
describe('Alarma de la emisora',()=>{
  it('entra con margen y no alterna tras una reparación parcial',()=>{
    const warn=new RadioWarning();
    const trace=[100,44,37,33,45,48,36,51,17,0,100].map(h=>warn.update(h,0,false,0).low);
    expect(trace).toEqual([false,false,true,true,true,true,true,false,true,false,false]);
  });
  it('limita los pulsos de borde a dos inicios dentro de cualquier segundo',()=>{
    const warn=new RadioWarning(),edges:number[]=[];
    let before=false;
    for(let t=0;t<4000;t+=10){
      const on=warn.update(22,t%180<80?.3:0,false,t).hit;
      if(on&&!before)edges.push(t);
      before=on;
    }
    expect(edges.length).toBeGreaterThan(1);
    for(const a of edges)expect(edges.filter(b=>b>=a&&b<a+1000).length).toBeLessThanOrEqual(2);
  });
  it('el movimiento reducido conserva el aviso fijo sin pulso ni pérdida de tiempo de juego',()=>{
    const warn=new RadioWarning();
    for(let t=0;t<3500;t+=23)expect(warn.update(30,.21,true,t)).toEqual({hit:false,low:true});
    warn.reset();
    expect(warn.update(45,0,false,0)).toEqual({hit:false,low:false});
  });
});
