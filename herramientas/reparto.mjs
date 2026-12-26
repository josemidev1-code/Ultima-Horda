import {chromium} from '@playwright/test';
import {createServer} from 'vite';
const server=await createServer({server:{host:'127.0.0.1',port:43733,strictPort:true}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1600,height:690}});
 page.on('pageerror',console.error);
 for(const [name,yaw] of [['frente',-1.32],['lado',-.54],['espalda',1.8]]){
 await page.goto('http://127.0.0.1:43733/herramientas/reparto.html?clip=Idle&giro='+yaw);
 await page.waitForSelector('html[data-loaded="5"]',{timeout:14000});
 await page.addStyleTag({content:'main{max-width:none;width:100%;padding:0} header,p{display:none} #view{margin:0}.labels{padding:10px 24px}'});
 await page.locator('main').screenshot({path:process.argv[2]+'/zombis-'+name+'.png'});
 }
}finally{await browser.close();await server.close()}