// Gráfica procedural original del Magnetófono III. La cifra del HUD sigue siendo exacta;
// la ventanilla solo advierte la última carga o la cinta agotada, sin destellos.
import { Mesh, type BufferGeometry, type Group } from 'three';
import { batch } from './modelBatch';

type Aviso='normal'|'ultima'|'vacia';
const cache = new Map<Aviso,BufferGeometry>();
function dibujo(aviso:'ultima'|'vacia') {
  const unido=cache.get(aviso);
  if(unido)return unido;
  const {geometry}=batch('fps-cinta-'+aviso,s=>{
    const y=.161;
    if(aviso==='ultima') {
      s.box(0xffbf55,[0,y,-.402],[.033,.008,.092]);
      s.box(0xffdf96,[0,y,-.325],[.033,.008,.029]);
    } else {
      for(const giro of [-.50,.50])s.box(0xff8e75,[0,y,-.383],[.023,.008,.153],[0,giro,0]);
    }
  },undefined,true);
  cache.set(aviso,geometry);return geometry;
}
/** Solo la instancia que cuelga de la cámara; no se mutan los buffers compartidos. */
export function reservaDeCinta(modelo:Group){
  const cara=modelo.getObjectByName('distintivo-bazuca');
  if(!(cara instanceof Mesh))throw new Error('Falta el distintivo III');
  const normal=cara.geometry;
  let actual:Aviso='normal';
  return (municion:number)=>{
    const siguiente:Aviso=municion===0?'vacia':municion===1?'ultima':'normal';
    if(actual===siguiente)return;
    actual=siguiente;
    cara.geometry=siguiente==='normal'?normal:dibujo(siguiente);
  };
}
