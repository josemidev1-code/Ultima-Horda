import {describe,it,expect} from 'vitest';
import { MemoryBus,MemoryTransport } from '../src/net/transport';
import { Channel } from '../src/net/onda';
import { dt, idle, slide } from '../src/sim/emision';
import { distance } from '../src/vallepino';

async function table(cap=8){
  const bus=new MemoryBus(),group:Channel[]=[];
  async function join(){
    const a=new Channel(slide,1,'CLASE',1234,cap);
    await a.open(new MemoryTransport(bus),group.length===0);group.push(a);
    bus.flush();bus.flush();
    return a;
  }
  for(let i=0;i<cap;i++)await join();
  function run(steps:number){
    for(let n=0;n<steps;n++){
      for(const a of group)if(!a.lost)a.tick(idle(),dt);
      bus.flush()
    }
  }
  return {group,join,run,bus};
}

describe('Onda Brava · salas',()=>{
  it('ocho puestos, sin duplicados, y rechazo del noveno',async()=>{
    const {group,join,run}=await table();
    for(let i=0;i<8;i++){
      expect(group[i].size).toBe(8);expect(group[i].slot).toBe(i);
      expect(group[i].ready).toBe(true);
    }
    const last=await join();expect(last.lost).toMatch(/completa/i);
    last.close();group.pop();group[0].start();run(40);
    expect(group.every(p=>!p.lobby)).toBe(true);
    for(const a of group)if(!a.host)a.tick({...idle(),orders:[{a:'listo'}]},dt);
    group[0].tick({...idle(),orders:[{a:'listo'}]},dt);
    run(260);
    expect(group.every(a=>a.state.phase==='noche'&&a.state.mobs.length>0&&a.state.crew.length===8)).toBe(true);
    expect(group[7].state.mobs.length).toBe(group[0].state.mobs.length);
    expect(distance(group[0].state.mobs[0],group[7].state.mobs[0])).toBeLessThan(.7);
  });
  it('recupera un puesto libre y conserva la partida durante el relevo',async()=>{
    const {group,join,run,bus}=await table(4);
    group[0].start();run(70);
    const earlier=group[0].state.time;
    group.splice(2,1)[0].close();bus.flush();run(12);
    expect(group[0].size).toBe(3);
    const newcomer=await join();
    expect(newcomer.slot).toBe(2);run(20);
    const host=group.shift()!;
    host.close();bus.flush();run(36);
    expect(group[0].host).toBe(true);expect(group[0].slot).toBe(1);
    expect(group.every(c=>c.size===3&&c.state.time>earlier&&!c.lobby)).toBe(true);
    const next=await join();run(8);
    expect(next.slot).toBe(0);
    expect(group.every(c=>c.size===4)).toBe(true);
    group[0].again();run(14);
    expect(group.every(c=>c.state.seed===group[0].state.seed&&c.state.time<1)).toBe(true);
  });
  it('el grupo puede producir un resultado compartido y reiniciar',async()=>{
    const {group,run}=await table(2);group[0].start();run(60*141);
    expect(group[0].state.phase).toBe('derrota');
    expect(group[1].state.phase).toBe('derrota');expect(group[1].state.hp).toBe(0);
    const time=group[0].state.time,score=group[0].state.score;
    group[1].tick({...idle(),orders:[{a:'listo'}]},dt);run(20);
    expect(group.every(c=>c.state.crew[1].ready&&c.state.phase==='derrota'&&c.state.score===score)).toBe(true);
    expect(group[0].state.time).toBe(time);
    group[0].again();run(30);
    expect(group.every(c=>c.state.phase==='dia'&&c.state.hp===100&&!c.state.crew[1].ready)).toBe(true);
  });
});
