import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Optativo incluso al ejecutar el laboratorio de recuperación; no impone umbrales de una máquina.
test('coste local de persistir el pico congelado de Muelle',async({page})=>{
  test.skip(process.env.MEDIR_PERSISTENCIA!=='1','Muestreo de rendimiento optativo');
  test.setTimeout(90000);
  const bytes=await readFile(new URL('../../../scripts/portatil/muelle.json',import.meta.url));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe('fd4df9354d69c671f13d605c395e58693889c5bd4eb7d34791f0572c97552768');
  await page.goto('/tests/browser/checkpoint-game/');
  const informe=await page.evaluate(async()=>{
    const {Game}=await import('/src/sim/game.ts'),{buildConfig}=await import('/src/maps.ts');
    const {crearCheckpoint,restaurarCheckpoint}=await import('/src/sim/checkpoint.ts');
    const {abrirRegistro}=await import('../mandato/registro.mjs'),{leerDesdeDisco}=await import('./fixture.mjs');
    const {state,metrics}=await (await fetch('/scripts/portatil/muelle.json')).json();
    if(metrics.tick!==1241||state.zombies.length!==123||state.spawnQueue.length!==82||
       state.players.length!==2||Object.keys(state.pieces).length!==16)throw Error('Pico distinto');
    const cfg=buildConfig('muelle',2),g=new Game(cfg,3);g.setState(state);
    const cp=crearCheckpoint(g),json=JSON.stringify(cp),enc=new TextEncoder(),bytes=enc.encode(json).length;
    const igual=p=>JSON.stringify(crearCheckpoint(restaurarCheckpoint(p,cfg)))===json;
    if(!igual(cp))throw Error('No restaura con las reglas locales');
    const nombre='uh-coste-'+crypto.randomUUID(),reg=await abrirRegistro(nombre);
    const ahora=()=>performance.now(),mediana=ls=>{const a=[...ls].sort((a,b)=>a-b),i=a.length>>1;return (a[i]+a[(a.length-1)>>1])/2;};
    const cifras=ls=>({medianaMs:mediana(ls),maxMs:Math.max(...ls)});
    try{
      let token=await reg.iniciar('ABCDE','coste','a','b',cp);
      if(!token)throw Error('No se creó el registro');
      // Muestreo separado: IndexedDB recibe objetos, NO el JSON medido aquí.
      const cod=[];
      for(let i=0;i<30;i++){const t=ahora(),b=enc.encode(JSON.stringify(cp)).length;cod.push(ahora()-t);if(b!==bytes)throw Error('Tamaño cambiante');}
      const filas=[];
      for(const hz of [1,5,20]){
        const periodo=1000/hz, n=12,crea=[],conf=[],atrasos=[];let vencidas=0;
        const inicio=ahora();
        for(let i=0;i<n;i++){
          const objetivo=inicio+(i+1)*periodo;
          await new Promise(ok=>setTimeout(ok,Math.max(0,objetivo-ahora())));
          const a=ahora(),punto=crearCheckpoint(g),b=ahora();
          token=await reg.confirmar(token,'b',punto);const c=ahora();
          if(!token)throw Error('Commit rechazado');
          crea.push(b-a);conf.push(c-b);atrasos.push(Math.max(0,a-objetivo));
          if(c>objetivo+periodo)vencidas++;
        }
        filas.push({hz,n,intervaloObjetivoMs:periodo,commitsPorSegundoObservados:n*1000/(ahora()-inicio),
          crear:cifras(crea),commitStrict:cifras(conf),retrasoInicio:cifras(atrasos),vencidas});
      }
      const ultimo=await leerDesdeDisco(nombre);
      if(!igual(ultimo)||token.revision!==36)throw Error('La revisión o el último checkpoint no coincide');
      return {chromium:navigator.userAgent,bytesJsonUTF8:bytes,jsonUTF8:{n:30,...cifras(cod)},filas};
    }finally{reg.cerrar();indexedDB.deleteDatabase(nombre);}
  });
  console.log('COSTE_MUELLE '+JSON.stringify(informe));
});
