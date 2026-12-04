// Teclado y ratón. Solo recoge intenciones; main.ts decide qué hacer con ellas.
export class Input {
  keys = new Set<string>();
  mouseNdc = { x: 0, y: 0 };
  mouseDown = false;
  /** Pulsaciones de una sola vez (se vacían cada fotograma). */
  pressed: string[] = [];
  clicked = false;
  rightClicked = false;
  /** Movimiento del ratón acumulado con el puntero capturado (primera persona). */
  look = { dx: 0, dy: 0 };
  wheel = 0;
  readonly target: HTMLElement;

  get locked() {
    return document.pointerLockElement === this.target;
  }
  lock() {
    if (!this.locked) void this.target.requestPointerLock?.()?.catch?.(() => {});
  }
  unlock() {
    if (this.locked) document.exitPointerLock();
  }

  constructor(target: HTMLElement) {
    this.target = target;
    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // Algunos navegadores mandan saltos enormes al capturar el ratón: se descartan.
      if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
      this.look.dx += e.movementX;
      this.look.dy += e.movementY;
    });
    target.addEventListener(
      'wheel',
      (e) => {
        this.wheel += Math.sign(e.deltaY);
        e.preventDefault();
      },
      { passive: false },
    );
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) this.pressed.push(k);
      this.keys.add(k);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    target.addEventListener('mousemove', (e) => {
      const r = target.getBoundingClientRect();
      this.mouseNdc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.mouseNdc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    });
    target.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouseDown = true;
        this.clicked = true;
      } else if (e.button === 2) this.rightClicked = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  move() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    return { x, y };
  }

  endFrame() {
    this.pressed = [];
    this.clicked = false;
    this.rightClicked = false;
    this.look.dx = 0;
    this.look.dy = 0;
    this.wheel = 0;
  }
}
