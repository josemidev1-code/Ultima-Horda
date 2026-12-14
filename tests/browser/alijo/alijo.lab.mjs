import {test,expect} from '@playwright/test';
test('con teclado gana el alijo real y usa el cohete elegido en la siguiente oleada',async({page})=>{
  const errores=[];page.on('pageerror',e=>errores.push(e.message));
  await page.goto('/herramientas/laboratorio-recompensas/');const inicio=page.getByRole('button',{name:'Empezar oleada'});
  await inicio.focus();await page.keyboard.press('Enter');
  const disparo=page.getByRole('button',{name:'Disparar al más cercano'});
  await expect(disparo).toBeEnabled();await disparo.focus();await page.keyboard.down('Space');
  await expect(page.getByRole('heading',{name:'Alijo ganado · oleada 1'})).toBeVisible({timeout:30000});
  await page.keyboard.up('Space');await expect(inicio).toBeDisabled();
  await page.getByRole('button',{name:/Munición/}).focus();await page.keyboard.press('Enter');
  await expect(page.locator('#inventario')).toContainText('Cohetes 1');await expect(inicio).toBeFocused();
  await page.keyboard.press('Enter');await expect(page.locator('#estado')).toContainText('Oleada 2');
  await page.keyboard.press('3');await expect(page.locator('#arma')).toContainText('bazuca');
  await disparo.focus();await page.keyboard.down('Space');
  await expect(page.locator('#inventario')).toContainText('Cohetes 0');await page.keyboard.up('Space');
  await page.getByRole('button',{name:'Reiniciar guardia'}).focus();await page.keyboard.press('Enter');
  await expect(page.locator('#inventario')).toContainText('Chatarra 0');await expect(page.locator('#alijo')).toBeHidden();
  expect(errores).toEqual([]);
});
