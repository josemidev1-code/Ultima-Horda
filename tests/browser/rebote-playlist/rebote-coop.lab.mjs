import {expect,test} from '@playwright/test';

const leer=p=>p.evaluate(()=>{
  const s=window.__us?.session;
  return !s?null:{modo:s.modoReto,slot:s.mySlot,id:s.myId,room:s.room,lobby:!!s.lobby,
    scrap:s.game.state.scrap,resultado:s.fotoReto?.resultado,arco:s.game.state.ensayoRebote?.arco,
    bobina:s.game.state.ensayoRebote?.bobina,players:s.game.state.players.length};
});

test('dos ventanas del reto comparten barricada, bobina y resultado; el relevo conserva ese intento',async({page:host,context})=>{
  const cdp=await context.newCDPSession(host),{targetInfo}=await cdp.send('Target.getTargetInfo');
  const [guest]=await Promise.all([context.waitForEvent('page'),cdp.send('Target.createTarget',{
    url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId,
  })]);await cdp.detach();
  const errores=[];
  for(const p of [host,guest]){
    p.on('pageerror',e=>errores.push(e.message));
    await p.goto('/');
    await p.getByText('Zona de pruebas',{exact:true}).press('Enter');
  }
  await host.locator('#rebote-host-norte').click();
  await expect(host.locator('[data-room]')).toBeVisible();
  const sala=(await host.locator('[data-room]').textContent()).trim();
  expect(sala).toMatch(/^[A-Z2-9]{5}$/);
  // El mismo código de práctica, introducido en el menú de campaña, no reserva una plaza.
  await guest.locator('#code').fill(sala);
  await guest.locator('#join').click();
  await expect(guest.locator('#msg')).toHaveText('No hay ninguna sala con ese código.');
  expect((await leer(host))?.players).toBe(1);
  await guest.locator('#rebote-code').fill(sala);
  await guest.locator('#rebote-join').click();
  await expect(guest.locator('#lobbyReady')).toBeVisible();
  for(const p of [host,guest])await p.locator('#lobbyReady').click();
  for(const p of [host,guest]){
    await expect.poll(async()=> (await leer(p))?.lobby).toBe(false);
    await expect.poll(async()=> (await leer(p))?.resultado).toBe('preparacion');
  }
  await guest.bringToFront();
  await expect.poll(async()=> (await leer(guest))?.modo).toBe('rebote-dev/1');
  expect((await leer(host))?.id).not.toBe((await leer(guest))?.id);
  // El invitado comienza al este de la radio, fuera de las 7 casillas de construcción.
  await guest.keyboard.down('a');await guest.keyboard.down('w');
  try{
    await guest.waitForFunction(()=>{
      const s=window.__us.session, me=s.game.state.players.find(p=>p.id===s.myId);
      return me&&Math.hypot(me.x-9.5,me.y-8.5)<6.6;
    });
  }finally{await guest.keyboard.up('w');await guest.keyboard.up('a');}
  await guest.keyboard.press('4');
  await expect(guest.locator('#kitName')).toHaveText('Barricada');
  const celda=await guest.evaluate(()=>window.__us.cellToScreen(9,8));
  await guest.mouse.move(celda.x,celda.y);
  await guest.mouse.click(celda.x,celda.y);
  for(const p of [host,guest])await expect.poll(async()=> (await leer(p))?.scrap).toBe(105);
  await guest.keyboard.press('b');
  await host.keyboard.press('b');
  for(const p of [host,guest])await expect.poll(async()=> (await leer(p))?.scrap).toBe(85);
  await guest.keyboard.press('Enter');
  await host.keyboard.press('Enter');
  for(const p of [host,guest])await expect(p.getByRole('heading',{name:'Salto interceptado'})).toBeVisible({timeout:40000});
  if(process.env.REBOTE_COOP_CAPTURA){
    await host.screenshot({path:process.env.REBOTE_COOP_CAPTURA+'-anfitrion.png',animations:'disabled'});
    await guest.screenshot({path:process.env.REBOTE_COOP_CAPTURA+'-invitado.png',animations:'disabled'});
  }
  const antes=await leer(guest);
  expect(antes.bobina.cargada).toBe(false);
  await host.locator('#rebote-menu').click();
  await expect.poll(async()=> (await leer(guest))?.slot).toBe(0);
  const despues=await leer(guest);
  expect(despues).toMatchObject({id:antes.id,room:sala,resultado:'interceptado',scrap:85,bobina:{cargada:false},modo:'rebote-dev/1'});
  expect(errores).toEqual([]);
});
