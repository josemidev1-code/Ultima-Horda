import {expect,it} from 'vitest';
import {CONFIG} from '../src/config';
import {Game} from '../src/sim/game';
import {crearCheckpoint,restaurarCheckpoint} from '../src/sim/checkpoint';
import {poseRebote} from '../src/sim/rebote';
import {packState,unpackState} from '../src/net/protocol';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
const idle={mx:0,my:0,aim:0,shoot:false};
const wire=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
function setup(g:Game) {
  g.state.phase='oleada';
  for(let y=3;y<g.map.h-3;y++) for(let x=3;x<g.map.w-5;x++){
    if(![-1,0,1,2,3].every(dx=>[-1,0,1].every(dy=>!!g.map.buildable[g.map.idx(x+dx,y+dy)])) ||
      g.state.players.some(p=>Math.hypot(p.x-x,p.y-y)<6)) continue;
    const l=g.spawnZombie('bruto',x+.01,y+.01);g.spawnZombie('corredor',x+.5,y+.5);
    g.state.pieces[g.map.idx(x+1,y)]={kind:'barricada',hp:10000,owner:0};
    expect(g.iniciarEnsayoRebote(l.id,1,0,{x:x+3,y})).toBe(true);return;
  }
  throw Error('Terreno de prueba no encontrado');
}
const step=(g:Game,n:number)=>{for(let i=0;i<n;i++)g.step(1/60,{});};
it('campaña no envía ni restaura una clave experimental',()=>{
  const g=new Game();expect(packState(g.state)).not.toHaveProperty('rebote');
  expect(unpackState(wire(packState(g.state)),g)).not.toHaveProperty('ensayoRebote');
  expect(restaurarCheckpoint(wire(crearCheckpoint(g)),g.cfg).state).not.toHaveProperty('ensayoRebote');
});
it('la foto respeta pose, reservas y carga en todas las fases; el checkpoint continúa exactamente',()=>{
  const g=new Game();setup(g);const seen=new Set<string>();
  for(let i=0;i<140;i++){
    const e=g.state.ensayoRebote!;seen.add(e.arco.fase);
    const copy=unpackState(wire(packState(g.state)),g).ensayoRebote!;
    expect(copy).toEqual(e);expect(poseRebote(copy.arco)).toEqual(poseRebote(e.arco));
    const h=restaurarCheckpoint(wire(crearCheckpoint(g)),g.cfg);
    step(h,1);step(g,1);expect(h.state).toEqual(g.state);
  }
  expect(seen).toEqual(new Set(['aviso','vuelo','retorno','cancelado']));
  expect(g.state.ensayoRebote?.bobina?.cargada).toBe(false);
});
it('descarta únicamente el extra visual incoherente pero rechaza el checkpoint completo',()=>{
  const g=new Game();setup(g);
  const changes:Array<(e:NonNullable<typeof g.state.ensayoRebote>)=>void>=[
    e=>e.arco.tick=999,e=>e.arco.pasajero=e.arco.lanzador,e=>e.arco.origen.x=-1,
    e=>e.arco.destino.y+=1,e=>e.bobina!.id++,e=>e.bobina!.cargada=false,e=>e.arco.pasajero=999999,
  ];
  for(const change of changes){
    const p=wire(packState(g.state));change(p.rebote!);
    const s=unpackState(p,g);expect(s.ensayoRebote).toBeUndefined();expect(s.zombies.length).toBe(2);
    const c=wire(crearCheckpoint(g));change(c.state.ensayoRebote!);expect(()=>restaurarCheckpoint(c,g.cfg)).toThrow();
  }
});
async function join(bus:MemoryBus,id:string){
  const pending=GuestSession.join(new MemoryTransport(bus),'ABCDE',id);
  for(let i=0;i<8;i++){await Promise.resolve();bus.flush();}
  const s=await pending;bus.flush();return s;
}
it('el invitado reingresa en vuelo y el relevo continúa el retorno sin rearmar ni gastar dos veces',async()=>{
  const bus=new MemoryBus(), t=new MemoryTransport(bus);await t.connect();
  const host=new HostSession(t,'ABCDE','A',CONFIG);const guest=await join(bus,'B');
  setup(host.game);
  const run=(n:number)=>{for(let i=0;i<n;i++){host.tick(1/60,idle);bus.flush();}};
  run(74);guest.dispose();bus.flush();
  const back=await join(bus,'B');
  expect(back.game.state.ensayoRebote).toEqual(host.game.state.ensayoRebote);
  const a=back.game.state.ensayoRebote!.arco;
  expect(a.fase).toBe('vuelo');expect(back.game.canBuild('pinchos',Math.floor(a.destino.x),Math.floor(a.destino.y))).toBe('ocupado');
  while(host.game.state.ensayoRebote!.arco.fase==='vuelo')run(1);
  const before=wire(host.game.state.ensayoRebote!);expect(before.bobina?.cargada).toBe(false);
  let next!:HostSession;back.onHandoff=take=>{next=take();back.dispose();};host.dispose();bus.flush();
  expect(next.game.state.ensayoRebote).toEqual(before);
  const rejoined=await join(bus,'A');
  for(let i=0;i<60;i++){next.tick(1/60,idle);bus.flush();}
  expect(next.game.state.ensayoRebote!.arco.fase).toBe('cancelado');
  expect(rejoined.game.state.ensayoRebote).toEqual(next.game.state.ensayoRebote);
  rejoined.dispose();bus.flush();next.dispose();
});
it('una vez en vuelo la baja del lanzador no borra el arco; el estado terminal conserva IDs históricos',()=>{
  const g=new Game();setup(g);g.state.ensayoRebote!.bobina=null;
  step(g,75);
  const a=g.state.ensayoRebote!.arco;
  g.state.zombies=g.state.zombies.filter(z=>z.id!==a.lanzador);
  const p=wire(packState(g.state));
  expect(unpackState(p,g).ensayoRebote?.arco.fase).toBe('vuelo');
  p.z.find(z=>z[0]===a.pasajero)![2]+=1;
  expect(unpackState(p,g).ensayoRebote).toBeUndefined();
  step(g,33);expect(g.state.ensayoRebote?.arco.fase).toBe('aterrizado');
  g.state.zombies=g.state.zombies.filter(z=>z.id!==a.pasajero);
  expect(restaurarCheckpoint(wire(crearCheckpoint(g)),g.cfg).state.ensayoRebote?.arco).toEqual(g.state.ensayoRebote?.arco);
});
it('rechaza la huella contra muro adyacente aunque el centro del pasajero sea suelo',()=>{
  const base=new Game();setup(base);
  const a=base.state.ensayoRebote!.arco,x=Math.floor(a.origen.x),y=Math.floor(a.origen.y);
  const cfg={...base.cfg,mapa:{...base.cfg.mapa,obstaculos:[...base.cfg.mapa.obstaculos,{x:x-1,y,ancho:1,alto:1}]}};
  const g=new Game(cfg);g.setState(structuredClone(base.state));
  const e=g.state.ensayoRebote!,pass=g.state.zombies.find(z=>z.id===e.arco.pasajero)!;
  const set=(offset:number)=>{e.arco.origen.x=x+offset;pass.x=e.arco.origen.x;};
  set(.01);expect(g.map.staticBlocked(x,y)).toBe(false);expect(g.map.staticBlocked(x-1,y)).toBe(true);
  expect(unpackState(wire(packState(g.state)),g).ensayoRebote).toBeUndefined();
  expect(()=>restaurarCheckpoint(wire(crearCheckpoint(g)),cfg)).toThrow();
  set(cfg.zombis[pass.kind].radio+.000001);
  expect(unpackState(wire(packState(g.state)),g).ensayoRebote).toBeDefined();
  expect(restaurarCheckpoint(wire(crearCheckpoint(g)),cfg).state.ensayoRebote).toBeDefined();
  pass.x+=.001;
  expect(()=>restaurarCheckpoint(wire(crearCheckpoint(g)),cfg)).toThrow(); // pose exacta, no tolerancia visual
});
it('arco activo solo en oleada, pero un arco terminal puede pasar a preparación',()=>{
  const g=new Game();setup(g);
  for(const [ticks,expected] of [[0,'aviso'],[74,'vuelo'],[18,'retorno']] as const){
    step(g,ticks);expect(g.state.ensayoRebote!.arco.fase).toBe(expected);
    const photo=wire(packState(g.state)),c=wire(crearCheckpoint(g));
    photo.ph='preparacion';c.state.phase='preparacion';
    expect(unpackState(photo,g).ensayoRebote).toBeUndefined();expect(()=>restaurarCheckpoint(c,g.cfg)).toThrow();
  }
  step(g,100);g.state.phase='preparacion';expect(g.state.ensayoRebote!.arco.fase).toBe('cancelado');
  expect(unpackState(wire(packState(g.state)),g).ensayoRebote).toBeDefined();
  expect(restaurarCheckpoint(wire(crearCheckpoint(g)),g.cfg).state.ensayoRebote).toBeDefined();
});
