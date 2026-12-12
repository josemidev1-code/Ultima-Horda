import type { PerspectiveCamera } from 'three';
import { Input } from '../../../../src/input';
import type { PlayerInput } from '../../../../src/sim/types';
import { FirstClickGate } from '../../../../src/ui/survivalFps';
import { readPreferences } from '../../../../src/ui/preferences';

// Input instala escuchas de documento para toda la vida de la página. Este visor
// tiene un único canvas persistente: los reinicios y HMR reutilizan la instancia.
const CLAVE = Symbol.for('ultima-senal.dev.rebote.controles');
interface Lectura { entrada: PlayerInput; reiniciar: boolean; pausa: boolean; mirando: boolean; capturado: boolean; pitch: number }
export interface Controles {
  leer(dt: number, terminado: boolean): Lectura;
  camara(cam: PerspectiveCamera, p: {x:number;y:number}): void;
  orientar(yaw: number, pitch?: number): void;
  capturar(): void;
  soltar(): void;
}
const limitarPitch = (p:number) => Math.max(-1.25,Math.min(1.1,p));

export function crearControles(canvas: HTMLCanvasElement): Controles {
  const doc = canvas.ownerDocument as Document & { [CLAVE]?: {canvas: HTMLCanvasElement; controles: Controles} };
  const anterior = doc[CLAVE];
  if (anterior) {
    if (anterior.canvas !== canvas) throw new Error('El laboratorio necesita conservar su canvas hasta salir de la página.');
    return anterior.controles;
  }
  const input = new Input(canvas);
  let gate = new FirstClickGate(), yaw = 0, pitch = 0, activo = false;
  const limpiar = () => { input.endFrame(); input.keys.clear(); input.mouseDown=false; };
  const controles: Controles = {
    orientar(y,p=0) { yaw=y;pitch=limitarPitch(p); },
    capturar() {
      limpiar(); gate=new FirstClickGate(); activo=true;
      input.setPlaying(true);
      if (!input.virtualAim) input.lock();
    },
    soltar() {
      activo=false; input.setPlaying(false); input.unlock(); limpiar();
    },
    leer(dt,terminado) {
      const reiniciar=terminado && input.pressed.includes('r');
      const pausa=input.pressed.includes('escape');
      let mx=0,my=0,shoot=false;
      if(activo && !terminado) {
        const {sensitivity}=readPreferences();
        input.sampleDevices(Math.max(0,Math.min(.1,dt)),true,sensitivity);
        const fire=gate.read(true,input.looking,input.primaryPress,input.useClick,input.useHeld);
        if(fire.capture) input.lock();
        yaw+=input.look.dx*.0024*sensitivity;
        pitch=limitarPitch(pitch-input.look.dy*.0024*sensitivity);
        const m=input.move(),c=Math.cos(yaw),s=Math.sin(yaw);
        mx=-m.y*c-m.x*s;my=-m.y*s+m.x*c;
        shoot=fire.held || fire.clicked;
      }
      const r={entrada:{mx,my,aim:yaw,shoot},reiniciar,pausa,mirando:activo && !terminado && input.looking,capturado:input.locked,pitch};
      input.endFrame();
      return r;
    },
    camara(cam,p) {
      const {fov}=readPreferences();
      if(cam.fov!==fov) { cam.fov=fov; cam.updateProjectionMatrix(); }
      const ojo=1.55,cp=Math.cos(pitch);
      cam.position.set(p.x,ojo,p.y);
      cam.lookAt(p.x+Math.cos(yaw)*cp,ojo+Math.sin(pitch),p.y+Math.sin(yaw)*cp);
      cam.updateMatrixWorld();
    },
  };
  doc[CLAVE]={canvas,controles};
  return controles;
}
