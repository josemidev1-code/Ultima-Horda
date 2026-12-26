type Vec = { x: number; y: number };
type Pad = { index: number; mapping: string; axes: readonly number[]; buttons: readonly {pressed: boolean}[] };
const zero = (): Vec => ({x: 0, y: 0});

/** Zona muerta radial: sin deriva ni diagonales más rápidas. */
export function readStick(x = 0, y = 0, dead = .16): Vec {
  const r = Math.hypot(x, y);
  if (!Number.isFinite(r) || r <= dead) return zero();
  const scale = Math.min(1, (r - dead) / (1 - dead)) / r;
  return {x:x * scale, y:y * scale};
}

export class StandardPad {
  private before = 0;
  private index = -1;
  sample(pad: Pad | null, dt: number) {
    if (pad?.mapping !== 'standard') pad = null;
    if ((pad?.index ?? -1) !== this.index) this.before = 0;
    this.index = pad?.index ?? -1;
    let bits = 0;
    if (pad) for(let i=0; i<Math.min(pad.buttons.length,17); i++) if(pad.buttons[i].pressed) bits |= 1 << i;
    const edge = bits & ~this.before;
    this.before = bits;
    const newPress = (i: number) => !!(edge & (1 << i));
    const move = readStick(pad?.axes[0], pad?.axes[1]);
    const stick = readStick(pad?.axes[2], pad?.axes[3], .13);
    const rate = 930 * Math.max(0, Math.min(dt, .065));
    const look = {x:stick.x * rate, y:stick.y * rate};
    const keys: string[] = [];
    // A listo; B volver al arma; Y alternar cámara; cruceta para elegir mejora.
    for(const [i,key] of [[0,'enter'],[1,'q'],[2,'x'],[3,'c'],[6,'g'],[10,'f'],[11,'r'],[14,'8'],[12,'9'],[15,'0'],[13,'h']] as const)
      if(newPress(i)) keys.push(key);
    return {move, look, keys, wheel:Number(newPress(5))-Number(newPress(4)),
      click:newPress(7), held:!!(bits & (1 << 7)),
      active:!!(bits || move.x || move.y || look.x || look.y)};
  }
}

export class TouchStick {
  id: number | null = null;
  private x = 0; private y = 0; private radius = 1;
  move = zero();
  start(id: number, x: number, y: number, radius: number) {
    if(this.id !== null) return;
    this.id=id; this.x=x; this.y=y; this.radius=Math.max(1,radius); this.move=zero();
  }
  drag(id: number,x: number,y: number) {
    if(this.id === id) this.move=readStick((x-this.x)/this.radius,(y-this.y)/this.radius,.09);
  }
  end(id: number) { if(this.id===id) { this.id=null; this.move=zero(); } }
}
