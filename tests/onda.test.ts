import {describe,it,expect} from 'vitest';
import { BroadcastGame, dt, fresh, idle, interactable, updatePresence, type Order, type Intent } from '../src/sim/emision';
import { cases,homes,local,ORIGIN,pads,distance,ray,bearing } from '../src/vallepino';
import { physics } from '../src/fisica/vallepino';

const commands=(...orders:Order[]):Intent=>({...idle(),orders});
const go=(a:Order['a'],v?:number)=>commands({a,v});
describe('Onda Brava · reglas',()=>{
  it('el día dura 75 s y la antena puede caer sin intervención',()=>{
    const s=fresh(),g=new BroadcastGame(s);
    for(let i=0;i<74/dt;i++)g.step([]);
    expect(s.phase).toBe('dia');
    for(let i=0;i<100/dt;i++)g.step([]);
    expect(s.hp).toBe(0);
    expect(s.phase).toBe('derrota');
  });
  it('dos personas comparten botín sin duplicarlo y solo pagan una vez si no queda saldo',()=>{
    const s=fresh(),g=new BroadcastGame(s);updatePresence(s,1,true);
    for(const p of s.crew)Object.assign(p,cases[0]);
    g.step([go('usar'),go('usar')]);
    expect(s.spare).toBe(4);expect(s.opened).toBe(1);
    for(const p of s.crew)Object.assign(p,pads[0]);
    g.step([go('usar'),go('usar')]);
    expect(s.fields[0].level).toBe(1);expect(s.spare).toBe(2);
    g.step([idle(),go('retirar')]);expect(s.fields[0].level).toBe(1);
    g.step([go('retirar')]);expect(s.spare).toBe(4);
    g.step([go('listo')]);expect(s.phase).toBe('dia');
    g.step([idle(),go('listo')]);expect(s.phase).toBe('noche');
  });
  it('la misma semilla e intenciones se pueden continuar desde una instantánea',()=>{
    const g=new BroadcastGame(fresh(444));
    g.step([go('listo')]);for(let i=0;i<690;i++)g.step([idle()]);
    const b=new BroadcastGame(structuredClone(g.s));
    for(let i=0;i<200;i++){
      const cmd={...idle(),fire:true};g.step([cmd]);b.step([cmd]);
    }
    expect(b.s).toEqual(g.s);
  });
  it('puede entrar y salir por las diez puertas con Rapier, sin cruzar la pared',async()=>{
    const ph=await physics();
    try{
      for(const h of homes){
        const s=fresh(),p=s.crew[0];
        const from=local(h,h.yaw,0,h.d/2+2.6);
        expect(ray(from,1.35,cases[h.id],1.45,.12)).toBe(1);
        const dir=local(ORIGIN,h.yaw,0,-.078);
        Object.assign(p,from);
        for(let i=0;i<95;i++)Object.assign(p,ph.move(p,dir.x,dir.z));
        expect(interactable(s,p).i).toBe(h.id);
        expect(interactable(s,p).type).toBe('caja');
        for(let i=0;i<100;i++)Object.assign(p,ph.move(p,dir.x,dir.z));
        expect(distance(p,h)).toBeLessThan(h.d/2);
        for(let i=0;i<142;i++)Object.assign(p,ph.move(p,-dir.x,-dir.z));
        expect(distance(p,h)).toBeGreaterThan(h.d/2);
      }
    }finally{ph.dispose()}
  });
  it('un equipo que se deshace sigue pudiendo iniciar la noche',()=>{
    const s=fresh(),g=new BroadcastGame(s);updatePresence(s,1,true);
    g.step([go('listo')]);updatePresence(s,1,false);g.step([]);
    expect(s.phase).toBe('noche');
  });
});

function simulate(team:boolean,delay:number){
  const g=new BroadcastGame(fresh(99)),s=g.s;
  if(team)updatePresence(s,1,true);
  let frame=0;const aims=[0,0];
  while(!['derrota','victoria'].includes(s.phase)&&frame<60*360){
    frame++;
    const inputs=s.crew.map((p,id)=>{
      if(s.phase==='mejora')return go('elegir',0);
      if(s.phase==='dia'){
        if(id===0&&s.track<0){
          if(p.vinyl>=0)return go('volver');
          if(interactable(s,p).type==='caja')return go('usar');
          const seek=idle(),goal=cases[[0,1,4][s.round]];
          if(s.round===2&&p.z<-6.01&&p.z>-25){
            if(Math.abs(p.x+3.26)>.1)seek.x=Math.sign(-3.26-p.x);else seek.z=-1;
          }else if(Math.abs(p.x)<9.98&&p.z>-4.16){
            if(Math.abs(p.x)<3.15)seek.x=Math.sign(p.x)||-1;else seek.z=-1;
          }else if(s.round===2&&p.z>=-6.01){
            if(Math.abs(p.x+3.26)>.1)seek.x=Math.sign(-3.26-p.x);else seek.z=-1;
          }else if(Math.abs(p.x-goal.x)>.12)seek.x=Math.sign(goal.x-p.x);
          else seek.z=-1;
          return seek;
        }
        return go('listo');
      }
      const options=s.mobs.filter(m=>ray(p,1,m,1)===1)
        .sort((a,b)=>distance(a,ORIGIN)-distance(b,ORIGIN));
      const m=options[team&&id===1&&options.length>1?1:0];
      if(frame%delay===0&&m)aims[id]=bearing(p,m);
      const cmd=idle(aims[id]);
      cmd.fire=!!m;
      if(p.power>=100&&s.mobs.length>3)cmd.orders.push({a:'onda'});
      if(m&&distance(m,p)<12&&p.horn<=0)cmd.orders.push({a:'bocina'});
      if(!m&&s.mobs.length){cmd.x=p.x>=0?1:-1;cmd.z=1}
      if(Math.abs(p.x)>3||Math.abs(p.z)>4.4){cmd.x=-Math.sign(p.x);cmd.z=-Math.sign(p.z)}
      return cmd;
    });
    g.step(inputs);
  }
  return {team,delay,frame,phase:s.phase,waves:s.waves,hp:s.hp,kills:s.kills,score:s.score};
}
it('termina con uno y dos jugadores usando intenciones normales',()=>{
  for(const team of [false,true]){
    const result=simulate(team,8);
    console.log('Bot de antena',result);
    expect(['derrota','victoria']).toContain(result.phase);
    expect(result.waves).toBeGreaterThanOrEqual(1);
  }
});
