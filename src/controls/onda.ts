import { clamp, deltaAngle } from '../vallepino';
import type { Action, Intent, Order } from '../sim/emision';
import type { Eyes } from '../render/onda/escena';

export interface Controls{ sensitivity:number; invert:boolean; assist:boolean }
export type Button='pause'|'reanudar'|'audio'|'ayuda'|'mapa'|'diagnostico'|'hombro'|'pantalla'|'aceptar'|'opcion1'|'opcion2'|'opcion3';
const actions:Record<string,Action>={KeyE:'usar',KeyQ:'onda',KeyR:'volver',KeyX:'retirar',Space:'salto',KeyG:'bocina',
  Enter:'listo',NumpadEnter:'listo',KeyV:'marca'};
const keys:Record<string,Button>={Escape:'pause',KeyP:'pause',KeyM:'audio',KeyH:'ayuda',Tab:'mapa',KeyB:'mapa',F3:'diagnostico',
  KeyC:'hombro',F11:'pantalla'};
const zone=(n=0)=>!Number.isFinite(n)||Math.abs(n)<.165?0:(n-Math.sign(n)*.165)/.835;
export class Hands{
  look:Eyes={yaw:0,pitch:.073,shoulder:1};
  tool=0; weapon=0; unlocked=1; touch=false; pad=false; active=false;
  private down=new Set<string>();
  private firePointer?:number;private flash=false;
  private queue:Order[]=[];
  private joystick={x:0,z:0};
  private lastButtons:boolean[]=[];
  private padBlocked=false;private lockBlocked=false;
  private drag?:{x:number;y:number;id:number};
  private wasLocked=false;
  private lastTap=-Infinity;
  private stick?:{x:number;y:number;id:number;el:HTMLElement};
  constructor(private canvas:HTMLCanvasElement,private cfg:Controls,private menu:(b:Button)=>void){
    this.touch=matchMedia('(pointer:coarse)').matches;
    window.addEventListener('keydown',e=>{
      if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
      const n=/^(Digit|Numpad)[1-3]$/.test(e.code)?Number(e.code.slice(-1)):0;
      const k=e.code;
      if(!e.repeat&&(this.active||k==='KeyP'||k==='Escape'||n))this.device('desktop');
      if(!this.active){
        if(!e.repeat&&k==='Escape')this.menu('pause');
        if(!e.repeat&&k==='KeyP')this.menu('reanudar');
        if(!e.repeat&&n)this.menu(('opcion'+n) as Button);
        return;
      }
      if(actions[k]||keys[k]||n||k.startsWith('Arrow'))e.preventDefault();
      if(e.repeat)return;
      this.down.add(k);
      if(keys[k])this.menu(keys[k]);
      if(actions[k])this.act(actions[k]);
      if(n)this.weapon=n-1;
      if(k==='KeyT')this.tool=(this.tool+1)%3;
      if(k==='KeyF')this.flash=true;
    });
    window.addEventListener('keyup',e=>this.down.delete(e.code));
    window.addEventListener('blur',()=>this.clear());
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{
      if(!this.active)return;
      this.device('desktop');
      e.preventDefault();
      this.weapon=(this.weapon+this.unlocked+Math.sign(e.deltaY))%this.unlocked;
    },{passive:false});
    canvas.addEventListener('pointerdown',e=>{
      if(!this.active)return;
      e.preventDefault();
      if(e.pointerType==='touch'){
        this.device('touch');
        const now=performance.now();if(now-this.lastTap<235)this.act('salto');this.lastTap=now;
        if(!this.drag){this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId)}
        return;
      }
      this.mouseDown(e);
    });
    window.addEventListener('pointerup',e=>this.release(e.pointerId));
    window.addEventListener('pointercancel',e=>this.release(e.pointerId));
    document.addEventListener('pointerlockchange',()=>{
      const now=this.locked;
      if(this.wasLocked&&!now&&this.active){this.clear();this.menu('pause')}
      this.wasLocked=now;
    });
    window.addEventListener('pointermove',e=>{
      if(!this.active)return;
      if(e.pointerType==='mouse'){
        // Al pulsar otro botón mientras se dispara, Chrome envía pointermove.
        // button indica el que ha cambiado y buttons cuáles siguen pulsados.
        if(e.button>=0&&e.button<=2&&typeof e.buttons==='number'){
          const mask=[1,4,2][e.button];
          if(e.buttons&mask)this.mouseDown(e);
          else if(e.button===0)this.release(e.pointerId);
          return;
        }
        if(e.movementX||e.movementY)this.device('desktop');
      }
      if(this.stick?.id===e.pointerId){
        const {x,y,el}=this.stick;
        const r=el.clientWidth*.315,dx=e.clientX-x,dy=e.clientY-y,scale=Math.max(1,Math.hypot(dx,dy)/r);
        this.joystick={x:dx/scale/r,z:-dy/scale/r};
        el.style.setProperty('--jx',dx/scale+'px');el.style.setProperty('--jy',dy/scale+'px');return;
      }
      if(this.locked)this.aim(e.movementX,e.movementY,.00286);
      else if(this.drag?.id===e.pointerId){
        this.aim(e.clientX-this.drag.x,e.clientY-this.drag.y,e.pointerType==='touch'?.0066:.0045);
        this.drag.x=e.clientX;this.drag.y=e.clientY;
      }
    });
  }
  private mouseDown(e:PointerEvent){
    this.device('desktop');
    if(e.button===2){this.act('bocina');return}
    if(e.button===1){this.act('marca');return}
    if(e.button===0){
      this.firePointer=e.pointerId;this.flash=true;
      if(!this.locked){this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};this.lock()}
    }
  }
  private device(mode:'desktop'|'touch'|'pad'){
    if(this.touch&&mode!=='touch'){
      // Al esconder los botones, ningún dedo debe seguir moviendo al personaje.
      if(this.stick)this.release(this.stick.id);
      this.drag=undefined;this.firePointer=undefined;this.lastTap=-Infinity;
    }
    this.touch=mode==='touch';this.pad=mode==='pad';
  }
  private gamepad(){
    if(this.padBlocked||document.hidden||!document.hasFocus())return;
    try{
      return navigator.getGamepads?.().find(q=>q?.connected&&q.mapping==='standard');
    }catch(error){
      // Un aula virtual puede prohibir esta API sin retirarla de navigator.
      if(error instanceof DOMException&&error.name==='SecurityError')this.padBlocked=true;
    }
  }
  pollResume(){
    if(this.active)return;
    const pad=this.gamepad();
    const start=pad?.buttons[9]?.pressed&&!this.lastButtons[9];
    this.lastButtons=pad?.buttons.map(b=>b.pressed)??[];
    if(start){this.device('pad');this.menu('reanudar')}
  }
  get locked(){return document.pointerLockElement===this.canvas}
  get dragOnly(){return this.lockBlocked||!this.canvas.requestPointerLock}
  lock(){
    if(!this.active||this.touch||this.pad||this.locked||this.dragOnly)return;
    const restricted=(error:unknown)=>{
      // Esc puede impedir la captura durante un instante. Solo se memoriza
      // el bloqueo de seguridad de un marco, no un rechazo transitorio.
      if(window.top!==window&&error instanceof DOMException&&error.name==='SecurityError')
        this.lockBlocked=true;
    };
    try{
      const frame=window.frameElement;
      if(frame?.hasAttribute('sandbox')&&!frame.getAttribute('sandbox')?.split(/\s+/).includes('allow-pointer-lock')){
        this.lockBlocked=true;return;
      }
      this.canvas.requestPointerLock()?.catch(restricted);
    }catch(error){restricted(error)}
  }
  private release(id:number){
    if(this.firePointer===id)this.firePointer=undefined;
    if(this.drag?.id===id)this.drag=undefined;
    if(this.stick?.id===id){
      this.stick.el.style.removeProperty('--jx');this.stick.el.style.removeProperty('--jy');
      this.stick=undefined;this.joystick={x:0,z:0};
    }
  }
  private aim(x:number,y:number,speed:number){
    if(Math.abs(x)>innerWidth*.7||Math.abs(y)>innerHeight*.7)return;
    this.look.yaw=deltaAngle(0,this.look.yaw+x*this.cfg.sensitivity*speed);
    this.look.pitch=clamp(this.look.pitch+y*this.cfg.sensitivity*speed*(this.cfg.invert?-1:1),-.74,.87);
  }
  clear(){
    this.queue=[];this.down.clear();this.flash=false;this.firePointer=undefined;this.drag=undefined;this.lastTap=-Infinity;
    if(this.stick)this.release(this.stick.id);
    this.joystick={x:0,z:0};
  }
  enable(on:boolean){
    if(this.active===on)return;
    this.active=on;this.clear();
    if(!on&&this.locked)document.exitPointerLock();
    if(on){(document.activeElement as HTMLElement)?.blur();this.canvas.focus({preventScroll:true})}
  }
  reset(yaw=0){this.clear();this.tool=0;this.weapon=0;this.look={yaw,pitch:.073,shoulder:1}}
  act(a:Action,v?:number){if(this.queue.length<8)this.queue.push({a,v})}
  bindPad(h:HTMLElement){
    h.addEventListener('pointerdown',e=>{
      const el=(e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if(!el||!this.active)return;
      if(e.pointerType==='touch')this.device('touch');
      e.preventDefault();el.setPointerCapture(e.pointerId);
      const a=el.dataset.act!;
      if(a==='stick'){
        const b=el.getBoundingClientRect();
        this.stick={id:e.pointerId,x:b.x+b.width/2,y:b.y+b.height/2,el};return;
      }
      if(a==='fire'){this.firePointer=e.pointerId;this.flash=true;return}
      if(a==='kit'){this.tool=(this.tool+1)%3;return}
      if(a==='weapon'){this.weapon=(this.weapon+1)%this.unlocked;return}
      if(a==='pause'||a==='mapa')this.menu(a);
      else this.act(a as Action);
    });
  }
  read(seconds:number):Intent{
    const has=(k:string)=>Number(this.down.has(k));
    let right=has('KeyD')-has('KeyA')+this.joystick.x,up=has('KeyW')-has('KeyS')+this.joystick.z;
    let fire=this.flash||this.firePointer!==undefined||this.down.has('KeyF');
    let boost=this.down.has('ShiftLeft')||this.down.has('ShiftRight');
    const pad=this.gamepad();
    if(pad){
      const on=(i:number)=>!!pad.buttons[i]?.pressed;
      const press=(i:number)=>on(i)&&!this.lastButtons[i];
      const x=zone(pad.axes[0]),z=zone(pad.axes[1]),rx=zone(pad.axes[2]),ry=zone(pad.axes[3]);
      if(x||z||rx||ry||pad.buttons.some(b=>b.pressed))this.device('pad');
      if(press(9))this.menu('pause');
      if(this.active){
        right+=x;up-=z;
        this.aim(rx,ry,seconds*3.07);
        fire||=on(7);boost||=on(10);
        if(press(0))this.act('usar');
        if(press(1))this.act('salto');
        if(press(2))this.act('volver');
        if(press(3))this.act('onda');
        if(press(6))this.act('bocina');
        if(press(12))this.act('listo');
        if(press(13))this.act('marca');
        if(press(4))this.tool=(this.tool+1)%3;
        if(press(5))this.weapon=(this.weapon+1)%this.unlocked;
      }
      else {right=up=0;fire=boost=false}
      this.lastButtons=pad.buttons.map(b=>b.pressed);
    }else {this.lastButtons=[];this.pad=false}
    this.aim(has('ArrowRight')-has('ArrowLeft'),(has('ArrowDown')-has('ArrowUp'))*.56,seconds*2.35);
    const {yaw,pitch}=this.look,s=Math.sin(yaw),c=Math.cos(yaw);
    const intent={x:up*s+right*c,z:-up*c+right*s,yaw,pitch,boost,fire,tool:this.tool,weapon:this.weapon,orders:this.queue,assist:this.cfg.assist};
    this.queue=[];this.flash=false;return intent;
  }
}
