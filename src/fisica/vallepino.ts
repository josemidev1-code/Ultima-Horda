import R from '@dimforge/rapier3d-compat';
import { barrio,obstacles } from '../vallepino';
import type { Resolver } from '../sim/emision';

let ready:Promise<void>|undefined;
export async function physics(){
  await (ready??=R.init());
  const world=new R.World({x:0,y:0,z:0});
  for(const {x,z,w,h,d,y} of obstacles)world.createCollider(
    R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y+h/2,z)
  );
  const controller=world.createCharacterController(.008);
  const capsule=world.createCollider(R.ColliderDesc.capsule(.54,barrio.body).setTranslation(0,.88,0));
  controller.setSlideEnabled(true);world.updateSceneQueries();
  const move:Resolver=(p,dx,dz)=>{
    if(!dx&&!dz)return p;
    capsule.setTranslation({x:p.x,y:.88,z:p.z});
    controller.computeColliderMovement(capsule,{x:dx,y:0,z:dz});
    const v=controller.computedMovement();
    return {x:p.x+v.x,z:p.z+v.z};
  };
  return {move,dispose:()=>world.free()};
}
