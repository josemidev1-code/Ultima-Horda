import {expect,test} from '@playwright/test';
const tiro=(page,id)=>page.locator('#'+id);
async function abrir(page){
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await page.goto('/herramientas/laboratorio-eco/');
  await page.locator('#iniciar').click();
  await expect(page.locator('#cartuchos')).toContainText('2 / 2');
  return errores;
}
test('concentra dos disparos y confirma la descarga en el mismo blanco',async({page})=>{
  const errores=await abrir(page), izquierda=tiro(page,'izq'), receptor=page.locator('#receptor');
  await expect(receptor).toHaveAttribute('data-modelo','cargado');
  await izquierda.click();
  await expect(izquierda).toHaveAttribute('data-marca','abierta');
  await expect(receptor).toHaveAttribute('data-senal','marca');
  await expect(page.locator('#cartuchos')).toContainText('1 / 2');
  await expect(izquierda).toHaveAttribute('aria-disabled','false');
  await page.keyboard.press('1');
  await expect(izquierda).toHaveAttribute('data-marca','cerrada');
  await expect(receptor).toHaveAttribute('data-senal','eco');
  await expect(page.locator('#status')).toContainText('¡Descarga!');
  await expect(page.locator('#cartuchos')).toContainText('0 / 2');
  expect(errores).toEqual([]);
});
test('repartir, fallar o dejar caducar la marca no concede descarga',async({page})=>{
  const errores=await abrir(page), izquierda=tiro(page,'izq'), derecha=tiro(page,'der'), centro=tiro(page,'centro');
  await izquierda.click();await expect(izquierda).toHaveAttribute('data-marca','abierta');
  await expect(derecha).toHaveAttribute('aria-disabled','false');
  await derecha.click();
  await expect(page.locator('#status')).toContainText('Sin descarga');
  await expect(derecha).toHaveAttribute('data-marca','abierta');
  await page.locator('#repetir').click();
  await expect(page.locator('#cartuchos')).toContainText('2 / 2');
  await centro.click();
  await expect(page.locator('#status')).toContainText('sin acertar');
  await expect(page.locator('#cartuchos')).toContainText('1 / 2');
  await page.locator('#repetir').click();
  await derecha.click();
  await expect(derecha).toHaveAttribute('data-marca','abierta');
  await expect(derecha).toHaveAttribute('data-marca','ninguna',{timeout:8500});
  await expect(page.locator('#status')).toContainText('Se borró la marca');
  await derecha.click();
  await expect(page.locator('#status')).toContainText('Sin descarga');
  expect(errores).toEqual([]);
});
