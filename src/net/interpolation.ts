// Se conservan solo poses: inventario, disparos, bajas y HUD siguen en la última foto válida.
import type { GameState } from '../sim/types';

const RETRASO = 0.1;                // 100 ms, normalmente 1–2 fotos a 15 Hz
const HUECO_MAX = 0.5;               // mejor reaparecer que recorrer medio mapa de golpe
const MAX_FOTOS = 12;
const SALTO_MAX = 4;                 // no interpolar teletransportes/correcciones grandes

type Pose = { x: number; y: number; ang: number };
type Frame = { t: number; received: number; players: Map<string, Pose>; zombies: Map<number, Pose> };
const mix = (a: number,b: number,k: number) => a+(b-a)*k;
function pose(a: Pose, b: Pose, k: number): Pose {
  if (Math.hypot(b.x-a.x,b.y-a.y) > SALTO_MAX) return k < 1 ? a : b;
  return {x:mix(a.x,b.x,k), y:mix(a.y,b.y,k), ang:a.ang+Math.atan2(Math.sin(b.ang-a.ang),Math.cos(b.ang-a.ang))*k};
}

export class SnapshotBuffer {
  private frames: Frame[] = [];
  private cursor = -Infinity;

  clear() { this.frames.length = 0; this.cursor = -Infinity; }

  /** Llamar después de descartar números de secuencia antiguos. El tiempo de partida puede reiniciarse. */
  push(state: GameState, received: number) {
    const last=this.frames.at(-1);
    if (last && (state.time < last.t || state.time-last.t > HUECO_MAX || received-last.received > HUECO_MAX)) this.clear();
    else if (last?.t === state.time) this.frames.pop();
    this.frames.push({
      t:state.time, received,
      players:new Map(state.players.map(p => [p.id, {x:p.x,y:p.y,ang:p.aim}])),
      zombies:new Map(state.zombies.map(z => [z.id, {x:z.x,y:z.y,ang:z.heading}])),
    });
    if (this.frames.length > MAX_FOTOS) this.frames.shift();
  }

  sample(latest: GameState, mine: string, now: number): GameState {
    const last=this.frames.at(-1);
    if (!last || this.frames.length < 2) return latest;
    // Relojes diferentes: proyectar a partir de la última llegada, no comparar relojes absolutos.
    this.cursor=Math.min(last.t, Math.max(this.frames[0].t,this.cursor,last.t+Math.max(0,now-last.received)-RETRASO));
    if (this.cursor >= last.t) return latest;  // conservar última pose, sin extrapolar
    const right=this.frames.findIndex(f => f.t > this.cursor);
    const a=this.frames[right-1], b=this.frames[right];
    const k=(this.cursor-a.t)/(b.t-a.t);
    const players: GameState['players']=[];
    for(const p of latest.players) {
      if(p.id===mine) { players.push(p); continue; }  // predicción local actual, sin doble suavizado
      const first=a.players.get(p.id);
      if(!first) continue;  // aún no existía en el instante presentado
      const q=pose(first,b.players.get(p.id) ?? first,k);
      players.push({...p,x:q.x,y:q.y,aim:q.ang});
    }
    const zombies: GameState['zombies']=[];
    for(const z of latest.zombies) {
      const first=a.zombies.get(z.id);
      if(!first) continue;
      const q=pose(first,b.zombies.get(z.id) ?? first,k);
      zombies.push({...z,x:q.x,y:q.y,heading:q.ang});
    }
    return {...latest,players,zombies};
  }
}
