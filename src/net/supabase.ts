// Transporte con Supabase Realtime (canal "broadcast"). No necesita tablas en la base de datos.
// Configuración: variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en un archivo .env.local.
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { Handler, Transport } from './transport';

export function supabaseConfigured() {
  return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

let client: SupabaseClient | null = null;

export class SupabaseTransport implements Transport {
  readonly kind = 'Supabase Realtime';
  private channel: RealtimeChannel | null = null;
  private handlers = new Map<string, Handler[]>();

  constructor(private room: string) {}

  async connect() {
    if (!client) {
      const { createClient } = await import('@supabase/supabase-js');
      client = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
    }
    const ch = client.channel(`ultima-senal-${this.room}`, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: '*' }, (msg) => {
      for (const h of this.handlers.get(msg.event) ?? []) h(msg.payload);
    });
    this.channel = ch;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Tiempo de espera agotado al conectar con Supabase')), 10000);
      ch.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(timer);
          resolve();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          clearTimeout(timer);
          reject(new Error(`Supabase: ${status}${err ? ' · ' + err.message : ''}`));
        }
      });
    });
  }

  send(event: string, payload: unknown) {
    void this.channel?.send({ type: 'broadcast', event, payload });
  }

  on(event: string, cb: Handler) {
    const list = this.handlers.get(event) ?? [];
    list.push(cb);
    this.handlers.set(event, list);
  }

  despedir(event:string,payload:unknown) {
    const ch=this.channel;
    if (!ch) return;
    let closed=false;
    const finish=()=>{ if(closed)return; closed=true; clearTimeout(timer); this.close(); };
    const timer=setTimeout(finish,1500);
    // Confirmación de envío del transporte, no de recepción por el otro navegador.
    void ch.send({type:'broadcast',event,payload}).then(finish,finish);
  }

  close() {
    if (this.channel && client) void client.removeChannel(this.channel);
    this.channel = null;
  }
}
