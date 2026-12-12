import {expect,test} from '@playwright/test';
const orden={n:1,cx:5,cy:10},ruta='/tests/browser/checkpoint-game/';
for(const fase of ['antes-de-commit','despues-de-commit']){
 test('reintento de compra al cortar '+fase,async({page:a,context})=>{
  const nombre='uh-recibo-'+crypto.randomUUID(),b=await context.newPage();
  await Promise.all([a,b].map(p=>p.goto(ruta)));
  // Solo intercambiamos comandos e indicadores del punto de corte; nunca el checkpoint.
  const parcial=a.evaluate(async({nombre,fase,orden})=>{
    const {conAutoridad}=await import('./recibos.mjs');
    return conAutoridad(nombre,'doc-A',async ctx=>{
      await ctx.iniciar();
      return ctx.compra('jugador-A',orden,async etiqueta=>{
        if(etiqueta===fase){document.body.dataset.corte=etiqueta;await new Promise(()=>{});}
      });
    });
  },{nombre,fase,orden}).catch(()=>null);
  await expect(a.locator('body')).toHaveAttribute('data-corte',fase);
  expect(await b.evaluate(async nombre=>(await import('./recibos.mjs')).conAutoridad(nombre,'doc-B',c=>c.reclamar()),nombre)).toEqual({error:'ocupada'});
  const cdp=await context.newCDPSession(a),crash=a.waitForEvent('crash');void cdp.send('Page.crash').catch(()=>{});await crash;await a.close();await parcial;
  const r=await b.evaluate(async({nombre,orden})=>(await import('./recibos.mjs')).conAutoridad(nombre,'doc-B',async ctx=>{
    if(!await ctx.reclamar())throw Error('Sucesión rechazada');
    const antes=await ctx.inspeccion(),primera=await ctx.compra('jugador-A',orden),tras=await ctx.inspeccion();
    const segunda=await ctx.compra('jugador-A',orden),colision=await ctx.compra('jugador-A',{...orden,cx:6});
    const hueco=await ctx.compra('jugador-A',{...orden,n:3}),extra=await ctx.compra('jugador-A',{...orden,slot:1});
    const fin=await ctx.inspeccion(),pasos=await ctx.comparar();
    const ajena=await ctx.compra('desconocido',orden),denegada=await ctx.compra('jugador-B',orden);
    const siguiente=await ctx.compra('jugador-A',{...orden,n:2,cx:6}),vieja=await ctx.compra('jugador-A',orden);
    const duplicada=await ctx.compra('jugador-B',orden); // saldo presente 90; el recibo original decía 105
    return {antes,primera,tras,segunda,colision,hueco,extra,fin,pasos,ajena,denegada,duplicada,siguiente,vieja};
  }),{nombre,orden});
  const pre=fase==='antes-de-commit';
  expect(r.antes).toMatchObject({piezas:pre?0:1,saldo:pre?120:105,epoca:1});
  expect(r.tras.rev-r.antes.rev).toBe(pre?1:0);
  expect(r.primera).toEqual({recibo:{orden,ok:true,motivo:null,saldo:105}});expect(r.segunda).toEqual(r.primera);
  expect(r.fin).toEqual(r.tras);expect(r.fin).toMatchObject({piezas:1,saldo:105,anteriores:0});expect(r.pasos).toBe(300);
  expect(r.colision.error).toBe('conflicto');expect(r.hueco.error).toBe('secuencia');expect(r.extra.error).toBe('orden');
  expect(r.ajena.error).toBe('orden');expect(r.denegada.recibo).toMatchObject({ok:false,motivo:'ocupado',saldo:105});
  expect(r.duplicada).toEqual(r.denegada);expect(r.siguiente.recibo.saldo).toBe(90);expect(r.vieja.error).toBe('secuencia');
 });
}
