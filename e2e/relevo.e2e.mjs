import { expect,test } from '@playwright/test';

for (const cierre of ['menú','ventana']) test('el relevo mantiene la oleada al salir por '+cierre,async({page:a,context})=>{
  test.setTimeout(120000);
  const cdp=await context.newCDPSession(a), {targetInfo}=await cdp.send('Target.getTargetInfo');
  const [b]=await Promise.all([context.waitForEvent('page'),cdp.send('Target.createTarget',{url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId})]);
  await cdp.detach();
  const errors=[];
  for(const p of [a,b]) {p.on('pageerror',e=>errors.push(e.message));await p.goto('/#clasico');}
  const mapa = cierre === 'menú' ? 'hospital' : 'muelle';
  await a.locator('[data-map="'+mapa+'"]').click();
  await a.locator('#host').click();
  const room=await a.locator('[data-room]').textContent();
  const join=async page=>{
    await page.locator('#code').evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));},room);
    await expect(page.locator('#code')).toHaveValue(room);await page.locator('#join').click();
  };
  await join(b);
  await expect(b.locator('#lobbyReady')).toBeVisible();
  for(const p of [a,b]) await p.locator('#lobbyReady').click();
  await expect.poll(()=>b.evaluate(()=>window.__us?.session?.lobby)).toBeNull();
  const survivor=await b.evaluate(()=>window.__us.session.myId);
  for(const p of [a,b]) await p.evaluate(()=>{const s=window.__us.session;s.send({t:'listo',slot:s.mySlot});});
  await expect.poll(()=>b.evaluate(()=>window.__us.session.game.state.phase)).toBe('oleada');
  const plano = page => page.evaluate(() => {
    const { cfg, map } = window.__us.session.game;
    return { id:cfg.mapa.id, obstacles:cfg.mapa.obstaculos, gates:map.gates };
  });
  const antes = await plano(a);
  expect(antes.id).toBe(mapa);
  expect(await plano(b)).toEqual(antes);
  const t0=await b.evaluate(()=>window.__us.session.game.state.time);
  if(cierre==='ventana') await a.close({runBeforeUnload:true});
  else {await a.locator('#pauseSwitch').click();
  await a.locator('#leaveMatch').click();await expect(a.locator('#local')).toBeVisible();}
  await expect.poll(()=>b.evaluate(()=>window.__us.session?.mySlot)).toBe(0);
  expect(await b.evaluate(()=>window.__us.session.myId)).toBe(survivor);
  expect(await b.evaluate(()=>window.__us.session.room)).toBe(room);
  expect(await plano(b)).toEqual(antes);
  expect(await b.evaluate(()=>window.__us.session.game.state.phase)).toBe('oleada');
  await expect.poll(()=>b.evaluate(()=>window.__us.session.game.state.time)).toBeGreaterThan(t0);
  if(cierre==='ventana'){expect(errors).toEqual([]);return;}
  await join(a);
  await expect.poll(()=>a.evaluate(()=>window.__us.session?.mySlot)).toBe(1);
  await expect.poll(()=>a.evaluate(()=>window.__us.session?.game.state.players.length)).toBe(2);
  expect(await a.evaluate(()=>window.__us.session.game.state.phase)).toBe('oleada');
  expect(await plano(a)).toEqual(antes);
  expect(errors).toEqual([]);
});
