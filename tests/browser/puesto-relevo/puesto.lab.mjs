import {expect,test} from '@playwright/test';

for(const salida of ['cesión','cierre'])test('dos puestos continúan con '+salida,async({page:a,context})=>{
 await a.goto('/herramientas/laboratorio-relevo/');
 const otra=context.waitForEvent('page');await a.getByRole('link').click();
 const b=await otra;
 await expect(a.locator('#rol')).toContainText('AL MANDO');
 await expect(b.locator('#hud')).toContainText('Chatarra 120');
 const reloj=await b.locator('#reloj').innerText();expect(reloj).toMatch(/oleada · Tick 60/);
 await b.getByRole('button',{name:'Tomar mando'}).click();
 await expect(b.locator('#mensaje')).toContainText('Aún manda');
 await expect(b.locator('#comprar')).toBeDisabled();
 await a.locator('#comprar').dblclick({force:true});
 for(const p of [a,b])await expect(p.locator('#hud')).toHaveText('Chatarra 105 · Barricadas 1 · Época 0');
 // Mismo enlace, pero distinto documento: no recibe el estado ni puede adoptar.
 if(process.env.PUESTO_ANTES&&salida==='cesión')await a.screenshot({path:process.env.PUESTO_ANTES});
 const espectador=await context.newPage();await espectador.goto(b.url());
 await expect(espectador.locator('#tomar')).toBeDisabled();
 if(salida==='cesión'){await a.locator('#ceder').click();await expect(a.locator('#rol')).toContainText('SIN MANDO');}
 else await a.close();
 await b.locator('#tomar').click();
 await expect(b.locator('#hud')).toHaveText('Chatarra 105 · Barricadas 1 · Época 1');
 await expect(b.locator('#oeste')).toHaveClass('lleno');
 await b.locator('#comprar').focus();await b.keyboard.press('Enter');
 for(const p of salida==='cesión'?[a,b]:[b]){
  await expect(p.locator('#hud')).toHaveText('Chatarra 90 · Barricadas 2 · Época 1');
  await expect(p.locator('#reloj')).toHaveText(reloj);
  await expect(p.locator('#este')).toHaveClass('lleno');await expect(p.locator('#comprar')).toBeDisabled();
 }
 if(process.env.PUESTO_CAPTURA&&salida==='cesión')await b.screenshot({path:process.env.PUESTO_CAPTURA});
 await expect(espectador.locator('#comprar')).toBeDisabled();
});
