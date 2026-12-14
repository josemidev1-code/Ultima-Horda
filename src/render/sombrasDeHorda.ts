// Se conserva la piel de todos los actores. Sólo se presupuesta su segunda pasada de sombra.
type Punto={x:number;y:number};
const d2=(a:Punto,b:Punto)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function sombrasDeHorda(zombis:readonly (Punto&{id:number})[],foco:Punto,radio:Punto,tenia:(id:number)=>boolean):Set<number>|null{
  if(zombis.length<=32)return null;
  const orden=zombis.map(z=>({id:z.id,dist:Math.min(d2(z,foco),d2(z,radio)+4)-(tenia(z.id)?2:0)}));
  orden.sort((a,b)=>a.dist-b.dist||a.id-b.id);
  // Las sombras adicionales se retiran gradualmente en aglomeraciones excepcionales.
  // El reparto prioritario mantiene los contactos más cercanos al jugador y a la radio.
  const limite=zombis.length<=90?Math.max(24,64-zombis.length):Math.max(4,24-(zombis.length-90));
  return new Set(orden.slice(0,limite).map(z=>z.id));
}
