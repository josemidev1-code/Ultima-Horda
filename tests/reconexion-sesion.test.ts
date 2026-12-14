import {expect,it} from 'vitest';
import {CONFIG} from '../src/config';
import {HostSession} from '../src/net/host';
import {GuestSession} from '../src/net/guest';
import {MemoryBus,MemoryTransport} from '../src/net/transport';
async function join(bus:MemoryBus,id:string) {
  const connecting=GuestSession.join(new MemoryTransport(bus),'ABCDE',id);
  for(let i=0;i<8;i++){await Promise.resolve();bus.flush();}
  const session=await connecting; bus.flush(); return session;
}
async function room(lobby=false) {
  const bus=new MemoryBus(), t=new MemoryTransport(bus); await t.connect();
  const host=new HostSession(t,'ABCDE','a',CONFIG,{lobby});
  return {bus,host,guest:await join(bus,'b')};
}
it('si sale el invitado y vuelve a la misma sala, conserva identidad, munición, posición y progreso',async()=>{
  const {bus,host,guest}=await room();
  const b=host.game.state.players.find(p=>p.id==='b')!;b.x=8.75;b.y=9.25;b.ammo.escopeta=3;
  host.game.state.wave=8;guest.dispose();bus.flush();
  expect(host.hasGuest).toBe(false);expect(host.game.state.players.map(p=>p.id)).toEqual(['a']);
  const reconnected=await join(bus,'b');
  expect(host.game.state.players.find(p=>p.id==='b')).toMatchObject({slot:1,x:8.75,y:9.25,ammo:{escopeta:3}});
  expect(reconnected.game.state.wave).toBe(8);reconnected.dispose();bus.flush();host.dispose();
});

it('una desconexión sin despedida libera el hueco por tiempo de espera, sin reiniciar la misión',async()=>{
  const {bus,host,guest}=await room();
  host.game.state.wave=2;
  const previous=structuredClone(host.game.state.players[1]);
  bus.members[1].close(); // corte de transporte, no dispose() de la sesión
  const idle={mx:0,my:0,aim:0,shoot:false};
  for(let i=0;i<75;i++){host.tick(.1,idle);bus.flush();}
  expect(host.hasGuest).toBe(false);
  host.send({t:'reiniciar'}); // no se puede reiniciar en preparación
  const b=await join(bus,'b');
  expect(b.game.state.wave).toBe(2); expect(host.game.state.players[1].ammo).toEqual(previous.ammo);
  // El transporte anterior ya no forma parte del bus: no emitir una despedida tardía.
  expect(guest.myId).toBe(b.myId);
  b.dispose();bus.flush();host.dispose();
});

it('un corte solo de subida no deja al invitado mirando una oleada sin plaza; puede volver',async()=>{
  const {bus,host,guest}=await room();
  host.send({t:'listo',slot:0});guest.send({t:'listo',slot:1});bus.flush();
  host.tick(.1,{mx:0,my:0,aim:0,shoot:false});bus.flush();
  expect(host.game.state.phase).toBe('oleada');
  const idle={mx:0,my:0,aim:0,shoot:false};
  const link=bus.members[1], enviar=link.send.bind(link);link.send=()=>{};
  let lost=0;
  guest.onLost=()=>{lost++;guest.dispose();};
  for(let i=0;i<80;i++){host.tick(.1,idle);bus.flush();guest.tick(.1,idle);bus.flush();}
  expect(host.hasGuest).toBe(false);expect(lost).toBe(1);
  link.send=enviar;
  const again=await join(bus,'b');
  expect(again.game.state.phase).toBe('oleada');
  expect(again.visualState().players.find(p=>p.id==='b')).toMatchObject({slot:1});
  expect(again.game.state.time).toBeGreaterThan(7);
  again.dispose();bus.flush();host.dispose();
});

it('una foto anterior al alta, recibida después de la bienvenida, no expulsa al recién llegado', async()=>{
  const bus=new MemoryBus(), t=new MemoryTransport(bus); await t.connect();
  const host=new HostSession(t,'ABCDE','a',CONFIG);
  let old:unknown;
  const send=t.send.bind(t);
  t.send=(event,payload)=>{
    if(event==='foto' && !host.hasGuest) old=structuredClone(payload);
    send(event,payload);
    if(event==='bienvenida') send('foto',old);
  };
  host.tick(.1,{mx:0,my:0,aim:0,shoot:false});
  const guest=await join(bus,'b');
  expect(guest.game.state.players.some(p=>p.id==='b')).toBe(true);
  // Si la foto anterior activó 'lost' antes de instalar el callback, el corte real ya no lo avisará.
  let lost=0;guest.onLost=()=>lost++;
  bus.members[1].send=()=>{};
  for(let i=0;i<80;i++){host.tick(.1,{mx:0,my:0,aim:0,shoot:false});bus.flush();}
  expect(lost).toBe(1);guest.dispose();host.dispose();
});

it.each([false,true])('el timeout no destruye una sesión dentro de tick ni avisa después de dispose (%s)',async(cancel)=>{
  const {bus,host,guest}=await room();
  let called=0;guest.onLost=()=>called++;
  const link=bus.members[1];let sent=0;link.send=()=>{sent++;};
  const idle={mx:0,my:0,aim:0,shoot:false};
  expect(guest.tick(6.1,idle)).toEqual([]);
  expect(guest.tick(.1,idle)).toEqual([]);
  expect(called).toBe(0);expect(sent).toBe(0);
  if(cancel) guest.dispose();
  await Promise.resolve();
  expect(called).toBe(cancel?0:1);
  guest.dispose();host.dispose();
});
