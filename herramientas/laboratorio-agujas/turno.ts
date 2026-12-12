import {CONFIG,type ZombieKind} from '../../src/config';
import {Game} from '../../src/sim/game';

const cfg=structuredClone(CONFIG);
cfg.mapa={...cfg.mapa, id:'bifurcacion-dev',ancho:18,alto:14,entradas:[{lado:'oeste',desde:7,hasta:7}],radio:{x:15,y:7,ancho:1,alto:1},obstaculos:[{x:6,y:5,ancho:5,alto:2}]};
export const RELE=660, AVISO=180, RECARGA=120, PRECIO=15;
export type Ruta='directa'|'rodeo';
// Un turno contiene exactamente un convoy. Las órdenes solo se consultan en
// celdas que intersecan la vía larga. La velocidad, separación y ataque son Game.
class Vias extends Game{
  ruta:Ruta='directa';
  override nextCell(k:ZombieKind,x:number,y:number){
    if(k==='comun'&&this.ruta==='rodeo'){
      let d:{x:number;y:number}|undefined;
      if(x===4&&y>3&&y<=7)d={x,y:y-1};
      else if(y===3&&x>=4&&x<12)d={x:x+1,y};
      if(d&&!this.map.staticBlocked(d.x,d.y))return {...d,barricade:false};
    }
    return super.nextCell(k,x,y);
  }
}
function via(){ return new Vias(cfg,31); }
export class Turno{
  game=via();fase:'aviso'|'marcha'|'recarga'|'fin'='aviso';
  reloj=0; convoy=1; saldo=PRECIO; baliza=false;cortado=false;
  llegadas:number[]=[];salvados=0;
  montar(){
    if(this.fase!=='aviso'||this.baliza||this.cortado||this.saldo<PRECIO)return false;
    this.saldo-=PRECIO;this.baliza=true;return true;
  }
  cortar(){
    // Pulso de llave: el relé acepta la orden solo en el último segundo del aviso.
    if(this.fase!=='aviso'||this.baliza||this.cortado||this.reloj<AVISO-60)return false;
    this.cortado=true;return true;
  }
  paso(){
    if(this.fase==='fin')return;
    this.reloj++;
    if(this.fase==='aviso'&&this.reloj===AVISO){
      this.game.ruta=this.baliza||this.cortado?'rodeo':'directa';
      this.game.state.phase='oleada';
      this.game.spawnZombie('comun',2.45,7.5);this.game.spawnZombie('comun',1.45,7.5);
      this.fase='marcha';this.reloj=0;
    }else if(this.fase==='marcha'){
      this.game.step(1/60,{});
      if(this.game.state.zombies.some(z=>z.mode==='radio')){
        this.llegadas.push(this.reloj);if(this.reloj>=RELE)this.salvados++;
        this.fase=this.convoy===2?'fin':'recarga';this.reloj=0;
      }
    }else if(this.fase==='recarga'&&this.reloj===RECARGA){
      this.game=via();this.convoy++;this.cortado=false;this.reloj=0;this.fase='aviso';
    }
  }
}
