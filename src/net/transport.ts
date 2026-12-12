// Transporte de mensajes entre los dos navegadores de una sala.
// El juego solo usa esta interfaz, así que da igual si debajo hay Supabase Realtime,
// un BroadcastChannel (dos pestañas del mismo navegador) o una cola en memoria (pruebas).

export type Handler = (payload: any) => void;

export interface Transport {
  /** Nombre legible para la interfaz. */
  readonly kind: string;
  connect(): Promise<void>;
  send(event: string, payload: unknown): void;
  on(event: string, cb: Handler): void;
  /** Opcional: no cerrar el canal de red antes de iniciar el último envío. */
  despedir?(event:string,payload:unknown): void;
  close(): void;
}

abstract class BaseTransport implements Transport {
  abstract readonly kind: string;
  protected handlers = new Map<string, Handler[]>();
  abstract connect(): Promise<void>;
  abstract send(event: string, payload: unknown): void;
  abstract close(): void;
  on(event: string, cb: Handler) {
    const list = this.handlers.get(event) ?? [];
    list.push(cb);
    this.handlers.set(event, list);
  }
  protected emit(event: string, payload: unknown) {
    for (const h of this.handlers.get(event) ?? []) h(payload);
  }
}

/** Dos pestañas o ventanas del mismo navegador. Sirve para probar el online sin servidor. */
export class BroadcastTransport extends BaseTransport {
  readonly kind = 'prueba local (mismo navegador)';
  private ch: BroadcastChannel | null = null;
  constructor(private room: string, private variante: 'campana'|'rebote-dev/1'='campana') {
    super();
  }
  async connect() {
    this.ch = new BroadcastChannel(this.variante==='rebote-dev/1'?
      `ultima-senal-rebote-dev-v1:${this.room}`:`ultima-senal-${this.room}`);
    this.ch.onmessage = (e) => this.emit(e.data.event, e.data.payload);
  }
  send(event: string, payload: unknown) {
    this.ch?.postMessage({ event, payload });
  }
  close() {
    this.ch?.close();
    this.ch = null;
  }
}

/** Cola en memoria para las pruebas automáticas. Entrega con un retardo de N "vueltas" de flush(). */
export class MemoryBus {
  private queue: { to: MemoryTransport; event: string; payload: unknown }[] = [];
  members: MemoryTransport[] = [];
  post(from: MemoryTransport, event: string, payload: unknown) {
    for (const m of this.members) if (m !== from) this.queue.push({ to: m, event, payload: JSON.parse(JSON.stringify(payload)) });
  }
  flush() {
    const q = this.queue;
    this.queue = [];
    for (const { to, event, payload } of q) to.deliver(event, payload);
  }
}

export class MemoryTransport extends BaseTransport {
  readonly kind = 'memoria';
  constructor(private bus: MemoryBus) {
    super();
  }
  async connect() {
    this.bus.members.push(this);
  }
  send(event: string, payload: unknown) {
    this.bus.post(this, event, payload);
  }
  deliver(event: string, payload: unknown) {
    this.emit(event, payload);
  }
  close() {
    this.bus.members = this.bus.members.filter((m) => m !== this);
  }
}
