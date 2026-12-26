import {cases, distance, homes, local, ray, type Point} from '../../vallepino';

/** Desde fuera apuntamos al porche, pero los metros siempre se refieren a
 * la caja. Al acercarse dejamos de guiar hacia la puerta en cuanto se ve
 * el disco desde el umbral. El punto no debe saltar detrás del jugador. */
export function routeToBox(p:Point,index:number){
  const home=homes[index],box=cases[index];
  const entry=local(home,home.yaw,0,home.d/2);
  const gap=distance(p,entry),meters=Math.ceil(distance(p,box));
  const inside=Math.abs(p.x-home.x)<(home.kind?home.d:home.w)/2
    &&Math.abs(p.z-home.z)<(home.kind?home.w:home.d)/2;
  const open=inside||gap<2.8&&ray(p,1.31,box,1.31)===1;
  if(open)return {at:box,y:1.88,enter:false,meters};
  // El marcador baja al pasar bajo el porche para que no se convierta
  // en una flecha lateral que señale en sentido opuesto al cofre.
  return {at:entry,y:Math.min(3.74,2.1+gap*.31),enter:gap<4.8,meters};
}
