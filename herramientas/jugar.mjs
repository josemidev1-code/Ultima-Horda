/** Acceso local para jugar. Para servir a otros equipos, usa aula.mjs. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { abrirAula } from './aula.mjs';

async function local(port) {
  const host='127.0.0.1';
  const page=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const current=page.match(/<script\b[^>]*src="([^"]+\.js)"/)?.[1];
  for(let n=port;n<Math.min(port+10,65536);n++){
    try { return await abrirAula({host,port:n}) }
    catch(e){ if(e.code!=='EADDRINUSE') throw e }
    // Al abrir otra ventana hay que compartir edición y puerto para que
    // se conserven las salas y el progreso de este origen del navegador.
    const url='http://'+host+':'+n+'/onda-brava/';
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(1400),redirect:'error'});
      if(!response.ok||!current||Number(response.headers.get('content-length'))>65536)continue;
      const html=await response.text();
      if(html.includes('name="onda-lan"')&&html.includes('src="'+current+'"')&&html.includes('<title>Onda Brava'))
        return {url};
    } catch { /* Otro proceso de este equipo tiene ocupado el puerto. */ }
  }
  throw Error('Los puertos locales están ocupados. Elige otro con --port.');
}

function Chrome() {
  if(process.platform==='win32'){
    return [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
      .filter(Boolean).map(base=>join(base,'Google','Chrome','Application','chrome.exe')).find(existsSync);
  }
  if(process.platform==='darwin')return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return ['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
}

let server;
try{
  const {values}=parseArgs({options:{'sin-abrir':{type:'boolean'},port:{type:'string',default:'43743'}}});
  const port=Number(values.port);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Elige --port entre 1 y 65535.');
  server=await local(port);
  console.log('Onda Brava · Solo en este equipo\n'+server.url);
  if(server.cerrar){
    console.log('Deja esta ventana abierta mientras juegas. Al terminar puedes cerrar con Ctrl+C.');
    process.once('SIGINT',server.cerrar);
    process.once('SIGTERM',server.cerrar);
  }
  if(!values['sin-abrir']){
    const chrome=Chrome();
    if(chrome&&existsSync(chrome)){
      const tab=spawn(chrome,[server.url],{detached:true,stdio:'ignore',windowsHide:true});
      await once(tab,'spawn');tab.unref();
    }else console.log('Abre la dirección de arriba en Chrome.');
  }
}catch(e){
  await server?.cerrar?.();
  console.error(e.code==='ENOENT'?'Falta la versión compilada. Ejecuta npm run build en la carpeta Juego.':e.message);
  process.exitCode=1;
}
