/** Filtro de presentación: la intención sola no significa que la cápsula haya andado.
 * Un pequeño margen enlaza fotogramas de render entre dos pasos fijos de simulación. */
export class ConfirmedStride {
  private remaining = 0;
  get moving() { return this.remaining > 0; }
  reset() { this.remaining = 0; }
  observe(dt: number, intent: boolean, dx: number, dy: number) {
    if (!intent) { this.reset(); return false; }
    const distance = Math.hypot(dx, dy);
    if (distance > Math.max(0.0005, dt * 0.04) && distance < 1) this.remaining = 0.05;
    else this.remaining = Math.max(0, this.remaining - dt);
    return this.moving;
  }
}
