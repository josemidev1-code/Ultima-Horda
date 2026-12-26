const classic=['#clasico','#fuerte','#campana'].includes(location.hash);
const loading=document.getElementById('loading')!;
if(classic){
  loading.remove();document.title='Última Señal · Clásico';
  void import('./main');
}else{
  const canvas=document.getElementById('scene')!;
  canvas.setAttribute('tabindex','0');
  canvas.setAttribute('aria-label','Vallepino en 3D. Pulsa H para consultar los controles.');
  canvas.insertAdjacentHTML('afterend','<div id="fringe"></div>');
  document.body.insertAdjacentHTML('beforeend','<div id="tap" hidden></div><div id="panel"></div>');
  void import('./onda').then(m=>m.start()).catch(e=>{
    loading.hidden=false;
    loading.innerHTML='<section style="text-align:center"><h2>No se ha podido sintonizar la radio</h2><p>Comprueba la conexión o vuelve a cargar la página.</p><button onclick="location.reload()">Reintentar</button></section>';
    console.error(e);
  });
}
