// Adaptador de prueba, sin rutas en el menú: dos documentos de confianza y un único pedido pendiente a la vez.
import {BroadcastTransport} from '../../../src/net/transport.ts';
import {conAutoridad} from './recibos.mjs';

const instancia=crypto.randomUUID(); // no se comparte con otra pestaña ni se copia desde sessionStorage
const primera={n:1,cx:5,cy:10};
const abrir=async sala=>{
  const canal=new BroadcastTransport('lab-recibos:'+sala);
  await canal.connect();
  return canal;
};
const mismoPedido=(q,pendiente)=>q?.n===pendiente.n&&q.cx===pendiente.cx&&q.cy===pendiente.cy;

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
  let pendiente=primera, resolver;
  const esperar=()=>new Promise(ok=>{resolver=ok;});
  const terminado=esperar();
  cliente.on('acuse',m=>{
    if(!vigente(m)||!mismoPedido(m.recibo?.orden,pendiente)){descartados++;return;}
    if(aceptado){duplicados++;return;}
    aceptado=m.recibo;
    resolver();
  });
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
      const resultado={antes,despues:await ctx.inspeccion(),aceptado,descartados,duplicados,ordenesAntiguas};
      // Pedido distinto en la nueva época. Reentregar un recibo auténtico no
      // debe resolver la siguiente compra, ni siquiera si lleva el sello vigente.
      pendiente={n:2,cx:6,cy:10};aceptado=null;
      const confirmado=esperar();
      const solicitar=async()=>{
        const recibir=new Promise(ok=>servidor.on('orden',m=>{if(vigente(m))ok(m.orden);}));
        cliente.send('orden',{...sello,epoca,orden:pendiente});
        return recibir;
      };
      // El servidor YA ha recibido n=2; el invitado aún no ha recibido su respuesta.
      const nueva=await solicitar();
      servidor.send('acuse',{...sello,recibo:r.recibo});
      servidor.send('acuse',{...sello,epoca,recibo:r.recibo});
      const marcador=new Promise(ok=>cliente.on('leidos',ok));
      servidor.send('leidos',null);await marcador;
      const trasAnteriores={aceptado,descartados};
      // Solo un pedido en vuelo. El marcador del mismo canal elimina esperas por tiempo.
      const responder=async q=>{
        const resp=await ctx.compra('jugador-B',q);
        servidor.send('acuse',{...sello,epoca,...resp});
        return resp;
      };
      await responder(nueva);await confirmado;
      const escrito=await ctx.inspeccion();
      const reenvio=await responder(await solicitar());
      const final=new Promise(ok=>cliente.on('fin-2',ok));servidor.send('fin-2',null);await final;
      return {...resultado,segunda:{trasAnteriores,aceptado,escrito,reenvio,
        despues:await ctx.inspeccion(),duplicados}};
    }finally{servidor.close();cliente.close();}
  },sello.partida);
}
