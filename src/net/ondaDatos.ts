import type { Air, Cue, DJ, Mob, Signal } from '../sim/emision';
import type { Point } from '../vallepino';

// Los mensajes llegan por transporte, antes de poder interpolarse, dibujarse
// o convertirse en el estado del siguiente anfitrión.
export const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
const coord=(o:Point)=>!!o&&finite(o.x)&&finite(o.z)&&Math.abs(o.x)<55&&Math.abs(o.z)<55;
const index=(x:number,min:number,max:number)=>Number.isInteger(x)&&x>=min&&x<=max;
export const count=(x:unknown):x is number=>finite(x)&&Number.isSafeInteger(x)&&x>=0;
const position=(x:number)=>index(x,-1,7);

function player(p:DJ,i:number){
  return coord(p)&&p.id===i&&typeof p.online==='boolean'&&typeof p.ready==='boolean'&&
    [p.yaw,p.pitch,p.run,p.gun,p.jump,p.surge,p.horn,p.power,p.dashX,p.dashZ,p.returned,p.ping,p.pingX,p.pingZ,p.signalWait].every(finite)&&
    [p.kills,p.loot,p.passes,p.helps,p.shoots].every(count)&&position(p.coveredBy)&&
    index(p.skin,0,3)&&index(p.kit,0,2)&&index(p.weapon,0,2)&&index(p.choice,-1,2)&&
    index(p.vinyl,-1,2)&&index(p.source,-1,9)&&Array.isArray(p.upgrades)&&p.upgrades.length===3&&
    p.upgrades.every(v=>index(v,0,2));
}
function enemy(m:Mob){
  return coord(m)&&count(m.id)&&index(m.type,0,3)&&index(m.lane,0,3)&&position(m.lure)&&position(m.tag)&&
    [m.side,m.hp,m.max,m.yaw,m.flash,m.kick,m.slow,m.stun,m.strike,m.last].every(finite)&&m.max>0;
}

export function validBroadcast(d:Air){
  if(!d||!['dia','noche','mejora','victoria','derrota'].includes(d.phase))return false;
  return index(d.round,0,2)&&index(d.mode,0,2)&&index(d.waves,0,3)&&index(d.hp,0,100)&&
    [d.seed,d.rng,d.score,d.kills,d.spare,d.opened,d.chain,d.best,d.duos,d.pending,d.spawned,d.seq,d.breaks].every(count)&&
    [d.time,d.era,d.left,d.decay,d.gap,d.hurt,d.beat,d.playing,d.overtime,d.noise,d.counter,d.quota,d.nextChorus,d.starLeft,d.bis].every(finite)&&
    Array.isArray(d.crew)&&d.crew.length>=2&&d.crew.length<=8&&d.crew.every(player)&&
    Array.isArray(d.mobs)&&d.mobs.length<=14&&d.mobs.every(enemy)&&
    Array.isArray(d.playlist)&&d.playlist.length<=3&&d.playlist.every(i=>index(i,0,2))&&
    Array.isArray(d.playedHomes)&&d.playedHomes.length<=3&&d.playedHomes.every(i=>index(i,0,9))&&
    index(d.track,-1,2)&&[-2,-1,4,5,6,7].includes(d.starPad)&&index(d.stars,0,3)&&
    Array.isArray(d.fields)&&d.fields.length===8&&d.fields.every(f=>f&&index(f.kind,f.level?0:-1,2)&&
      index(f.level,0,2)&&finite(f.timer)&&finite(f.flash)&&position(f.owner))&&
    Array.isArray(d.boxes)&&d.boxes.length===10&&d.boxes.every(count)&&
    Array.isArray(d.horns)&&d.horns.length<=16&&d.horns.every(h=>coord(h)&&finite(h.age)&&index(h.owner,0,7))&&
    Array.isArray(d.lanes)&&d.lanes.length>0&&d.lanes.length<=4&&d.lanes.every(l=>index(l,0,3));
}

const signals=new Set<Signal>(['vinilo','pase','temazo','ritmo','ruido','corte','disco','bajo','rayo','nueva',
  'pop','golpe','salto','rebote','radio','espuma','torreta','alarma','pulso','cofre','obra','vender','aviso','ok',
  'vuelve','fase','cura','marca','duo','entrada','cuenta','estrella','bis']);
export function validCue(e:Cue){
  return coord(e)&&position(e.id)&&signals.has(e.kind)&&typeof e.txt==='string'&&e.txt.length<=160&&
    (e.receiver===undefined||index(e.receiver,0,7))&&[e.amount,e.tx,e.tz,e.y].every(finite);
}
