import {expect,test} from '@playwright/test';
async function abrir(page){
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await page.goto('/herramientas/laboratorio-baliza/');
  await page.locator('#sitio').selectOption('desvio');
  await page.locator('#iniciar').click();
  return errores;
}
test('emitir en el desvío gana tiempo frente al común pero no al bruto',async({page})=>{
  const errores=await abrir(page);
  await page.waitForFunction(()=>Number(document.querySelector('#mapa').dataset.tick)>=176);
  await page.locator('#pulso').click();
  await expect(page.locator('#status')).toContainText('atrajo al común');
  await expect(page.locator('#status')).toContainText(/El común tardó .* más/,{timeout:16000});
  await expect(page.locator('#tiempo-bruto')).toHaveText('8,07 s · sin pulso: 8,07 s');
  expect(errores).toEqual([]);
});
test('emitir demasiado pronto gasta la única carga y se puede reintentar',async({page})=>{
  const errores=await abrir(page);
  await page.locator('#pulso').click();
  await expect(page.locator('#status')).toContainText('Pulso gastado sin atraer');
  await expect(page.locator('#pulso')).toBeDisabled();
  await expect(page.locator('#status')).toContainText('No ganaste tiempo',{timeout:14000});
  await expect(page.locator('#tiempo-comun')).toHaveText('7,47 s · sin pulso: 7,47 s');
  await page.locator('#repetir').click();
  await expect(page.locator('#mapa')).toHaveAttribute('data-tick','0');
  await expect(page.locator('#mapa')).toHaveAttribute('data-pulso','lista');
  expect(errores).toEqual([]);
});
