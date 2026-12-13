import {expect,test} from '@playwright/test';

test('BroadcastTransport: el invitado conserva su pedido tras perder el acuse del titular',async({page:a,context})=>{
  const b=await context.newPage(),sala=crypto.randomUUID();
  await Promise.all([a,b].map(p=>p.goto('/tests/browser/checkpoint-game/')));
  const titular=a.evaluate(async sala=>(await import('./canal.mjs')).anfitrion(sala),sala).catch(()=>null);
  await expect(a.locator('body')).toHaveAttribute('data-estado','escuchando');
  // Playwright solo distribuye el nombre de la sala. La bienvenida y la compra cruzan el canal.
  await b.evaluate(async sala=>{window.reintentar=await (await import('./canal.mjs')).invitado(sala);},sala);
  await expect(a.locator('body')).toHaveAttribute('data-estado','guardado-sin-acuse');
  expect(await b.evaluate(()=>window.reintentar())).toEqual({error:'ocupada'});
  const cdp=await context.newCDPSession(a),crash=a.waitForEvent('crash');
  void cdp.send('Page.crash').catch(()=>{});await crash;await a.close();await titular;
  const r=await b.evaluate(()=>window.reintentar());
  expect(r.antes).toMatchObject({epoca:1,rev:2,saldo:105,piezas:1,anteriores:0});
  expect(r.aceptado).toEqual({orden:{n:1,cx:5,cy:10},ok:true,motivo:null,saldo:105});
  expect(r.antes.recibos).toEqual([null,r.aceptado]);
  expect(r.descartados).toBe(3);
  expect(r.duplicados).toBe(1);
  expect(r.ordenesAntiguas).toBe(1);
  expect(r.despues).toEqual(r.antes);
  const x=r.segunda,recibo={orden:{n:2,cx:6,cy:10},ok:true,motivo:null,saldo:90};
  expect(x.trasAnteriores).toEqual({aceptado:null,descartados:5});
  expect(x.aceptado).toEqual(recibo);
  expect(x.escrito).toMatchObject({epoca:1,rev:3,saldo:90,piezas:2,recibos:[null,recibo]});
  expect(x.reenvio).toEqual({recibo});expect(x.duplicados).toBe(2);
  expect(x.despues).toEqual(x.escrito);
});
