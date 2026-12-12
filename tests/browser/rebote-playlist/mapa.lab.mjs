import {expect,test} from '@playwright/test';

// (8,5) es el generador del patio normal. De (6,1.4,5) a (10.5,0,5)
// el rayo cruza su carcasa; en el laboratorio debe atravesar suelo libre.
async function patio(page){
  return page.evaluate(()=>{
    const {renderer:r,session}=window.__us;
    const o=r.world.children.filter(obj=>obj.name.startsWith('obstaculo:'));
    return {map:r.map.w===30&&r.map.h===22?'patio':'otro',obstaculos:o.length,
      renderBloquea:r.map.staticBlocked(8,5),simBloquea:session?.game.map.staticBlocked(8,5)??null,
      ocluido:r.buildSight.blocked(r.camera.position.clone().set(6,1.4,5),10.5,5)};
  });
}
const patioNormal={map:'patio',obstaculos:4,renderBloquea:true,ocluido:true};
const patioEnsayo={map:'patio',obstaculos:0,renderBloquea:false,simBloquea:false,ocluido:false};

for(const desde of ['emisora','muelle'])test('el ensayo no hereda colisiones visuales desde '+desde+' y devuelve las de campaña',async({page})=>{
  await page.addInitScript(mapa=>localStorage.setItem('ultima-senal-eleccion',JSON.stringify({mapa,nivel:1})),desde);
  await page.goto('/');await expect(page.locator('[data-map="'+desde+'"]')).toHaveAttribute('aria-pressed','true');
  const previo=await patio(page);
  if(desde==='emisora')expect(previo).toMatchObject(patioNormal);
  else expect(previo).toMatchObject({map:'otro',obstaculos:8,renderBloquea:false,ocluido:false});
  await page.getByText('Zona de pruebas',{exact:true}).press('Enter');
  await page.locator('#rebote-norte').click();
  await expect.poll(()=>page.evaluate(()=>window.__us.session?.resultado)).toBe('preparacion');
  expect(await patio(page)).toEqual(patioEnsayo);
  // Salir desde la pausa evita depender de la velocidad de WebGL o del reloj del reto.
  await page.getByRole('button',{name:'Pausar o abrir controles'}).click();
  await page.locator('#leaveMatch').click();
  await expect(page.locator('#local')).toBeVisible();
  await expect(page.locator('[data-map="'+desde+'"]')).toHaveAttribute('aria-pressed','true');
  expect(await patio(page)).toEqual(previo);
  await page.locator('#local').click();
  await expect.poll(()=>page.evaluate(()=>window.__us.session?.game.cfg.mapa.obstaculos.length)).toBe(previo.obstaculos);
  expect(await patio(page)).toEqual({...previo,simBloquea:previo.renderBloquea});
});
