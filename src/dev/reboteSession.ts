// Adaptador de práctica DEV. No registrar en campaña, ranking o protocolo.
import type {PhysicsFactory} from '../fisica';
import {LocalSession,FIXED_DT} from '../net/session';
import type {Command,GameEvent,PlayerInput} from '../sim/types';
import {ReboteDirector,configRebote,type Carril} from './reboteDirector';
export {COSTE_BOBINA,type ResultadoRebote} from './reboteDirector';

export class ReboteSession extends LocalSession {
  readonly director:ReboteDirector;
  private reloj=0;
  private pendientes:GameEvent[]=[];
  constructor(readonly carril:Carril='norte',physics?:PhysicsFactory){
    super(configRebote(),physics);this.game.reset(42);this.director=new ReboteDirector(this.game,carril);
  }
  get resultado(){return this.director.resultado;}
  get bobina(){return this.director.bobina;}
  get idLanzador(){return this.director.idLanzador;}
  get terminado(){return this.director.terminado;}
  comprarBobina(carril:Carril=this.carril,slot=this.mySlot){
    return slot===this.mySlot&&this.director.comprarBobina(this.myId,carril);
  }
  override send(cmd:Command){
    const antes=this.game.state.events.length,r=this.director.orden(this.myId,cmd);
    this.pendientes.push(...this.game.state.events.slice(antes));
    if(cmd.t==='construir'||cmd.t==='desmontar')this.onBuildResult?.(r.ok,r.reason);
  }
  override tick(dt:number,input:PlayerInput):GameEvent[]{
    const eventos=this.pendientes;this.pendientes=[];
    this.reloj=Math.min(.25,this.reloj+dt);
    while(this.reloj>=FIXED_DT&&!this.terminado){
      this.reloj-=FIXED_DT;eventos.push(...this.director.paso({[this.myId]:input}));
    }
    return eventos;
  }
}
