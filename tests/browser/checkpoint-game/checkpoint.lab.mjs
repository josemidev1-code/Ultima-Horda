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
