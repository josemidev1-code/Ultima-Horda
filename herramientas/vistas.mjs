import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import {mkdir} from 'node:fs/promises';
const dir=process.argv[2]||'capturas';
await mkdir(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:43731,strictPort:true}});
await server.listen();
const browser=await chromium.launch({channel:'chrome', args:['--disable-backgrounding-occluded-windows','--disable-background-timer-throttling']});
try {
for (const id of ['emisora','gasolinera','muelle','hospital']){
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:'es-ES'});
 page.on('pageerror',e=>console.error(e));page.on('console',e=>{if(e.type()==='error')console.error(e.text())});
 await page.goto('http://127.0.0.1:43731',{waitUntil:'networkidle'});
 if(id==='emisora')await page.screenshot({path:dir+'/menu.png'});
 await page.locator('[data-map="'+id+'"]').click();await page.click('#local');
 await page.waitForFunction(()=>window.__us?.session?.game.state.time>2.65);
 await page.screenshot({path:dir+'/'+id+'.png'});
 console.log(id,await page.evaluate(()=>{let r=window.__us.renderer;return [r.camera.position.toArray(),r.fp.yaw,r.renderer.info.render]}));
 await page.keyboard.press('c');await page.waitForFunction(()=>window.__us.renderer.viewMode==='top');await page.waitForTimeout(300);
 await page.screenshot({path:dir+'/'+id+'-plano.png'});
 await page.close();
}
}finally{await browser.close();await server.close()}