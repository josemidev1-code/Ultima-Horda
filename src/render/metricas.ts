/** Datos reales del cuadro: incluye las pasadas de sombra que contabiliza WebGLRenderer.info. */
export const presupuesto=(calls:number,tris:number)=>calls<=200 && tris<=300000;
type Atajo=Pick<KeyboardEvent,'code'|'repeat'|'ctrlKey'|'metaKey'|'shiftKey'|'altKey'|'defaultPrevented'>;
export const teclaPanel=(e:Atajo,editando:boolean)=>e.code==='F3'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented&&!editando;
export class MuestraRender {
  private desde:number|null=null; private ultimo:number|null=null; private cuadros=0;
  private fps:number|null=null;
  frame(ahora:number) {
    if(this.ultimo===null||ahora-this.ultimo>1500||ahora<=this.ultimo){
      this.desde=ahora;this.ultimo=ahora;this.cuadros=0;this.fps=null;return this.fps;
    }
    this.ultimo=ahora;this.cuadros++;
    const intervalo=ahora-this.desde!;
    if(intervalo>=500){this.fps=this.cuadros*1000/intervalo;this.desde=ahora;this.cuadros=0;}
    return this.fps;
  }
}
export class PanelRendimiento{
  private readonly muestra=new MuestraRender();
  private panel:HTMLElement|null=null;
  private ultimaLectura=-Infinity;
  constructor(){
    window.addEventListener('keydown',e=>{
      const editando=e.composedPath().some(el=>el instanceof HTMLElement&&
        (el.isContentEditable||el.matches('input,textarea,select,[role="textbox"]')));
      if(!teclaPanel(e,editando))return;
      e.preventDefault();
      if(!this.panel){
        const p=document.createElement('aside');
        p.id='rendimiento-f3';p.setAttribute('aria-label','Rendimiento de render, F3 para cerrar');
        p.style.cssText='position:fixed;right:12px;top:3.6rem;z-index:99;pointer-events:none;white-space:pre;padding:.7rem .9rem;background:#111923ed;color:#f0f3f5;border:1px solid #728699;border-radius:.45rem;font:600 12px/1.5 ui-monospace,monospace;font-variant-numeric:tabular-nums';
        p.hidden=true;document.body.appendChild(p);this.panel=p;
      }
      this.panel.hidden=!this.panel.hidden;this.ultimaLectura=-Infinity;
    });
  }
  frame(ahora:number,render:{calls:number;triangles:number}){
    const fps=this.muestra.frame(ahora), p=this.panel;
    if(!p||p.hidden||ahora-this.ultimaLectura<250)return;
    this.ultimaLectura=ahora;
    const ok=presupuesto(render.calls,render.triangles);
    p.textContent='RENDIMIENTO · F3\n'+(fps===null?'…':fps.toFixed(0))+' FPS\n'+render.calls+' / 200 llamadas\n'+render.triangles.toLocaleString('es-ES')+' / 300.000 triángulos\n'+(ok?'✓ Dentro del presupuesto':'! PRESUPUESTO SUPERADO');
    p.style.borderColor=ok?'#73b3a5':'#e09068';
  }
}
