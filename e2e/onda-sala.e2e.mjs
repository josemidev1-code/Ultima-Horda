import { expect, test } from '@playwright/test';
import { join } from 'node:path';

// Dos ventanas del mismo perfil y origen para usar BroadcastChannel sin servicios externos.
async function secondWindow(context, page) {
  const cdp = await context.newCDPSession(page);
  try {
    const { targetInfo } = await cdp.send('Target.getTargetInfo');
    const [guest] = await Promise.all([
      context.waitForEvent('page'),
      cdp.send('Target.createTarget', {
        url: 'about:blank', newWindow: true, browserContextId: targetInfo.browserContextId,
      }),
    ]);
    return guest;
  } finally {
    await cdp.detach();
  }
}

// Solo observamos copias. Tanto la partida como el reloj avanzan con entradas reales.
const read = page => page.evaluate(() => window.ondaBrava.leer());
const check = (page, select) => expect.poll(async () => {
  const snapshot = await read(page);
  if (!snapshot.state) throw Error('Se perdió la partida. Pantalla actual ' + snapshot.screen);
  return select(snapshot);
}, { timeout: 12_000 });
const button = (page, action) => page.locator('[data-do="' + action + '"]');

async function capture(page, name) {
  const dir = process.env.ONDA_SALA_CAPTURAS;
  if (dir) await page.screenshot({ path: join(dir, name + '.png'), timeout: 10_000 });
}

async function joinRoom(page, code) {
  await page.bringToFront();
  await button(page, 'rooms').click();
  const field = page.locator('#roomCode');
  await field.fill(code.toLowerCase());
  await expect(field).toHaveValue(code);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

const cases = [
  { mode: 'host', capacity: 8, label: 'grupo, relevo por el menú y reentrada con código' },
  { mode: 'duo', capacity: 2, label: 'dúo, relevo al cerrar la ventana en plena noche' },
];

for (const { mode, capacity, label } of cases) test('Onda Brava · ' + label, async ({ context, page: host }) => {
  test.setTimeout(120_000);
  const guest = await secondWindow(context, host);
  const pages = [host, guest];
  const screenshot = (page, name) => capture(page, (mode === 'duo' ? 'duo-' : '') + name);
  const errors = [];
  for (const page of pages) {
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  }

  const code = await test.step('Crear una sala de ' + capacity + ' plazas y entrar por código', async () => {
    await Promise.all(pages.map(page => page.goto('./', { waitUntil: 'domcontentloaded', timeout: 20_000 })));
    for (const page of pages) await expect(button(page, 'rooms')).toBeVisible({ timeout: 30_000 });
    await host.bringToFront();
    await screenshot(host, '01-portada');
    await button(host, 'rooms').click();
    await button(host, mode).click();
    await expect(button(host, 'launch')).toBeVisible({ timeout: 20_000 });
    const room = (await host.locator('.code').innerText()).trim();
    expect(room).toMatch(/^[A-Z2-9]{5}$/);
    await joinRoom(guest, room);
    for (const page of pages) {
      await expect(page.locator('.roster .member')).toHaveCount(capacity, { timeout: 15_000 });
      await expect(page.locator('.roster .member:not(.vacant)')).toHaveCount(2);
      await expect(page.locator('.code')).toHaveText(room);
      expect((await read(page)).state.time).toBe(0);
    }
    await expect(button(guest, 'launch')).toHaveCount(0);
    await screenshot(host, '02-grupo');
    return room;
  });

  await test.step('Moverse y marcar desde el anfitrión, saltar y construir desde el invitado', async () => {
    await host.bringToFront();
    await button(host, 'launch').click();
    for (const page of pages) {
      await expect(page.locator('#clock')).toContainText('Día 1', { timeout: 15_000 });
      await expect(page.locator('#team')).toHaveText('2 · ' + code);
    }
    const start = await read(host);
    expect(start).toMatchObject({ host: true, slot: 0 });
    expect(await read(guest)).toMatchObject({ host: false, slot: 1, state: { seed: start.state.seed } });

    const leftOfSpawn = start.state.crew[0].x - .4;
    await host.keyboard.down('a');
    try {
      await check(host, d => d.state.crew[0].x).toBeLessThan(leftOfSpawn);
    } finally {
      await host.keyboard.up('a');
    }
    await check(guest, d => d.state.crew[0].x).toBeLessThan(leftOfSpawn);
    await host.keyboard.press('v');
    await check(guest, d => d.state.crew[0].ping).toBeGreaterThan(0);

    await guest.bringToFront();
    await guest.keyboard.press('Space');
    await check(host, d => d.state.crew[1].z).toBeLessThan(start.state.crew[1].z - 2);
    await expect(guest.locator('#prompt')).toContainText('Montar muelle');
    await guest.keyboard.press('e');
    await guest.keyboard.press('f');
    for (const page of pages) {
      await check(page, d => d.state.fields[0]).toMatchObject({ kind: 0, level: 1, owner: 1 });
      await check(page, d => d.state.crew[1].shoots).toBeGreaterThan(0);
      await expect(page.locator('#cells')).toHaveText('0');
    }
    await screenshot(guest, '03-muelle');
  });

  await test.step('Con un solo Intro sigue siendo de día, con ambos comienza la noche', async () => {
    await guest.keyboard.press('Enter');
    await expect(guest.locator('#phaseHint')).toContainText('Esperando al equipo');
    await check(host, d => [d.state.phase, d.state.crew[0].ready, d.state.crew[1].ready])
      .toEqual(['dia', false, true]);
    await host.bringToFront();
    // Chrome puede soltar el puntero al cambiar de ventana y abrir el menú de sala.
    if ((await read(host)).screen === 'resume') await host.locator('.wide[data-do="resume"]').click();
    await host.keyboard.press('Enter');
    for (const page of pages) {
      await expect(page.locator('#clock')).toContainText('Noche 1', { timeout: 12_000 });
      await check(page, d => d.state.mobs.length).toBeGreaterThan(1);
    }
    await screenshot(host, '04-noche');
  });

  const previous = await test.step('Salir y mantener la misma horda en movimiento', async () => {
    const before = (await read(host)).state;
    expect(before.mobs.length).toBeGreaterThan(0);
    if (mode === 'duo') {
      await host.close({ runBeforeUnload: true });
    } else {
      await host.keyboard.press('p');
      await button(host, 'confirm').click();
      await button(host, 'quit').click();
      await expect(button(host, 'rooms')).toBeVisible();
    }
    await check(guest, d => d.host).toBe(true);
    await expect(guest.locator('#team')).toHaveText('1 · ' + code);
    const after = await read(guest);
    expect(after).toMatchObject({
      slot: 1, code, screen: 'juego',
      state: { phase: 'noche', seed: before.seed, round: before.round },
    });
    expect(after.state.crew[0].online).toBe(false);
    expect(after.state.fields[0]).toMatchObject({ level: 1, owner: 1 });
    const survivor = before.mobs[0];
    expect(after.state.mobs.map(m => m.id)).toContain(survivor.id);
    await check(guest, d => d.state.time).toBeGreaterThan(before.time + .2);
    await check(guest, d => d.state.mobs.find(m => m.id === survivor.id)?.z).toBeGreaterThan(survivor.z);
    await screenshot(guest, '05-relevo');
    return after.state;
  });

  if (mode === 'host') await test.step('Volver a la misma noche como invitado y enviar disparos al nuevo anfitrión', async () => {
    await joinRoom(host, code);
    // El HUD anterior permanece oculto hasta que el navegador procesa la nueva partida.
    await expect(host.locator('#clock')).toBeVisible({ timeout: 15_000 });
    await expect(host.locator('#clock')).toContainText('Noche 1');
    expect((await read(host)).slot).toBe(0);
    for (const page of pages) {
      await expect(page.locator('#team')).toHaveText('2 · ' + code);
      const current = await read(page);
      expect(current).toMatchObject({ host: page === guest, code, state: { seed: previous.seed, phase: 'noche' } });
      expect(current.state.time).toBeGreaterThan(previous.time);
      expect(current.state.mobs.some(m => previous.mobs.some(old => old.id === m.id))).toBe(true);
    }
    const shots = (await read(guest)).state.crew[0].shoots;
    await host.keyboard.press('f');
    await check(guest, d => d.state.crew[0].shoots).toBeGreaterThan(shots);
    await screenshot(host, '06-reentrada');
  });
  expect(errors).toEqual([]);
});
