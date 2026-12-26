// Camino de Brava con teclado o con teclado y ratón (--raton). Tiempo real,
// un único perfil nuevo. No se toca el reloj ni se modifica el estado del juego.
// --software-lento prueba el perfil automático con SwiftShader y CPU de pestaña
// ralentizada en Chrome. Es una comparación controlada, no una réplica del aula.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { abrirAula } from './aula.mjs';

assert(process.argv[2], 'Indica un directorio para el informe y las capturas.');
const root=resolve(process.argv[2]);
const mouse=process.argv.includes('--raton');
const software=process.argv.includes('--software-lento');
const rel=relative(fileURLToPath(new URL('../',import.meta.url)),root);
assert(isAbsolute(rel)||rel.startsWith('..'+sep)||rel==='..','Usa una carpeta fuera del proyecto.');
await mkdir(root,{recursive:true});
const items=[],errors=[],report={ok:false,items,errors,mouse};
const aula=await abrirAula({port:0});
let browser,page;
try{
  const args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'];
  if(software)args.push('--use-angle=swiftshader','--enable-unsafe-swiftshader');
  browser=await chromium.launch({channel:'chrome',headless:true,args});
  report.chrome=browser.version();
  const ctx=await browser.newContext({viewport:{width:1280,height:720},locale:'es-ES'});
  page=await ctx.newPage();
  if(software){
    report.cpuRate=2.5;
    report.software=true;
    report.mode='Automático por defecto';
    const cdp=await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:report.cpuRate});
  }
  const photo=name=>page.screenshot({path:join(root,name+'.png'),timeout:10000});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.setDefaultTimeout(15000);
  const begin=Date.now();
  await page.goto(aula.url);
  await page.waitForSelector('[data-do="solo"]');
  await page.waitForTimeout(510);
  await photo('portada');
  if(software){
    report.gpu=await page.evaluate(()=>{
      const gl=document.querySelector('#scene').getContext('webgl2');
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Sin información del renderizador';
    });
    console.log('Renderizado',report.gpu);
  }
  const first=await page.locator('[data-do="solo"]').boundingBox();
  let pointerX=Math.trunc(first.x+first.width*.5), pointerY=Math.trunc(first.y+first.height*.5);
  await page.click('[data-do="solo"]');
  await page.waitForFunction(()=>window.ondaBrava?.leer().screen==='juego');
  await page.waitForTimeout(450);

  const sleep=delay=>page.waitForTimeout(delay);
  const status=()=>page.evaluate(()=>window.ondaBrava.leer());
  const grab=async()=>{
    if(!mouse||await page.evaluate(()=>!!document.pointerLockElement))return;
    pointerX=640;pointerY=360;
    await page.mouse.click(pointerX,pointerY);
    await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:3500});
  };
  const turn=async a=>{
    const dx=Math.round(Math.max(-.31,Math.min(.31,a))/.00286);
    if(dx){pointerX+=dx;await page.mouse.move(pointerX,pointerY,{steps:2})}
  };
  const send=async(k,pressed)=>{
    if(mouse&&(k==='f'||k==='g')){
      const button=k==='f'?'left':'right';
      if(pressed)await page.mouse.down({button});else await page.mouse.up({button});
    }else if(pressed)await page.keyboard.down(k);else await page.keyboard.up(k);
  };
  const down=new Set();
  const control=async(keys=[])=>{
   for(let k of [...down])if(!keys.includes(k)){await send(k,false);down.delete(k)}
   for(let k of keys)if(!down.has(k)){await send(k,true);down.add(k)}
  }
  const press=async v=>{await page.keyboard.press(v); await sleep(51)};
  const dir=(x,z,yaw=0)=>Math.atan2(Math.sin(Math.atan2(x,-z)-yaw),Math.cos(Math.atan2(x,-z)-yaw));
  const walk=(p,x,z)=>{
   const a=dir(x-p.x,z-p.z,p.yaw);
   const keys=[];
   if(Math.cos(a)>.42)keys.push('w');if(Math.cos(a)<-.42)keys.push('s');
   if(Math.sin(a)>.42)keys.push('d');if(Math.sin(a)<-.42)keys.push('a');
   return keys;
  };
  const path=async(x,z,epsilon=.27)=>{
   let last;
   for(let i=0;i<165;i++){
     const snap=await status(),p=snap.state.crew[0];last=p;
     if(Math.hypot(x-p.x,z-p.z)<epsilon){await control();return}
     await control(walk(p,x,z));await sleep(36);
   }
   await control();await photo('ruta-fallo');throw new Error(JSON.stringify(['no avanza',last.x,last.z,last.yaw,x,z]));
  }
  const orientation=async(yaw)=>{
   for(let i=0;i<80;i++){
    const p=(await status()).state.crew[0],diff=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw));
    if(Math.abs(diff)<.052)break;
    if(mouse)await turn(diff);
    else await control([diff>0?'ArrowRight':'ArrowLeft']);
    await sleep(23)
   }
   await control();
  };
  const log=async(name,pic=false)=>{
   const snap=await status(),s=snap.state,p=s.crew[0]; console.log(name,[snap.screen,s.phase,s.round,s.hp,s.spare,s.track,s.kills,s.score,s.breaks,s.mobs.length,p.kit,p.weapon,p.x.toFixed(1),p.z.toFixed(1),snap.fps,snap.triangles,snap.calls,Math.round(s.time)].join(' '));
   items.push({name,clock:Date.now()-begin,screen:snap.screen,round:s.round,seconds:s.time,hp:s.hp,score:s.score,track:s.track,kills:s.kills,weapon:p.weapon,breaks:s.breaks,w:snap.w,h:snap.h,fps:snap.fps,triangles:snap.triangles,calls:snap.calls});
   if(pic)await photo(name);
  };
  const use=async()=>{await press('e');await sleep(141)};
  const tune=async k=>{for(let i=0;i<3;i++){if((await status()).state.crew[0].kit===k)return;await press('t')}};
  const prep=async r=>{
   await sleep(300);
   const s=(await status()).state,p=s.crew[0];
   await grab();
   await log('dia'+r,true);
   await orientation(0);
   if(p.z>-3.8){
     if(Math.abs(p.x)<3.15)await path(p.x>=0?3.68:-3.68,p.z);
     await path((await status()).state.crew[0].x,-5.15);
   }
   if(Math.abs(p.z+5.15)>.4&&p.z<-3.8)await path(p.x,-5.15);
   // Apartarse de las farolas antes de cruzar, también con un fotograma
   // lento o un margen de giro en la cámara de ratón.
   if(r===0){await path(-4.42,-4.44);await path(-10.2,-4.44);await path(-10.2,-15.61)}
   else if(r===1){await path(4.44,-4.44);await path(10.2,-4.44);await path(10.2,-16.77)}
   else{await path(-3.43,-5.15);await path(-3.43,-25.1);await path(-10.7,-25.1);await path(-10.7,-32.19)}
   await log('caja'+r,true);await use();await log('botin'+r,true);assert.equal((await status()).state.opened,r+1,'No se ha abierto la caja prevista');
   await press('r'); await sleep(400);
   await log('regreso'+r,true);
   const state=(await status()).state;
   if(state.track===-1)throw Error('Falta el vinilo');
   const k=r===0?0:2;
   if(r===0){
     await path(-.25,-6.96);await tune(k);await use();
     if(mouse)await page.mouse.wheel(0,100);else await press('2');
     await sleep(500);assert.equal((await status()).state.crew[0].weapon,1);
     await photo('bajo');await press('1');
   }else{
     const first=r===1?(s.lanes.includes(1)?1:-1):1;
     await path(6.75*first,-5.15);await path(6.94*first,-.32);await tune(2);await use();
     if(r===2){await path(5,5.01);await path(0,7);await use();await path(4.1,4.2);await path(4.15,-3.96)}
   }
   await orientation(0);
   await log("prepara"+r,true);await press('Enter');
  }
  const playNight=async r=>{
   let counter=0,prevBoss=0,prevKills=-1,empty=0,enemyId=-1;
   const pics=new Set();
   const visible=(p,m)=>{
     const dx=(m.x-p.x)/24,dz=(m.z-p.z)/24;
     for(let j=1;j<=24;j++)if(Math.abs(p.x+dx*j)<2.285&&Math.abs(p.z+dz*j)<2.285)return false;
     return true;
   };
   while(++counter<2600){
     const {screen,state:s}=await status();if(screen!=='juego'||s.phase!=='noche')break;
     const p=s.crew[0],aim=m=>dir(m.x-p.x,m.z-p.z,p.yaw),dist=m=>Math.hypot(p.x-m.x,p.z-m.z),dst=m=>Math.hypot(m.x,m.z);
     if(r===0&&s.starPad>=4&&!pics.has('estrella')){
       pics.add('estrella');
       const [x,z]=[[-.5,-15.1],[15.1,-.5],[.5,15.1],[-15.1,.5]][s.starPad-4];
       await control();
       // En la primera noche el objetivo puede aparecer en el norte o en un lateral.
       if(x>9||x< -9)await path(Math.sign(x)*5.35,-4.75,.48);
       const now=(await status()).state.crew[0];
       await orientation(Math.atan2(x-now.x,now.z-z));
       await log('estrella',true);
       await path(x,z,1.77);
       await sleep(107);
       await log('bis',true);
       assert.equal((await status()).state.stars,1);
       await press('r');await sleep(125);
       continue;
     }
     const usable=s.mobs.filter(m=>visible(p,m));
     const score=m=>dst(m)+.841*Math.abs(aim(m))-.61*(m.id===enemyId)-(m.type===3&&s.noise>0?41:0);
     usable.sort((a,b)=>score(a)-score(b));const m=usable[0];
     let keys=[];
     if(m){
       empty=0;enemyId=m.id;
       const a=aim(m);
       if(mouse&&Math.abs(a)>.021)await turn(a);
       if(!mouse&&Math.abs(a)>.095)keys.push(a>0?'ArrowRight':'ArrowLeft');
       if(Math.abs(a)<.43)keys.push('f');
       const preferred=r===2&&dist(m)<17.65?2:dist(m)<5.4&&usable.length>=2?1:0;
       if(p.weapon!==preferred)keys.push(String(preferred+1));
       if(p.power>=100&&(s.mobs.length>=4||s.noise>0||s.pending===0))keys.push('q');
       if(p.horn<=0&&dist(m)<14&&Math.abs(a)<.239)keys.push('g');
       if(dst(p)>5.49)keys.push(...walk(p,0,0));
     }else if(s.mobs.length){
       empty++;
       const theta=dir(p.x,p.z)+.68;
       keys.push(...walk(p,Math.sin(theta)*5.12,-Math.cos(theta)*5.12));
       if(p.power>=100&&empty>5)keys.push('q');
     }
     await control(keys);
     const once=async(name)=>{if(!pics.has(name)){pics.add(name);await log(name+r,true)}};
     if(s.noise>0&&s.noise<3.31)await once("rey");
     if(s.breaks>prevBoss){prevBoss=s.breaks;await once('corte')}
     if(s.kills!==prevKills&&s.kills>0&&s.kills%12===0)await log('parcial'+s.kills);
     if(p.weapon===2&&p.gun>.18&&usable.length>1)await once('rayo');
     if(s.playing>0&&s.mobs.length>1)await once('poder');
     if(s.era>8&&s.era<10)await once('calle');
     prevKills=s.kills;await sleep(45);
   }
   await control();await sleep(400);await log("resultado"+r,true);
  }
  for(let r=0;r<3;r++){
   await prep(r);await playNight(r);
   const snap=await status();if(snap.screen==='end')break;
   if(snap.screen!=='perk')throw Error('Pantalla inesperada: '+snap.screen);
   await press(r===0?'2':'1');
  }
  await sleep(785);await log('fin',true);
  const {state:result}=await status();
  assert.equal(result.phase,'victoria');
  assert.equal(result.waves,3);
  assert.equal(result.mode,1);
  assert.equal(new Set(result.playedHomes).size,3);
  assert.equal(new Set(result.playlist).size,3);
  assert(result.hp>0);assert(result.stars>=1);
  assert(result.score>0);
  assert(result.crew[0].upgrades.reduce((sum,n)=>sum+n,0)===2);
  report.result={score:result.score,hp:result.hp,houses:result.playedHomes,tracks:result.playlist,
    kills:result.kills,stars:result.stars,breaks:result.breaks,upgrades:result.crew[0].upgrades};
  await page.click('[data-do="quit"]');
  await page.click('[data-do="studio"]');
  await page.click('[data-do="look1"]');
  await page.click('[data-do="equip"]');
  await sleep(600);await photo('aspecto');
  await page.reload();await page.waitForSelector('[data-do="solo"]');await sleep(500);
  await photo('vestuario-guardado');
  const profile=await page.evaluate(()=>({
    scores:JSON.parse(localStorage.getItem('ob.marcas.1')),
    studio:JSON.parse(localStorage.getItem('ob.estudio.1')),
    gl:document.querySelector('#scene').getContext('webgl2').getError()
  }));
  assert.equal(profile.scores.length,1);
  assert.equal(profile.scores[0].score,result.score);
  assert.equal(profile.studio.skin,1);
  assert(profile.studio.xp>=30);
  assert.equal(profile.gl,0);
  report.profile=profile;
  report.ok=true;
}catch(e){
  errors.push(e.stack??e.message);
  await page?.screenshot({path:join(root,'error.png')}).catch(()=>{});
}finally{
  await browser?.close();
  await aula.cerrar();
  report.ok=report.ok&&errors.length===0;
  await writeFile(join(root,'informe.json'),JSON.stringify(report,null,2));
}
assert.deepEqual(errors,[]);
assert(report.ok);
console.log('Victoria, discos, mejoras, perfil y récord verificados.', report.result);
