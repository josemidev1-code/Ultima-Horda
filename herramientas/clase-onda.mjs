// Cuatro grupos de ocho con la lógica y los WebSocket de Onda Brava.
// Un único proceso local sin dibujo, sonido ni paso por la red del centro.
// node herramientas/clase-onda.mjs [directorio de resultados]
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { createServer } from 'vite';
import { WebSocket } from 'ws';
import { abrirAula } from './aula.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const dest=process.argv[2] && resolve(process.argv[2]);
if(dest){
  const outside=relative(root,dest);
  assert(isAbsolute(outside)||outside==='..'||outside.startsWith('..'+sep),'Elige una carpeta fuera de Juego.');
  await mkdir(dest,{recursive:true});
}
const rooms=[], clients=[];
const traffic={toServer:0,toClients:0,packetsToServer:0,packetsToClients:0,peakBytes:0};
const report={traffic,snapshots:[],ok:false};
const server=await abrirAula({port:0});
const origin=new URL(server.url).origin;
let vite;
const original=new Map(['WebSocket','location','document'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));

try{
  vite=await createServer({
    root,configFile:false,appType:'custom',logLevel:'error',
    server:{middlewareMode:true,hmr:false,watch:null,host:'127.0.0.1'},
    optimizeDeps:{noDiscovery:true,include:[]},
  });
  const {Channel,connectRoom}=await vite.ssrLoadModule('/src/net/onda.ts');
  const {slide,idle}=await vite.ssrLoadModule('/src/sim/emision.ts');
  globalThis.document={querySelector:s=>s==='meta[name=onda-lan]'};
  globalThis.location=new URL(server.url);
  // Solo se cuentan los bytes de los mensajes del juego. No se incluyen
  // conexiones HTTP, cabeceras, retransmisiones ni el coste de la red física.
  globalThis.WebSocket=class extends WebSocket {
    constructor(url){
      super(url,{origin});
      this.on('message',m=>{traffic.toClients+=m.length;traffic.packetsToClients++});
    }
    send(text){
      const size=Buffer.byteLength(text);
      traffic.toServer+=size;
      traffic.packetsToServer++;
      traffic.peakBytes=Math.max(traffic.peakBytes,size);
      super.send(text);
    }
  };

  async function add(room,host=false){
    const player=new Channel(slide,1,room.code,host?room.seed:1,8);
    clients.push(player);
    room.members.push(player);
    await player.open(connectRoom(room.code),host);
  }

  async function play(seconds,shoot=false,action=''){
    const start=performance.now();
    let last=start;
    for(let i=0;i<seconds*60;i++){
      const now=performance.now(),dt=Math.max(0,(now-last)/1000);
      last=now;
      for(const room of rooms)for(const player of room.members){
        const move=idle(player.slot%4*Math.PI*.5);
        if(action&&i===0)move.orders=[{a:action}];
        move.fire=shoot;
        player.tick(move,dt);
        player.events.length=0;
        assert(!player.lost,player.lost||'Desconexión');
      }
      await wait(Math.max(1,start+1000*(i+1)/60-performance.now()));
    }
  }

  function verify(step,n,phase){
    const data=[];
    assert.equal(server.salas(),rooms.length);
    assert.equal(server.conexiones(),n*rooms.length);
    for(const {members,seed,code} of rooms){
      const hosts=members.filter(player=>player.host);
      assert.equal(hosts.length,1);
      assert.equal(new Set(members.map(player=>player.slot)).size,n);
      for(const player of members){
        assert.equal(player.size,n);
        assert.equal(player.state.seed,seed,'La sala '+code+' no conserva su propia semilla');
        assert.equal(player.code,code);
        assert.equal(player.lobby,phase==='sala');
        if(!player.lobby)assert.equal(player.state.phase,phase);
        assert(player.ready&&!player.lost);
      }
      const state=hosts[0].state;
      const clocks=members.map(player=>player.state.time);
      data.push({code,seed,host:hosts[0].slot,score:state.score,kills:state.kills,
        minTime:+Math.min(...clocks).toFixed(3),maxTime:+Math.max(...clocks).toFixed(3)});
    }
    report.snapshots.push({step,rooms:server.salas(),sockets:server.conexiones(),data});
    console.log(step,server.salas(),'salas',server.conexiones(),'conexiones');
  }

  for(const [i,code] of ['PLAYA','RADIO','PUNTO','BRAVA'].entries()){
    const room={code,seed:12340+i,members:[]};
    rooms.push(room);
    await add(room,true);
  }
  for(let i=1;i<8;i++)await Promise.all(rooms.map(room=>add(room)));
  await play(1.2);
  verify('Vestíbulo',8,'sala');
  for(const room of rooms)room.members[0].start();
  await play(.8);
  verify('Día',8,'dia');

  const begin=performance.now(),up=traffic.toServer,down=traffic.toClients;
  await play(6,true,'listo');
  verify('Noche',8,'noche');
  await play(5,true,'marca');
  verify('Disparos',8,'noche');
  report.trafficSeconds=(performance.now()-begin)/1000;
  report.serverOutPerSecond=Math.round((traffic.toClients-down)/report.trafficSeconds);
  report.serverInPerSecond=Math.round((traffic.toServer-up)/report.trafficSeconds);
  const before=rooms.map(room=>room.members[0].state.time);
  for(const room of rooms)room.members.shift().close();
  await play(2,true);
  verify('Relevo',7,'noche');
  await Promise.all(rooms.map(room=>add(room)));
  await play(4.5,true);
  verify('Regreso',8,'noche');
  for(const [i,{members}] of rooms.entries()){
    assert(members[0].host&&members[0].slot===1);
    assert.equal(members[7].slot,0);
    assert(members.every(c=>c.state.time>before[i]&&c.state.kills>0));
  }
  report.ok=true;
}finally{
  for(const c of clients)c.close();
  for(let i=0;i<90&&server.conexiones();i++)await wait(30);
  report.close={rooms:server.salas(),sockets:server.conexiones()};
  report.ok=report.ok&&!report.close.rooms&&!report.close.sockets;
  for(const [key,value] of original){
    if(value)Object.defineProperty(globalThis,key,value);
    else delete globalThis[key];
  }
  await server.cerrar();
  await vite?.close();
  if(dest)await writeFile(join(dest,'cuatro-salas.json'),JSON.stringify(report,null,2)+'\n');
  console.log('Cierre',report.close);
}
assert(report.ok,'Comprobar el cierre de las salas.');
console.log('Mensajes por segundo en bytes. Al servidor',report.serverInPerSecond,'y a los clientes',report.serverOutPerSecond);
