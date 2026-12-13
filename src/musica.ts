// Señal de guardia: motivo y acompañamiento originales, sintetizados en el navegador.
export type FaseMusical = 'preparacion' | 'oleada';
const PASO = 0.30; // Corcheas, 100 BPM.
const NOTAS = [74, 0, 69, 0, 72, 0, 65, 0, 0, 0, 67, 69, 64, 0, 62, 0];
const BAJO = [50, 50, 53, 53, 48, 48, 45, 45];
const frecuencia = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class BandaDeGuardia {
  private readonly mezcla: GainNode;
  private readonly prioridad: GainNode;
  private readonly volumen: GainNode;
  private readonly voces = new Set<OscillatorNode>();
  private fase: FaseMusical | null = null;
  private siguiente = 0;
  private paso = 0;
  private recupera = 0;

  constructor(private readonly contexto: BaseAudioContext, salida: AudioNode, volumen = 1) {
    this.mezcla = contexto.createGain();
    this.mezcla.gain.value = 0;
    this.prioridad = contexto.createGain();
    this.volumen = contexto.createGain();
    this.volumen.gain.value = volumen;
    this.mezcla.connect(this.prioridad).connect(this.volumen).connect(salida);
  }

  ajustarVolumen(volumen: number) {
    const t = this.contexto.currentTime;
    this.volumen.gain.setTargetAtTime(volumen, t, 0.015);
  }

  actualizar(fase: FaseMusical | null) {
    const t = this.contexto.currentTime;
    if (!fase) {
      if (!this.fase) return;
      this.mezcla.gain.cancelScheduledValues(t);
      this.mezcla.gain.setTargetAtTime(0, t, 0.012);
      for (const voz of this.voces) voz.stop(t + 0.06);
      this.voces.clear();
      this.recupera = 0;
      this.prioridad.gain.cancelScheduledValues(t);
      this.prioridad.gain.setTargetAtTime(1, t + 0.06, 0.012);
      this.fase = null;
      return;
    }
    if (!this.fase) {
      this.paso = 0;
      this.siguiente = t + 0.04;
    }
    if (fase !== this.fase) {
      this.mezcla.gain.cancelScheduledValues(t);
      this.mezcla.gain.setTargetAtTime(fase === 'oleada' ? 0.27 : 0.23, t, 0.035);
      this.fase = fase;
    }
    // Tras una pestaña lenta no se dispara una ráfaga de notas atrasadas.
    if (this.siguiente < t) {
      const omitidas = Math.ceil((t - this.siguiente) / PASO);
      this.paso += omitidas;
      this.siguiente += omitidas * PASO;
    }
    // Programación breve desde el bucle de presentación, sin intervalos propios.
    if (this.siguiente > t + 0.13) return;
    const i = this.paso++ % NOTAS.length;
    const nota = NOTAS[i];
    const pulso = this.siguiente;
    this.siguiente += PASO;
    if (nota) {
      this.voz(pulso, nota, fase === 'oleada' ? 0.10 : 0.12, 0.32, 'sine');
      if (i % 4 === 0) this.voz(pulso + 0.025, nota - 12, 0.045, 0.49, 'triangle');
    }
    if (fase === 'preparacion' && i % 8 === 0) {
      this.voz(pulso, BAJO[i / 2], 0.054, 0.88, 'sine');
    } else if (fase === 'oleada' && i % 2 === 0) {
      this.voz(pulso, BAJO[i / 2] - 12, 0.15, 0.22, 'triangle');
      if (i % 4 === 2) this.voz(pulso + 0.12, BAJO[i / 2], 0.055, 0.14, 'sine');
    }
  }

  /** Hace hueco al aviso ya existente, sin alterar su volumen ni su duración. */
  cede(espera: number) {
    if (!this.fase) return;
    const t = this.contexto.currentTime;
    this.recupera = Math.max(this.recupera, t + espera);
    this.prioridad.gain.cancelScheduledValues(t);
    this.prioridad.gain.setTargetAtTime(0.20, t, 0.01);
    this.prioridad.gain.setTargetAtTime(1, this.recupera, 0.22);
  }

  private voz(t: number, nota: number, nivel: number, dura: number, tipo: OscillatorType) {
    const osc = this.contexto.createOscillator(), voz = this.contexto.createGain();
    osc.type = tipo;
    osc.frequency.value = frecuencia(nota);
    voz.gain.setValueAtTime(0.0001, t);
    voz.gain.exponentialRampToValueAtTime(nivel, t + 0.045);
    voz.gain.exponentialRampToValueAtTime(nivel * 0.26, t + dura * 0.64);
    voz.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    osc.connect(voz).connect(this.mezcla);
    this.voces.add(osc);
    osc.onended = () => {
      this.voces.delete(osc);
      osc.disconnect();
      voz.disconnect();
    };
    osc.start(t);
    osc.stop(t + dura + 0.01);
  }
}
