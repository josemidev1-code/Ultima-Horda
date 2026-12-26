import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
const dir=process.argv[2]??'capturas';
await mkdir(dir,{recursive:true});await mkdir('public/equipo',{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:43731,strictPort:true}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1190,height:840}});
 page.on('pageerror',console.error);
 await page.goto('http://127.0.0.1:43731/herramientas/armas.html',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>window.icons!==undefined);
 const result=await page.evaluate(()=>window.icons);
 for(const [name,b64] of Object.entries(result)){
   const buffer=Buffer.from(b64,'base64');
   console.log(name,buffer.length);
   await writeFile('public/equipo/'+name+'.png',buffer);
 }
 await page.screenshot({path:dir+'/arsenal.png', fullPage:true});
}finally{await browser.close();await server.close()}
