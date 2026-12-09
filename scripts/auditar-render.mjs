// Auditoría WebGL local reproducible. No usa cuentas, Supabase ni servicios externos.
// Desde la raíz: CHROME_BIN=/ruta/a/chromium node scripts/auditar-render.mjs [URL-de-Vite-local]
import { spawn } from 'node:child_process';
import { mkdtemp, rm, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const server=process.argv[2]?null:await (await import('vite')).createServer({root:process.cwd(),server:{host:'127.0.0.1',port:0,open:false},logLevel:'error'});
if(server)await server.listen();
const url=new URL(process.argv[2]||('http://127.0.0.1:'+server.httpServer.address().port));
if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname)) throw Error('Usa un servidor Vite local.');
const profile=await mkdtemp(join(tmpdir(),'ultima-render-'));
const chrome=spawn(process.env.CHROME_BIN||'chromium',[
  '--headless','--remote-debugging-pipe','--disable-sync','--disable-background-networking',
  '--disable-dev-shm-usage','--window-size=1280,800','--force-device-scale-factor=1',
  ...(process.env.SOFTWARE_WEBGL==='1'?['--no-sandbox','--disable-setuid-sandbox','--no-zygote','--in-process-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]),
  '--user-data-dir='+profile,'about:blank'
],{stdio:['ignore','ignore','pipe','pipe','pipe']});
let id=0, buf='', stderr='';const awaiting=new Map(), errors=[], sleep=ms=>new Promise(r=>setTimeout(r,ms));
chrome.stderr.on('data',d=>{stderr=(stderr+d).slice(-1800)});
chrome.on('error',e=>{for(const r of awaiting.values())r.reject(e);awaiting.clear()});
chrome.on('exit',()=>{for(const r of awaiting.values())r.reject(Error('Chrome cerrado: '+stderr));awaiting.clear()});
chrome.stdio[4].on('data',d=>{
  buf+=d;let i;
  while((i=buf.indexOf('\0'))>=0){
    const v=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);
    if(v.id){const p=awaiting.get(v.id);awaiting.delete(v.id);if(p)v.error?p.reject(Error(v.error.message)):p.resolve(v.result)}
    else if(v.method==='Runtime.exceptionThrown'||(v.method==='Runtime.consoleAPICalled'&&v.params.type==='error'))errors.push(v.params);
  }
});
function send(method,params={},sessionId){
  const n=++id;const p=new Promise((resolve,reject)=>awaiting.set(n,{resolve,reject}));
  chrome.stdio[3].write(JSON.stringify({id:n,method,params,sessionId})+'\0');return p;
}
// Esta función se ejecuta en una pestaña efímera. Se usa el constructor y render reales del juego.
async function escenario(id,cap,exigeGLB,probarRafaga){
  const f=()=>new Promise(r=>requestAnimationFrame(r));
  const us=window.__us, anterior=us.session;
  us.showMenu();document.querySelector('[data-map="'+id+'"]').click();document.querySelector('#local').click();
  // El clic carga Rapier de forma asíncrona; dos frames no garantizan la sesión.
  const nueva=()=>us.session!==anterior && us.session?.game?.cfg?.mapa?.id===id;
  const limite=performance.now()+20000;
  while(!nueva() && performance.now()<limite)await f();
  if(!nueva())throw Error('No arrancó una partida nueva en '+id+' (mapa observado: '+(us.session?.game?.cfg?.mapa?.id??'sin sesión')+').');
  const g=us.session.game, s=g.state, r=us.renderer;
  g.addPlayer('auditor-invitado',1); const kinds=['comun','corredor','bruto','hinchado'];
  const slots=['barricada','pinchos','ralentizador','torreta'];
  const stable=[];
  for(let y=2;y<g.map.h-2;y++)for(let x=2;x<g.map.w-2;x++){
    const cell=g.map.idx(x,y);
    if(g.map.buildable[cell] && !g.map.staticBlocked(x,y))stable.push(cell);
  }
  for(let i=0;i<32;i++){
    const cell=stable[Math.floor((i+.5)*stable.length/32)];
    const z=g.spawnZombie(kinds[i%4],cell%g.map.w+.5,Math.floor(cell/g.map.w)+.5);
    z.heading=(i%8)*Math.PI/4;if(i%4===0)z.hp*=.75;if(i%7===0)z.slowed=true;
  }
  for(let i=0;i<16;i++){
    const cell=stable[Math.floor((i+.25)*stable.length/16)],kind=slots[i%4];
    s.pieces[cell]={kind,hp:g.cfg.piezas[kind].vida,owner:i%2,cd:.5,aim:i*.2};
  }
  s.gridVersion++;
  // Rutas activadas en ambas perspectivas. Despega el personaje y los modelos del suelo.
  r.updateRoutes(g.map.gates.map(e=>g.predictRoute('comun',e.x,e.y)),true,'auditar:'+id);
  for(let i=0;i<70;i++)r.sync(s,1/60,1);
  const actores=()=>[...Array.from(r.zombies.values(),e=>e.rig),...r.players.values()];
  if(exigeGLB) {
    const limite=performance.now()+15000;
    while(actores().some(e=>!e.skin?.ready)&&performance.now()<limite)await f();
    const list=actores();if(list.length!==34||!list.every(e=>e.skin?.ready))
      throw Error('Carga GLB incompleta: '+list.filter(e=>e.skin?.ready).length+'/34');
  }
  const rows=[];
  for(const momento of (probarRafaga?['estable','ráfaga']:['estable'])){
    if(momento==='ráfaga'){
      const x=g.map.w*.47,y=g.map.h*.52;
      r.handleEvents([{t:'explosion',x,y,r:2.5},...Array.from({length:8},(_,i)=>({
        t:i%2?'disparo':'torreta',slot:i%2,weapon:'pistola',hit:true,x1:x-2,y1:y-1,x2:x+i*.11,y2:y
      }))]);
    }
    for(const view of ['fps','top']){
      r.viewMode=view;
      if(view==='fps')r.setFirstPerson(1.7,g.map.h*.5,0,0,false,true);
      r.sync(s,1/60,1);r.render();
      const gl=r.renderer.getContext(),stats=r.renderer.info.render;
      rows.push({map:id,view,momento,players:s.players.length,zombies:s.zombies.length,pieces:Object.keys(s.pieces).length,
        glb:actores().filter(e=>e.skin?.ready).length,calls:stats.calls,triangles:stats.triangles,errorGL:gl.getError(),
        ...(cap?{image:r.renderer.domElement.toDataURL('image/png')}:{} )});
    }
  }
  return rows;
}
// Se ejecuta dentro de la pestaña. A diferencia del perfil sintético no crea piezas,
// no inventa eventos ni vuelve a generar la oleada a partir de su semilla.
async function reproducirFoto({metrics,state},capturar,exigirLOD){
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve)),us=window.__us;
  us.showMenu();document.querySelector('[data-map="'+metrics.map+'"]').click();document.querySelector('#local').click();
  const limite=performance.now()+20000;
  while(!us.session?.game&&performance.now()<limite)await next();
  if(!us.session?.game)throw Error('La partida local no terminó de cargar.');
  const {buildConfig}=await import('/src/maps.ts');
  const g=us.session.game,r=us.renderer,local=state.players.find(p=>p.slot===0);
  r.setMap(buildConfig(metrics.map,metrics.nivel));
  local.id=us.session.myId;r.localId=local.id;
  g.state=state;g.step=()=>{}; // Congelar sólo esta pestaña de auditoría.
  for(let i=0;i<70;i++)r.sync(state,1/60,1);
  const actores=()=>[...Array.from(r.zombies.values(),e=>e.rig),...r.players.values()];
  const necesarios=state.zombies.length+state.players.length;
  const listos=()=>{const a=actores();return a.length===necesarios&&a.every(e=>e.skin?.ready);};
  const fin=performance.now()+20000;
  while(!listos()&&performance.now()<fin)await next();
  if(!listos())throw Error('No se cargaron todos los modelos GLB de la foto.');
  const pieles=Array.from(r.zombies.values(),e=>e.rig.skin);
  const cargados=await Promise.all(pieles.map(p=>p.prepararLejana()));
  if(exigirLOD&&cargados.some(v=>!v))throw Error('REQUIRE_LOD: faltan geometrías ligeras; no se certifica el pico con respaldo.');
  const rows=[];
  for(const view of ['fps','top']){
    r.setFirstPerson(local.x,local.y,local.aim,0,false,true);r.prepareView(view);
    r.sync(state,1/60,1);r.prepareView(view);r.render();
    const {calls,triangles}=r.renderer.info.render;
    rows.push({map:metrics.map,view,momento:'pico',players:state.players.length,zombies:state.zombies.length,
      pieces:Object.keys(state.pieces).length,glb:necesarios,lodLejos:pieles.filter(p=>p.detalleActivo==='lejos').length,
      lodRespaldo:pieles.filter(p=>p.detalleActivo==='respaldo').length,calls,triangles,errorGL:r.renderer.getContext().getError(),
      ...(capturar?{image:r.renderer.domElement.toDataURL('image/png')}:{} )});
  }
  return rows;
}
const timeout=setTimeout(()=>chrome.kill(),120000);
try{
  const {targetInfos}=await send('Target.getTargets');
  const t=targetInfos.find(t=>t.type==='page')||await send('Target.createTarget',{url:'about:blank'});
  const {sessionId:s}=await send('Target.attachToTarget',{targetId:t.targetId,flatten:true});
  await send('Runtime.enable',{},s);await send('Page.enable',{},s);
  await send('Page.navigate',{url:url.href},s);
  const ev=async expression=>{const a=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},s);if(a.exceptionDetails)throw Error(a.exceptionDetails.exception?.description??a.exceptionDetails.text);return a.result.value};
  for(let i=0;i<120&&!await ev('!!window.__us');i++)await sleep(250);
  if(!await ev('!!window.__us')) throw Error('No arrancó el juego: '+JSON.stringify(errors).slice(0,2000)+' '+await ev('document.location.href+": "+document.body.innerText.slice(0,300)'));
  const rows=[];const cap=process.env.CAPTURE_DIR;
  if(cap)await mkdir(cap,{recursive:true});
  if(process.env.RENDER_SNAPSHOT){
    const snapshot=JSON.parse(await readFile(process.env.RENDER_SNAPSHOT,'utf8'));
    if(!['emisora','gasolinera','muelle','hospital'].includes(snapshot.metrics?.map)||
      ![1,2,3].includes(snapshot.metrics?.nivel)||!Array.isArray(snapshot.state?.zombies)||
      !snapshot.state?.players?.some(p=>p.slot===0))throw Error('Se esperaba una foto {metrics,state} del simulador.');
    const result=await ev('('+reproducirFoto.toString()+')('+JSON.stringify(snapshot)+','+!!cap+','+(process.env.REQUIRE_LOD==='1')+')');
    for(const row of result){if(row.image){await writeFile(join(cap,'pico-'+row.view+'.png'),Buffer.from(row.image.split(',')[1],'base64'));delete row.image}rows.push(row);}
  }else for(const id of ['emisora','gasolinera','muelle','hospital']){
    const result=await ev('('+escenario.toString()+')('+JSON.stringify(id)+','+!!cap+','+(process.env.REQUIRE_GLBS==='1')+','+(process.env.CHECK_BURST==='1')+')');
    for(const row of result){if(row.image){await writeFile(join(cap,row.map+'-'+row.view+'-'+row.momento+'.png'),Buffer.from(row.image.split(',')[1],'base64'));delete row.image}rows.push(row);}
  }
  console.table(rows);
  if(process.env.CHECK_F3==='1'){
    const key={code:'F3',key:'F3',windowsVirtualKeyCode:114,nativeVirtualKeyCode:114};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...key},s);await send('Input.dispatchKeyEvent',{type:'keyUp',...key},s);
    const panel=await ev(`(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const p=document.querySelector('#rendimiento-f3');return p&&!p.hidden?p.textContent:''})()`);
    if(!panel?.includes('llamadas')||!panel.includes('triángulos')||!panel.includes('FPS'))throw Error('F3 no mostró las métricas');
    console.log(panel);
    if(cap){const img=await send('Page.captureScreenshot',{format:'png'},s);await writeFile(join(cap,'panel-f3.png'),Buffer.from(img.data,'base64'));}
    await send('Input.dispatchKeyEvent',{type:'keyDown',...key},s);await send('Input.dispatchKeyEvent',{type:'keyUp',...key},s);
    if(!await ev("document.querySelector('#rendimiento-f3').hidden"))throw Error('F3 no cerró el panel');
  }
  if(errors.length){console.error(errors);process.exitCode=1}
  if(rows.some(r=>r.errorGL||r.calls>200||r.triangles>300000))process.exitCode=1;
}finally{clearTimeout(timeout);chrome.kill();await server?.close();await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}
