// Adaptador de práctica DEV. No registrar en campaña, ranking o protocolo.
import {CONFIG} from '../config';
import type {PhysicsFactory} from '../fisica';
import {LocalSession,FIXED_DT} from '../net/session';
import type {Command,GameEvent,PlayerInput} from '../sim/types';
import {CARRILES,type Carril} from '../../herramientas/laboratorio-rebote/playlist/viabilidad';

export const COSTE_BOBINA=20;
export type ResultadoRebote='preparacion'|'aproximacion'|'aviso'|'vuelo'|'retorno'|'interrumpido'|'interceptado'|'escapado'|'sinOcasion';

export class ReboteSession extends LocalSession {
  resultado:ResultadoRebote='preparacion';
  bobina:{x:number;y:number}|null=null;
  private reloj=0;
  private cuenta=0;
  private lanzador=-1;
  constructor(readonly carril:Carril='norte',physics?:PhysicsFactory){
    super({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]},
      tiempos:{...CONFIG.tiempos,preparacionInicial:Number.MAX_SAFE_INTEGER}},physics);
    this.game.reset(42);
  }
  get idLanzador(){return this.lanzador<0?undefined:this.lanzador;}
  get terminado(){return ['interrumpido','interceptado','escapado','sinOcasion'].includes(this.resultado);}
  private puedePreparar(slot:number){
    const s=this.game.state;
    return slot===this.mySlot && s.players.some(p=>p.slot===slot&&p.id===this.myId) &&
      this.resultado==='preparacion' && s.phase==='preparacion' && !s.ready.includes(slot);
  }
  // Compra remota en un puerto preinstalado de la mesa táctica. La orden no
  // admite coordenadas libres y no usa el alcance de construcción FPS.
  comprarBobina(carril:Carril=this.carril,slot=this.mySlot){
    if(!this.puedePreparar(slot)||(carril!=='norte'&&carril!=='sur'))return false;
    const g=this.game,x=11,y=CARRILES[carril].y;
    if(this.bobina||g.state.scrap<COSTE_BOBINA||!g.map.inside(x,y)||!g.map.buildable[g.map.idx(x,y)]||
      g.map.staticBlocked(x,y)||g.pieceAt(x,y))return false;
    const ocupa=(a:{x:number;y:number},r:number)=>Math.hypot(Math.max(x-a.x,0,a.x-x-1),Math.max(y-a.y,0,a.y-y-1))<r;
    if(g.state.players.some(p=>ocupa(p,g.cfg.jugador.radio))||
      g.state.zombies.some(z=>z.hp>0&&ocupa(z,g.cfg.zombis[z.kind].radio)))return false;
    g.state.scrap-=COSTE_BOBINA;this.bobina={x,y};return true;
  }
  override send(cmd:Command){
    if(!('slot' in cmd)||!this.puedePreparar(cmd.slot))return;
    if(cmd.t==='listo')return super.send(cmd);
    if(cmd.t!=='construir'||cmd.kind!=='barricada'||cmd.cx!==9||![8,12].includes(cmd.cy)){
      if(cmd.t==='construir')this.onBuildResult?.(false,'fuera');return;
    }
    super.send(cmd);
  }
  override tick(dt:number,input:PlayerInput):GameEvent[]{
    const eventos:GameEvent[]=[];
    this.reloj=Math.min(.25,this.reloj+dt);
    while(this.reloj>=FIXED_DT&&!this.terminado){
      this.reloj-=FIXED_DT;
      const g=this.game,s=g.state,prev=s.ensayoRebote?.arco.fase;
      const vida=s.zombies.find(z=>z.id===this.lanzador)?.hp??0;
      const ev=super.tick(FIXED_DT,{...input,weapon:'pistola'});eventos.push(...ev);
      if(this.resultado==='preparacion'&&s.phase==='oleada'){
        // La orden listo ya emitió el evento de oleada real. Sustituimos solo
        // su cola aún sin ejecutar por los dos spawns del guion local.
        s.spawnQueue=[];const c=CARRILES[this.carril];
        this.lanzador=g.spawnZombie('bruto',8.35,c.y+.08).id;
        g.spawnZombie('corredor',c.corredorX,c.corredorY);
        this.resultado='aproximacion';continue;
      }
      if(this.resultado==='preparacion')continue;
      this.cuenta++;
      if(this.resultado==='aproximacion'){
        const l=s.zombies.find(z=>z.id===this.lanzador);
        if(l&&Math.floor(l.x)===8&&Math.floor(l.y)===CARRILES[this.carril].y)
          g.iniciarEnsayoRebote(l.id,1,0,this.bobina??undefined);
      }
      const e=s.ensayoRebote;
      if(!e){if(this.cuenta>=180||s.phase!=='oleada')this.resultado='sinOcasion';continue;}
      const fase=e.arco.fase;
      if(fase==='aterrizado')this.resultado='escapado';
      else if(fase==='cancelado'){
        const pasajeroVivo=s.zombies.some(z=>z.id===e.arco.pasajero&&z.hp>0);
        const hp=s.zombies.find(z=>z.id===this.lanzador)?.hp??0;
        this.resultado=!pasajeroVivo?'sinOcasion':prev==='retorno'&&e.bobina&&!e.bobina.cargada?'interceptado':
          prev==='aviso'&&hp<vida&&ev.some(v=>v.t==='disparo'&&v.hit&&v.slot===0&&v.weapon==='pistola')?'interrumpido':'sinOcasion';
      }else this.resultado=fase;
    }
    return eventos;
  }
}
