import {expect,test} from '@playwright/test';
test('un crash libera el lock, pero solo el suplente vigente hereda el último commit una vez',async({page:a,context})=>{
  const b=await context.newPage(),nombre='mandato-'+crypto.randomUUID();
  for(const p of [a,b]){
    await p.goto('/');
    await p.evaluate(async n=>{
      const {abrirRegistro}=await import('/registro.mjs');
      window.reg=await abrirRegistro(n);window.instancia=crypto.randomUUID();
    },nombre);
  }
  const aid=await a.evaluate(()=>window.instancia),bid=await b.evaluate(()=>window.instancia);
  const cdp=await context.newCDPSession(a);
  await a.evaluate(async n=>{await new Promise(resolve=>{
    navigator.locks.request(n,{mode:'exclusive'},async()=>{
      resolve();await new Promise(()=>{}); // se libera únicamente cuando muere este renderer
    });
  });},nombre);
  const inicio=await a.evaluate(({aid,bid})=>reg.iniciar('ABCDE','partida-1',aid,bid,{tick:0,saldo:100,recibos:[]}),{aid,bid});
  const sinPermiso=await b.evaluate(n=>navigator.locks.request(n,{ifAvailable:true},l=>!!l),nombre);
  expect(sinPermiso).toBe(false); // el silencio mientras la autoridad vive no da exclusividad
  // Se revoca B y después se le vuelve a designar. La antigua revisión jamás revive.
  const revocado=await a.evaluate(f=>reg.confirmar(f,null,f.punto),inicio);
  expect(await b.evaluate(({revocado,bid})=>reg.reclamar(revocado,bid),{revocado,bid})).toBeNull();
  const confirmado=await a.evaluate(({f,bid})=>{
    const punto={tick:64,saldo:80,recibos:['compra-1']};
    window.soloRam={tick:65,saldo:75,recibos:['compra-1','tiro-2']}; // nunca confirmado
    return reg.confirmar(f,bid,punto);
  },{f:revocado,bid});
  const crash=a.waitForEvent('crash');void cdp.send('Page.crash').catch(()=>{});await crash;
  const r=await b.evaluate(async({nombre,inicio,confirmado,bid})=>{
    return navigator.locks.request(nombre,{mode:'exclusive',ifAvailable:true},async lock=>{
      if(!lock)return null;
      const vieja=await reg.reclamar(inicio,bid);
      const otra=await reg.reclamar(confirmado,crypto.randomUUID()); // perfil lógico copiado, otra instancia
      const segunda=await (await import('/registro.mjs')).abrirRegistro(nombre);
      let pares;
      try{pares=await Promise.all([reg.reclamar(confirmado,bid),segunda.reclamar(confirmado,bid)]);}
      finally{segunda.cerrar();}
      const tardia=await reg.confirmar(confirmado,bid,{tick:65,saldo:75,recibos:['compra-1','tiro-2']});
      return {vieja,otra,pares,tardia};
    });
  },{nombre,inicio,confirmado,bid});
  expect(r).not.toBeNull();expect([r.vieja,r.otra,r.tardia]).toEqual([null,null,null]);
  const ganadores=r.pares.filter(Boolean);expect(ganadores).toHaveLength(1);
  expect(ganadores[0]).toMatchObject({propietario:bid,suplente:null,epoca:1,revision:3,punto:{tick:64,saldo:80,recibos:['compra-1']}});
});
