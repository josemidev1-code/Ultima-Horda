import { expect, test } from '@playwright/test';

const sizes = [{width:960,height:660}, {width:390,height:844}, {width:667,height:375},
  {width:568,height:320}, {width:844,height:390}];

async function clearCenter(page) {
  const covers = await page.evaluate(() => {
    const center = {left:innerWidth*.17,right:innerWidth*.83,top:innerHeight*.2,bottom:innerHeight*.67};
    return ['.readout','#phase','#kit','#toolbar','.touch-summary','.touch-equipment','.touch-stick','.touch-actions']
      .filter(s => [...document.querySelectorAll(s)].some(el => {
        if (!el.checkVisibility()) return false;
        const r=el.getBoundingClientRect();
        return r.left<center.right && center.left<r.right && r.top<center.bottom && center.top<r.bottom;
      }));
  });
  expect(covers).toEqual([]);
}

for (const viewport of sizes) {
  test(`parte del Patio en preparación: ${viewport.width}×${viewport.height}`, async ({browser}) => {
    const mobile=viewport.width<900;
    const context=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile});
    try {
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto('/');
      await page.getByRole('button',{name:'Jugar en local'}).click();
      const roster=page.getByRole('list',{name:'Composición de la oleada'});
      const details=page.locator('#touchDetails');
      if (mobile) {
        await expect(details).toBeVisible();
        await expect(roster).toBeHidden();
        await expect(page.locator('#toolbar')).toBeHidden();
        await expect(page.locator('#touchHp')).toHaveText('400 / 400');
        await clearCenter(page);
        await page.locator('[data-act=next]').tap();
        await expect(page.locator('#touchKit')).toHaveText('Escopeta');
        await page.locator('[data-act=prev]').tap();
        await expect(page.locator('#touchKit')).toHaveText('Pistola');
        await details.tap();
        await expect(details).toHaveAttribute('aria-expanded','true');
        await expect(page.locator('#pauseSwitch')).toBeVisible();
        await expect(page.locator('#viewSwitch')).toBeVisible();
      }
      await expect(roster).toBeVisible();
      await expect(roster.getByText('Comunes')).toBeVisible();
      await expect(roster.getByText('Lanzador')).toHaveCount(0);

      // Coloca el escenario en cuarta preparación sin fabricar la cola ni el parte.
      await page.evaluate(() => {
        const {game}=window.__us.session;
        if(game.cfg.mapa.id!=='emisora') throw Error('Se esperaba el Patio');
        game.state.wave=3;
      });
      await expect(roster.locator('[data-threat="lanzador"]')).toHaveText('1 Lanzador');
      await expect(roster.locator('[data-threat="hinchado"]')).toHaveCount(0);

      if (mobile) {
        await expect(page.locator('.field-touch-hint')).toContainText('Usar: colocar');
        await details.tap();
        await expect(details).toHaveAttribute('aria-expanded','false');
        await expect(roster).toBeHidden();
        await clearCenter(page);
        if(process.env.PARTE_CAPTURAS) await page.screenshot({path:`${process.env.PARTE_CAPTURAS}/HUD-movil-${viewport.width}.png`});
        await page.locator('[data-act="ready"]').tap();
        await expect(page.locator('[data-act="ready"]')).toBeHidden();
        await expect(page.locator('[data-act="use"]')).toBeVisible();
        await expect(page.locator('#touchWave')).toContainText('Oleada 4/');
        await expect(page.locator('#touchPhase')).toContainText('zombis');
        await clearCenter(page);
        if(process.env.PARTE_CAPTURAS && viewport.width===667) {
          await page.locator('#banners .banner').first().waitFor({state:'hidden',timeout:10_000});
          await page.waitForFunction(()=>window.__us.session.game.state.zombies.length>0);
          await page.screenshot({path:`${process.env.PARTE_CAPTURAS}/HUD-movil-combate.png`});
        }
      } else {
        await expect(details).toBeHidden();
        await page.keyboard.press('Enter');
        await expect(page.locator('#phase')).toContainText('OLEADA 4');
      }
      await expect(roster).toHaveCount(0);
      expect(errors).toEqual([]);
    } finally { await context.close(); }
  });
}
