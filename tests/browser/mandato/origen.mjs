// Solo sirve dos recursos sin datos/credenciales, exclusivamente en loopback.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
const js=await readFile(new URL('registro.mjs',import.meta.url));
http.createServer((req,res)=>{
  if(req.url==='/registro.mjs'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(js);}
  else if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Mandato local</title>');}
  else {res.writeHead(404);res.end();}
}).listen(4199,'127.0.0.1');
