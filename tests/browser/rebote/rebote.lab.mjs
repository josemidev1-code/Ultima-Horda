// Banco optativo. Dos ventanas reales, una sesión BrowserContext. Nunca en campaña ni en WAN.
// El reloj de Game.step del encuentro se controla solo en estas páginas para no saltarse fotos.
import {expect,test} from '@playwright/test';
const read=p=>p.evaluate(()=>window.__us.session.game.state.ensayoRebote);
const advance=(p,n)=>p.evaluate(n=>{
  const s=window.__us.session;
  if(s.mySlot!==0) throw Error('Solo el anfitrión puede avanzar la prueba');
  for(let i=0;i<n;i++) window.pasoEnsayo.call(s.game,1/60,{});
},n);
test('el invitado recibe el arco y continúa el retorno al heredar la sala',async({page:host,context})=>{
  const cdp=await context.newCDPSession(host),{targetInfo}=await cdp.send('Target.getTargetInfo');
  const [guest]=await Promise.all([context.waitForEvent('page'),cdp.send('Target.createTarget',{url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId})]);
  await cdp.detach();
  const errors=[];
  for(const p of [host,guest]){p.on('pageerror',e=>errors.push(e.message));await p.goto('/');}
  await host.locator('#host').click();
  const room=(await host.locator('[data-room]').textContent()).trim();
  expect(room).toMatch(/^[A-Z2-9]{5}$/);
  await guest.locator('#code').evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));},room);
  await guest.locator('#join').click();await expect(guest.locator('#lobbyReady')).toBeVisible();
  for(const p of [host,guest]) await p.locator('#lobbyReady').click();
  for(const p of [host,guest]){
    await expect.poll(()=>p.evaluate(()=>window.__us?.session?.lobby)).toBeNull();
    await p.evaluate(()=>{
      const proto=Object.getPrototypeOf(window.__us.session.game);
      window.pasoEnsayo=proto.step;
      proto.step=function(dt,input){if(!this.state.ensayoRebote)return window.pasoEnsayo.call(this,dt,input);};
    });
  }
  for(const p of [host,guest]) await p.keyboard.press('Enter');
  await expect.poll(()=>guest.evaluate(()=>window.__us.session.game.state.phase),{timeout:15000}).toBe('oleada');

  // Esta es la única inyección de actores/estructura; el invitado nunca crea, escribe ni escoge el arco.
  await host.evaluate(()=>{
    const g=window.__us.session.game;
    for(let y=3;y<g.map.h-3;y++) for(let x=3;x<g.map.w-5;x++){
      if(![-1,0,1,2,3].every(dx=>[-1,0,1].every(dy=>!!g.map.buildable[g.map.idx(x+dx,y+dy)])) ||
        [...g.state.players,...g.state.zombies].some(a=>Math.hypot(a.x-x,a.y-y)<6)) continue;
      const l=g.spawnZombie('bruto',x+.01,y+.01);g.spawnZombie('corredor',x+.5,y+.5);
      g.state.pieces[g.map.idx(x+1,y)]={kind:'barricada',hp:10000,owner:0};
      if(!g.iniciarEnsayoRebote(l.id,1,0,{x:x+3,y})) throw Error('No inició el ensayo');
      return;
    }
    throw Error('Sin zona libre para el encuentro');
  });
  for(const [ticks,fase,cargada] of [[0,'aviso',true],[76,'vuelo',true],[16,'retorno',false]]){
    await advance(host,ticks);
    const expected=await read(host);expect(expected.arco.fase).toBe(fase);expect(expected.bobina.cargada).toBe(cargada);
    await expect.poll(()=>read(guest),{timeout:12000}).toEqual(expected);
  }
  const last=await read(host),id=await guest.evaluate(()=>window.__us.session.myId);
  await host.locator('#pauseSwitch').click();await host.locator('#leaveMatch').click();await expect(host.locator('#local')).toBeVisible();
  await expect.poll(()=>guest.evaluate(()=>window.__us.session?.mySlot),{timeout:15000}).toBe(0);
  expect(await guest.evaluate(()=>({id:window.__us.session.myId,room:window.__us.session.room}))).toEqual({id,room});
  expect(await read(guest)).toEqual(last);
  await advance(guest,last.arco.tick);
  const end=await read(guest);expect(end.arco.fase).toBe('cancelado');expect(end.arco.tick).toBe(0);expect(end.bobina.cargada).toBe(false);
  expect(errors).toEqual([]);
});
