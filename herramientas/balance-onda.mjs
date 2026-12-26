// Prueba de reglas por intenciones, sin teletransportes, sin WebGL y sin red.
// Ejecutar con node herramientas/balance-onda.mjs [número de semillas].
import { runnerImport } from 'vite';
import { fileURLToPath } from 'node:url';
const source=path=>fileURLToPath(new URL('../src/'+path,import.meta.url));
const {module:G}=await runnerImport(source('sim/emision.ts'));
const {module:V}=await runnerImport(source('vallepino.ts'));
const {ORIGIN,bearing,distance,deltaAngle,clamp,seeded,ray,pads}=V;
const {BroadcastGame,dt,updatePresence,fresh,idle,interactable,available}=G;
const profiles=[
  {name:'Quieto',delay:33,error:.22,turn:2.13,traps:false,extras:false},
  {name:'Aprende',delay:27,error:.181,turn:2.53,traps:true,extras:false},
  {name:'Coordina',delay:15,error:.12,turn:3.26,traps:true,extras:true},
  {name:'Precisión',delay:10,error:.064,turn:4.71,traps:true,extras:true}
];
const median=list=>list.sort((a,b)=>a-b)[Math.floor(list.length/2)];
function match(seed,mode,players,index){
  const sim=new BroadcastGame(fresh(seed,mode)),s=sim.s;
  const rng=seeded(seed+1337),style=profiles[index];
  for(let i=1;i<players;i++)updatePresence(s,i,true);
  let frame=0,combat=0,first=0,phaseDay=-1,way=0;
  const controls=s.crew.map((p,id)=>({aim:p.yaw,fire:false,dir:0,motion:0,turn:id%2?1:-1,weapon:0,fireAt:-1}));
  function decide(p,id){
    const c=controls[id],i=idle(p.yaw),order=(a,v)=>i.orders.push({a,v});
    const radius=distance(p,ORIGIN);
    if(s.phase==='mejora'){order('elegir',index===1?2:(s.round+id)%3);return i}
    if(s.phase==='dia'){
      if(id===0&&s.track<0){
        if(phaseDay!==s.round){phaseDay=s.round;way=0}
        if(!way&&radius>8&&p.returned<=0){order('volver');return i}
        if(!way&&Math.abs(p.z)>5.32){i.z=-Math.sign(p.z);return i}
        const x=p.x>=0?3.92:-3.92;
        const home=V.cases[s.round];
        const route=[{x,z:p.z},{x,z:-5.15}];
        if(s.round===2)route.push({x:3.91,z:-5.15},{x:3.91,z:5.15});
        route.push({x:home.x,z:s.round===2?5.15:-5.15},home);
        if(way===0&&p.z<-3.02)way=1;
        if(way===0&&Math.abs(p.x)>3.92)way=1;
        while(way<route.length-1&&distance(route[way],p)<.163)way++;
        const goal=route[way],d=Math.max(.1,distance(goal,p));
        if(p.vinyl>=0)order('volver');
        else if(interactable(s,p).type==='caja')order('usar');
        else{i.x=(goal.x-p.x)/d;i.z=(goal.z-p.z)/d;i.yaw=bearing(p,goal)}
        if(s.era>22)throw Error('Ruta a la casa: '+JSON.stringify([p.x,p.z,s.round,way,players]));
        return i;
      }
      i.yaw=bearing(ORIGIN,p);
      const post=pads[[0,0,2,2,1,1,3,3][id]];
      if(style.traps&&s.round===0&&((id===0&&s.era<7&&s.fields[0].level===0)||s.era<.84)){
        const dist=distance(post,p);
        if(dist>.93){i.x=(post.x-p.x)/dist;i.z=(post.z-p.z)/dist}
        if(interactable(s,p).can)order('usar');
      }else if(!p.ready)order('listo');
      c.fire=false;c.aim=i.yaw;c.dir=0;c.motion=0;
      return i;
    }
    if((frame+id*11)%style.delay===0){
      const team=s.mobs.filter(m=>ray(p,1.38,m,1.1)===1);
      const priority=m=>distance(m,ORIGIN)+Math.abs(deltaAngle(p.yaw,bearing(p,m)))*2+distance(p,m)*.13;
      team.sort((a,b)=>priority(a)-priority(b));
      const target=team[0];
      c.motion=0;c.fire=!!target;
      if(target){
        const d=distance(target,p);
        c.aim=bearing(p,target)+(rng()*2-1)*style.error;
        c.weapon=style.extras&&d<6.4&&available(s)>1?1:style.extras&&available(s)===3&&d<17&&team.length>1?2:0;
        if(style.extras&&p.power>=100&&s.mobs.length>=3)order('onda');
        if(style.extras&&d<12&&p.horn<=0&&Math.abs(deltaAngle(p.yaw,c.aim))<.39)order('bocina');
        if(s.round>0&&index>0&&radius>4.9){c.dir=bearing(p,ORIGIN);c.motion=1}
      }else if(s.mobs.length&&index>0){
        c.dir=bearing(ORIGIN,p)+c.turn*1.52;
        c.motion=1;
      }
    }
    i.yaw=p.yaw+clamp(deltaAngle(p.yaw,c.aim),-style.turn*dt,style.turn*dt);
    i.pitch=.071;i.fire=c.fire;i.weapon=c.weapon;
    i.x=c.motion*Math.sin(c.dir);i.z=-c.motion*Math.cos(c.dir);
    return i;
  }
  while(!['derrota','victoria'].includes(s.phase)&&frame++<60*450){
    if(s.phase==='noche')combat++;
    sim.step(s.crew.map(decide));
    if(s.waves===1&&!first)first=combat/60;
    sim.fx.length=0;
  }
  if(frame>=60*450)throw Error('Partida atascada. Semilla '+seed);
  return {win:s.phase==='victoria'?1:0,waves:s.waves,hp:s.hp,kills:s.kills,score:s.score,duos:s.duos,sec:Math.round(combat/60),first:Math.round(first)};
}
const n=clamp(Number(process.argv[2])||6,1,99);
const result=[];
for(const [mode,index,players] of [
  [1,0,1],[0,1,1],[1,1,1],[1,1,2],[1,1,4],[1,1,8],
  [1,2,1],[1,2,2],[1,2,4],[1,2,8],[2,3,1],[2,3,2],[2,3,8]
]){
  const games=Array.from({length:n},(_,i)=>match(8990+i*13,mode,players,index));
  const stats={perfil:profiles[index].name,modo:V.barrio.challenge[mode],jug:players,victorias:games.filter(g=>g.win).length+'/'+n};
  for(const key of ['waves','hp','kills','duos','first','sec'])stats[key]=median(games.map(s=>s[key]));
  result.push(stats);
}
console.table(result);
