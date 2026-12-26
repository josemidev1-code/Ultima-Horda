// Servidor opcional para una red de clase. El navegador anfitrión sigue
// decidiendo la partida. El servidor solo reparte archivos y mensajes.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { once } from 'node:events';
import { isIPv4 } from 'node:net';
import { extname, join, resolve } from 'node:path';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { WebSocket, WebSocketServer } from 'ws';

const BASE = '/onda-brava/';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const DEFAULT_PORT = 43741;
const MIME = new Map(Object.entries({
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json', '.wasm':'application/wasm',
  '.woff2':'font/woff2', '.ogg':'audio/ogg', '.mp3':'audio/mpeg', '.wav':'audio/wav',
  '.glb':'model/gltf-binary', '.gltf':'model/gltf+json', '.png':'image/png',
  '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.webp':'image/webp', '.txt':'text/plain; charset=utf-8',
}));

function localAddress(host) {
  if (!isIPv4(host)) return false;
  const [a,b] = host.split('.').map(Number);
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

// Cuando una clase entra a la vez, se comprime el código una vez al arrancar.
// Las fuentes, modelos y canciones ya están empaquetados en su propio formato.
function recurso(name,type,body) {
  const html = type.startsWith('text/html');
  const compiled = /^assets\/[^/]+-[\w-]{8}\.(?:js|css)$/.test(name);
  const gzip = !html && body.length >= 512 && /\.(?:js|css|json|svg|txt|wasm)$/.test(name)
    ? gzipSync(body,{level:5}) : undefined;
  const etag = html ? undefined : (gzip ? 'W/"' : '"')+createHash('sha256').update(body).digest('hex')+'"';
  // El código con huella de Vite cambia de URL con cada edición. Las canciones
  // se reutilizan unos minutos durante las revanchas, sin guardar datos de sala.
  const cache = compiled ? 'private, max-age=31536000, immutable'
    : type.startsWith('audio/') ? 'private, max-age=600' : 'private, no-cache';
  return {type,body,etag,cache,gzip:gzip && gzip.length < body.length ? gzip : undefined};
}

function admiteGzip(header) {
  return (header ?? '').split(',').some(entry=>{
    const [encoding,quality] = entry.trim().toLowerCase().split(';');
    if (encoding.trim() !== 'gzip') return false;
    return quality === undefined || /^\s*q\s*=\s*(0(?:\.\d+)?|1(?:\.0+)?)\s*$/.test(quality)
      && Number(quality.split('=')[1]) > 0;
  });
}

// Tomamos una copia de la compilación al arrancar. Ninguna URL de un cliente
// se usa como ruta de disco. No se siguen enlaces ni se cargan archivos ocultos.
async function bundle() {
  const files = new Map();
  async function visit(root, prefix) {
    for (const item of await readdir(root, {withFileTypes:true})) {
      if (item.name.startsWith('.')) continue;
      const name = prefix + item.name;
      const disk = join(root,item.name);
      if (item.isDirectory()) { await visit(disk,name+'/'); continue; }
      const type = MIME.get(extname(item.name));
      if (!item.isFile() || !type) continue;
      let body = await readFile(disk);
      if (name === 'index.html') {
        const html = body.toString('utf8');
        if (!/<head\b[^>]*>/i.test(html)) throw Error('Falta la cabecera de dist/index.html. Repite npm run build.');
        body = Buffer.from(html.replace(/<head\b[^>]*>/i,'$&\n    <meta name="onda-lan" content="1">'));
      }
      files.set(BASE+name,recurso(name,type,body));
    }
  }
  await visit(DIST,'');
  if (!files.has(BASE+'index.html')) throw Error('Falta dist/index.html. Ejecuta npm run build.');
  files.set(BASE, files.get(BASE+'index.html'));
  return files;
}

const kinds = new Set(['hola','estado','mando','fin','llena','aqui','paso']);
const identity = x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(x);
function parse(text) {
  let packet;
  try { packet = JSON.parse(text); } catch { return; }
  const msg = packet?.payload;
  if (packet?.event !== 'onda' || !kinds.has(msg?.type) || !identity(msg.from)) return;
  if (msg.to !== undefined && !identity(msg.to)) return;
  return msg;
}

// El código es una invitación de juego, no una identidad ni una contraseña.
// Cada socket conserva el mismo remitente durante toda su vida.
function joinRoom(rooms, code, client) {
  const room = rooms.get(code) ?? new Set();
  rooms.set(code,room);
  room.add(client);
  client.alive = true;
  client.on('pong',()=>{ client.alive = true; });
  client.on('error',()=>{
    // Si ws ya comunicó un cierre de protocolo, deja que llegue su código.
    if (client.readyState === WebSocket.OPEN) client.terminate();
  });
  client.on('close',()=>{
    room.delete(client);
    if (!room.size) rooms.delete(code);
  });
  client.on('message',(bytes,binary)=>{
    if (binary) { client.close(1003,'Se espera texto'); return; }
    const text = bytes.toString('utf8');
    const msg = parse(text);
    if (!msg || (client.peerId && client.peerId !== msg.from)) {
      client.close(1008,'Mensaje no válido');
      return;
    }
    if (!client.peerId) {
      if ([...room].some(other=>other.peerId === msg.from)) {
        client.close(1008,'Identificador en uso');
        return;
      }
      client.peerId = msg.from;
    }
    for (const other of room) {
      if (other === client || other.readyState !== WebSocket.OPEN) continue;
      // Las órdenes van solo al anfitrión. Las fotos y los relevos llegan
      // al grupo entero. El juego asigna los puestos y avisa si está lleno.
      if (msg.to !== undefined && other.peerId !== msg.to) continue;
      if (other.bufferedAmount > 512*1024) { other.terminate(); continue; }
      other.send(text);
    }
  });
}

export async function abrirAula({host='127.0.0.1', port=DEFAULT_PORT}={}) {
  if (!localAddress(host)) throw Error('Indica 127.0.0.1 o la IPv4 privada de este equipo con --host.');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Selecciona un puerto TCP válido.');
  const files = await bundle();
  const rooms = new Map();
  const ws = new WebSocketServer({
    noServer:true, maxPayload:64*1024, perMessageDeflate:false, closeTimeout:1600,
  });
  let authority;
  const http = createServer((req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    if (req.headers.host !== authority) return res.writeHead(403).end();
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405,{Allow:'GET, HEAD'}).end();
    let path;
    try { path = decodeURIComponent(req.url.split('?')[0]); }
    catch { return res.writeHead(400).end(); }
    if (path === '/' || path === BASE.slice(0,-1)) return res.writeHead(302,{Location:BASE}).end();
    if (path === '/favicon.ico') return res.writeHead(204).end();
    const file = files.get(path);
    if (!file) return res.writeHead(404).end();
    if (file.gzip) res.setHeader('Vary','Accept-Encoding');
    if (file.etag) {
      res.setHeader('Cache-Control',file.cache);
      res.setHeader('ETag',file.etag);
      const tags = (req.headers['if-none-match'] ?? '').split(',').map(t=>t.trim());
      if (tags.includes(file.etag) || tags.includes('*')) return res.writeHead(304).end();
    }
    const compressed = file.gzip && admiteGzip(req.headers['accept-encoding']);
    const body = compressed ? file.gzip : file.body;
    if (compressed) res.setHeader('Content-Encoding','gzip');
    res.writeHead(200,{'Content-Type':file.type,'Content-Length':body.length});
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  http.on('upgrade',(req,socket,head)=>{
    const reject = status=>socket.end('HTTP/1.1 '+status+'\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    socket.on('error',()=>socket.destroy());
    if (req.headers.host !== authority || req.headers.origin !== 'http://'+authority) return reject('403 Forbidden');
    const code = /^\/onda-brava\/sala\/([A-Z0-9]{5})$/.exec(req.url)?.[1];
    if (!code) return reject('404 Not Found');
    // Dejamos margen para que el anfitrión responda «sala llena» al noveno.
    if (rooms.get(code)?.size >= 12 || ws.clients.size >= 256) return reject('503 Service Unavailable');
    ws.handleUpgrade(req,socket,head,client=>joinRoom(rooms,code,client));
  });
  http.listen(port,host);
  await once(http,'listening');
  const actual = http.address().port;
  authority = actual === 80 ? host : host+':'+actual;
  const keepAlive = setInterval(()=>{
    for (const peer of ws.clients) {
      if (!peer.alive) { peer.terminate(); continue; }
      peer.alive = false;
      if (peer.readyState === WebSocket.OPEN) peer.ping();
    }
  },12000);
  keepAlive.unref();
  let ending;
  function cerrar() {
    if (ending) return ending;
    clearInterval(keepAlive);
    ending = Promise.all([
      new Promise(done=>http.close(done)),new Promise(done=>ws.close(done)),
    ]);
    http.closeAllConnections();
    for (const peer of ws.clients) peer.terminate();
    return ending;
  }
  return { url:'http://'+authority+BASE, cerrar, salas:()=>rooms.size, conexiones:()=>ws.clients.size };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({options:{
      host:{type:'string',default:'127.0.0.1'},port:{type:'string',default:String(DEFAULT_PORT)},
    }});
    const port = Number(values.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Elige --port entre 1 y 65535.');
    const server = await abrirAula({host:values.host,port});
    console.log('Onda Brava · Servidor de aula\n'+server.url);
    console.log(values.host.startsWith('127.') ? 'Solo funciona en este equipo.' : 'Aula en red local. Comparte esta dirección con los participantes.');
    console.log('Pulsa Ctrl+C para cerrar la sala y el servidor.');
    process.once('SIGINT',server.cerrar);
    process.once('SIGTERM',server.cerrar);
  } catch (error) {
    const diagnostics = {
      ENOENT:'No se encuentra la compilación. Ejecuta npm run build antes de abrir el aula.',
      EADDRINUSE:'Puerto ocupado. Prueba otro con npm run aula -- --port 43742.',
      EADDRNOTAVAIL:'Esa IP no pertenece a este equipo. Revisa la dirección de la red de clase.',
      EACCES:'El sistema no permite abrir ese puerto. Prueba un puerto libre superior a 1024.',
    };
    console.error(diagnostics[error.code] ?? error.message);
    process.exitCode = 1;
  }
}
