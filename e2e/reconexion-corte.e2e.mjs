import { expect,test } from '@playwright/test';

for(const corte of ['subida','total']) test('el invitado recupera su plaza en oleada tras corte '+corte,async({page:a,context})=>{
  test.setTimeout(120000);
  const cdp=await context.newCDPSession(a), {targetInfo}=await cdp.send('Target.getTargetInfo');
  const [b]=await Promise.all([context.waitForEvent('page'),cdp.send('Target.createTarget',{url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId})]);
  await cdp.detach();
  for(const p of [a,b]) await p.setViewportSize({width:540,height:420});
  const errors=[];
  for(const p of [a,b]) {p.on('pageerror',e=>errors.push(e.message));await p.goto('/#clasico');}
  await a.locator('#host').click();
  const room=await a.locator('[data-room]').textContent();
  const join=async page=>{
    await page.locator('#code').evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));},room);
    await expect(page.locator('#code')).toHaveValue(room);await page.locator('#join').click();
  };
  await b.evaluate(()=>{
    const send=BroadcastChannel.prototype.postMessage;
    BroadcastChannel.prototype.postMessage=function(m){
      if(window.sinSubida && this.name.startsWith('ultima-senal-')) return;
      return send.call(this,m);
    };
  });
  await join(b);
  await expect(b.locator('#lobbyReady')).toBeVisible();
  for(const p of [a,b]) await p.locator('#lobbyReady').click();
  await expect.poll(()=>b.evaluate(()=>window.__us?.session?.lobby)).toBeNull();
  const survivor=await b.evaluate(()=>window.__us.session.myId);
  for(const p of [a,b]) await p.evaluate(()=>{const s=window.__us.session;s.send({t:'listo',slot:s.mySlot});});
  await expect.poll(()=>b.evaluate(()=>window.__us.session.game.state.phase)).toBe('oleada');
  const t0=await b.evaluate(()=>window.__us.session.game.state.time);
  await b.evaluate(tipo=>{
    window.sinSubida=true;
    if(tipo==='total') window.__us.session.transport.close();
  },corte);
  await expect(b.locator('#local')).toBeVisible({timeout:80000});
  await expect.poll(()=>a.evaluate(()=>window.__us.session.hasGuest),{timeout:80000}).toBe(false);
  await b.evaluate(()=>{window.sinSubida=false;});
  await join(b);
  await expect.poll(()=>b.evaluate(()=>window.__us.session?.game.state.players.length)).toBe(2);
  const resumed=await b.evaluate(()=>{
    const s=window.__us.session, v=s.visualState(), me=v.players.find(p=>p.id===s.myId);
    return {room:s.room,id:s.myId,slot:me?.slot,phase:v.phase,time:v.time};
  });
  expect(resumed).toMatchObject({room,id:survivor,slot:1,phase:'oleada'});
  expect(resumed.time).toBeGreaterThan(t0);
  expect(errors).toEqual([]);
});
