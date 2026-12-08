import { expect, test } from '@playwright/test';

const state = page => page.evaluate(() => {
  const s=window.__us?.session?.game?.state;
  return s ? { phase:s.phase, wave:s.wave, players:s.players.length, remaining:s.zombies.length+s.spawnQueue.length } : null;
});

test('dos páginas comparten estado al entrar por código y comenzar la oleada',async ({page:host,context})=>{
  // Mismo perfil: BroadcastChannel no cruza perfiles ni requiere servicio externo.
  const guest=await context.newPage();
  const errors=[];
  for(const p of [host,guest]) {
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',e=>{ if(e.type()==='error') errors.push(e.text()); });
    await p.goto('/');
  }
  await host.getByRole('button',{name:'Crear sala con este mapa'}).click();
  const room=await host.locator('#net .code').textContent();
  expect(room?.trim()).toMatch(/^[A-Z2-9]{5}$/);
  await guest.locator('#code').fill(room.trim());
  await guest.getByRole('button',{name:'Unirse',exact:true}).click();
  for(const p of [host,guest]) {
    await expect.poll(async()=> (await state(p))?.players,{timeout:18_000}).toBe(2);
    await expect(p.locator('#wing')).toBeVisible();
  }
  const forecast=await host.locator('#phase small').first().textContent();
  await expect(guest.locator('#phase small').first()).toHaveText(forecast);
  const count=Number(forecast?.match(/(\d+) zombis/)?.[1]);
  expect(count).toBeGreaterThan(0);
  await host.keyboard.press('Enter');
  await guest.keyboard.press('Enter');
  for(const p of [host,guest]) {
    await expect.poll(()=>state(p),{timeout:20_000}).toEqual({phase:'oleada',wave:0,players:2,remaining:count});
    await expect(p.locator('#phase')).toContainText(`Quedan ${count} zombis`);
    expect(await p.evaluate(()=>window.__us.renderer.renderer.getContext().getError())).toBe(0);
  }
  expect(errors).toEqual([]);
});
