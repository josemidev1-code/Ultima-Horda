import { expect, test } from '@playwright/test';

const state = page => page.evaluate(() => {
  const s=window.__us?.session?.game?.state;
  return s ? { phase:s.phase, wave:s.wave, players:s.players.length, remaining:s.zombies.length+s.spawnQueue.length } : null;
});

test('dos páginas comparten estado al entrar por código y comenzar la oleada',async ({page:host,context})=>{
  // Mismo perfil: BroadcastChannel no cruza perfiles ni requiere servicio externo.
  // Ventanas distintas para no suspender el bucle del anfitrión al introducir el código.
  const cdp=await context.newCDPSession(host);
  const {targetInfo}=await cdp.send('Target.getTargetInfo');
  const [guest]=await Promise.all([
    context.waitForEvent('page'),
    cdp.send('Target.createTarget',{url:'about:blank',newWindow:true,browserContextId:targetInfo.browserContextId}),
  ]);
  await cdp.detach();
  const errors=[];
  for(const p of [host,guest]) {
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',e=>{ if(e.type()==='error') errors.push(e.text()); });
    await p.goto('/');
  }
  // La selección local del invitado no debe sustituir el plano de la sala.
  await guest.locator('[data-map="hospital"]').click();
  await host.locator('[data-map="muelle"]').click();
  await host.getByRole('button',{name:'Crear sala con este mapa'}).click();
  const room=await host.locator('[data-room]').textContent();
  await expect(host.locator('[data-slot="1"] [data-presence]')).toHaveText('Sin conectar');
  expect(room?.trim()).toMatch(/^[A-Z2-9]{5}$/);
  // En Chromium headless, escribir en una ventana sin foco puede no alcanzar el campo.
  // Carga el código y ejecuta el evento de input real (incluida la normalización de la app).
  const code=guest.locator('#code');
  await code.evaluate((input, value) => {
    input.value=value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
  },room.trim());
  await expect(code).toHaveValue(room.trim());
  await guest.getByRole('button',{name:'Unirse',exact:true}).click();
  await expect(guest.locator('[data-room]')).toHaveText(room.trim(), {timeout:20_000});
  await expect(host.locator('[data-slot="1"] [data-presence]')).toHaveText('No listo');
  await host.locator('#lobbyReady').click();
  await expect(guest.locator('[data-slot="0"] [data-presence]')).toHaveText('Listo');
  await expect(guest.locator('[data-slot="1"] [data-presence]')).toHaveText('No listo');
  for(const p of [host,guest]) {
    expect(await p.evaluate(()=>window.__us.session.game.state.time)).toBe(0);
  }
  await guest.locator('#lobbyReady').click();
  for(const p of [host,guest]) await expect(p.locator('#lobbyReady')).toHaveCount(0);
  for(const p of [host,guest]) {
    await expect.poll(async()=> (await state(p))?.players,{timeout:18_000}).toBe(2);
    await expect(p.locator('#wing')).toBeVisible();
  }
  const plano = page => page.evaluate(() => {
    const { cfg, map } = window.__us.session.game;
    return { id:cfg.mapa.id, obstacles:cfg.mapa.obstaculos, gates:map.gates };
  });
  const planoCompartido = await plano(host);
  expect(planoCompartido.id).toBe('muelle');
  expect(planoCompartido.obstacles.length).toBeGreaterThan(0);
  expect(await plano(guest)).toEqual(planoCompartido);
  const forecast=await host.locator('#phase small').first().textContent();
  await expect(guest.locator('#phase small').first()).toHaveText(forecast);
  const count=Number(forecast?.match(/(\d+) zombis/)?.[1]);
  expect(count).toBeGreaterThan(0);
  const roster = page => page.locator('#phase .wave-roster li').evaluateAll(nodes =>
    nodes.map(n => [n.dataset.threat, Number(n.dataset.count)]));
  const composition = await roster(host);
  expect(composition.reduce((sum, [, quantity]) => sum + quantity, 0)).toBe(count);
  expect(await roster(guest)).toEqual(composition);
  await host.keyboard.press('Enter');
  await guest.keyboard.press('Enter');
  for(const p of [host,guest]) {
    await expect.poll(()=>state(p),{timeout:20_000}).toEqual({phase:'oleada',wave:0,players:2,remaining:count});
    await expect(p.locator('#phase')).toContainText(`Quedan ${count} zombis`);
    await expect(p.locator('.wave-roster')).toHaveCount(0);
    const spawned = await p.evaluate(() => {
      const {zombies,spawnQueue}=window.__us.session.game.state;
      return [...spawnQueue,...zombies.map(z=>z.kind)];
    });
    for(const [kind, quantity] of composition) expect(spawned.filter(z=>z===kind)).toHaveLength(quantity);
    expect(await p.evaluate(()=>window.__us.renderer.renderer.getContext().getError())).toBe(0);
  }
  // La pausa de un jugador no frena a su compañero ni pierde una victoria autenticada por el anfitrión.
  await host.locator('#pauseSwitch').click();
  await expect(host.locator('#resume')).toBeVisible();
  const before=await guest.evaluate(()=>window.__us.session.game.state.time);
  await expect.poll(()=>guest.evaluate(()=>window.__us.session.game.state.time)).toBeGreaterThan(before);
  await host.evaluate(()=>{window.__us.session.game.state.phase='victoria'});
  await expect(host.locator('.mission-result h1')).toContainText('A SALVO');
  await expect(host.locator('.endstars')).toHaveText('★★★');
  expect(errors).toEqual([]);
});

test('pausa real para una partida local y reanuda el mismo reloj', async ({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Jugar en local'}).click();
  const clock=()=>page.evaluate(()=>window.__us?.session?.game?.state.time);
  await expect.poll(clock).toBeGreaterThan(0);
  await page.locator('#pauseSwitch').click();
  await expect(page.locator('#resume')).toBeVisible();
  const start=await clock();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  expect(await clock()).toBe(start);
  await page.locator('#resume').click();
  await expect.poll(clock).toBeGreaterThan(start);
});
