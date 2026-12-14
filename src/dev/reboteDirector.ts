import {CONFIG} from '../config';
import type {Game} from '../sim/game';
import type {BuildBlock,Command,GameEvent,PlayerInput} from '../sim/types';
import {CARRILES,type Carril} from '../../herramientas/laboratorio-rebote/playlist/viabilidad';

export const COSTE_BOBINA=20;
export type ResultadoRebote='preparacion'|'aproximacion'|'aviso'|'vuelo'|'retorno'|'interrumpido'|'interceptado'|'escapado'|'sinOcasion';

export type {Carril};
export interface FotoDirector {
  v:1; tick:number; carril:Carril; resultado:ResultadoRebote;
  bobina:{x:number;y:number}|null; cuenta:number; lanzador:number;
}
export function configRebote(){return {...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]},
  tiempos:{...CONFIG.tiempos,preparacionInicial:Number.MAX_SAFE_INTEGER}};}
export class ReboteDirector {
  resultado:ResultadoRebote='preparacion';
  bobina:{x:number;y:number}|null=null;
  private tick=0;
  private cuenta=0;
  private lanzador=-1;
  constructor(readonly game:Game,readonly carril:Carril){}
  foto():FotoDirector{return {v:1,tick:this.tick,carril:this.carril,resultado:this.resultado,
    bobina:this.bobina?{...this.bobina}:null,cuenta:this.cuenta,lanzador:this.lanzador};}
  static restaurar(game:Game,f:FotoDirector){
    if(f.v!==1||!Number.isSafeInteger(f.tick)||f.tick<0||Math.abs(game.state.time-f.tick/60)>1e-5||
      !Number.isSafeInteger(f.cuenta)||f.cuenta<0||f.cuenta>f.tick||!Number.isSafeInteger(f.lanzador)||
      !['norte','sur'].includes(f.carril)||!['preparacion','aproximacion','aviso','vuelo','retorno','interrumpido','interceptado','escapado','sinOcasion'].includes(f.resultado)||
      (f.bobina!==null&&!(f.bobina.x===11&&[8,12].includes(f.bobina.y))))throw Error('Foto del director incompatible');
    const arco=game.state.ensayoRebote?.arco;
    const esperada:Partial<Record<ResultadoRebote,string>>={aviso:'aviso',vuelo:'vuelo',retorno:'retorno',
      interrumpido:'cancelado',interceptado:'cancelado',escapado:'aterrizado'};
    const faseEsperada=esperada[f.resultado];
    if((f.resultado==='preparacion'&&(game.state.phase!=='preparacion'||f.lanzador!==-1||f.cuenta!==0||arco))||
      (f.resultado!=='preparacion'&&f.lanzador<1)||
      (f.resultado==='aproximacion'&&(game.state.phase!=='oleada'||arco||f.cuenta>=180))||
      (faseEsperada&&(arco?.fase!==faseEsperada||arco?.lanzador!==f.lanzador))||
      (f.resultado==='interceptado'&&game.state.ensayoRebote?.bobina?.cargada!==false)||
      (arco&&arco.fase!=='cancelado'&&f.resultado==='sinOcasion'))
      throw Error('Foto no corresponde al encuentro');
    const montaje=game.state.ensayoRebote?.bobina;
    if(arco && (Boolean(montaje)!==Boolean(f.bobina) ||
      (montaje&&f.bobina&&(montaje.x!==f.bobina.x+.5||montaje.y!==f.bobina.y+.5))))
      throw Error('Puerto de bobina incoherente');
    const d=new ReboteDirector(game,f.carril);d.tick=f.tick;d.cuenta=f.cuenta;d.lanzador=f.lanzador;
    d.resultado=f.resultado;d.bobina=f.bobina?{...f.bobina}:null;return d;
  }
  get idLanzador(){return this.lanzador<0?undefined:this.lanzador;}
  get terminado(){return ['interrumpido','interceptado','escapado','sinOcasion'].includes(this.resultado);}
  private puedePreparar(id:string,slot:number){
    const s=this.game.state;
    return [0,1].includes(slot) && s.players.some(p=>p.slot===slot&&p.id===id) &&
      this.resultado==='preparacion' && s.phase==='preparacion' && !s.ready.includes(slot);
  }
  // Compra remota en un puerto preinstalado de la mesa táctica. La orden no
  // admite coordenadas libres y no usa el alcance de construcción FPS.
  comprarBobina(id:string,carril:Carril=this.carril){
    const slot=this.game.state.players.find(p=>p.id===id)?.slot??-1;
    if(!this.puedePreparar(id,slot)||(carril!=='norte'&&carril!=='sur'))return false;
    const g=this.game,x=11,y=CARRILES[carril].y;
    if(this.bobina||g.state.scrap<COSTE_BOBINA||!g.map.inside(x,y)||!g.map.buildable[g.map.idx(x,y)]||
      g.map.staticBlocked(x,y)||g.pieceAt(x,y))return false;
    const ocupa=(a:{x:number;y:number},r:number)=>Math.hypot(Math.max(x-a.x,0,a.x-x-1),Math.max(y-a.y,0,a.y-y-1))<r;
    if(g.state.players.some(p=>ocupa(p,g.cfg.jugador.radio))||
      g.state.zombies.some(z=>z.hp>0&&ocupa(z,g.cfg.zombis[z.kind].radio)))return false;
    g.state.scrap-=COSTE_BOBINA;this.bobina={x,y};return true;
  }
  orden(id:string,cmd:Command):{ok:boolean;reason?:BuildBlock}{
    if(!('slot' in cmd)||!this.puedePreparar(id,cmd.slot))return {ok:false,reason:'fase'};
    if(cmd.t==='listo')return this.game.apply(cmd);
    if(cmd.t!=='construir'||cmd.kind!=='barricada'||cmd.cx!==9||![8,12].includes(cmd.cy))return {ok:false,reason:'fuera'};
    return this.game.apply(cmd);
  }
  paso(inputs:Record<string,PlayerInput|undefined>):GameEvent[]{
      if(this.terminado)return [];
      const g=this.game,s=g.state,prev=s.ensayoRebote?.arco.fase;
      const vida=s.zombies.find(z=>z.id===this.lanzador)?.hp??0;
      const autorizados:Record<string,PlayerInput|undefined>=Object.create(null);
      for(const p of s.players){const inp=inputs[p.id];if(inp)autorizados[p.id]={...inp,weapon:'pistola'};}
      g.step(1/60,autorizados);this.tick++;const ev=s.events;
      if(this.resultado==='preparacion'&&s.phase==='oleada'){
        // La orden listo ya emitió el evento de oleada real. Sustituimos solo
        // su cola aún sin ejecutar por los dos spawns del guion local.
        s.spawnQueue=[];const c=CARRILES[this.carril];
        this.lanzador=g.spawnZombie('bruto',8.35,c.y+.08).id;
        g.spawnZombie('corredor',c.corredorX,c.corredorY);
        this.resultado='aproximacion';return ev;
      }
      if(this.resultado==='preparacion')return ev;
      this.cuenta++;
      if(this.resultado==='aproximacion'){
        const l=s.zombies.find(z=>z.id===this.lanzador);
        if(l&&Math.floor(l.x)===8&&Math.floor(l.y)===CARRILES[this.carril].y)
          g.iniciarEnsayoRebote(l.id,1,0,this.bobina??undefined);
      }
      const e=s.ensayoRebote;
      if(!e){if(this.cuenta>=180||s.phase!=='oleada')this.resultado='sinOcasion';return ev;}
      const fase=e.arco.fase;
      if(fase==='aterrizado')this.resultado='escapado';
      else if(fase==='cancelado'){
        const pasajeroVivo=s.zombies.some(z=>z.id===e.arco.pasajero&&z.hp>0);
        const hp=s.zombies.find(z=>z.id===this.lanzador)?.hp??0;
        this.resultado=!pasajeroVivo?'sinOcasion':prev==='retorno'&&e.bobina&&!e.bobina.cargada?'interceptado':
          prev==='aviso'&&hp<vida&&ev.some(v=>v.t==='disparo'&&v.hit&&s.players.some(p=>p.slot===v.slot)&&v.weapon==='pistola')?'interrumpido':'sinOcasion';
      }else this.resultado=fase;
    return ev;
  }
}
