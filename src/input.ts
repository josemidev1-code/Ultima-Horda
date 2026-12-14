import { DeviceSurface } from './controls/deviceSurface';
// Todos los dispositivos producen intenciones; sólo main.ts las convierte en PlayerInput/Command.
export class Input {
  private devices: DeviceSurface;
  private analog={x:0,y:0};
  private deviceClicked=false;
  private deviceHeld=false;
  keys = new Set<string>();
  mouseNdc = { x: 0, y: 0 };
  mouseDown = false;
  primaryPress = 0; // identidad de la pulsación física, no del fotograma
  /** Pulsaciones de una sola vez (se vacían cada fotograma). */
  pressed: string[] = [];
  clicked = false;
  rightClicked = false;
  /** Movimiento del ratón acumulado con el puntero capturado (primera persona). */
  look = { dx: 0, dy: 0 };
  wheel = 0;
  readonly target: HTMLElement;

  /** Si el navegador no deja capturar el ratón (p. ej. dentro de un iframe), se mira moviéndolo sin capturar. */
  lockFailed = false;
  private lastX: number | null = null;

  get locked() {
    return document.pointerLockElement === this.target;
  }
  /** Se puede mirar con el ratón (capturado o, si no se puede capturar, libre). */
  get looking() {
    return this.devices.alternative || this.locked || this.lockFailed;
  }
  lock() {
    if (this.locked || this.lockFailed) return;
    try {
      const r = this.target.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (r && typeof r.catch === 'function') r.catch(() => (this.lockFailed = true));
      if (!this.target.requestPointerLock) this.lockFailed = true;
    } catch {
      this.lockFailed = true;
    }
  }
  unlock() {
    this.lockFailed = false;
    this.lastX = null;
    if (this.locked) document.exitPointerLock();
  }

  constructor(target: HTMLElement) {
    this.target = target;
    this.devices = new DeviceSurface(target);
    document.addEventListener('pointerlockerror', () => (this.lockFailed = true));
    window.addEventListener('mousemove', (e) => {
      if (this.devices.primaryTouch) return;
      if (!this.locked) {
        // Modo sin captura: girar según cuánto se mueve el ratón.
        if (this.lockFailed) {
          const dx = this.lastX === null ? 0 : e.clientX - this.lastX;
          this.lastX = e.clientX;
          this.look.dx += dx * 1.6;
          this.look.dy += e.movementY * 1.6;
        }
        return;
      }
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
      this.devices.onMouse();
      if (e.button === 0) {
        this.primaryPress++;
        this.mouseDown = true;
        this.clicked = true;
      } else if (e.button === 2) this.rightClicked = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get useClick() { return this.devices.alternative ? this.deviceClicked : this.clicked; }
  get useHeld() { return this.devices.alternative ? this.deviceHeld || this.deviceClicked : this.mouseDown; }
  get virtualAim() { return this.devices.alternative; }
  setPlaying(active:boolean) { this.devices.setActive(active); }
  sampleDevices(dt:number, fps:boolean, sensitivity:number) {
    const d=this.devices.sample(dt,fps,this.mouseNdc,sensitivity);
    this.analog=d.move; this.deviceClicked=d.click; this.deviceHeld=d.held;
    if(d.click) this.primaryPress++;
    this.look.dx+=d.dx; this.look.dy+=d.dy;
    this.wheel+=d.wheel;
    for(const k of d.keys) this.pressed.push(k);
  }

  move() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    x+=this.analog.x; y+=this.analog.y;
    const scale=Math.max(1,Math.hypot(x,y));
    return { x:x/scale, y:y/scale };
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
