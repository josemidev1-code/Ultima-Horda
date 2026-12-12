// Adaptador de prueba, sin rutas en el menú: dos documentos de confianza y un único pedido pendiente.
import {BroadcastTransport} from '../../../src/net/transport.ts';
import {conAutoridad} from './recibos.mjs';

const instancia=crypto.randomUUID(); // no se comparte con otra pestaña ni se copia desde sessionStorage
const pendiente={n:1,cx:5,cy:10};
const abrir=async sala=>{
  const canal=new BroadcastTransport('lab-recibos:'+sala);
  await canal.connect();
  return canal;
};
const mismoPedido=q=>q?.n===pendiente.n&&q.cx===pendiente.cx&&q.cy===pendiente.cy;

export async function anfitrion(sala){
  const canal=await abrir(sala),partida=crypto.randomUUID();
  try{
    return await conAutoridad(sala,instancia,async ctx=>{
      const hola=new Promise(ok=>canal.on('hola',ok));
      document.body.dataset.estado='escuchando';
      const {invitado}=await hola;
      if(!invitado||!await ctx.iniciar(invitado))throw Error('No se pudo reservar el relevo');
      const sello={partida,epoca:0,invitado};
      const recibir=new Promise(ok=>canal.on('orden',ok));
      canal.send('bienvenida',sello); // la designación ya está confirmada
      const msg=await recibir;
      if(msg.partida!==partida||msg.epoca!==0||msg.invitado!==invitado)throw Error('Orden fuera de sesión');
      const resultado=await ctx.compra('jugador-B',msg.orden,async fase=>{
        if(fase==='despues-de-commit'){
          document.body.dataset.estado='guardado-sin-acuse';
          await new Promise(()=>{}); // Playwright mata este renderer; no simula un ACK
        }
      });
      canal.send('acuse',{...sello,...resultado});
    },partida);
  }finally{canal.close();}
}

export async function invitado(sala){
  const cliente=await abrir(sala),invitado=instancia;
  const bienvenida=new Promise(ok=>cliente.on('bienvenida',m=>{if(m.invitado===invitado)ok(m);}));
  cliente.send('hola',{invitado});
  const sello=await bienvenida;
  let epoca=sello.epoca,aceptado=null,descartados=0,duplicados=0;
  const vigente=m=>m.partida===sello.partida&&m.epoca===epoca&&m.invitado===invitado;
  const terminado=new Promise(ok=>cliente.on('acuse',m=>{
    if(!vigente(m)||!mismoPedido(m.recibo?.orden)){descartados++;return;}
    if(aceptado){duplicados++;return;}
    aceptado=m.recibo;
    ok();
  }));
  cliente.send('orden',{...sello,orden:pendiente});
  return async()=>conAutoridad(sala,invitado,async ctx=>{
    if(aceptado||!await ctx.reclamar())throw Error('No hay reintento pendiente o relevo autorizado');
    const antes=await ctx.inspeccion();
    epoca=antes.epoca;
    const servidor=await abrir(sala); // dos extremos independientes, ahora en el documento superviviente
    try{
      // Tramas de control inyectadas por el ensayo, nunca son el recibo de la compra real.
      const falso={orden:pendiente,ok:false,motivo:'fase',saldo:120};
      servidor.send('acuse',{...sello,recibo:falso});
      servidor.send('acuse',{...sello,epoca,partida:crypto.randomUUID(),recibo:falso});
      servidor.send('acuse',{...sello,epoca,recibo:{...falso,orden:{...pendiente,cx:6}}});
      let ordenesAntiguas=0;
      const orden=new Promise(ok=>servidor.on('orden',m=>{
        if(!vigente(m)){ordenesAntiguas++;return;}
        ok(m.orden);
      }));
      cliente.send('orden',{...sello,orden:{...pendiente,n:2,cx:6}});
      cliente.send('orden',{...sello,epoca,orden:pendiente});
      const r=await ctx.compra('jugador-B',await orden);
      if(!r.recibo)throw Error('Reintento rechazado');
      servidor.send('acuse',{...sello,epoca,recibo:r.recibo});
      await terminado;
      // El marcador por el mismo emisor garantiza la entrega ordenada, sin temporizadores.
      const fin=new Promise(ok=>cliente.on('fin',ok));
      servidor.send('acuse',{...sello,epoca,recibo:r.recibo});
      servidor.send('fin',null);
      await fin;
      return {antes,despues:await ctx.inspeccion(),aceptado,descartados,duplicados,ordenesAntiguas};
    }finally{servidor.close();cliente.close();}
  },sello.partida);
}
