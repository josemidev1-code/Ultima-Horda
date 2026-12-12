import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const destino=process.env.MAQUETA_CAPTURAS;
if(destino)await mkdir(destino,{recursive:true});
const srv=await createServer({server:{host:'127.0.0.1',port:4234,strictPort:true}});await srv.listen();
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const route='http://127.0.0.1:4234/herramientas/laboratorio-agujas/';
try{
 const ctx=await b.newContext({hasTouch:true,viewport:{width:720,height:760}});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(route);assert.equal(await p.locator('#diagrama').isVisible(),true);await p.locator('#vista').tap();await p.waitForFunction(()=>document.querySelector('#vista').getAttribute('aria-pressed')==='true');
 if(destino)await p.screenshot({path:join(destino,'maqueta-espera.png')});
 await p.locator('#inicio').click();await p.waitForFunction(()=>document.querySelector('#estado').textContent.includes('Amago'));
 if(destino)await p.screenshot({path:join(destino,'maqueta-aviso.png')});
 await p.locator('#baliza').tap();await p.locator('#vista').tap();await p.locator('#vista').tap();
 await p.waitForFunction(()=>document.querySelector('#convoy').children.length===2);
 await p.waitForTimeout(3300);if(destino)await p.screenshot({path:join(destino,'maqueta-juego.png')});
 assert.match(await p.locator('#ronda').innerText(),/CHATARRA 0/);
 await p.locator('#mapa3d canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
 await p.waitForFunction(()=>document.querySelector('#vista-info').textContent.includes('WebGL no disponible'));
 assert.equal(await p.locator('#diagrama').isVisible(),true);assert.equal(await p.locator('#baliza').isDisabled(),true);
 await p.waitForFunction(()=>document.querySelector('#estado').textContent==='Turno completo',null,{timeout:60000});
 assert.match(await p.locator('#crono').innerText(),/12.55 s \/ 12.55 s/);
 await p.locator('#reset').click();await p.locator('#inicio').click();await p.waitForFunction(()=>!document.querySelector('#corte').disabled);await p.keyboard.press('Space');assert.match(await p.locator('#estado').innerText(),/cortada/);assert.deepEqual(errors,[]);
 console.log('2D inicial; maqueta 3D con WebGL2; toque para baliza; 2D→3D durante aviso; pérdida de contexto a mitad de convoy regresa a 2D sin recomprar. 12,55/12,55 s y 2 relés. Reiniciar y cortar con Espacio: OK; sin errores JS.');
}finally{await b.close();await srv.close()}
