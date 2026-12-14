import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const viewport = { width:1280, height:800 };
const port = Number(process.env.CAPTURA_PORT ?? 4174);
const dir = resolve('capturas');
const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
const args = ['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const server = await createServer({ server:{ host:'127.0.0.1', port, strictPort:true, open:false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({headless:true,executablePath:exe,args});
  const page = await browser.newPage({ viewport, locale:'es-ES', reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type()==='error') errors.push(e.text()); });
  await page.goto(`http://127.0.0.1:${port}/`,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Jugar en local'}).click();
  await page.locator('#viewSwitch').waitFor();
  await page.waitForFunction(() => window.__us?.session?.game.state.time > .12);
  const glError=await page.evaluate(() => window.__us.renderer.renderer.getContext().getError());
  if (glError || errors.length) throw Error(`WebGL: ${glError}; consola: ${errors.join('; ')}`);
  await mkdir(dir,{recursive:true});
  await page.screenshot({path:resolve(dir,'captura.png')});
  console.log('Captura guardada en capturas/captura.png');
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
