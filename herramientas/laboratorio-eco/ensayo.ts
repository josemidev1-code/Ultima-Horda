// Laboratorio local; sin registrar arma ni daño especial en la campaña.
// La pistola suple la trayectoria de una clavija. Solo su impacto real, de
// un proyectil sin explosión, puede emitir una marca/pulso en este escenario.
import {CONFIG} from '../../src/config';
import {Game} from '../../src/sim/game';
import {ecoInicial,resolverEco,type EstadoEco,type ImpactoEco} from '../../src/sim/eco';
import type {GameState,PlayerInput} from '../../src/sim/types';

export type FaseEco='enCurso'|'descarga'|'sinDescarga';
export interface FeedbackEco {tipo:'fallo'|'marca'|'descarga'|'caducidad';tick:number;objetivo:number|null}
export interface EnsayoEco {
  game:Game;eco:EstadoEco;fase:FaseEco;ultimo:FeedbackEco|null;eventos:FeedbackEco[];
}
export interface FotoEco {
  mundo:GameState;eco:EstadoEco;fase:FaseEco;cartuchos:number;ultimo:FeedbackEco|null;eventos:FeedbackEco[];
}
// Blancos de entrenamiento quietos y separados: idéntica cadencia, puntería
// y confirmación de daño que en Game. CONFIG de campaña permanece intacta.
const cfg={...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]},
  zombis:{...CONFIG.zombis,bruto:{...CONFIG.zombis.bruto,velocidad:0}}};
export function crearEco():EnsayoEco {
  const game=new Game(cfg,42);game.state.phase='oleada';game.addPlayer('local',0);
  const p=game.state.players[0];Object.assign(p,{x:6.5,y:8.5,aim:0});p.ammo.pistola=2;
  game.spawnZombie('bruto',10.5,6.5);game.spawnZombie('bruto',10.5,10.5);
  return {game,eco:ecoInicial(),fase:'enCurso',ultimo:null,eventos:[]};
}
// Copia independiente: la foto no otorga al visor propiedad del estado del host.
export function fotoEco(e:EnsayoEco):FotoEco {
  return structuredClone({mundo:e.game.state,eco:e.eco,fase:e.fase,cartuchos:e.game.state.players[0].ammo.pistola,
    ultimo:e.ultimo,eventos:e.eventos});
}
export function restaurarEco(foto:FotoEco):EnsayoEco {
  const f=structuredClone(foto),game=new Game(cfg,42);game.setState(f.mundo);
  return {game,eco:f.eco,fase:f.fase,ultimo:f.ultimo,eventos:f.eventos};
}
export function avanzarEco(e:EnsayoEco,input:PlayerInput):FotoEco {
  if(e.fase!=='enCurso')return fotoEco(e);
  const g=e.game, tick=e.eco.tick+1, hp=new Map(g.state.zombies.map(z=>[z.id,z.hp]));
  g.step(1/60,{local:{...input,weapon:'pistola'}});
  e.eventos=[];
  const decir=(tipo:FeedbackEco['tipo'],objetivo:number|null)=>{
    e.ultimo={tipo,tick,objetivo};e.eventos.push(e.ultimo);
  };
  const bala=g.state.events.find(v=>v.t==='disparo'&&v.slot===0&&v.weapon==='pistola');
  const impacto=bala?.t==='disparo'&&bala.hit
    ?g.state.zombies.filter(z=>hp.has(z.id)&&z.hp<hp.get(z.id)!):[];
  // En este fixture no hay trampas, ataques de aliados ni explosiones. No
  // adivinar blanco si se introduce alguna fuente adicional de daño en el futuro.
  const lote:ImpactoEco[]=impacto.length===1?[{autor:0,orden:2-g.state.players[0].ammo.pistola,tick,
    objetivo:impacto[0].id,fuente:'clavija'}]:[];
  const vivos=new Set(g.state.zombies.map(z=>z.id));
  const res=resolverEco(e.eco,tick,vivos,lote);
  for(const m of e.eco.marcas)if(tick>=m.vence)decir('caducidad',m.objetivo);
  if(bala&&!lote.length)decir('fallo',null);
  if(lote.length&&!res.pulsos.length)decir('marca',lote[0].objetivo);
  for(const pulso of res.pulsos)decir('descarga',pulso.objetivo);
  e.eco=res.estado;
  if(res.pulsos.length)e.fase='descarga';
  else if(g.state.players[0].ammo.pistola<=0||g.state.phase!=='oleada')e.fase='sinDescarga';
  return fotoEco(e);
}
