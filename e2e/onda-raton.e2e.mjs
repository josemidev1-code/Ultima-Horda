import { test, expect } from '@playwright/test';

function recogeErrores(page){
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errores.push(m.text())});
  return errores;
}
const entra=async p=>{
  await p.locator('[data-do=solo]').click();
  await p.waitForFunction(()=>window.ondaBrava?.leer().state?.time>.08);
};
const jugador=p=>p.evaluate(()=>window.ondaBrava.leer().state.crew[0]);
const pantalla=(p,vista)=>p.waitForFunction(v=>window.ondaBrava.leer().screen===v,vista,{timeout:10_000});

test('Onda Brava · teclado, rueda, ráfaga y botones simultáneos del ratón', async({page})=>{
  const errores=recogeErrores(page);
  await page.goto('/');
  await page.locator('[data-do=rooms]').click();
  await page.locator('#roomCode').fill('VALLE');
  await page.keyboard.press('Escape');
  await pantalla(page,'menu');
  await page.locator('[data-do=settings]').click();
  await page.locator('[data-config=sensitivity]').focus();
  await page.keyboard.press('Escape');
  await pantalla(page,'menu');
  await entra(page);
  await expect(page.locator('#pop')).toContainText('defiende la radio');
  await page.waitForFunction(()=>document.pointerLockElement?.id==='scene',null,{timeout:5000});
  // Abrir una caja habilita el cambio entre el Lanzadiscos y Bajo Boom.
  const avanzar=async(k,cond)=>{
    await page.keyboard.down(k);
    try{await page.waitForFunction(cond,null,{timeout:12_000})}
    finally{await page.keyboard.up(k)}
  };
  await avanzar('a',()=>window.ondaBrava.leer().state.crew[0].x<=-9.87);
  await avanzar('w',()=>window.ondaBrava.leer().state.crew[0].z<=-15.35);
  await expect(page.locator('#phaseHint')).toContainText('El disco');
  await expect(page.locator('#prompt')).toContainText('Abrir');
  await page.keyboard.press('e');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.crew[0].vinyl>=0);
  await expect(page.locator('#phaseHint')).toContainText('Lleva el disco');
  await expect(page.locator('#tip')).toContainText('El disco');
  await page.keyboard.press('r');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.track>=0);
  await page.mouse.wheel(0,120);
  await expect(page.locator('#weapon')).toContainText('Bajo Boom');
  await page.mouse.wheel(0,-120);
  await expect(page.locator('#weapon')).toContainText('Lanzadiscos');
  const origen=await jugador(page);
  await page.mouse.move(380,285,{steps:4});
  await page.mouse.move(460,266,{steps:4});
  await expect.poll(async()=>Math.abs((await jugador(page)).yaw-origen.yaw)).toBeGreaterThan(.1);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.phase==='noche');
  await page.mouse.down();
  await page.waitForFunction(()=>window.ondaBrava.leer().state.crew[0].shoots>=1);
  await page.mouse.down({button:'right'});
  await page.mouse.up({button:'right'});
  await page.mouse.down({button:'middle'});
  await page.mouse.up({button:'middle'});
  await page.waitForFunction(()=>{
    const p=window.ondaBrava.leer().state.crew[0];
    return p.horn>0&&p.ping>0&&p.shoots>=3;
  },null,{timeout:4000});
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await pantalla(page,'resume');
  await page.waitForFunction(()=>!document.pointerLockElement);
  const pausa=await jugador(page);
  await page.keyboard.press('p');
  await pantalla(page,'juego');
  await page.waitForTimeout(480);
  expect((await jugador(page)).shoots).toEqual(pausa.shoots);
  expect(errores).toEqual([]);
});

test('Onda Brava · el primer día enseña a mirar y a encontrar el disco antes de sugerir Intro', async({page})=>{
  await page.goto('/');
  await entra(page);
  await expect(page.locator('#tip')).toContainText('Gira la cámara');
  await expect(page.locator('#phaseHint')).toContainText('WASD');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.era>8.1);
  await expect(page.locator('#tip')).toContainText('Ver discos en el mapa');
  await expect(page.locator('#tip')).not.toContainText('Intro');
  await page.keyboard.press('Tab');
  await expect(page.locator('#map')).toHaveClass(/expanded/);
  await page.keyboard.press('Tab');
  await expect(page.locator('#map')).not.toHaveClass(/expanded/);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>window.ondaBrava.leer().state.phase==='noche');
  await expect(page.locator('#tip')).toContainText('Clic derecho',{timeout:14000});
});

test('Onda Brava · el aula virtual impide capturar el ratón y consultar el mando', async({page})=>{
  const errores=recogeErrores(page);
  await page.route('**/centro.html',r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><meta charset="utf-8"><style>body{margin:0}</style>'+
    '<iframe src="/" width="740" height="550" allow="gamepad \'none\'" sandbox="allow-scripts allow-same-origin"></iframe>'}));
  await page.goto('/centro.html');
  const juego=page.frames()[1];
  await entra(juego);
  await expect(juego.locator('#tip')).toContainText('Arrastra');
  await page.mouse.move(325,276);
  await page.mouse.down();
  await page.mouse.move(434,236,{steps:6});
  await page.mouse.up();
  await expect.poll(async()=>(await jugador(juego)).yaw).toBeGreaterThan(.29);
  expect(await juego.evaluate(()=>document.pointerLockElement===null)).toBe(true);
  await page.keyboard.press('p');
  await pantalla(juego,'resume');
  await page.keyboard.press('p');
  await pantalla(juego,'juego');
  const inicial=await jugador(juego);
  await page.keyboard.down('ArrowLeft');
  await juego.waitForFunction(a=>window.ondaBrava.leer().state.crew[0].yaw<a-.1,inicial.yaw);
  await page.keyboard.up('ArrowLeft');
  expect(errores).toEqual([]);
});
