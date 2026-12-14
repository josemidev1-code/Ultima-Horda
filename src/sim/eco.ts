// Laboratorio aislado: no decide puntería, daño ni selección del blanco.
export const ECO_TICKS = 120;
export interface MarcaEco { objetivo: number; autor: number; vence: number }
export interface EstadoEco { tick: number; marcas: readonly MarcaEco[] }
export const ecoInicial = (): EstadoEco => ({ tick: -1, marcas: [] });
export interface ImpactoEco {
  tick: number;
  /** Secuencia de disparo asignada por autoridad para ese jugador (no por perdigón). */
  orden: number;
  autor: number;
  objetivo: number;
  fuente: 'clavija' | 'directo' | 'indirecto';
}
export interface PulsoEco { objetivo: number; marcaDe: number; confirmadoPor: number }
export interface ResultadoEco { estado: EstadoEco; pulsos: PulsoEco[] }

/** Una llamada por tick confirmado, con TODO el lote. El conjunto de vivos es el
 * posterior al daño directo. Una repetición de tick nunca vuelve a emitir pulsos.
 * Cada disparo puede interactuar con una marca por blanco; el pulso NO es un impacto directo. */
export function resolverEco(anterior: EstadoEco, tick: number, vivos: ReadonlySet<number>, impactos: readonly ImpactoEco[]): ResultadoEco {
  if (tick <= anterior.tick) return { estado: anterior, pulsos: [] };
  const marcas = new Map(anterior.marcas.filter(m => vivos.has(m.objetivo) && tick < m.vence).map(m => [m.objetivo,m]));
  const pulsos: PulsoEco[] = [];
  const consumidos = new Set<number>();
  const vistos = new Set<string>();
  // Orden independiente de llegada. Si el mismo disparo figura también como daño
  // genérico, prevalece su clasificación específica de clavija.
  const lote = impactos.filter(h => h.tick === tick && h.fuente !== 'indirecto' && vivos.has(h.objetivo))
    .sort((a,b) => a.orden-b.orden || a.autor-b.autor || a.objetivo-b.objetivo || Number(b.fuente==='clavija')-Number(a.fuente==='clavija'));
  for (const h of lote) {
    const id = h.autor+':'+h.orden+':'+h.objetivo;
    if (vistos.has(id) || consumidos.has(h.objetivo)) continue;
    vistos.add(id);
    const marca = marcas.get(h.objetivo);
    if (marca) {
      pulsos.push({objetivo:h.objetivo, marcaDe:marca.autor, confirmadoPor:h.autor});
      marcas.delete(h.objetivo); consumidos.add(h.objetivo);
    } else if (h.fuente === 'clavija') {
      marcas.set(h.objetivo, {objetivo:h.objetivo, autor:h.autor, vence:tick+ECO_TICKS});
    }
  }
  return { estado:{tick,marcas:[...marcas.values()].sort((a,b)=>a.objetivo-b.objetivo)}, pulsos };
}
