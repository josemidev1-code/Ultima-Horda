import {expect,test} from '@playwright/test';
const foto=p=>p.evaluate(()=>{
  const s=window.__us?.session;
  return s&&{fase:s.resultado, scrap:s.game.state.scrap, arco:s.game.state.ensayoRebote?.arco.fase, bobina:s.game.state.ensayoRebote?.bobina};
});
async function abrir(page,carril){
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await page.goto('/');
  const perfil=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('ultima-senal'))));
  const previo=await perfil();
  await page.getByText('Zona de pruebas',{exact:true}).click();
  await page.locator('#rebote-'+carril).click();
  await expect.poll(async()=> (await foto(page))?.fase).toBe('preparacion');
  await page.waitForFunction(()=>window.__us.renderer.viewMode==='top');
  await expect(page.getByText('Reto local · un intento · carril '+carril,{exact:true})).toBeVisible();
  await expect(page.locator('[data-k="escopeta"]')).toBeHidden();
  await expect(page.locator('[data-k="pistola"]')).toBeVisible();
  await expect(page.locator('[data-k="barricada"]')).toBeVisible();
  return {errores,previo,perfil};
}
async function presupuestoEncuadre(p,vista){
  await p.waitForFunction(vista=>window.__us.renderer.viewMode===vista&&window.__us.renderer.renderer.info.render.calls>0,vista);
  const datos=await p.evaluate(()=>{const i=window.__us.renderer.renderer.info.render;return {calls:i.calls,tris:i.triangles};});
  expect(datos.calls).toBeLessThanOrEqual(200);
  expect(datos.tris).toBeLessThanOrEqual(300000);
  if(process.env.REBOTE_CAPTURA)console.info(vista,datos);
}
async function barrera(p,y){
  await p.keyboard.press('4');
  await expect(p.locator('#kitName')).toHaveText('Barricada');
  const celda=await p.evaluate(y=>window.__us.cellToScreen(9,y),y);
  await p.mouse.click(celda.x,celda.y);
  await expect.poll(async()=> (await foto(p))?.scrap).toBe(105);
}
test('construye en norte, monta la bobina y gana sin tocar el perfil',async({page})=>{
  const {errores,previo,perfil}=await abrir(page,'norte');
  await barrera(page,8);
  await page.keyboard.press('b');
  await expect.poll(async()=> (await foto(page))?.scrap).toBe(85);
  await presupuestoEncuadre(page,'top');
  await page.keyboard.press('c');
  await presupuestoEncuadre(page,'fps');
  await page.keyboard.press('c');
  await page.waitForFunction(()=>window.__us.renderer.viewMode==='top');
  await page.keyboard.press('Enter');
  if(process.env.REBOTE_CAPTURA){
    await page.waitForFunction(()=>window.__us?.session?.resultado==='vuelo');
    await page.screenshot({path:process.env.REBOTE_CAPTURA,animations:'disabled'});
  }
  await expect(page.getByRole('heading',{name:'Salto interceptado'})).toBeVisible({timeout:15000});
  expect((await foto(page))?.bobina?.cargada).toBe(false);
  await page.waitForFunction(()=>{
    const r=window.__us.renderer, id=window.__us.session.idLanzador;
    const ancla=r.anclaLanzadorEnsayo(id), original=r.scene.getObjectByName('ensayo-rebotador-original');
    return !!(ancla&&!ancla.visible&&original?.visible&&original.parent===ancla.parent);
  });
  await page.locator('#rebote-menu').click();
  await expect(page.locator('#local')).toBeVisible();
  expect(await perfil()).toEqual(previo);
  expect(errores).toEqual([]);
});
test('en sur, dejar pasar el salto pierde; reintentar no arrastra el montaje',async({page})=>{
  const {errores}=await abrir(page,'sur');
  await barrera(page,12);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{name:'El corredor cruzó la defensa'})).toBeVisible({timeout:15000});
  await page.locator('#rebote-repetir').click();
  await expect.poll(async()=> (await foto(page))?.scrap).toBe(120);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{name:'No hubo un salto legal'})).toBeVisible({timeout:15000});
  expect(errores).toEqual([]);
});
test('apuntar al lanzador y disparar con ratón cancela el aviso',async({page})=>{
  const {errores}=await abrir(page,'norte');
  await barrera(page,8);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>window.__us?.session?.resultado==='aviso');
  const target=await page.evaluate(()=>{
    const u=window.__us, s=u.session.game.state, z=s.zombies.find(z=>z.id===s.ensayoRebote.arco.lanzador);
    const v=u.renderer.project(z.x,z.y), canvas=document.querySelector('#scene');
    return {x:(v.x+1)*canvas.clientWidth/2,y:(1-v.y)*canvas.clientHeight/2};
  });
  await page.mouse.move(target.x,target.y);
  await page.mouse.down();
  try{await expect(page.getByRole('heading',{name:'Salto interrumpido'})).toBeVisible({timeout:10000});}
  finally{await page.mouse.up();}
  expect(errores).toEqual([]);
});
