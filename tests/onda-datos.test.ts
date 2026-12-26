import {afterEach, describe, expect, it, vi} from 'vitest';
import {validBroadcast, validCue} from '../src/net/ondaDatos';
import {Channel} from '../src/net/onda';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
import {entry, fresh, idle, slide, type Air, type Cue} from '../src/sim/emision';
import {defaults,settings,records,record} from '../src/ui/onda/menu';

afterEach(()=>vi.unstubAllGlobals());

function partida(){
  const s=fresh(113);
  s.crew.push(entry(1));
  return s;
}
const errores:[string,(s:Air)=>void][]=[
  ['contador de la radio',s=>{s.hp=101}],
  ['puntos ausentes',s=>{s.score=NaN}],
  ['canción sin índice',s=>{s.crew[1].vinyl=4}],
  ['ventajas incompletas',s=>{s.crew[0].upgrades.pop()}],
  ['trampa sin tipo',s=>{s.fields[1].level=1}],
  ['caja con una cantidad negativa',s=>{s.boxes[1]=-5}],
  ['bocina sin dueño',s=>{s.horns.push({x:1,z:0,age:1,owner:-1})}],
  ['onda con datos incompletos',s=>{s.crew[1].power=Infinity}],
  ['sin calle de aparición',s=>{s.lanes=[]}],
];

describe('Onda Brava · datos que llegan a una partida',()=>{
  it.each(errores)('rechaza la instantánea con %s',(_,romper)=>{
    const s=partida();expect(validBroadcast(s)).toBe(true);
    romper(s);
    expect(validBroadcast(s)).toBe(false);
  });
  it('ignora un fotograma truncado y acepta el siguiente sin romper el marcador',async()=>{
    const bus=new MemoryBus(),host=new MemoryTransport(bus),guest=new MemoryTransport(bus);
    const a=new Channel(slide,1,'PRUEB',113),b=new Channel(slide,1,'PRUEB',1);
    await a.open(host,true);await b.open(guest,false);
    bus.flush();bus.flush();a.start();bus.flush();
    const anterior=b.state.time;
    const parcial=structuredClone(a.state);
    parcial.fields[2].timer=NaN;parcial.score=750;
    host.send('onda',{from:a.me,type:'estado',slot:0,ids:[a.me,b.me],seq:10,token:0,lobby:false,data:parcial});
    bus.flush();
    expect(b.state.score).toBe(0);
    for(let i=0;i<30;i++){a.tick(idle(),1/60);b.tick(idle(),1/60);bus.flush()}
    expect(b.state.time).toBeGreaterThan(anterior);
    expect(b.lost).toBe('');b.close();a.close();
  });
  it('descarta un efecto incompleto sin ocultar el siguiente aviso de equipo',()=>{
    const e:Cue={kind:'marca',x:1,z:-15,tx:1,tz:-15,id:0,receiver:1,amount:0,txt:'¡Te cubro!',y:1};
    expect(validCue({...e,tx:NaN})).toBe(false);
    expect(validCue({...e,receiver:9})).toBe(false);
    expect(validCue(e)).toBe(true);
  });
});
describe('Onda Brava · perfil del navegador',()=>{
  it('no anuncia un récord sin puntos ni al empatar la mejor marca',()=>{
    let value='[]';
    vi.stubGlobal('localStorage',{getItem:()=>value,setItem(_k:string,v:string){value=v}});
    const s=partida();s.hp=0;s.phase='derrota';
    expect(record(s)).toBe(false);expect(records()[0].score).toBe(0);
    s.score=400;expect(record(s)).toBe(true);
    expect(record(s)).toBe(false);
    s.score=500;expect(record(s)).toBe(true);
    expect(records().map(q=>q.score)).toEqual([500,400,400,0]);
  });
  it('conserva los ajustes correctos y restaura el valor por defecto fuera de rango',()=>{
    vi.stubGlobal('matchMedia',()=>({matches:false}));
    vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({sensitivity:0,fov:-1,quality:'otra',mode:2,effects:2,music:.17,invert:true})});
    expect(settings()).toEqual({...defaults,mode:2,music:.17,invert:true});
  });
  it('tolera el almacenamiento desactivado o una lista de resultados incompleta',()=>{
    vi.stubGlobal('matchMedia',()=>({matches:false}));
    vi.stubGlobal('localStorage',{getItem(){throw Error('Sin almacenamiento')}});
    expect(settings()).toEqual(defaults);expect(records()).toEqual([]);
    const dato={score:17000,nights:3,crew:8,mode:1,win:true,chain:9};
    vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify([null,{...dato,crew:12},dato])});
    expect(records()).toEqual([dato]);
  });
});
