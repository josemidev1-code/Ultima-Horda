// Protocolo puro de dos plazas: una suplencia explícita, ningún sorteo ni temporizador interno.
// No ofrece consenso distribuido ni autentica remitentes. La sesión debe validar su transporte.
export interface Mandato {
  sala: string;
  partida: string;           // distingue dos partidas diferentes que reutilicen el mismo código
  epoca: number;
  anfitrion: string;
  suplente: string | null;
}
export interface MarcaCheckpoint extends Mandato { secuencia: number }
export interface CambioDeMando {
  sala: string;
  partida: string;
  anterior: string;
  nuevo: string;
  epoca: number;             // la época nueva es exactamente la anterior más uno
  secuencia: number;         // último checkpoint completo del suplente, no la secuencia de foto
}

const id = (v: unknown): v is string => typeof v==='string' && v.length>0 && v.length<=128;
const ordinal = (v: unknown): v is number => typeof v==='number' && Number.isSafeInteger(v) && v>=0;

export class EleccionRelevo {
  private mandato: Mandato;
  private ultima = -1;

  constructor(m: Mandato) {
    if (!id(m.sala) || !id(m.partida) || !id(m.anfitrion) || !ordinal(m.epoca) ||
        (m.suplente !== null && (!id(m.suplente) || m.suplente===m.anfitrion))) {
      throw new Error('Mandato de sala inválido.');
    }
    this.mandato={...m};
  }

  get actual(): Readonly<Mandato> { return {...this.mandato}; }

  /** El sucesor registra sólo después de restaurar/validar el checkpoint; el anfitrión, al emitirlo. */
  registrar(c: MarcaCheckpoint): boolean {
    const m=this.mandato;
    if(c.sala!==m.sala || c.partida!==m.partida || c.epoca!==m.epoca || c.anfitrion!==m.anfitrion ||
       c.suplente!==m.suplente || !m.suplente || !ordinal(c.secuencia) || c.secuencia<=this.ultima) return false;
    this.ultima=c.secuencia;
    return true;
  }

  /** La sesión lo llama al confirmar despedida o timeout. Consumir el mandato hace la operación idempotente. */
  promover(yo: string): CambioDeMando | null {
    const m=this.mandato;
    if(!m.suplente || m.suplente!==yo || this.ultima<0 || !Number.isSafeInteger(m.epoca+1)) return null;
    const cambio={sala:m.sala,partida:m.partida,anterior:m.anfitrion,nuevo:yo,epoca:m.epoca+1,secuencia:this.ultima};
    this.cambiar(cambio);
    return cambio;
  }

  /** El anfitrión anterior abandona autoridad una sola vez cuando llega un relevo de su suplente. */
  aceptar(c: CambioDeMando): boolean {
    const m=this.mandato;
    if(!m.suplente || c.sala!==m.sala || c.partida!==m.partida || c.anterior!==m.anfitrion ||
       c.nuevo!==m.suplente || !ordinal(c.epoca) || c.epoca!==m.epoca+1 ||
       !ordinal(c.secuencia) || c.secuencia>this.ultima) return false;
    this.cambiar(c);
    return true;
  }

  private cambiar(c: CambioDeMando) {
    this.mandato={sala:c.sala,partida:c.partida,anfitrion:c.nuevo,suplente:null,epoca:c.epoca};
    this.ultima=-1;
  }
}
