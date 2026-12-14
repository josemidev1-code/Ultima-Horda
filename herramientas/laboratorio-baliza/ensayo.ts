import {CONFIG,type ZombieKind} from '../../src/config';
import {Game} from '../../src/sim/game';
import {emitirSOS,nuevaBaliza,pasoSOS,type BalizaSOS} from '../../src/sim/baliza';
import type {GameState} from '../../src/sim/types';

export const SITIOS={cruce:{x:8,y:10},desvio:{x:7,y:7}} as const;
export type SitioBaliza=keyof typeof SITIOS;
const cfg={...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[{x:7,y:6,ancho:4,alto:1}]}};
const sinReservas=new Set<number>();
class MundoBaliza extends Game {
  // El escenario contiene EXACTAMENTE un común. Esta adaptación no sirve como
  // integración para una horda: nextCell no lleva id de actor.
  desvio?: {cx:number;cy:number;x:number;y:number};
  override nextCell(k:ZombieKind,cx:number,cy:number){
    const d=this.desvio;
    return k==='comun'&&d&&cx===d.cx&&cy===d.cy?{x:d.x,y:d.y,barricade:false}:super.nextCell(k,cx,cy);
  }
}
interface Registro {sitio:SitioBaliza;baliza:BalizaSOS;tick:number;llegadaComun:number|null;llegadaBruto:number|null;
  fase:'enCurso'|'fin';objetivosAlEmitir:number[]}
export interface EnsayoBaliza extends Registro {game:MundoBaliza}
export interface FotoBaliza extends Registro {mundo:GameState}
export function crearEnsayoBaliza():EnsayoBaliza{
  const game=new MundoBaliza(cfg,42);game.state.phase='oleada';
  game.spawnZombie('comun',3.5,10.5);game.spawnZombie('bruto',7.5,8.5);
  return {game,tick:0,sitio:'desvio',baliza:nuevaBaliza(7,7),fase:'enCurso',llegadaComun:null,llegadaBruto:null,objetivosAlEmitir:[]};
}
export function elegirBaliza(e:EnsayoBaliza,sitio:SitioBaliza){
  if(e.fase==='fin'||e.baliza.fase!=='lista')return false;
  e.sitio=sitio;const {x,y}=SITIOS[sitio];e.baliza=nuevaBaliza(x,y);return true;
}
const campo=(g:MundoBaliza)=>({mapa:g.map,bloqueada:g.isBarricade});
export function emitirBaliza(e:EnsayoBaliza){
  if(e.fase==='fin'||e.baliza.fase!=='lista')return false;
  e.baliza=emitirSOS(campo(e.game),e.baliza,e.game.state.zombies,sinReservas);
  e.objetivosAlEmitir=[...e.baliza.ids];return e.baliza.fase==='pulso';
}
export function fotoBaliza(e:EnsayoBaliza):FotoBaliza{
  const {game,...resto}=e;return structuredClone({...resto,mundo:game.state});
}
export function restaurarBaliza(f:FotoBaliza):EnsayoBaliza{
  const {mundo,...resto}=structuredClone(f);const game=new MundoBaliza(cfg,42);game.setState(mundo);return {...resto,game};
}
export function avanzarBaliza(e:EnsayoBaliza):FotoBaliza{
  if(e.fase==='fin')return fotoBaliza(e);
  const g=e.game, actores=g.state.zombies;
  const paso=pasoSOS(campo(g),e.baliza,actores,sinReservas);e.baliza=paso.estado;
  const d=paso.destinos[0],z=d&&actores.find(a=>a.id===d.id);
  if(z&&d)g.desvio={cx:Math.floor(z.x),cy:Math.floor(z.y),...d.celda};
  g.step(1/60,{});g.desvio=undefined;e.tick++;
  for(const a of g.state.zombies)if(a.mode==='radio'){
    if(a.kind==='comun')e.llegadaComun??=e.tick;
    if(a.kind==='bruto')e.llegadaBruto??=e.tick;
  }
  if(e.llegadaComun!==null&&e.llegadaBruto!==null||g.state.phase!=='oleada')e.fase='fin';
  return fotoBaliza(e);
}
