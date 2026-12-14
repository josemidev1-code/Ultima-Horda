// Se ejecuta dentro de la pestaña. A diferencia del perfil sintético no crea piezas,
// no inventa eventos ni vuelve a generar la oleada a partir de su semilla.
export async function reproducirFoto({metrics,state},capturar,exigirLOD){
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve)),us=window.__us;
  us.showMenu();document.querySelector('[data-map="'+metrics.map+'"]').click();document.querySelector('#local').click();
  const limite=performance.now()+20000;
  while(!us.session?.game&&performance.now()<limite)await next();
  if(!us.session?.game)throw Error('La partida local no terminó de cargar.');
  const {buildConfig}=await import('/src/maps.ts');
  const g=us.session.game,r=us.renderer,local=state.players.find(p=>p.slot===0);
  r.setMap(buildConfig(metrics.map,metrics.nivel));
  local.id=us.session.myId;r.localId=local.id;
  g.state=state;g.step=()=>{}; // Congelar sólo esta pestaña de auditoría.
  for(let i=0;i<70;i++)r.sync(state,1/60,1);
  const actores=()=>[...Array.from(r.zombies.values(),e=>e.rig),...r.players.values()];
  const necesarios=state.zombies.length+state.players.length;
  const listos=()=>{const a=actores();return a.length===necesarios&&a.every(e=>e.skin?.ready);};
  const fin=performance.now()+20000;
  while(!listos()&&performance.now()<fin)await next();
  if(!listos())throw Error('No se cargaron todos los modelos GLB de la foto.');
  const pieles=Array.from(r.zombies.values(),e=>e.rig.skin);
  const cargados=await Promise.all(pieles.map(p=>p.prepararLejana()));
  if(exigirLOD&&cargados.some(v=>!v))throw Error('REQUIRE_LOD: faltan geometrías ligeras; no se certifica el pico con respaldo.');
  const rows=[];
  for(const view of ['fps','top']){
    r.setFirstPerson(local.x,local.y,local.aim,0,false,true);r.prepareView(view);
    r.sync(state,1/60,1);r.prepareView(view);r.render();
    const {calls,triangles}=r.renderer.info.render;
    rows.push({map:metrics.map,view,momento:'pico',players:state.players.length,zombies:state.zombies.length,
      pieces:Object.keys(state.pieces).length,glb:necesarios,lodLejos:pieles.filter(p=>p.detalleActivo==='lejos').length,
      lodRespaldo:pieles.filter(p=>p.detalleActivo==='respaldo').length,calls,triangles,errorGL:r.renderer.getContext().getError(),
      ...(capturar?{image:r.renderer.domElement.toDataURL('image/png')}:{} )});
  }
  return rows;
}
