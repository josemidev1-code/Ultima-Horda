// Ejecutar con node herramientas/probar-aula.mjs. Solo abre loopback y
// libera siempre el puerto, también cuando falla una aserción.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { abrirAula } from './aula.mjs';

const server = await abrirAula({port:0});
const origin = new URL(server.url).origin;
const socketUrl = server.url.replace('http:', 'ws:')+'sala/';
const sockets = new Set();

async function until(check, label) {
  const end = Date.now()+3000;
  while (!check()) {
    if (Date.now()>end) assert.fail('Fuera de tiempo en '+label);
    await wait(5);
  }
}
async function connect(id,code='NORTE') {
  const ws = new WebSocket(socketUrl+code,{origin});
  sockets.add(ws);
  const inbox = [];
  ws.on('message', data=>inbox.push(JSON.parse(data.toString()).payload));
  await once(ws,'open',{signal:AbortSignal.timeout(2000)});
  return { ws, inbox, send:(type,extra={})=>ws.send(JSON.stringify({event:'onda',payload:{type,from:id,...extra}})) };
}
async function refused(code,source,status) {
  const ws = new WebSocket(socketUrl+code,{origin:source});
  ws.on('error',()=>{});
  try {
    const [,reply] = await once(ws,'unexpected-response',{signal:AbortSignal.timeout(2000)});
    assert.equal(reply.statusCode,status);
    reply.resume();
  } finally { ws.terminate(); }
}
async function invalid(body,closeCode) {
  const c = await connect('test','LIMTE');
  const end = once(c.ws,'close',{signal:AbortSignal.timeout(2000)});
  c.ws.send(body);
  const [code] = await end;
  assert.equal(code,closeCode);
}

// Ejecuta el mismo cliente del juego con sockets reales y sin requerir GPU.
// Solo sustituimos el navegador que indica al cliente la URL y el origen.
async function probarPartida() {
  const {createServer} = await import('vite');
  const vite = await createServer({
    root:fileURLToPath(new URL('../',import.meta.url)),configFile:false, appType:'custom', logLevel:'error',
    server:{middlewareMode:true,hmr:false,watch:null,host:'127.0.0.1'},
    optimizeDeps:{noDiscovery:true,include:[]},
  });
  const channels = [];
  const original = new Map(['WebSocket','location','document'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  try {
    const {Channel,connectRoom} = await vite.ssrLoadModule('/src/net/onda.ts');
    const {slide,idle} = await vite.ssrLoadModule('/src/sim/emision.ts');
    globalThis.document = {querySelector:s=>s==='meta[name=onda-lan]'};
    globalThis.location = new URL(server.url);
    globalThis.WebSocket = class extends WebSocket {
      constructor(url) { super(url,{origin}); }
    };
    async function add(host=false) {
      const session = new Channel(slide,1,'AULAA',678,8);
      channels.push(session);
      const link = connectRoom('AULAA');
      assert.equal(link.kind,'Red de aula');
      await session.open(link,host);
      return session;
    }
    async function advance(check, message) {
      for (let frame=0;frame<330;frame++) {
        if (check()) return;
        for (const c of channels) if (!c.lost) c.tick(idle(),1/60);
        await wait(2);
      }
      assert.fail('Fuera de tiempo en '+message);
    }

    const host = await add(true);
    for (let n=0;n<7;n++) await add();
    await advance(()=>channels.every(c=>c.ready&&c.connected&&c.size===8&&c.lobby),'vestíbulo');
    assert.equal(new Set(channels.map(c=>c.slot)).size,8);
    const ninth = await add();
    await advance(()=>ninth.lost.includes('completa'),'noveno jugador');
    channels.pop().close();
    host.start();
    await advance(()=>channels.every(c=>!c.lobby),'día');
    for (const c of channels) c.tick({...idle(),orders:[{a:'listo'}]},1/60);
    await advance(()=>channels.every(c=>c.state.phase==='noche'&&c.state.mobs.length>0),'noche');

    const earlier = host.state.time;
    channels.shift().close();
    await advance(()=>channels.every(c=>c.size===7&&c.state.time>earlier),'relevo');
    assert.equal(channels.filter(c=>c.host).length,1);
    assert.equal(channels.find(c=>c.host).slot,1);
    const back = await add();
    await advance(()=>channels.every(c=>c.size===8&&c.state.phase==='noche'),'regreso del invitado');
    assert.equal(back.slot,0);
    console.log('Correcto · Channel y SchoolLink, ocho puestos, sala llena, noche, nuevo anfitrión y reconexión');
  } finally {
    for (const c of channels) c.close();
    for (const [k,v] of original) {
      if (v) Object.defineProperty(globalThis,k,v);
      else delete globalThis[k];
    }
    await vite.close();
  }
}

try {
  assert.equal(origin.split(':')[1],'//127.0.0.1');
  const entry = await fetch(origin);
  assert.equal(entry.url,server.url);
  const html = await entry.text();
  assert.match(html,/<meta name="onda-lan" content="1">/);
  const js = /src="([^"]+\.js)"/.exec(html)?.[1];
  assert.ok(js);
  const head = await fetch(new URL(js,server.url),{method:'HEAD'});
  assert.match(head.headers.get('content-type'),/javascript/);
  assert.ok(Number(head.headers.get('content-length'))>0);
  assert.equal(entry.headers.get('cache-control'),'no-store');
  const script = new URL(js,server.url);
  const plain = await fetch(script,{headers:{'accept-encoding':'identity, gzip;q=0'}});
  const small = await fetch(script,{headers:{'accept-encoding':'gzip, deflate'}});
  assert.equal(plain.headers.get('content-encoding'),null);
  assert.equal(small.headers.get('content-encoding'),'gzip');
  assert.match(small.headers.get('cache-control'),/immutable/);
  assert.match(small.headers.get('vary'),/Accept-Encoding/i);
  assert(Number(small.headers.get('content-length')) < Number(plain.headers.get('content-length')));
  assert.equal(await small.text(),await plain.text());
  const icon = new URL('onda/onda-brava.svg',server.url);
  const original = await fetch(icon);
  const tag = original.headers.get('etag');
  assert.ok(tag);
  assert.match(original.headers.get('cache-control'),/no-cache/);
  await original.arrayBuffer();
  const same = await fetch(icon,{headers:{'if-none-match':tag}});
  assert.equal(same.status,304);
  assert.equal((await same.arrayBuffer()).byteLength,0);
  const newer = await fetch(icon,{headers:{'if-none-match':'W/"anterior"'}});
  assert.equal(newer.status,200);
  assert.match(await newer.text(),/<svg/);
  const song = await fetch(new URL('onda/vallepino.ogg',server.url),{method:'HEAD'});
  assert.equal(song.headers.get('cache-control'),'private, max-age=600');
  assert.equal(song.headers.get('content-encoding'),null);
  assert.match(song.headers.get('etag'),/^"[^"]+"$/);
  assert.ok(Number(song.headers.get('content-length'))>0);
  console.log('Correcto · Gzip, copia sin comprimir, caché y actualización de recursos');
  assert.equal((await fetch(server.url,{method:'POST'})).status,405);
  assert.equal((await fetch(server.url+'src/main.ts')).status,404);
  assert.equal((await fetch(server.url+'package.json')).status,404);
  assert.equal((await fetch(server.url+'.env.local')).status,404);
  assert.equal((await fetch(server.url+'%')).status,400);
  await refused('NORTE','https://invalid.example',403);
  await refused('1234',origin,404);
  await invalid('fuera de protocolo',1008);
  await invalid(Buffer.alloc(10),1003);
  await invalid('a'.repeat(65537),1009);
  console.log('Correcto · HTML, recursos, URL, origen y tamaño de WebSocket');

  const team = await Promise.all(Array.from({length:8},(_,i)=>connect('P'+i)));
  const others = await Promise.all([connect('O1','OESTE'),connect('O2','OESTE')]);
  const host = team[0];
  others[0].send('hola');
  for (const guest of team.slice(1)) guest.send('hola');
  await until(()=>host.inbox.length===7 && others[1].inbox.length===1,'entradas');
  assert.equal(server.salas(),2);
  assert.equal(host.inbox.some(x=>x.from==='P0'),false);
  assert.equal(others[0].inbox.length,0);
  assert.equal(others[1].inbox[0].from,'O1');

  host.send('estado',{seq:1,data:{hp:100}});
  await until(()=>team.slice(1).every(p=>p.inbox.some(m=>m.seq===1)),'instantánea del anfitrión');
  for (const guest of team.slice(1)) guest.send('mando',{to:'P0',input:{x:1}});
  await until(()=>host.inbox.filter(m=>m.type==='mando').length===7,'órdenes al anfitrión');
  const excess = await connect('P8');
  excess.send('hola');
  await until(()=>host.inbox.some(m=>m.from==='P8'),'noveno');
  host.send('llena',{to:'P8'});
  await until(()=>excess.inbox.some(m=>m.type==='llena'),'aviso de sala llena');
  for (const guest of team.slice(1)) {
    assert.equal(guest.inbox.some(m=>m.type==='mando'||m.type==='llena'),false);
  }
  assert.equal(others[1].inbox.length,1);
  assert.equal(others[0].inbox.length,0);
  console.log('Correcto · Ocho clientes, noveno sin plaza, dos salas y mensajes dirigidos sin eco');

  excess.ws.close();
  host.send('paso',{seq:2});
  host.ws.close();
  await until(()=>team.slice(1).every(p=>p.inbox.some(m=>m.type==='paso')),'último mensaje');
  await until(()=>server.conexiones()===9,'salida de dos');
  const again=await connect('P0');
  again.send('hola');
  await until(()=>team[1].inbox.some(m=>m.from==='P0'&&m.type==='hola'),'reconexión');
  team[1].send('estado',{seq:3});
  await until(()=>again.inbox.some(m=>m.seq===3),'estado tras relevo');
  for (const ws of sockets) ws.close();
  await until(()=>server.conexiones()===0&&server.salas()===0,'limpieza de salas');
  console.log('Correcto · Relevo, vuelta a la sala y liberación de conexiones');
  await probarPartida();
  await until(()=>server.conexiones()===0&&server.salas()===0,'limpieza de la partida real');
} finally {
  for (const ws of sockets) ws.terminate();
  await server.cerrar();
}
