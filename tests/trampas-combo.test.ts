import {describe,expect,it} from 'vitest';
import {CONFIG,type PieceKind} from '../src/config';
import {Game} from '../src/sim/game';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
import {LocalSession} from '../src/net/session';
const dt=1/60;
function pasillo(orden:PieceKind[],salto=1){
  const g=new Game({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}},42);
  g.addPlayer('a',0);g.addPlayer('b',1);
  orden.forEach((kind,i)=>expect(g.apply({t:'construir',slot:i%2,kind,cx:5+i*salto,cy:10}).ok).toBe(true));
  g.state.phase='oleada';g.spawnZombie('bruto',4.5,10.5);return g;
}
function medir(g:Game){
  let pegados=0,secos=0;
  for(let i=0;i<2400;i++){
    const z=g.state.zombies[0];if(!z||z.x>=11.5)break;
    const pinchos=g.pieceAt(Math.floor(z.x),Math.floor(z.y))?.kind==='pinchos';
    const {hp,slowTimer}=z;g.step(dt,{});
    if(!pinchos)continue;
    expect(hp-z.hp).toBeCloseTo(g.spikeDps()*(dt+.25*Math.min(slowTimer,dt)),10);
    if(slowTimer>=dt)pegados++;
    if(slowTimer===0)secos++;
  }
  return {pegados,secos};
}
describe('embudo de pegamento y pinchos',()=>{
  it('seguir el recorrido real premia el orden y solo mientras queda pegamento',()=>{
    const bien=medir(pasillo(['ralentizador','pinchos']));
    expect(bien.pegados).toBeGreaterThan(0);expect(bien.secos).toBeGreaterThan(0);
    const inverso=medir(pasillo(['pinchos','ralentizador']));
    expect(inverso.pegados).toBe(0);expect(inverso.secos).toBeGreaterThan(0);
    const tarde=medir(pasillo(['ralentizador','pinchos'],3));
    expect(tarde.pegados).toBe(0);expect(tarde.secos).toBeGreaterThan(0);
  });
  it('compras compartidas: coste real, ni cobro doble ni efecto sin fondos, reset limpia',()=>{
    const s=new LocalSession(),g=s.game; const inicial=g.state.scrap;
    const send=(kind:PieceKind,cx:number)=>s.send({t:'construir',slot:0,kind,cx,cy:10});
    send('ralentizador',5);send('pinchos',6);send('pinchos',6);
    expect(g.state.scrap).toBe(inicial-45);
    g.state.scrap=19;send('ralentizador',7);expect(g.pieceAt(7,10)).toBeUndefined();expect(g.state.scrap).toBe(19);
    g.reset(42);expect(g.state.scrap).toBe(inicial);expect(Object.keys(g.state.pieces)).toHaveLength(0);s.dispose();
  });
  it('una foto entre las dos trampas continúa con idéntico daño bajo autoridad',()=>{
    const g=pasillo(['ralentizador','pinchos']);const z=g.state.zombies[0];
    for(let i=0;i<600&&!(z.x>=6&&z.slowed);i++)g.step(dt,{});
    expect(z.x).toBeGreaterThanOrEqual(6);expect(z.slowTimer).toBeGreaterThan(0);
    const copia=new Game(g.cfg,99);copia.setState(structuredClone(g.state));
    for(let i=0;i<120;i++){g.step(dt,{});copia.step(dt,{});}
    expect(copia.state).toEqual(g.state);
  });
});
it('una trampa de cada compañero comparte gasto y el invitado ve la vida resuelta por el anfitrión',async()=>{
  const bus=new MemoryBus(),ht=new MemoryTransport(bus);await ht.connect();
  const host=new HostSession(ht,'TRAP1','host',CONFIG),joining=GuestSession.join(new MemoryTransport(bus),'TRAP1','guest');
  for(let i=0;i<5;i++){await Promise.resolve();bus.flush();}const guest=await joining;
  const idle={mx:0,my:0,aim:0,shoot:false};
  try{
    host.send({t:'construir',slot:0,kind:'ralentizador',cx:5,cy:10});
    guest.send({t:'construir',slot:1,kind:'pinchos',cx:6,cy:10});bus.flush();
    expect(host.game.pieceAt(6,10)?.owner).toBe(1);expect(host.game.state.scrap).toBe(CONFIG.economia.chatarraInicial-45);
    host.game.state.phase='oleada';const z=host.game.spawnZombie('bruto',4.5,10.5);
    let confirmado=false;for(let i=0;i<600;i++){
      const ultima=guest.game.state.time;guest.tick(dt,idle);host.tick(dt,idle);bus.flush();
      if(z.x>6&&z.slowed&&z.hp<z.maxHp&&guest.game.state.time>ultima){
        const copia=guest.game.state.zombies.find(a=>a.id===z.id);
        expect(copia?.hp).toBeCloseTo(z.hp,1);expect(copia?.slowed).toBe(true);
        expect(guest.game.state.scrap).toBe(host.game.state.scrap);confirmado=true;break;
      }
    }
    expect(confirmado).toBe(true);
  }finally{guest.dispose();host.dispose();}
});
