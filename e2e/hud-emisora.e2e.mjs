import { expect, test } from '@playwright/test';

test.use({ viewport:{ width:1366, height:768 } });
test('la consola muestra señal, selección real y cambia al parte de combate', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name:'Jugar en local' }).click();
  const meter = page.getByRole('meter', { name:'Integridad de la radio' });
  await expect(meter).toHaveAttribute('aria-valuenow', '400');
  await expect(page.locator('.field-metrics')).toContainText('Chatarra');
  const phaseCenter = await page.locator('#phase').evaluate(node => {
    const { left, width } = node.getBoundingClientRect();
    return Math.abs(left + width / 2 - innerWidth / 2);
  });
  expect(phaseCenter).toBeLessThan(2);
  const focus = page.locator('#toolbar .slot.active');
  await expect(focus).toHaveAttribute('data-k','pistola');
  await page.keyboard.press('2');
  await expect(focus).toHaveAttribute('data-k','escopeta');
  await expect(focus).toHaveAttribute('aria-current','true');
  await expect(page.locator('#kitName')).toHaveText('Escopeta');
  await page.keyboard.press('1');
  await expect(focus).toHaveAttribute('data-k','pistola');
  await page.keyboard.press('b');
  await expect(page.locator('#kitMode')).toContainText('5');
  await expect(page.locator('#kitName')).toHaveText('Baliza de desvío');
  await page.keyboard.press('1');

  const viewSwitch = page.locator('#viewSwitch');
  await viewSwitch.focus();
  for (let i=0; i<2; i++) {
    const before = await viewSwitch.getAttribute('data-view');
    await page.keyboard.press('Enter');
    await expect(viewSwitch).toHaveAttribute('data-view', before === 'fps' ? 'top' : 'fps', {timeout:15_000});
    await expect(viewSwitch).toBeFocused();
    await expect(page.locator('.wave-roster')).toBeVisible();
  }
  await viewSwitch.evaluate(el => el.blur());

  if (process.env.HUD_CAPTURAS) {
    // Solo fotografía: cuarta preparación con el parte real, no se simula una victoria.
    await page.evaluate(() => { window.__us.session.game.state.wave = 3; });
    await expect(page.locator('[data-threat="lanzador"]')).toBeVisible();
    if (await viewSwitch.getAttribute('data-view') === 'fps') await page.keyboard.press('c');
    await expect(viewSwitch).toHaveAttribute('data-view','top',{timeout:15_000});
    await expect(page.locator('#lockhint')).toBeHidden({timeout:15_000});
    await expect(page.locator('#banners .banner')).toHaveCount(0, {timeout:8_000});
    await page.screenshot({path:`${process.env.HUD_CAPTURAS}/Ultima-Senal-HUD-aplicado.png`});
  }
  await page.keyboard.press('Enter');
  await expect(page.locator('.phase.wave .field-kicker')).toHaveText('DEFENSA DE LA RADIO');
  await expect(page.locator('.phase.wave')).toContainText('Quedan');
  await expect(page.locator('.wave-roster')).toHaveCount(0);

  // Comprueba señal baja y recuperación sin esperar una derrota.
  await page.evaluate(() => { window.__us.session.game.state.radioHp = 100; });
  await expect(meter).toHaveClass(/\blow\b/);
  await expect(page.locator('#hpTxt')).toHaveClass(/\blow\b/);
  await expect(page.locator('#freq')).toContainText('INESTABLE');
  await page.evaluate(() => { window.__us.session.game.state.radioHp = 400; });
  await expect(meter).not.toHaveClass(/\blow\b/);
  expect(errors).toEqual([]);
});
