// Tras compilar, ejecutar: node herramientas/probar-ocho.mjs <directorio-de-evidencias>
// Google Chrome instalado. Los perfiles son efímeros y el servidor solo escucha en loopback.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as pausa } from 'node:timers/promises';
import { chromium } from 'playwright';
import { abrirAula } from './aula.mjs';

assert(process.argv[2], 'Indica dónde guardar las capturas y el informe, fuera del juego.');
const destino = resolve(process.argv[2]);
const rel = relative(fileURLToPath(new URL('../',import.meta.url)), destino);
assert(isAbsolute(rel) || rel.startsWith('..'+sep) || rel==='..', 'Usa una carpeta fuera del proyecto.');
await mkdir(destino,{recursive:true});

const inicio = Date.now();
const informe = { correcto:false, inicio:new Date().toISOString(), pasos:[], errores:[], avisos:[] };
const aula = await abrirAula({port:0});
const paginas = [];
let chrome;
const foto = (p,nombre)=>p.screenshot({path:join(destino,nombre+'.png'),timeout:15000});
const boton = (p,accion)=>p.locator('[data-do="'+accion+'"]').first().click();
const leer = p=>p.evaluate(()=>window.ondaBrava.leer());
const tecla = (grupo,key)=>Promise.all(grupo.map(p=>p.keyboard.press(key)));
function anotar(nombre,datos={}) {
  informe.pasos.push({nombre,segundos:(Date.now()-inicio)/1000,...datos});
  console.log('✓',nombre,JSON.stringify(datos));
}
async function esperar(nombre,observar,limite=15000,intervalo=60){
  const fin=Date.now()+limite;
  do {
    const valor=await observar();
    if(valor)return valor;
    await pausa(intervalo);
  } while(Date.now()<fin);
  throw Error('Tiempo agotado en '+nombre);
}
async function verificar(nombre,grupo,prueba,limite,intervalo) {
  return esperar(nombre,async ()=>{
    const vistas=await Promise.all(grupo.map(leer));
    return vistas.every(d=>d.state && prueba(d.state,d)) && vistas;
  },limite,intervalo);
}
const puestos = n=>Array.from({length:n},(_,i)=>i);
const conectados = s=>s.crew.filter(p=>p.online).map(p=>p.id);
function comprobarEquipo(vistas,ids,host,semilla){
  assert.deepEqual(vistas.map(v=>v.slot).sort(),ids);
  assert.deepEqual(vistas.filter(v=>v.host).map(v=>v.slot),[host]);
  assert.equal(new Set(vistas.map(v=>v.code)).size,1);
  assert.equal(aula.salas(),1);
  assert.equal(aula.conexiones(),ids.length);
  for(const v of vistas){
    assert.deepEqual(conectados(v.state),ids);
    assert.equal(v.state.seed,semilla);
  }
}
async function preparar(i) {
  const contexto=await chrome.newContext({viewport:{width:960,height:540},locale:'es-ES',serviceWorkers:'block'});
  const p=await contexto.newPage();
  paginas[i]=p;
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>informe.errores.push([i,'JS',e.message]));
  p.on('crash',()=>informe.errores.push([i,'Chrome','página bloqueada']));
  p.on('console',m=>{
    if(m.type()==='error') informe.errores.push([i,'consola',m.text().slice(0,320)]);
    if(m.type()==='warning' && informe.avisos.length<40) informe.avisos.push([i,m.text().slice(0,320)]);
  });
  p.on('response',r=>{if(r.status()>=400)informe.errores.push([i,'HTTP',r.status(),new URL(r.url()).pathname])});
  p.on('websocket',ws=>{
    if(new URL(ws.url()).host!==new URL(aula.url).host)informe.errores.push([i,'WebSocket','conexión fuera del aula']);
    ws.on('socketerror',e=>informe.errores.push([i,'WebSocket',String(e)]));
  });
  await p.goto(aula.url);
  await boton(p,'audio');
  await boton(p,'settings');
  await p.locator('[data-config=quality]').selectOption('aula');
  assert.equal(await p.locator('[data-config=quality]').inputValue(),'aula');
  assert.equal(await p.locator('[data-config=sound]').isChecked(),false);
  await boton(p,'back');
  await boton(p,'rooms');
  assert.match(await p.locator('.intro').innerText(),/Red del aula/i);
  return p;
}
async function entrar(p,codigo){
  await p.locator('#roomCode').fill(codigo);
  await p.locator('#enterRoom button').click();
}
// Sólo el teclado mueve al locutor. Se suelta la tecla al alcanzar la coordenada.
async function andar(p,key,eje,meta){
  const {slot,state}=await leer(p);
  const sentido=Math.sign(meta-state.crew[slot][eje]);
  await p.keyboard.down(key);
  try{
    // El invitado predice su posición unos fotogramas antes del anfitrión.
    await paginas[0].waitForFunction(({slot,eje,meta,sentido})=>
      (window.ondaBrava.leer().state.crew[slot][eje]-meta)*sentido>=-.06,
      {slot,eje,meta,sentido},{timeout:8000});
  }finally{ await p.keyboard.up(key) }
}
async function jugar(){
  chrome=await chromium.launch({channel:'chrome',headless:true,args:[
    '--mute-audio','--enable-gpu','--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows',
  ]});
  // Escalonar la carga inicial de las escenas para no saturar el controlador gráfico.
  for(let i=0;i<8;i+=2)await Promise.all([preparar(i),preparar(i+1)]);
  const equipo=paginas.slice(), original=equipo[0];
  const version=await original.evaluate(()=>({
    js:performance.getEntriesByType('resource').map(e=>e.name.split('/').pop()).filter(n=>/^onda-.*\.js$/.test(n)),
    gpu:(()=>{const gl=document.querySelector('#scene').getContext('webgl2');
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)})(),
  }));
  anotar('Chrome en ocho contextos independientes',{chrome:chrome.version(),...version,resolucion:'960×540',graficos:'aula',sonido:false});
  await boton(original,'host');
  const codigo=(await original.locator('.code').innerText()).trim();
  assert.match(codigo,/^[A-Z2-9]{5}$/);
  await Promise.all(equipo.slice(1).map(p=>entrar(p,codigo)));
  const sala=await verificar('grupo completo',equipo,(s,v)=>v.screen==='lobby'&&conectados(s).length===8);
  const semilla=sala[0].state.seed;
  comprobarEquipo(sala,puestos(8),0,semilla);
  const porId=puestos(8).map(id=>equipo[sala.findIndex(v=>v.slot===id)]);
  anotar('Sala con ocho puestos y un anfitrión',{ids:sala.map(v=>v.slot),semilla});
  await foto(original,'01-sala');
  const noveno=await preparar(8);
  await entrar(noveno,codigo);
  const aviso=await noveno.locator('#issue').innerText();
  assert.match(aviso,/Sala completa/i);
  await foto(noveno,'02-noveno');
  await noveno.context().close();
  await esperar('cierre del noveno',()=>aula.conexiones()===8);
  anotar('Noveno rechazado sin expulsar a nadie',{aviso});

  await boton(original,'launch');
  const dia=await verificar('día',porId,(s,v)=>v.screen==='juego'&&s.phase==='dia'&&s.time>.7);
  comprobarEquipo(dia,puestos(8),0,semilla);
  assert.equal(dia[0].state.crew[0].yaw,0);
  await andar(original,'a','x',-10.2);
  await andar(original,'w','z',-15.3);
  await original.keyboard.press('e');
  const caja=await verificar('caja',porId,s=>s.opened===1&&s.boxes[0]===0&&s.spare===4&&s.crew[0].vinyl>=0);
  const cancion=caja[0].state.crew[0].vinyl;
  await foto(original,'03-vinilo');
  await original.keyboard.press('r');
  const pase=await verificar('pase',porId,s=>s.score===700&&s.track===cancion&&s.playlist.length===1&&s.playlist[0]===cancion&&
    s.duos===1&&s.crew[0].passes===1&&s.crew[1].passes===1&&s.crew.every(p=>p.vinyl===-1&&p.power===36));
  comprobarEquipo(pase,puestos(8),0,semilla);
  const titulos=await Promise.all(porId.map(p=>p.locator('#record span').textContent()));
  assert(titulos.every(t=>t===['Ritmo turbo','Bajo cero','Fiebre disco'][cancion]));
  await tecla(porId,'2');
  await verificar('Bajo Boom',porId,s=>s.crew.every(p=>p.weapon===1));
  anotar('Caja, pase de 0 a 1 y Bajo Boom en los ocho puestos',{titulos,puntos:700,pilas:4});
  await foto(porId[1],'04-pase');
  await tecla(porId,'1');
  // Otra caja desde un invitado para probar también la recogida remota.
  const eco=porId[1];
  await andar(eco,'d','x',10.2);
  await andar(eco,'w','z',-16.5);
  await eco.keyboard.press('e');
  await verificar('caja de Eco',porId,s=>s.boxes[1]===0&&s.crew[1].loot===1&&s.spare===6);
  await eco.keyboard.press('r');
  await verificar('regreso de Eco',porId,s=>s.crew[1].z>-6&&s.crew[1].returned>0);
  await andar(original,'w','z',-7.35);
  await original.keyboard.press('e');
  await verificar('muelle',porId,s=>s.fields[0].kind===0&&s.fields[0].level===1&&s.fields[0].owner===0&&s.spare===4);
  await foto(original,'05-muelle');
  anotar('Caja de Eco y muelle norte compartidos',{pilas:4});
  await tecla(porId.slice(0,7),'Enter');
  const listos=await verificar('siete listos',porId,s=>s.phase==='dia'&&s.crew.filter(p=>p.ready).length===7&&!s.crew[7].ready);
  assert(listos[0].state.left>5);
  await porId[7].keyboard.press('Enter');
  await verificar('noche',porId,s=>s.phase==='noche'&&s.mobs.length>0);
  await Promise.all(porId.map(p=>p.keyboard.down('f')));
  let carga;
  try{
    await tecla(porId,'F3');
    const noche=await verificar('disparos de los ocho',porId,(s,v)=>v.screen==='juego'&&s.crew.every(p=>p.shoots>=3)&&s.kills>0&&s.playing>0);
    comprobarEquipo(noche,puestos(8),0,semilla);
    const metricas=noche.map(({slot,fps,triangles,calls,w,h})=>({slot,fps,triangles,calls,w,h}));
    assert(metricas.every(m=>m.fps>0&&m.triangles>0&&m.calls>0&&m.w===960&&m.h===540));
    assert.equal(chrome.contexts().length,8);
    assert((await Promise.all(porId.map(p=>p.evaluate(()=>!document.hidden)))).every(Boolean));
    anotar('Intro de los ocho, noche, canción activa y disparos',{metricas});
    await Promise.all(porId.map((p,i)=>foto(p,'06-noche-'+i)));
    carga=await esperar('carga de onda',async()=>{
      const s=(await leer(original)).state;
      const actor=s.crew.find(p=>p.id>0&&p.power===100);
      return actor&&s.mobs.length&&actor.id;
    },33000);
  }finally{ await Promise.all(porId.map(p=>p.keyboard.up('f'))) }
  await verificar('onda cargada',porId,s=>s.crew[carga].power===100&&s.mobs.length>0);
  const antes=(await leer(original)).state;
  await porId[carga].keyboard.press('q');
  const pulso=await verificar('onda usada',porId,s=>s.crew[carga].power<65);
  anotar('Onda de un invitado replicada en toda la sala',{id:carga,antes:antes.crew[carga].power,despues:pulso[0].state.crew[carga].power});
  await foto(porId[carga],'07-onda');
  await tecla(porId,'F3');

  await original.keyboard.press('p');
  await boton(original,'confirm');
  const previo=(await leer(original)).state;
  await boton(original,'quit');
  const resto=porId.slice(1);
  const relevo=await verificar('relevo',resto,s=>conectados(s).length===7&&s.phase==='noche'&&s.time>previo.time&&s.score>=previo.score&&s.track===cancion&&s.fields[0].level===1);
  comprobarEquipo(relevo,puestos(8).slice(1),1,semilla);
  await foto(eco,'08-relevo');
  await boton(original,'rooms');
  await entrar(original,codigo);
  const vuelta=await verificar('vuelta',porId,(s,v)=>v.screen==='juego'&&s.phase==='noche'&&conectados(s).length===8&&s.crew[0].passes===1&&s.track===cancion&&s.score>=previo.score);
  comprobarEquipo(vuelta,puestos(8),1,semilla);
  assert.equal(vuelta[0].slot,0);
  assert(vuelta.every(v=>v.code===codigo));
  await original.keyboard.press('v');
  await verificar('marca del jugador que volvió',porId,s=>s.crew[0].ping>0);
  anotar('Relevo 0 → 1 y regreso de 0 por código',{segundosAntes:previo.time,segundosDespues:vuelta[0].state.time,puntos:vuelta[0].state.score});
  await foto(original,'09-regreso');

  // Sin defender la antena, comprobar el desenlace normal. No se acelera el reloj.
  const final=await verificar('derrota',porId,(s,v)=>v.screen==='end'&&s.phase==='derrota'&&s.hp===0,120000,400);
  comprobarEquipo(final,puestos(8),1,semilla);
  const resultados=await Promise.all(porId.map(p=>p.locator('.results').evaluate(el=>
    ['h2','.finalScore','.finalScore + p','.membersEnd'].map(q=>el.querySelector(q).innerText))));
  for(let i=0;i<8;i++){
    assert.deepEqual(resultados[i],resultados[0]);
    assert.equal(await porId[i].locator('[data-do=retry]').count(),Number(i===1));
    assert.equal(final[i].state.score,final[1].state.score);
    // Las instantáneas de invitados se redondean a milésimas.
    assert(Math.abs(final[i].state.time-final[1].state.time)<=.000501);
    assert(await porId[i].locator('.resultActions').evaluate(el=>{
      const r=el.getBoundingClientRect(), panel=el.closest('.results').getBoundingClientRect();
      return r.bottom<=panel.bottom&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;
    }),'Cada jugador debe ver las dos acciones a la primera');
  }
  anotar('Ocho resultados idénticos y reintento solo para el relevo',{resultado:resultados[0],puntos:final[0].state.score});
  await Promise.all(porId.map((p,i)=>foto(p,'10-derrota-'+i)));
  const peticiones=porId.filter((_,i)=>i!==1);
  await Promise.all(peticiones.map(p=>boton(p,'want')));
  const repetimos=await verificar('peticiones de revancha',porId,s=>s.crew.filter(p=>p.ready).length===7);
  assert(repetimos.every((v,i)=>v.state.score===final[0].state.score&&v.state.time===final[i].state.time));
  await eco.locator('[data-do=retry] small').filter({hasText:'7'}).waitFor({timeout:5000});
  await foto(eco,'10-revancha');
  anotar('Las siete peticiones de otra partida llegan sin modificar el marcador');
  const reintento=eco.locator('[data-do=retry]');
  const visibilidad=await reintento.evaluate(b=>{
    const panel=b.closest('.results'), borde=panel.getBoundingClientRect();
    const accion=b.getBoundingClientRect();
    return {altoPanel:panel.clientHeight,contenido:panel.scrollHeight,
      botonSuperior:Math.round(accion.top),botonInferior:Math.round(accion.bottom),
      bordeInferior:Math.round(borde.bottom),visibleCompleto:accion.bottom<=borde.bottom&&accion.bottom<=innerHeight};
  });
  anotar('Posición inicial de Otra partida',visibilidad);
  assert(visibilidad.visibleCompleto&&visibilidad.contenido<=visibilidad.altoPanel+1,'La revancha debe caber sin desplazarse');
  await boton(eco,'retry');
  const otra=await verificar('reintento',porId,(s,v)=>v.screen==='juego'&&s.phase==='dia'&&s.round===0&&s.hp===100&&s.score===0&&s.track===-1&&s.opened===0&&s.crew.every(p=>!p.shoots&&!p.passes)&&s.time>.7);
  comprobarEquipo(otra,puestos(8),1,otra[1].state.seed);
  assert(otra.every(v=>v.code===codigo));
  anotar('Nuevo día de los ocho en la misma sala',{semilla:otra[1].state.seed});
  await foto(eco,'11-reintento');
}
try{
  await jugar();
  await Promise.all(chrome.contexts().map(c=>c.close()));
  await esperar('cierre de conexiones',()=>aula.salas()===0&&aula.conexiones()===0);
  anotar('Cierre del grupo',{salas:aula.salas(),conexiones:aula.conexiones()});
  assert.deepEqual(informe.errores,[]);
  informe.correcto=true;
}catch(e){
  informe.fallo=e.message;
  console.error(e);
  process.exitCode=1;
  informe.ultimoEstado=await Promise.all(paginas.map(async(p,i)=>{
    if(p.isClosed())return;
    await foto(p,'fallo-'+i).catch(()=>{});
    const v=await leer(p).catch(()=>null);
    if(v){delete v.code;return v}
  }));
}finally{
  try{await chrome?.close()}finally{await aula.cerrar()}
  informe.segundos=(Date.now()-inicio)/1000;
  await writeFile(join(destino,'informe.json'),JSON.stringify(informe,null,2)+'\n');
  console.log('Fin',{correcto:informe.correcto,errores:informe.errores.length,avisos:informe.avisos.length,segundos:informe.segundos});
}
