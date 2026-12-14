import { StandardPad, TouchStick } from './controller';
import './devices.css';

/** La capa táctil y el mando producen la misma intención que el teclado/ratón.
 * No hay comandos de red ni acciones de simulación en este módulo. */
export class DeviceSurface {
  private root = document.createElement('div');
  private cursor = document.createElement('div');
  private stick = new TouchStick();
  private pad = new StandardPad();
  private active = false;
  private blurred = false;
  private source: 'mouse' | 'touch' | 'pad' = 'mouse';
  private drag: { id:number; x:number; y:number } | null = null;
  private fireId: number | null = null;
  private pendingClick = false;
  private dx = 0; private dy = 0;
  private wheel = 0;
  private keys: string[] = [];
  private hasTouch = navigator.maxTouchPoints > 0;
  private aimPoint: {x:number;y:number} | null = null;
  get alternative() { return this.source !== 'mouse'; }
  get primaryTouch() { return this.source === 'touch'; }
  onMouse() { this.source='mouse'; }
  private useTouch() { this.source='touch'; this.hasTouch=true; }
  constructor(private canvas: HTMLElement) {
    this.root.className='touch-deck';
    this.root.hidden=true;
    this.root.innerHTML='<div class="touch-stick" aria-label="Joystick de movimiento"><span>MOVER</span></div><div class="touch-actions"><button data-act="prev" aria-label="Equipo anterior">◀</button><button data-act="next" aria-label="Equipo siguiente">▶</button><button data-act="ready">Listo</button><button data-act="use" aria-label="Disparar o colocar">Usar</button></div>';
    this.cursor.className='device-cursor'; this.cursor.hidden=true;
    const host=document.getElementById('hud') ?? document.body;
    host.append(this.root,this.cursor);
    const stick=this.root.querySelector<HTMLElement>('.touch-stick')!;
    const knob=stick.querySelector<HTMLElement>('span')!;
    const draw=()=>{knob.style.transform='translate('+this.stick.move.x*20+'px,'+this.stick.move.y*20+'px)';};
    stick.addEventListener('pointerdown', e=>{
      if(!this.active || this.stick.id !== null) return;
      this.useTouch(); e.preventDefault(); stick.setPointerCapture(e.pointerId);
      const r=stick.getBoundingClientRect();
      this.stick.start(e.pointerId,r.x+r.width/2,r.y+r.height/2,r.width*.45);
      this.stick.drag(e.pointerId,e.clientX,e.clientY);draw();
    });
    stick.addEventListener('pointermove',e=>{this.stick.drag(e.pointerId,e.clientX,e.clientY);draw();});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const) {
      stick.addEventListener(ev,e=>{this.stick.end(e.pointerId);draw();});
    }
    for(const btn of this.root.querySelectorAll<HTMLButtonElement>('button')) {
      btn.addEventListener('pointerdown',e=>{
        if(!this.active || (btn.dataset.act==='use' && this.fireId!==null)) return;
        this.useTouch(); e.preventDefault(); btn.setPointerCapture(e.pointerId);
        switch(btn.dataset.act) {
          case 'prev': this.wheel--; break;
          case 'next': this.wheel++; break;
          case 'ready': this.keys.push('enter'); break;
          case 'use': this.fireId=e.pointerId;this.pendingClick=true;break;
        }
      });
      for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)
        btn.addEventListener(ev,e=>{if(this.fireId===e.pointerId) {this.fireId=null;if(ev==='pointercancel')this.pendingClick=false;}});
    }
    canvas.addEventListener('pointerdown', e=>{
      if(!this.active || e.pointerType!=='touch' || this.drag) return;
      this.useTouch(); e.preventDefault(); canvas.setPointerCapture(e.pointerId);
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY};this.touchPoint(e);
    });
    canvas.addEventListener('pointermove',e=>{
      if(this.drag?.id!==e.pointerId)return;
      this.dx+=e.clientX-this.drag.x;this.dy+=e.clientY-this.drag.y;
      this.drag.x=e.clientX;this.drag.y=e.clientY;this.touchPoint(e);
    });
    for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)
      canvas.addEventListener(ev,e=>{if(this.drag?.id===e.pointerId)this.drag=null;});
    window.addEventListener('blur',()=>{this.blurred=true;this.reset();});
    window.addEventListener('focus',()=>{this.blurred=false;});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
  }

  private touchPoint(e: PointerEvent) {
    const r=this.canvas.getBoundingClientRect();
    this.aimPoint={x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height};
  }
  private reset() {
    this.drag=null;this.fireId=null;this.pendingClick=false;this.dx=this.dy=this.wheel=0;
    this.keys.length=0;this.aimPoint=null;this.pad.sample(null,0);
    if(this.stick.id!==null)this.stick.end(this.stick.id);
    const knob=this.root.querySelector<HTMLElement>('.touch-stick span');
    if(knob) knob.style.transform='';
    this.source='mouse';
  }
  setActive(value:boolean) {
    if(this.active!==value) {
      this.active=value;
      if(!value) this.reset();
      else if(this.hasTouch) this.source='touch';
    }
    this.root.hidden=!(value && this.hasTouch);
    this.canvas.classList.toggle('touch-play',value && this.hasTouch);
    if(!value) this.cursor.hidden=true;
  }
  sample(dt:number, fps:boolean, ndc:{x:number;y:number}, sensitivity:number) {
    let device: Gamepad | null = null;
    if(this.active && !document.hidden && !this.blurred) {
      try { device=Array.from(navigator.getGamepads?.() ?? []).find(p=>p?.connected && p.mapping==='standard') ?? null; }
      catch { /* Algunos iframes no permiten Gamepad API. */ }
    }
    const p=this.pad.sample(device,dt);
    if(p.active) this.source='pad';
    else if(!device && this.source==='pad') this.source=this.hasTouch?'touch':'mouse';
    const fromPad=this.source==='pad';
    const move=fromPad?p.move:this.stick.move;
    const dx=fromPad?p.look.x:this.dx,dy=fromPad?p.look.y:this.dy;
    if(!fps && this.alternative) {
      if(!fromPad && this.aimPoint) Object.assign(ndc,this.aimPoint);
      else if(fromPad) {
        const bounds=this.canvas.getBoundingClientRect();
        ndc.x=Math.max(-1,Math.min(1,ndc.x+dx*2*sensitivity/Math.max(1,bounds.width)));
        ndc.y=Math.max(-1,Math.min(1,ndc.y-dy*2*sensitivity/Math.max(1,bounds.height)));
      }
    }
    this.cursor.hidden=!this.active || fps || !this.alternative;
    if(!this.cursor.hidden) {
      this.cursor.style.left=((ndc.x+1)*50)+'%';this.cursor.style.top=((1-ndc.y)*50)+'%';
    }
    const result={move, dx, dy, click:fromPad?p.click:this.pendingClick,
      held:fromPad?p.held:this.fireId!==null, keys:fromPad?p.keys:this.keys, wheel:fromPad?p.wheel:this.wheel};
    this.dx=this.dy=this.wheel=0;this.pendingClick=false;this.keys=[];
    return result;
  }
}
