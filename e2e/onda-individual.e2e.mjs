import { test, expect } from '@playwright/test';

const begin = async page => {
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',e=>{ if(e.type()==='error') issues.push(e.text()) });
  await page.goto('/');
  await page.locator('[data-do=solo]').waitFor();
  return issues;
};
const screen = (page,want) => page.waitForFunction(w=>window.ondaBrava?.leer().screen===w,want);
const checkWebGL = async page => {
  expect(await page.evaluate(()=>document.querySelector('#scene').getContext('webgl2').getError())).toBe(0);
};
const click = (p,name) => p.locator('[data-do="'+name+'"]').first().click();
const state = p=>p.evaluate(()=>window.ondaBrava.leer().state);
const hold = async(p,key,when) => {
  await p.keyboard.down(key);
  try{ await p.waitForFunction(when,undefined,{timeout:8500}) }
  finally{ await p.keyboard.up(key) }
};

test('Onda Brava · cabina, ayuda, ajustes persistentes y mapa a 960 × 540',async({page})=>{
  await page.setViewportSize({width:960,height:540});
  const issues=await begin(page);
  await click(page,'studio');
  await click(page,'look2');
  await click(page,'gun2');
  await expect(page.locator('#panel')).toContainText('Chispero');
  await page.keyboard.press('ArrowRight');
  await click(page,'foes');
  await click(page,'look3');
  await expect(page.locator('#panel')).toContainText('Rey del Ruido');
  await page.keyboard.press('Escape');
  await click(page,'help');
  await expect(page.locator('.help .wide')).toBeInViewport({ratio:.98});
  await page.locator('.help summary').click();
  await expect(page.locator('.tips')).toContainText('Fiebre disco');
  await page.keyboard.press('Escape');
  await click(page,'settings');
  await page.locator('[data-config=quality]').selectOption('aula');
  await page.locator('[data-config=mode]').selectOption('0');
  await page.locator('[data-config=calm]').check();
  await page.reload();
  await click(page,'settings');
  await expect(page.locator('[data-config=quality]')).toHaveValue('aula');
  await expect(page.locator('[data-config=calm]')).toBeChecked();
  await click(page,'back');
  await click(page,'solo');
  await screen(page,'juego');
  expect((await state(page)).mode).toBe(0);
  await page.keyboard.press('F3');
  await expect(page.locator('#metrics')).toContainText('960 × 540');
  await page.keyboard.press('Tab');
  await expect(page.locator('#legend')).toBeVisible();
  expect((await page.locator('#radar').boundingBox()).width).toBeGreaterThan(300);
  await page.keyboard.press('Tab');
  await expect(page.locator('#legend')).toBeHidden();
  await checkWebGL(page);
  expect(issues).toEqual([]);
});

test('Onda Brava · recoge, entrega, construye, pausa de verdad, defiende, pierde y reintenta',async({page})=>{
  const issues=await begin(page);
  await click(page,'solo');
  await screen(page,'juego');
  await hold(page,'a',()=>window.ondaBrava.leer().state.crew[0].x<=-9.87);
  await hold(page,'w',()=>window.ondaBrava.leer().state.crew[0].z<=-15.44);
  await expect(page.locator('#prompt')).toContainText('E');
  await page.keyboard.press('e');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.crew[0].vinyl>=0);
  const loot=await state(page);
  expect(loot.opened).toBe(1);
  expect(loot.spare).toBe(4);
  await page.keyboard.press('r');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.track>=0);
  expect((await state(page)).track).toBe(loot.crew[0].vinyl);
  await page.keyboard.press('2');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.crew[0].weapon===1);
  await hold(page,'w',()=>window.ondaBrava.leer().state.crew[0].z<=-6.75);
  await page.keyboard.press('t');
  await expect(page.locator('#prompt')).toContainText('espuma');
  await page.keyboard.press('e');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.fields.some(f=>f.level===1&&f.kind===1));
  expect((await state(page)).spare).toBe(2);
  await page.keyboard.press('p');
  await screen(page,'resume');
  const stopped=(await state(page)).time;
  await page.waitForTimeout(305);
  expect((await state(page)).time).toBe(stopped);
  expect(await page.evaluate(()=>window.ondaBrava.adelantar(1))).toBe(0);
  await page.keyboard.press('Escape');
  await screen(page,'juego');
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.phase==='noche');
  await page.keyboard.press('g');
  await hold(page,'f',()=>window.ondaBrava.leer().state.crew[0].shoots>0);
  expect((await state(page)).crew[0].horn).toBeGreaterThan(0);
  // Solo se acelera el tramo sin entradas. Se aplican las mismas reglas de 60 Hz.
  for(let n=0;n<40 && (await state(page)).phase==='noche';n++)
    await page.evaluate(()=>window.ondaBrava.adelantar(70));
  await screen(page,'end');
  expect((await state(page)).phase).toBe('derrota');
  await expect(page.locator('.resultActions [data-do=retry]')).toBeInViewport({ratio:.98});
  await click(page,'retry');await screen(page,'juego');
  const game=await state(page);
  expect([game.hp,game.score,game.opened,game.spare,game.track]).toEqual([100,0,0,2,-1]);
  await page.keyboard.press('p');await click(page,'confirm');await click(page,'quit');
  await page.reload();
  await click(page,'records');
  await expect(page.locator('.scoreRows > div')).toHaveCount(1);
  await checkWebGL(page);
  expect(issues).toEqual([]);
});

test('Onda Brava · control táctil y mapa ampliado al girar pantalla',async({browser,baseURL})=>{
  const cx=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
  try{
    const page=await cx.newPage(),issues=await begin(page);
    await page.tap('[data-do=solo]');await screen(page,'juego');
    for(const viewport of [{width:844,height:390},{width:390,height:844}]){
      await page.setViewportSize(viewport);
      await page.tap('[data-act=mapa]');
      await expect(page.locator('#legend')).toBeVisible();
      const bounds=await page.locator('#radar').boundingBox();
      expect(bounds.width).toBeGreaterThan(230);
      expect(bounds.width).toBeLessThan(viewport.width);
      await expect(page.locator('[data-act=fire]')).toBeHidden();
      await page.tap('[data-act=mapa]');
      await expect(page.locator('[data-act=fire]')).toBeInViewport();
    }
    await page.tap('[data-act=listo]');
    await page.waitForFunction(()=>window.ondaBrava.leer().state.phase==='noche');
    await page.tap('[data-act=fire]');
    await page.waitForFunction(()=>window.ondaBrava.leer().state.crew[0].shoots>0);
    await page.tap('[data-act=pause]');await screen(page,'resume');
    await checkWebGL(page);
    expect(issues).toEqual([]);
  }finally{await cx.close()}
});
