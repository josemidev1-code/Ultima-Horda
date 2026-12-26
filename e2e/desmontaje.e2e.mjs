import { expect,test } from '@playwright/test';

test('un invitado coloca y desmonta una defensa desde la interfaz, con un único reembolso',async({page:host,context})=>{
  test.setTimeout(120000);
  const cdp=await context.newCDPSession(host), {targetInfo}=await cdp.send('Target.getTargetInfo');
  const [guest]=await Promise.all([
    context.waitForEvent('page'),
    cdp.send('Target.createTarget',{url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId}),
  ]);
  await cdp.detach();
  const errors=[];
  for(const p of [host,guest]) {
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto('/#clasico');
  }
  await host.locator('#host').click();
  const code=(await host.locator('[data-room]').textContent()).trim();
  await guest.locator('#code').evaluate((field,value)=>{
    field.value=value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
  },code);
  await expect(guest.locator('#code')).toHaveValue(code);
  await guest.locator('#join').click();
  for(const p of [host,guest]) await p.locator('#lobbyReady').click();
  for(const p of [host,guest]) {
    await expect(p.locator('#lobbyReady')).toHaveCount(0);
    await expect.poll(()=>p.evaluate(()=>window.__us?.session?.game.state.phase)).toBe('preparacion');
  }
  await guest.bringToFront();
  await guest.keyboard.press('c');
  await guest.waitForFunction(()=>window.__us.renderer.viewMode==='top');
  const initial=await guest.evaluate(()=>window.__us.session.game.state.scrap);
  await guest.keyboard.press('4');
  await expect(guest.locator('#kitName')).toHaveText('Barricada');
  const cell=await guest.evaluate(()=>{
    const u=window.__us, s=u.session, g=s.game, me=g.state.players.find(p=>p.id===s.myId);
    for(let cy=1;cy<g.map.h-1;cy++) for(let cx=1;cx<g.map.w-1;cx++) {
      const d=Math.hypot(me.x-cx-.5,me.y-cy-.5);
      if(d<1.6||d>4||g.canBuild('barricada',cx,cy)) continue;
      const p=u.cellToScreen(cx,cy);
      if(document.elementFromPoint(p.x,p.y)?.id==='scene') return {...p,id:g.map.idx(cx,cy)};
    }
    throw Error('No hay casilla construible visible cerca del invitado');
  });
  const piece = page => page.evaluate(i=>{
    const s=window.__us?.session?.game?.state;
    return s ? {scrap:s.scrap,kind:s.pieces[i]?.kind??null} : null;
  },cell.id);
  await guest.mouse.click(cell.x,cell.y);
  await expect.poll(async()=> (await piece(host))?.kind).toBe('barricada');
  await expect.poll(async()=> (await piece(guest))?.kind).toBe('barricada');
  const spent=await piece(host);
  expect(spent.scrap).toBeLessThan(initial);
  await guest.keyboard.press('x');
  await expect(guest.locator('#kitName')).toContainText('Desmontar');
  await guest.mouse.click(cell.x,cell.y);
  await expect.poll(async()=> (await piece(host))?.kind).toBeNull();
  const after=await piece(host);
  expect(after.scrap).toBeGreaterThan(spent.scrap);
  expect(after.scrap).toBeLessThan(initial);
  await expect.poll(()=>piece(guest)).toEqual(after);
  const hostClock=()=>host.evaluate(()=>window.__us.session.game.state.time);
  const t0=await hostClock();
  await guest.mouse.click(cell.x,cell.y);
  await expect.poll(hostClock).toBeGreaterThan(t0+.25);
  expect(await piece(host)).toEqual(after);
  expect(errors).toEqual([]);
});
