import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 960, height: 660 }, { width: 390, height: 844 }, { width: 667, height: 375 }, { width: 568, height: 320 }, { width: 844, height: 390 }]) {
  test(`parte del Patio en preparación: ${viewport.width}×${viewport.height}`, async ({ browser }) => {
    const mobile = viewport.width < 900;
    const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('/');
      await page.getByRole('button', { name: 'Jugar en local' }).click();
      const roster = page.getByRole('list', { name: 'Composición de la oleada' });
      await expect(roster).toBeVisible();
      await expect(roster.getByText('Comunes')).toBeVisible();
      await expect(roster.getByText('Lanzador')).toHaveCount(0);

      // Coloca el escenario de comprobación en la cuarta preparación, sin fabricar la cola.
      await page.evaluate(() => {
        const { game } = window.__us.session;
        if (game.cfg.mapa.id !== 'emisora') throw Error('Se esperaba el Patio');
        game.state.wave = 3;
      });
      await expect(roster.locator('[data-threat="lanzador"]')).toHaveText('1 Lanzador');
      await expect(roster.locator('[data-threat="hinchado"]')).toHaveCount(0);
      const overlaps = await page.evaluate(() => {
        const phase = document.querySelector('#phase');
        const readout = document.querySelector('.readout');
        const phaseBox = phase.getBoundingClientRect();
        const readoutBox = readout.getBoundingClientRect();
        return phaseBox.left < 0 || phaseBox.right > innerWidth ||
          (phaseBox.left < readoutBox.right && phaseBox.right > readoutBox.left &&
           phaseBox.top < readoutBox.bottom && phaseBox.bottom > readoutBox.top) ||
          [...phase.querySelectorAll('li')].some(li => {
            const box = li.getBoundingClientRect();
            return box.left < phaseBox.left || box.right > phaseBox.right;
          });
      });
      expect(overlaps).toBe(false);
      if (mobile) {
        await expect(page.locator('.field-touch-hint')).toContainText('Usar: colocar');
        await expect(page.locator('.field-desktop-hint')).toBeHidden();
      }
      if (viewport.height < 400) {
        await expect(page.locator('#kit')).toBeVisible();
        const intersects = await page.evaluate(() => {
          const box = document.querySelector('#kit').getBoundingClientRect();
          return ['#phase','.touch-stick','.touch-actions','#toolbar'].some(selector => {
            const other = document.querySelector(selector).getBoundingClientRect();
            return box.left < other.right && other.left < box.right &&
              box.top < other.bottom && other.top < box.bottom;
          });
        });
        expect(intersects).toBe(false);
      }
      if (process.env.PARTE_CAPTURAS) await page.screenshot({path:`${process.env.PARTE_CAPTURAS}/parte-${viewport.width}.png`});

      if (mobile) await page.locator('[data-act="ready"]').tap();
      else await page.keyboard.press('Enter');
      await expect(roster).toHaveCount(0);
      await expect(page.locator('#phase')).toContainText('OLEADA 4');
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
