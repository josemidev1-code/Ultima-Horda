import { describe, expect, it } from 'vitest';
import { Channel } from '../src/net/onda';
import { MemoryBus, MemoryTransport } from '../src/net/transport';
import { dt, idle, slide, type Intent, type Order } from '../src/sim/emision';
import { homes, local, pads } from '../src/vallepino';

// Dos copias de cada mensaje original. Cada paso de reloj dura 1/60 s.
// Serializar al salir evita que una confirmación posterior cambie un mensaje en vuelo.
class Red extends MemoryBus {
  private reloj=0;
  private cola=new Map<number,Array<()=>void>>();
  perder=(_tipo:string,_destino:MemoryTransport)=>false;
  constructor(private retardo:number){ super() }
  override post(de:MemoryTransport,event:string,payload:unknown){
    const texto=JSON.stringify(payload),tipo=(payload as {type:string}).type;
    for(const destino of this.members){
      if(destino===de||this.perder(tipo,destino))continue;
      for(const demora of [this.retardo,9]){
        const fecha=this.reloj+demora, lista=this.cola.get(fecha)??[];
        lista.push(()=>{if(this.members.includes(destino))destino.deliver(event,JSON.parse(texto))});
        this.cola.set(fecha,lista);
      }
    }
  }
  override flush(){
    this.reloj++;
    const vencidos=this.cola.get(this.reloj)??[];
    this.cola.delete(this.reloj);
    for(const entregar of vencidos)entregar();
  }
}

async function sala(retardo=6){
  const red=new Red(retardo);
  const cables=[0,1,2].map(()=>new MemoryTransport(red));
  const grupo=cables.map(()=>new Channel(slide,1,'CLASE',381,3));
  for(const [i,c] of grupo.entries())await c.open(cables[i],i===0);
  function avanzar(n:number,id=-1,entrada:Partial<Intent>={}){
    for(let i=0;i<n;i++){
      red.flush();
      grupo.forEach((c,j)=>{
        if(red.members.includes(cables[j]))c.tick(j===id?{...idle(),...entrada}:idle(),dt);
      });
    }
  }
  const enviar=(id:number,...orders:Order[])=>avanzar(1,id,{orders});
  avanzar(45);
  expect(grupo.map(c=>c.slot)).toEqual([0,1,2]);
  const [host,sucesor,invitado]=grupo;
  host.start();avanzar(30);
  function juntoACaja(id:number){
    const casa=homes[8];
    Object.assign(host.state.crew[id],local(casa,casa.yaw,0,.52));
    avanzar(30);
  }
  return {red,cables,grupo,host,sucesor,invitado,avanzar,enviar,juntoACaja};
}

describe('Onda Brava · mandos y confirmaciones con latencia',()=>{
  it.each([50,100,150])('cobra una caja, un pase y un muelle una sola vez con %i ms de retardo',async ms=>{
    const {red,grupo,host,avanzar,enviar,juntoACaja}=await sala(Math.round(ms/(dt*1000)));
    juntoACaja(2);
    red.perder=tipo=>tipo==='mando';
    enviar(2,{a:'usar'});avanzar(14);
    expect(host.state.opened).toBe(0);
    red.perder=()=>false;avanzar(45);
    enviar(2,{a:'volver'});avanzar(40);
    Object.assign(host.state.crew[2],pads[2]);avanzar(30);
    red.perder=tipo=>tipo==='estado';
    enviar(2,{a:'usar'},{a:'listo'});avanzar(24);
    red.perder=()=>false;avanzar(45);
    for(const c of grupo){
      expect(c.state).toMatchObject({score:700,opened:1,duos:1,spare:4,playlist:[1],playedHomes:[8]});
      expect(c.state.crew[2]).toMatchObject({ready:true,loot:1,passes:1,power:36});
      expect(c.state.fields[2]).toMatchObject({level:1,owner:2});
      for(const kind of ['cofre','pase','temazo'])expect(c.events.filter(e=>e.kind===kind)).toHaveLength(1);
    }
    expect(host.events.filter(e=>e.kind==='obra')).toHaveLength(1);
  });

  it('suelta el movimiento y el disparo durante un corte y recupera el mando al volver',async()=>{
    const {red,host,grupo,avanzar,enviar}=await sala();
    const p=host.state.crew[2];
    avanzar(32,2,{x:1,fire:true});
    expect(p.shoots).toBeGreaterThan(0);
    red.perder=()=>true;
    avanzar(54);
    const {x,shoots}=p;
    enviar(2,{a:'listo'});avanzar(24);
    expect(p).toMatchObject({x,shoots,run:0,ready:false});
    red.perder=()=>false;
    avanzar(40,2,{x:-1});avanzar(36);
    for(const c of grupo){
      expect(c.size).toBe(3);
      expect(c.state.crew[2].x).toBeLessThan(x-1);
      expect(c.state.crew[2]).toMatchObject({shoots,ready:true});
    }
  });

  it('conserva el pase pendiente de quien pasa a dirigir la sala',async()=>{
    const {host,sucesor,invitado,juntoACaja,enviar,avanzar}=await sala();
    juntoACaja(1);
    enviar(1,{a:'usar'});avanzar(40);
    expect(sucesor.state.crew[1].vinyl).toBe(1);
    enviar(1,{a:'volver'});
    host.close(); // El pase aún viaja hacia el anfitrión saliente.
    avanzar(60);
    expect(sucesor.host).toBe(true);
    for(const c of [sucesor,invitado]){
      expect(c.state).toMatchObject({score:700,spare:6,duos:1,playlist:[1],playedHomes:[8]});
      expect(c.state.crew.map(p=>p.passes)).toEqual([0,1,1]);
    }
  });

  it('el nuevo anfitrión no repite sus propias órdenes confirmadas en el aviso de relevo',async()=>{
    const {red,cables,host,sucesor,invitado,enviar,avanzar}=await sala();
    host.state.spare=6;
    Object.assign(host.state.crew[1],pads[0]);avanzar(30);
    red.perder=(tipo,destino)=>tipo==='estado'&&destino===cables[1];
    enviar(1,{a:'usar'},{a:'listo'});avanzar(28);
    expect(sucesor.state.fields[0].level).toBe(0);
    expect(host.state.fields[0].level).toBe(1);
    host.close();
    red.perder=()=>false;
    avanzar(60);
    for(const c of [sucesor,invitado]){
      expect(c.state.crew[1].ready).toBe(true);
      expect(c.state.fields[0]).toMatchObject({owner:1,level:1});
      expect(c.state.spare).toBe(4);
    }
  });

  it('mantiene la elección recibida entre el último paso y el relevo de anfitrión',async()=>{
    const {red,host,sucesor,invitado,enviar,avanzar}=await sala();
    Object.assign(host.state,{phase:'mejora',left:18,waves:1,score:1200,playlist:[1],playedHomes:[8]});
    avanzar(30);
    enviar(1,{a:'elegir',v:1});avanzar(30);
    expect(host.state.crew[1].choice).toBe(1);
    enviar(2,{a:'elegir',v:2});avanzar(5);
    red.flush(); // Llega el mando antes del siguiente paso de simulación.
    host.close();
    avanzar(75);
    for(const c of [sucesor,invitado]){
      expect(c.state).toMatchObject({phase:'dia',round:1,waves:1,score:1200,playlist:[1],playedHomes:[8]});
      expect(c.state.crew[1].upgrades).toEqual([0,1,0]);
      expect(c.state.crew[2].upgrades).toEqual([0,0,1]);
    }
  });

  it('no vuelve a gastar si se pierde la última confirmación antes de un relevo por silencio',async()=>{
    const {red,cables,host,sucesor,invitado,enviar,avanzar}=await sala();
    host.state.spare=6;
    Object.assign(host.state.crew[2],pads[2]);avanzar(30);
    red.perder=(tipo,destino)=>tipo==='paso'||(tipo==='estado'&&destino===cables[2]);
    enviar(2,{a:'usar'});avanzar(28);
    expect(sucesor.state.fields[2].level).toBe(1);
    expect(invitado.state.fields[2].level).toBe(0);
    host.close();
    red.perder=()=>false;
    avanzar(60*9);
    expect(sucesor.host).toBe(true);
    for(const c of [sucesor,invitado]){
      expect(c.size).toBe(2);
      expect(c.state.fields[2]).toMatchObject({owner:2,level:1});
      expect(c.state.spare).toBe(4);
    }
  });

  it.each([1,2])('mantiene un solo anfitrión si únicamente el puesto %i pierde el aviso de relevo',async puesto=>{
    const {red,cables,host,sucesor,invitado,enviar,avanzar}=await sala();
    enviar(2,{a:'listo'});avanzar(40);
    red.perder=(tipo,destino)=>tipo==='paso'&&destino===cables[puesto];
    host.close();
    avanzar(60*9);
    enviar(2,{a:'marca'});avanzar(40);
    expect(sucesor.host).toBe(true);
    expect(invitado.host).toBe(false);
    for(const c of [sucesor,invitado]){
      expect(c.size).toBe(2);
      expect(c.state.crew[2].ready).toBe(true);
      expect(c.state.crew[2].ping).toBeGreaterThan(0);
    }
  });

  it('conserva un pase ya confirmado al portador si el sucesor se pierde el último envío',async()=>{
    const {red,cables,host,sucesor,invitado,juntoACaja,enviar,avanzar}=await sala();
    juntoACaja(2);
    enviar(2,{a:'usar'});avanzar(40);
    red.perder=(tipo,destino)=>destino===cables[1]&&(tipo==='estado'||tipo==='paso');
    enviar(2,{a:'volver'});avanzar(7);
    expect(host.state.score).toBe(700);
    host.close();
    red.perder=()=>false;
    avanzar(20);
    expect(invitado.state.score).toBe(700);
    avanzar(60*9);
    for(const c of [sucesor,invitado]){
      expect(c.state).toMatchObject({score:700,duos:1,playedHomes:[8],playlist:[1]});
      expect(c.state.crew[2].passes).toBe(1);
    }
  });
});
