import {expect,test} from '@playwright/test';
test('la caída del renderer anfitrión no convierte al invitado en autoridad ni le ofrece publicar',async({page:host,context})=>{
  const cdp=await context.newCDPSession(host),{targetInfo}=await cdp.send('Target.getTargetInfo');
  const [guest]=await Promise.all([context.waitForEvent('page'),cdp.send('Target.createTarget',{url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId})]);
  const errors=[];guest.on('pageerror',e=>errors.push(e.message));
  await host.goto('/');await guest.goto('/');
  await host.locator('#host').click();
  const code=(await host.locator('[data-room]').textContent()).trim();
  await guest.locator('#code').evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));},code);
  await guest.locator('#join').click();await expect(guest.locator('#lobbyReady')).toBeVisible();
  for(const p of [host,guest])await p.locator('#lobbyReady').click();
  await expect.poll(()=>guest.evaluate(()=>window.__us?.session?.lobby)).toBeNull();
  for(const p of [host,guest])await p.keyboard.press('Enter');
  await expect.poll(()=>guest.evaluate(()=>window.__us?.session?.game.state.phase),{timeout:15000}).toBe('oleada');
  const id=await guest.evaluate(()=>window.__us.session.myId);
  expect(await guest.evaluate(()=>window.__us.session.mySlot)).toBe(1);
  // CDP no promete responder después del crash: el test exige el evento de caída, no confunde close con crash.
  const crashed=host.waitForEvent('crash',{timeout:15000});
  void cdp.send('Page.crash').catch(()=>{});await crashed;await guest.bringToFront();
  const reason=guest.getByRole('status').filter({hasText:'Se ha perdido la conexión con el anfitrión.'});
  await expect(reason).toBeVisible({timeout:80000});
  await expect(reason).toBeInViewport({ratio:1});
  await expect(reason).toBeFocused();
  await expect(guest.locator('#local')).toBeVisible();
  expect(await guest.evaluate(()=>window.__us.session)).toBeNull();
  await expect(guest.locator('#rankingSave')).toHaveCount(0);
  expect(await guest.evaluate(c=>sessionStorage.getItem('ultima-senal:peer:'+c),code)).toBe(id);
  expect(errors).toEqual([]);
});
