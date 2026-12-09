// Laboratorio de enemigo: no mueve actores, no hace daño ni modifica el tablero.
export const SINTONIA = { alcance: 4, aviso: 90, apagon: 120, reposo: 240 } as const;
interface Punto { x: number; y: number }
export interface Emisor extends Punto { id: number; danoRecibido: number }
export interface Receptor extends Punto { id: number; operativa: boolean } // id de instancia, no de casilla
interface Aviso { objetivo: number; desde: number }
interface Canal { listo: number; aviso?: Aviso }
export interface EstadoSintonia {
  tick: number;
  canales: ReadonlyMap<number, Canal>;
  hasta: ReadonlyMap<number, number>; // receptor apagado en [ahora,hasta)
}
export const sintoniaInicial = (): EstadoSintonia => ({tick:-1, canales:new Map(), hasta:new Map()});
type Muro = (cx:number,cy:number)=>boolean;
type Evento = { tipo:'aviso'|'corte'|'apagon'; emisor:number; receptor:number };

/** Supercover: el rayo no atraviesa esquinas cerradas. No cuenta origen ni la propia torreta. */
function visible(a:Punto,b:Punto,muro:Muro) {
  let x=Math.floor(a.x), y=Math.floor(a.y);
  const X=Math.floor(b.x), Y=Math.floor(b.y), dx=b.x-a.x,dy=b.y-a.y;
  const sx=Math.sign(dx),sy=Math.sign(dy), stepX=sx ? 1/Math.abs(dx) : Infinity, stepY=sy ? 1/Math.abs(dy) : Infinity;
  let tx=sx ? (sx>0?x+1-a.x:a.x-x)*stepX : Infinity, ty=sy ? (sy>0?y+1-a.y:a.y-y)*stepY : Infinity;
  while(x!==X || y!==Y) {
    if(x!==X && y!==Y && Math.abs(tx-ty)<1e-10) {
      if(muro(x+sx,y)||muro(x,y+sy)) return false;
      x+=sx;y+=sy;tx+=stepX;ty+=stepY;
    } else if(y===Y || (x!==X && tx<ty)) { x+=sx;tx+=stepX; }
    else { y+=sy;ty+=stepY; }
    if((x!==X || y!==Y) && muro(x,y)) return false;
  }
  return true;
}

/** Un lote completo por tick de 60 Hz. Emisores vivos, torretas existentes e
 * identidades únicas. Un hueco temporal nunca da por demostrada la exposición. */
export function pasoSintonia(s:EstadoSintonia,tick:number,emisores:readonly Emisor[],torretas:readonly Receptor[],muro:Muro) {
  const eventos:Evento[]=[];
  if(tick<=s.tick) return {estado:s,eventos};
  const existentes=new Map(torretas.map(t=>[t.id,t]));
  const hasta=new Map([...s.hasta].filter(([id,fin])=>fin>tick && existentes.has(id)));
  const canales=new Map<number,Canal>();
  for(const z of [...emisores].sort((a,b)=>a.id-b.id)){
    let c=s.canales.get(z.id)??{listo:0};
    const distancia=(t:Receptor)=>(t.x-z.x)**2+(t.y-z.y)**2;
    const candidata=(t:Receptor)=>t.operativa && !hasta.has(t.id) && distancia(t)<=SINTONIA.alcance**2 && visible(z,t,muro);
    if(c.aviso){
      const receptor=c.aviso.objetivo,t=existentes.get(receptor);
      if(z.danoRecibido>0 || tick!==s.tick+1 || !t || !candidata(t)){
        eventos.push({tipo:'corte',emisor:z.id,receptor});c={listo:tick+SINTONIA.reposo};
      } else if(tick-c.aviso.desde>=SINTONIA.aviso){
        hasta.set(receptor,tick+SINTONIA.apagon);
        eventos.push({tipo:'apagon',emisor:z.id,receptor});c={listo:tick+SINTONIA.reposo};
      }
    } else if(tick>=c.listo && !(z.danoRecibido>0)){
      const t=torretas.filter(candidata).sort((a,b)=>distancia(a)-distancia(b) || a.id-b.id)[0];
      if(t){
        eventos.push({tipo:'aviso',emisor:z.id,receptor:t.id});c={listo:c.listo,aviso:{objetivo:t.id,desde:tick}};
      }
    }
    canales.set(z.id,c);
  }
  return {estado:{tick,canales,hasta} as EstadoSintonia,eventos};
}
