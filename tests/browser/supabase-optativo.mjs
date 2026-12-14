// Fuera de Vitest y Playwright testMatch. Sin trazas, reporteros, screenshots ni archivos de sesión.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

let stage='autorización', server, browser, cache;
const check=(v)=>{if(!v) throw Error();};
try {
  const mode=process.argv[2];check(process.argv.length===3 && ['realtime','auth-ranking'].includes(mode));
  check(process.env.UH_ENSAYO_AUTORIZADO===mode && !process.env.DEBUG && !process.env.PWDEBUG && !process.env.NODE_DEBUG);
  stage='configuración pública';
  const endpoint=new URL(process.env.UH_PROYECTO_URL);
  // Solo proyectos hospedados, HTTPS y sin rutas/credenciales: no se aceptan endpoints arbitrarios.
  check(endpoint.protocol==='https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(endpoint.hostname) &&
    endpoint.href===endpoint.origin+'/' && endpoint.port==='' && !endpoint.username && !endpoint.password);
  const key=process.env.UH_CLAVE_PUBLICA??'';
  const jwt=key.split('.');
  const anon=()=>{try{return jwt.length===3 && JSON.parse(Buffer.from(jwt[1],'base64url')).role==='anon';}catch{return false;}};
  check(/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)||anon());
  stage='arranque local';
  const {createServer}=await import('vite'),{chromium}=await import('playwright');
  cache=await mkdtemp(join(tmpdir(),'uh-ensayo-'));
  server=await createServer({root:fileURLToPath(new URL('../..',import.meta.url)),configFile:false,envDir:false,
    envPrefix:'UH_NO_EXPONER_',cacheDir:cache,logLevel:'silent',clearScreen:false,
    define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(endpoint.origin),'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify(key)},
    server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false}});
  await server.listen();
  const base='http://127.0.0.1:'+server.httpServer.address().port;
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  const pages=[];
  let errors=0;
  for(let i=0;i<2;i++){
    const ctx=await browser.newContext({viewport:{width:720,height:540},serviceWorkers:'block'});
    await ctx.route('**/*',r=>{
      const u=new URL(r.request().url());
      return [base,endpoint.origin].includes(u.origin)||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();
    });
    const page=await ctx.newPage();page.on('pageerror',()=>errors++);await page.goto(base);pages.push(page);
  }
  if(mode==='realtime'){
    const [host,guest]=pages;
    stage='Realtime: crear sala';await host.locator('#host').click();
    await host.locator('[data-room]').waitFor();const code=(await host.locator('[data-room]').textContent()).trim();
    check(/^[A-Z2-9]{5}$/.test(code));
    stage='Realtime: unirse desde otro perfil';await guest.locator('#code').fill(code);await guest.locator('#join').click();
    await guest.locator('#lobbyReady').waitFor();
    for(const p of pages) await p.locator('#lobbyReady').click();
    for(const p of pages) await p.waitForFunction(()=>window.__us?.session?.lobby===null && window.__us.session.game.state.players.length===2);
    stage='Realtime: oleada compartida';
    for(const p of pages) await p.keyboard.press('Enter');
    for(const p of pages) await p.waitForFunction(()=>window.__us?.session?.game.state.phase==='oleada');
    const capture=p=>p.evaluate(()=>{const s=window.__us.session;return {slot:s.mySlot,wave:s.game.state.wave,ids:s.game.state.players.map(p=>p.id).sort()};});
    const a=await capture(host),b=await capture(guest);
    check(a.slot===0 && b.slot===1 && a.wave===b.wave && new Set(a.ids).size===2 && JSON.stringify(a.ids)===JSON.stringify(b.ids));
  } else {
    for(const p of pages){
      stage='Auth: perfil anónimo';
      const response=(path)=>p.waitForResponse(r=>{const u=new URL(r.url());return u.origin===endpoint.origin && u.pathname===path && r.request().method()==='POST';},{timeout:25000});
      // Se registran ambas esperas antes del clic; ninguna cabecera, URL ni cuerpo se imprime.
      const reading=response('/rest/v1/rpc/ultima_ranking').then(r=>r.ok(),()=>false);
      const auth=response('/auth/v1/signup').then(r=>r.ok(),()=>false);
      await p.locator('#rankingLoad').click();check(await auth);
      stage='Ranking: lectura RPC y presentación';check(await reading);
      await p.locator('.ranking-panel[data-ranking-state="lista"],.ranking-panel[data-ranking-state="vacio"]').waitFor();
    }
  }
  check(errors===0);console.log('PASS '+mode+' (dos contextos independientes)');
} catch {console.error('NO VERIFICADO: '+stage+'. No se muestran detalles de red ni configuración.');process.exitCode=1;}
finally{await browser?.close();await server?.close();if(cache) await rm(cache,{recursive:true,force:true});}
