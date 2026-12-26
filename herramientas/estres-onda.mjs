// node herramientas/estres-onda.mjs [--swiftshader] [--out directorio]
// Prueba gráfica sintética de Onda Brava. Usa el Stage real, sin menú, red,
// audio ni simulación de ocho navegadores. No mide la latencia multijugador.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const { values, positionals } = parseArgs({
  options: { swiftshader: {type:'boolean'}, out: {type:'string'}, help: {type:'boolean'} },
  allowPositionals: true,
});
if (values.help) {
  console.log('node herramientas/estres-onda.mjs [--swiftshader] [--out directorio]');
  process.exit(0);
}
assert(positionals.length <= (values.out ? 0 : 1), 'Indica un solo directorio de salida');
const out = values.out ?? positionals[0];
const limits = { calls:200, triangles:300000 };
const report = { chrome:'', swiftshader:!!values.swiftshader, limits, runs:[], restarts:[], errors:[], warnings:[] };

// Todo este bloque se ejecuta en Chrome en un contexto limpio.
async function montar() {
  const [{ Stage }, { fresh, entry }, { bearing, pads }] = await Promise.all([
    import('/src/render/onda/escena.ts'), import('/src/sim/emision.ts'), import('/src/vallepino.ts'),
  ]);
  const canvas = document.querySelector('canvas'), errors = [];
  canvas.addEventListener('webglcontextlost', () => errors.push('Se perdió el contexto WebGL'));
  const stage = new Stage(canvas);
  const gl = stage.renderer.getContext(), info = stage.renderer.info;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  function checkGL(label) {
    // Solo entre bloques de medida. getError() puede sincronizar CPU y GPU.
    if (gl.isContextLost()) throw Error('Contexto WebGL perdido en '+label);
    for (let code=gl.getError(); code!==gl.NO_ERROR; code=gl.getError())
      errors.push(label+' WebGL 0x'+code.toString(16));
  }
  await stage.prepare();
  checkGL('Preparación');

  // Desde el sur entran en el encuadre los ocho emplazamientos del mapa.
  // El campo de visión es el máximo permitido por los ajustes del juego.
  const team = [[-1.42,22.3],[2.5,20.1],[-3.4,19],[.65,18.3],[4,17.4],[-1.9,16.9],[2.11,15.8],[-4.2,15.6]];
  const horde = [[.2,11.3,3],[-1.6,13.4,2],[-3.1,12.1,1],[-1.9,10.3,0],[1.6,13.8,1],
    [3.2,12.4,2],[4.5,10.6,0],[2.1,10.1,1],[-1.3,8.5,0],[3.5,8,2],[-3.4,6.8,1],[1.9,6.3,0],[-1.7,5.1,2],[.4,4.2,0]];
  const look = { yaw:.074, pitch:.09, shoulder:1 };
  const config = { quality:'aula', calm:false, fov:78 };
  let s, events;
  function reset() {
    stage.clear();
    events = {};
    s = Object.assign(fresh(6235,2), {phase:'noche', round:2, track:2, playing:10, noise:3.55, quota:16});
    s.crew = team.map(([x,z],i) => ({
      ...entry(i), x,z, skin:i%4, weapon:i%3, upgrades:[1,0,1], vinyl:i%3, run:1, ping:1,
      pingX:horde[i][0], pingZ:horde[i][1],
    }));
    s.mobs = horde.map(([x,z,type],id) => ({
      x,z,id,type, lane:2, side:x, yaw:Math.PI, hp:100,max:100, flash:0,kick:0,slow:1,stun:0,
      strike:.51,last:0,tag:-1,lure:-1,
    }));
    s.fields = pads.map((_,owner) => ({kind:owner%3,level:2,timer:0,owner,flash:.36}));
    s.horns = s.crew.map(({id}) => ({owner:id,x:(id%2 ? 1 : -1)*3.1,z:5+Math.floor(id/2)*3.1,age:.5}));
  }
  function fx(kind, from, id=-1, to=from, amount=1, y=to.type===3 ? 1.776 : 1.04) {
    events[kind] = (events[kind] ?? 0)+1;
    stage.effect({kind,id,amount,txt:'',x:from.x,z:from.z,tx:to.x,tz:to.z,y},s,0);
  }
  function frame(dt) {
    const t = s.time + dt, king = s.mobs[0];
    const due = period => !s.time || Math.floor(t/period)>Math.floor(s.time/period);
    look.yaw = .074 + .105*Math.sin(t*1.29);
    s.noise = 3.55 - t%3.55;
    s.counter = Math.floor((1-s.noise/3.55)*s.quota);
    for (const m of s.mobs) {
      m.x = horde[m.id][0] + .23*Math.sin(t*3+m.id);
      m.z = horde[m.id][1] + .27*Math.cos(t*2+m.id);
      m.yaw = bearing(m,s.crew[0]);
      m.flash = Math.max(0,m.flash-dt);
    }
    for (const p of s.crew) {
      const i = p.id, target = s.mobs[i];
      if (i) p.x = team[i][0] + .26*Math.sin(t*3+i);
      p.yaw = i ? bearing(p,target) : look.yaw;
      s.horns[i].age = .38+(t+.33*i)%4;
      s.fields[i].flash = .36-(t+.06*i)%.36;
      const period = [.195,.84,.49][p.weapon]/1.3;
      p.gun = period - t%period;
      if (!due(period)) continue;
      p.shoots++;
      if (p.weapon===2) {
        let from = p;
        for (const k of i===2 ? [2,1,0,3] : [5,4,0,7]) {
          const to = s.mobs[k];
          fx('rayo',from,from===p ? i : -1,to);
          from = to;
        }
      } else fx(p.weapon ? 'bajo' : 'disco',p,i,target);
      fx('golpe',target);
      target.flash = .07;
    }
    if (due(.36)) {
      fx('torreta',pads[2],2,king);
      fx('espuma',s.mobs[9]); fx('rebote',s.mobs[3]); fx('pop',s.mobs[6],-1,s.mobs[6],1,2);
    }
    if (due(.82)) {
      fx('pulso',king); fx('ritmo',king,-1,king,2);
      fx('pase',s.crew[6],6,s.crew[7],2,1.52);
    }
    if (due(3.55)) fx('ruido',king);
    s.time = t;
    stage.paint(s,0,look,config,dt);
  }

  // Verificar lo dibujado, incluidos los objetos que podría descartar la
  // cámara. Solo se instrumenta un fotograma fuera del tramo cronometrado.
  function sample() {
    reset();
    const drawn = new Set(), materials = new Set(), hooks = [];
    stage.scene.traverse(obj => {
      if (!obj.isMesh) return;
      const old = obj.onAfterRender;
      hooks.push(() => { obj.onAfterRender = old; });
      obj.onAfterRender = function(...args) { drawn.add(this); old.apply(this,args); };
    });
    try { frame(1/60); }
    finally { for (const undo of hooks) undo(); }
    // Los impactos cambian el material de los rivales dentro de paint().
    // Contarlos antes mezclaría el último estado de la partida anterior.
    stage.scene.traverse(obj => {
      if (obj.isMesh)
        for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(mat);
    });
    const count = list => list.filter(obj => drawn.has(obj.mesh ?? obj)).length;
    const groups = {
      crew:count(stage.crew), enemies:count(stage.actors), king:count([stage.actors[0]]),
      weapons:count(stage.instrumentos.models.flatMap(model => Object.values(model))),
      pads:count(stage.items.pads), horns:count(stage.items.horns), records:count(stage.vinyl.carriers),
      bolts:count([stage.spark.waves.mesh]), particles:stage.spark.chips.count, pulses:stage.spark.pulse.count,
    };
    checkGL('Reinicio');
    return { calls:stage.calls, triangles:stage.triangles, ...info.memory, materials:materials.size,
      programs:info.programs.length, outfits:stage.outfits.size, groups };
  }
  const round = x => Math.round(x*100)/100;
  function stats(series) {
    series.sort((a,b)=>a-b);
    const p = f => round(series[Math.ceil(series.length*f)-1]);
    return { min:round(series[0]), mean:round(series.reduce((a,b)=>a+b)/series.length),
      p50:p(.5), p95:p(.95), p99:p(.99), max:p(1) };
  }
  const next = () => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())));
  async function measure(quality) {
    config.quality = quality;
    stage.resize(quality);
    reset();
    // Calentar geometrías, materiales, programas y todos los efectos.
    let now = await next(), start = now;
    do {
      frame(1/60);
      now = await next();
    } while (now-start < 1500);
    checkGL('Calentamiento');
    events = {};
    const intervals = [], cpu = [], calls = [], triangles = [];
    let dt = 1/60;
    start = now = await next();
    do {
      const t0 = performance.now();
      frame(dt);
      cpu.push(performance.now()-t0);
      calls.push(stage.calls); triangles.push(stage.triangles);
      const end = await next();
      intervals.push(end-now);
      dt = Math.min(.108,(end-now)/1000);
      now = end;
    } while (now-start < 6200);
    checkGL(quality);
    const measured = {
      quality, width:gl.drawingBufferWidth, height:gl.drawingBufferHeight, fov:config.fov,
      frames:intervals.length, elapsedMs:round(now-start), fps:round(intervals.length*1000/(now-start)),
      frameMs:stats(intervals), cpuSubmitMs:stats(cpu), calls:stats(calls), triangles:stats(triangles), events,
    };
    // Mismo instante de máxima concurrencia en ambas capturas y cada reinicio.
    measured.peak = sample();
    return measured;
  }
  return {
    gpu, measure, sample,
    preview() { for (let i=0;i<4;i++) frame(1/60); },
    dispose() { stage.dispose(); checkGL('Liberación'); return {errors,memory:{...info.memory}}; },
  };
}

function checkResults() {
  assert.deepEqual(report.errors, [], 'Errores de consola, de página o de WebGL');
  if (report.swiftshader) assert.match(report.gpu,/swiftshader/i,'Chrome no usó SwiftShader');
  for (const run of report.runs) {
    const aula = run.quality==='aula';
    assert.deepEqual([run.width,run.height], aula ? [960,540] : [1280,720], 'Resolución interna incorrecta');
    assert(run.elapsedMs>=6000 && run.frames>1 && run.fps>0, 'Muestra de tiempo insuficiente');
    assert(run.calls.min>0 && run.triangles.min>0, 'Escena vacía');
    if (aula) {
      assert(run.calls.max<=limits.calls, 'Exceso de llamadas en Aula');
      assert(run.triangles.max<=limits.triangles, 'Exceso de triángulos en Aula');
    }
    for (const fx of ['rayo','disco','bajo','pulso','ritmo','pase','golpe'])
      assert(run.events[fx]>0, 'No se produjo '+fx+' durante la medición');
  }
  assert.equal(report.restarts.length,10);
  const baseline = report.runs[1].peak;
  for (const sample of [...report.runs.map(run => run.peak),...report.restarts]) {
    const g = sample.groups;
    for (const [k,n] of Object.entries({crew:8,enemies:14,king:1,weapons:8,pads:8,horns:8,records:8,bolts:1}))
      assert.equal(g[k],n,'Cantidad dibujada incorrecta de '+k);
    assert(g.particles>64 && g.pulses>16, 'No se activaron partículas y pulsos');
    assert(sample.calls<=limits.calls && sample.triangles<=limits.triangles, 'Pico fuera del presupuesto');
  }
  for (const sample of report.restarts) {
    for (const key of ['geometries','materials','textures','programs','outfits','calls'])
      assert(sample[key]<=baseline[key], 'Crecimiento de '+key+' tras un reinicio');
    for (const key of ['particles','pulses'])
      assert.equal(sample.groups[key],baseline.groups[key],'Efectos acumulados entre partidas');
  }
  assert.deepEqual(report.afterDispose,{geometries:0,textures:0},'Recursos sin liberar al cerrar Stage');
}

const cache = await mkdtemp(join(tmpdir(),'onda-estres-'));
let server, browser, bench;
try {
  if (out) await mkdir(out,{recursive:true});
  server = await createServer({
    root:fileURLToPath(new URL('../',import.meta.url)), configFile:false, envFile:false, cacheDir:cache,
    appType:'custom', logLevel:'error', optimizeDeps:{noDiscovery:true,include:['three']},
    server:{host:'127.0.0.1',port:0,strictPort:true,open:false,hmr:false,watch:null},
  });
  await server.listen();
  const url = 'http://127.0.0.1:'+server.httpServer.address().port+'/estres';
  browser = await chromium.launch({ channel:'chrome',
    args:values.swiftshader ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : [],
  });
  report.chrome = browser.version();
  const page = await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => {
    const text = m.text();
    if (m.type()==='error' || /GL_INVALID|GL_OUT_OF_MEMORY|WebGL: (INVALID|OUT_OF_MEMORY)|CONTEXT_LOST/i.test(text))
      report.errors.push(text);
    else if (m.type()==='warning' && !report.warnings.includes(text)) report.warnings.push(text);
  });
  await page.route(url,r => r.fulfill({ contentType:'text/html',
    body:'<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>',
  }));
  await page.goto(url);
  bench = await page.evaluateHandle(montar);
  report.gpu = await bench.evaluate(b => b.gpu);
  console.log('Chrome',report.chrome,report.gpu);
  for (const [quality,width,height] of [['aula',960,540],['alta',1280,720]]) {
    await page.setViewportSize({width,height});
    const run = await bench.evaluate((b,q) => b.measure(q), quality);
    report.runs.push(run);
    console.log(quality,run.width+'×'+run.height,run.fps+' fps',run.frameMs.p95+' ms p95',
      run.cpuSubmitMs.p95+' ms CPU p95',run.calls.max+' llamadas',run.triangles.max+' triángulos');
    if (out) {
      await bench.evaluate(b => b.preview());
      await page.screenshot({path:join(out,quality+'.png')});
    }
  }
  for (let i=0;i<10;i++) report.restarts.push(await bench.evaluate(b => b.sample()));
  console.log('Recursos y escena en el décimo reinicio',report.restarts.at(-1));
  const result = await bench.evaluate(b => b.dispose());
  report.errors.push(...result.errors);
  report.afterDispose = result.memory;
  await page.close();
  checkResults();
  report.ok = true;
  console.log('Prueba superada');
} catch (error) {
  report.ok = false;
  report.failure = error.stack;
  console.error(error);
  process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } finally {
    await server?.close();
    await rm(cache,{recursive:true,force:true,maxRetries:3});
    if (out) {
      const file = resolve(out,'informe.json');
      await writeFile(file,JSON.stringify(report,null,2)+'\n');
      console.log(file);
    }
  }
}
