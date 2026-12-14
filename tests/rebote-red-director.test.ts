import {expect,it} from 'vitest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {crearHostReto,unirseReto} from '../src/dev/reboteRed';
const idle={mx:0,my:0,aim:0,shoot:false};
const join=async(bus:MemoryBus,id:string,dev=true)=>{
  const t=new MemoryTransport(bus),pending=dev?unirseReto(t,'ABCDE',id):GuestSession.join(t,'ABCDE',id);
  for(let i=0;i<8;i++){await Promise.resolve();bus.flush();}
  return pending;
};
async function room(){
  const bus=new MemoryBus(),t=new MemoryTransport(bus);await t.connect();
  const host=crearHostReto(t,'ABCDE','A','sur');const guest=await join(bus,'B');
  host.setLobbyReady(true);guest.setLobbyReady(true);bus.flush();bus.flush();
  return {bus,host,guest,t};
}
it('una negociación cruzada no ocupa plaza ni revela el mundo del otro modo',async()=>{
  for(const dev of [true,false]){
    const b=new MemoryBus(),t=new MemoryTransport(b);await t.connect();
    const h=dev?crearHostReto(t,'ABCDE','A','sur'):new HostSession(t,'ABCDE','A');
    await expect(join(b,'viejo',!dev)).rejects.toThrow('incompatible');expect(h.hasGuest).toBe(false);
    const g=await join(b,'B',dev);expect(h.hasGuest).toBe(true);
    expect(g.modoReto).toBe(dev?'rebote-dev/1':undefined);expect(g.carrilReto).toBe(dev?'sur':undefined);
    g.dispose();b.flush();h.dispose();
  }
});
it('dos compras cuestan una, una orden con slot fingido no suplanta al compañero',async()=>{
  const {bus,host,guest}=await room();const before=host.game.state.scrap;
  guest.comprarBobinaReto('sur');host.comprarBobinaReto('sur');bus.flush();bus.flush();
  expect(host.game.state.scrap).toBe(before-20);
  expect(guest.fotoReto?.bobina).toEqual({x:11,y:12});
  guest.send({t:'construir',slot:0,kind:'barricada',cx:9,cy:12});bus.flush();
  expect(host.game.pieceAt(9,12)).toMatchObject({builderId:'B',owner:1});
  guest.dispose();bus.flush();const back=await join(bus,'B');
  expect(back.fotoReto?.bobina).toEqual({x:11,y:12});expect(back.game.state.scrap).toBe(host.game.state.scrap);
  back.dispose();bus.flush();host.dispose();
});
it.each(['aproximacion','retorno'])('relevo en %s conserva tick, compra, resultado y regla congelada al final',async(phase)=>{
  const {bus,host,guest}=await room();
  guest.comprarBobinaReto('sur');guest.send({t:'construir',slot:1,kind:'barricada',cx:9,cy:12});
  host.send({t:'listo',slot:0});guest.send({t:'listo',slot:1});bus.flush();
  for(let i=0;i<480&&host.fotoReto!.resultado!==phase;i++){host.tick(1/60,idle);guest.tick(1/60,idle);bus.flush();}
  expect(host.fotoReto!.resultado).toBe(phase);const prev=host.fotoReto!;
  let next!:HostSession;guest.onHandoff=take=>{next=take();guest.dispose();};
  host.dispose();bus.flush();expect(next.fotoReto).toEqual(prev);expect(next.carrilReto).toBe('sur');
  const former=await join(bus,'A');expect(former.mySlot).toBe(1);
  for(let i=0;i<210;i++){next.tick(1/60,idle);former.tick(1/60,idle);bus.flush();}
  expect(next.fotoReto!.resultado).toBe('interceptado');expect(former.fotoReto).toEqual(next.fotoReto);
  const end=next.fotoReto;next.tick(.1,idle);expect(next.fotoReto).toEqual(end);
  former.dispose();bus.flush();next.dispose();
});
it('una foto de otro carril y otra sin director no consumen la secuencia ni sustituyen la última foto válida',async()=>{
  const {bus,t,host,guest}=await room();const prev=guest.fotoReto!;
  const send=t.send.bind(t);
  let visto=false;
  t.send=(event,payload)=>{
    if(event==='foto'){
      const m=structuredClone(payload) as import('../src/net/protocol').MsgSnap;
      const {reto:_,...sin}=m;
      send(event,sin);bus.flush();expect(guest.fotoReto).toEqual(prev);
      m.reto!.director.carril='norte';send(event,m);bus.flush();expect(guest.fotoReto).toEqual(prev);
      visto=true;
    }
    send(event,payload);
  };
  host.tick(.1,idle);bus.flush();expect(visto).toBe(true);
  expect(guest.fotoReto!.tick).toBeGreaterThan(prev.tick);expect(guest.fotoReto!.carril).toBe('sur');
  t.send=send;guest.dispose();bus.flush();host.dispose();
});
it('si falta el director de la despedida DEV, no promueve al invitado como anfitrión de campaña',async()=>{
  const {bus,t,host,guest}=await room();const send=t.send.bind(t);
  let lost=0,adopted=0;
  guest.onLost=()=>lost++;guest.onHandoff=()=>adopted++;
  t.send=(ev,payload)=>{if(ev==='adios'){
    const {reto:_,...rest}=payload as import('../src/net/protocol').MsgAdios;send(ev,rest);
  }else send(ev,payload);};
  host.dispose();bus.flush();expect(adopted).toBe(0);expect(lost).toBe(1);guest.dispose();
});
it('una etiqueta terminal no adelanta el reto, ni sustituye una intercepción real por un disparo',async()=>{
  const {bus,t,host,guest}=await room();
  guest.comprarBobinaReto('sur');guest.send({t:'construir',slot:1,kind:'barricada',cx:9,cy:12});bus.flush();
  host.send({t:'listo',slot:0});guest.send({t:'listo',slot:1});bus.flush();
  const send=t.send.bind(t),seen=new Set<string>();
  t.send=(ev,raw)=>{
    if(ev==='foto'){
      const m=raw as import('../src/net/protocol').MsgSnap,f=m.reto!.director;
      const prev=guest.fotoReto, invalid=(change:Partial<typeof f>)=>{
        const copie=structuredClone(m);Object.assign(copie.reto!.director,change);
        send(ev,copie);bus.flush();expect(guest.fotoReto).toEqual(prev);
      };
      if(['aviso','vuelo','retorno','interceptado','aproximacion'].includes(f.resultado)){
        invalid({resultado:'sinOcasion'});seen.add(f.resultado);
      }
      if(f.resultado==='retorno'||f.resultado==='interceptado'){
        invalid({lanzador:f.lanzador+1});invalid({bobina:{x:11,y:8}});invalid({cuenta:0});
      }
      if(f.resultado==='interceptado')invalid({resultado:'interrumpido'});
    }
    send(ev,raw);
  };
  for(let i=0;i<240;i++){host.tick(1/60,idle);guest.tick(1/60,idle);bus.flush();}
  expect([...seen]).toEqual(expect.arrayContaining(['aviso','vuelo','retorno','interceptado']));
  expect(guest.fotoReto!.resultado).toBe('interceptado');
  t.send=send;guest.dispose();bus.flush();host.dispose();
});
