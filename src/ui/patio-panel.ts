import { icon, type IconId } from './icons';

type Reward = 'municion' | 'soldadura' | 'chatarra';
export interface PatioView {
  baliza: null | { cost:number; selected:boolean; disabled:boolean };
  alijo: null | {id:number; choices:readonly {kind:Reward; label:string}[]; canClaim:boolean};
  receipt?:string;
}
const seals: Record<Reward, IconId> = {municion:'municion',soldadura:'reparacion',chatarra:'chatarra'};

export class PatioPanel {
  private panel = document.createElement('section');
  private last = '';
  constructor(mount:HTMLElement, private actions:{onBaliza:()=>void;onClaim:(wave:number,id:Reward)=>void}) {
    this.panel.className='patio-panel';
    this.panel.setAttribute('aria-label','Equipo del Patio');
    this.panel.hidden=true;
    for(const e of ['pointerdown','pointerup','mousedown','mouseup','click']) this.panel.addEventListener(e,event=>event.stopPropagation());
    this.panel.addEventListener('keydown',e=>{if(e.key===' ' || e.key==='Enter') e.stopPropagation()});
    mount.append(this.panel);
  }
  update(view:PatioView) {
    const key=JSON.stringify(view);
    if(key===this.last) return;
    this.last=key;
    const prev=document.activeElement instanceof HTMLElement ? document.activeElement.dataset.patio : undefined;
    this.panel.replaceChildren();
    this.panel.hidden=!(view.baliza||view.alijo||view.receipt);
    const line=(text:string)=>{const p=document.createElement('small');p.textContent=text;this.panel.append(p);return p};
    const button=(id:string,text:string,glyph:IconId,action:()=>void,disabled:boolean)=>{
      const b=document.createElement('button');b.type='button';b.dataset.patio=id;b.innerHTML=icon(glyph);
      b.append(document.createTextNode(text));b.disabled=disabled;b.onclick=action;this.panel.append(b);return b;
    };
    if(view.baliza){const b=view.baliza;const el=button('baliza', 'B · Baliza · '+b.cost+' chatarra','baliza',this.actions.onBaliza,b.disabled);el.setAttribute('aria-pressed',String(b.selected));el.setAttribute('aria-keyshortcuts','B')}
    if(view.alijo){const a=view.alijo;line('Alijo de la oleada '+a.id+' · '+(a.canClaim?'elige un envío':'elige el anfitrión'));
      a.choices.forEach((c,i)=>{const k=['J','K','L'][i];const b=button(c.kind,(a.canClaim?k+' · ':'')+c.label,seals[c.kind],()=>this.actions.onClaim(a.id,c.kind),!a.canClaim); if(a.canClaim)b.setAttribute('aria-keyshortcuts',k)});
    }
    if(view.receipt){const p=line(view.receipt);p.setAttribute('role','status')}
    if(prev)Array.from(this.panel.querySelectorAll('button')).find(b=>b.dataset.patio===prev&&!b.disabled)?.focus({preventScroll:true});
  }
  dispose(){this.panel.remove()}
}
