import type { Guardia, Opcion } from './guardia';

// Pictogramas dibujados para el puesto: cartuchera, máscara de soldar y engranaje.
const siluetas:Record<Opcion,string> = {
  municion:'<path d="M3 19h26v10H3zM6 17V8l3-5 3 5v9zm12 0V8l3-5 3 5v9z"/><path d="M6 23h6m6 0h6" class="corte"/>',
  reparacion:'<path d="M6 3h18l3 5-2 15-9 7-9-6L4 9z"/><path d="M9 10h13v6H9z" fill="#192d34"/><path d="m11 22 5 3 5-4" class="corte"/>',
  chatarra:'<path fill-rule="evenodd" d="m12 2 7 0 1 4 4 1 3-1 4 6-3 3v3l3 3-4 5-4-1-3 2-1 4h-7l-1-4-4-1-3 1-3-6 3-3v-4l-3-2 3-6 4 1 3-2zm4 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12z"/>',
};
export function sello(id:Opcion){
  const t=document.createElement('span');t.className='sello';
  t.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">'+siluetas[id]+'</svg>';return t;
}
export function inventario(e:Guardia){
  const s=e.game.state,a=s.players[0].ammo;
  return {cartuchos:a.escopeta,cohetes:a.bazuca,radio:s.radioHp,chatarra:s.scrap};
}
export function emitir(e:Guardia,antes:ReturnType<typeof inventario>,id:Opcion,n:number){
  const d=inventario(e),cantidad=(x:number)=>x.toLocaleString('es',{maximumFractionDigits:2});
  const detalles=id==='municion'?
    [`+${d.cartuchos-antes.cartuchos} cartuchos`,`+${d.cohetes-antes.cohetes} ${d.cohetes-antes.cohetes===1?'cohete':'cohetes'}`]:
    id==='reparacion'?[`+${cantidad(d.radio-antes.radio)} de radio`,`Radio: ${cantidad(d.radio)}/${e.game.state.radioMax}`]:
    [`+${d.chatarra-antes.chatarra} de chatarra`,`Saldo: ${d.chatarra}`];
  const nombres:Record<Opcion,string>={municion:'Munición',reparacion:'Soldadura',chatarra:'Chatarra'};
  const lote=e.game.cfg.oleadas.primeras[n];
  const tipos={comun:'comunes',corredor:'corredores',bruto:'brutos',hinchado:'hinchados'} as const;
  const enemigos=lote?.grupos.map(g=>g.cantidad===1?'1 '+({comun:'común',corredor:'corredor',bruto:'bruto',hinchado:'hinchado'} as const)[g.tipo]:g.cantidad+' '+tipos[g.tipo]).join(' y ');
  const folio=document.getElementById('recibo')!;
  const marca=document.createElement('small');marca.textContent='PUESTO 07 / ENTREGA '+String(n).padStart(2,'0');
  const titulo=document.createElement('h2');titulo.textContent='Recibido: '+nombres[id];
  const cifras=document.createElement('strong');cifras.textContent=detalles.join(' · ');
  const previa=document.createElement('p');previa.textContent= enemigos?'Próxima oleada: '+enemigos+'.':'';
  folio.replaceChildren(sello(id),marca,titulo,cifras,previa);folio.hidden=false;
  return titulo.textContent+'. '+cifras.textContent+'. '+previa.textContent;
}
