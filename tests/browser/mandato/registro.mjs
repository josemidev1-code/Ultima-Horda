// Modelo de laboratorio para registros sintéticos, NO API de autoridad del juego.
// Un llamador real necesitaría, además del CAS, el Web Lock del namespace de sala.
export async function abrirRegistro(nombre){
  const db=await new Promise((ok,no)=>{
    const req=indexedDB.open(nombre,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('mandatos',{keyPath:'sala'});
    req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
  });
  // Un único turno de una transacción: no hay awaits de red ni esperas de lock
  // entre get y put. No comunicar éxito desde el evento success de put.
  function editar(sala,calcular){
    return new Promise((ok,no)=>{
      const tx=db.transaction('mandatos','readwrite',{durability:'strict'}),store=tx.objectStore('mandatos');
      const req=store.get(sala);let aceptado=null;
      req.onsuccess=()=>{
        aceptado=calcular(req.result);
        if(aceptado) store.put(aceptado);
      };
      tx.oncomplete=()=>ok(aceptado);
      tx.onabort=()=>no(tx.error??Error('Transacción abortada'));
    });
  }
  const igual=(r,f)=>r && r.partida===f.partida && r.propietario===f.propietario &&
    r.epoca===f.epoca && r.revision===f.revision;
  return {
    iniciar:(sala,partida,propietario,suplente,punto)=>editar(sala,r=>r?null:
      {sala,partida,propietario,suplente,epoca:0,revision:0,punto}),
    confirmar:(f,suplente,punto)=>editar(f.sala,r=>igual(r,f)?
      {...r,revision:r.revision+1,suplente,punto}:null),
    reclamar:(f,instancia)=>editar(f.sala,r=>igual(r,f) && instancia!==r.propietario &&
      r.suplente!==null && instancia===r.suplente?
      {...r,epoca:r.epoca+1,revision:r.revision+1,propietario:instancia,suplente:null}:null),
    cerrar:()=>db.close(),
  };
}
