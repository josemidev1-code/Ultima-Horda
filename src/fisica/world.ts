import R from '@dimforge/rapier3d-compat';
import type { Game, PlayerResolver } from '../sim/game';
import type { PhysicsFactory, PlayerPhysics } from './index';

export async function initialize(): Promise<PhysicsFactory> {
  await R.init();
  return game => new YardPhysics(game);
}

/** Planta X/Z, una unidad por casilla. La cápsula se reutiliza por consulta: los
 * jugadores no colisionan entre sí. Zombis, trampas y proyectiles siguen siendo reglas puras. */
class YardPhysics implements PlayerPhysics {
  private world = new R.World({x:0,y:0,z:0});
  private controller = this.world.createCharacterController(0.008);
  private capsule: R.Collider;
  private walls = new Map<number, R.Collider>();
  private version = -1;
  private state?: Game['state'];
  private closed = false;

  constructor(private game: Game) {
    const {w,h} = game.map;
    const block = (x:number,z:number,width:number,depth:number) =>
      this.world.createCollider(R.ColliderDesc.cuboid(width/2,1.5,depth/2).setTranslation(x+width/2,1.5,z+depth/2));
    // Rectángulos horizontales sin juntas entre celdas vecinas.
    for(let z=0;z<h;z++) for(let x=0;x<w;) {
      if(!game.map.staticBlocked(x,z)){ x++; continue; }
      const start=x++;
      while(x<w && game.map.staticBlocked(x,z)) x++;
      block(start,z,x-start,1);
    }
    // El extremo exterior de las puertas no es transitable (igual que YardMap).
    block(-1,-1,1,h+2); block(w,-1,1,h+2); block(0,-1,w,1); block(0,h,w,1);
    this.capsule=this.world.createCollider(R.ColliderDesc.capsule(0.5,game.cfg.jugador.radio).setTranslation(0,1,0));
    this.controller.setSlideEnabled(true);
    this.world.updateSceneQueries();
  }

  private syncStructures() {
    const {state,map,cfg}=this.game;
    if(this.state===state && this.version===state.gridVersion) return;
    this.state=state; this.version=state.gridVersion;
    for(const [id,col] of this.walls) {
      const pc=state.pieces[id];
      if(pc && cfg.piezas[pc.kind].bloquea) continue;
      this.world.removeCollider(col,false); this.walls.delete(id);
    }
    for(const [key,pc] of Object.entries(state.pieces)){
      const id=Number(key);
      if(!cfg.piezas[pc.kind].bloquea || this.walls.has(id)) continue;
      this.walls.set(id,this.world.createCollider(R.ColliderDesc.cuboid(0.5,1.5,0.5)
        .setTranslation(id%map.w+0.5,1.5,Math.floor(id/map.w)+0.5)));
    }
    this.world.updateSceneQueries();
  }

  move: PlayerResolver = (x,z,dx,dz) => {
    this.syncStructures();
    if(dx===0 && dz===0) return {x,y:z};
    this.capsule.setTranslation({x,y:1,z});
    this.controller.computeColliderMovement(this.capsule,{x:dx,y:0,z:dz});
    const v=this.controller.computedMovement();
    return {x:x+v.x,y:z+v.z};
  };

  dispose() {
    if(this.closed) return;
    this.closed=true;
    this.walls.clear(); this.world.free();
  }
}
