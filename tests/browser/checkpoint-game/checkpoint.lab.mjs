import {expect,test} from '@playwright/test';
test('un nuevo documento restaura el último Game confirmado y reproduce 300 pasos sin repetir el gasto',async({page,context})=>{
  const nombre='uh-checkpoint-'+crypto.randomUUID();
  await page.goto('/tests/browser/checkpoint-game/');
  const corte=await page.evaluate(async nombre=>(await import('./fixture.mjs')).guardar(nombre),nombre);
  expect(corte.provisional).toBeLessThan(corte.saldo);
  // No se pasa el checkpoint entre las páginas, solo nombre de DB e índice para la aserción.
  const cdp=await context.newCDPSession(page),caida=page.waitForEvent('crash',{timeout:10000});
  void cdp.send('Page.crash').catch(()=>{});await caida;
  await page.close();
  const otra=await context.newPage();await otra.goto('/tests/browser/checkpoint-game/');
  const r=await otra.evaluate(async({nombre,extra})=>(await import('./fixture.mjs')).continuar(nombre,extra),{nombre,extra:corte.extra});
  expect(r).toMatchObject({celda:corte.celda,saldo:corte.saldo,propietario:'jugador-fixture',sinProvisional:true,sinEventosPrevios:true,pasos:300});
  expect(r.rngFinal).not.toBe(r.rng);
});

test('solo el suplente vigente restaura Game bajo el lock después de caer su titular',async({page:a,context})=>{
  const b=await context.newPage(),c=await context.newPage(),nombre='uh-relevo-'+crypto.randomUUID();
  for(const p of [a,b,c]) {
    await p.goto('/tests/browser/checkpoint-game/');
    await p.evaluate(async n=>{
      const {abrirRegistro}=await import('../mandato/registro.mjs');
      window.reg=await abrirRegistro(n);window.instancia=crypto.randomUUID();
    },nombre);
  }
  const [bid,cid]=await Promise.all([b,c].map(p=>p.evaluate(()=>window.instancia)));
  const corte=await a.evaluate(async({nombre,bid,cid})=>{
    await new Promise(ok=>{navigator.locks.request(nombre,async()=>{ok();await new Promise(()=>{});});});
    return (await import('./fixture.mjs')).guardar(nombre,window.instancia,bid,cid);
  },{nombre,bid,cid});
  expect(corte.provisional).toBeLessThan(corte.saldo);
  const disponible=p=>p.evaluate(n=>navigator.locks.request(n,{ifAvailable:true},l=>!!l),nombre);
  expect(await disponible(c)).toBe(false);
  const cdp=await context.newCDPSession(a),crash=a.waitForEvent('crash');
  void cdp.send('Page.crash').catch(()=>{});await crash;
  // El antiguo suplente consigue exclusividad real, pero ninguna versión de su mandato sirve.
  const revocado=await b.evaluate(({nombre,corte})=>navigator.locks.request(nombre,{ifAvailable:true},async l=>{
    if(!l)throw Error('El lock no se liberó');
    return [await reg.reclamar(corte.base,window.instancia),await reg.reclamar(corte.actual,window.instancia)];
  }),{nombre,corte});
  expect(revocado).toEqual([null,null]);
  const r=await c.evaluate(({nombre,corte})=>navigator.locks.request(nombre,{ifAvailable:true},async l=>{
    if(!l)throw Error('Sin exclusividad');
    const {abrirRegistro}=await import('../mandato/registro.mjs'),otro=await abrirRegistro(nombre);
    try {
      const par=await Promise.all([reg,otro].map(db=>db.reclamar(corte.actual,window.instancia)));
      const ganadores=par.filter(Boolean);
      if(ganadores.length!==1)throw Error('Número de sucesores: '+ganadores.length);
      const [mandato]=ganadores;
      const obsoleta=await otro.confirmar(corte.actual,null,null);
      const resultado=(await import('./fixture.mjs')).continuarPunto(mandato.punto,corte.extra);
      return {propietario:mandato.propietario,epoca:mandato.epoca,revision:mandato.revision,suplente:mandato.suplente,obsoleta,resultado};
    }finally{otro.cerrar();}
  }),{nombre,corte});
  expect(r).toMatchObject({propietario:cid,epoca:1,revision:corte.actual.revision+1,suplente:null,obsoleta:null,
    resultado:{celda:corte.celda,saldo:corte.saldo,propietario:'jugador-fixture',sinProvisional:true,sinEventosPrevios:true,pasos:300}});
  expect(r.resultado.rngFinal).not.toBe(r.resultado.rng);
});
