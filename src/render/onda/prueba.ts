import { fresh,entry,type Air,type Cue,type Mob } from '../../sim/emision';
import { bearing,pads,type Point } from '../../vallepino';
import type { Stage, Vision, Eyes } from './escena';

export type Preset='aula'|'alta'|'ahorro';
export type Reading={quality:Preset;width:number;height:number;fps:number;slow:number;calls:number;triangles:number};
export const profileName={aula:'PC de aula',alta:'Alta calidad',ahorro:'Ahorro'};
export const warmup=1.35,duration=4.5;
export function choice([a,b]:Reading[]):Preset{
  if(!a||!b)return 'aula';
  if(b.quality==='alta'&&b.fps>=56&&b.slow<=23)return 'alta';
  if(b.quality==='ahorro'&&(b.fps>a.fps+2||b.slow<a.slow-3||a.fps<29))return 'ahorro';
  return 'aula';
}
export function measure(times:number[]){
  const sorted=[...times].sort((a,b)=>a-b);
  const total=times.reduce((n,t)=>n+t,0);
  return {fps:total?Math.round(times.length*1000/total):0,slow:Math.round((sorted[Math.ceil(times.length*.95)-1]??0)*10)/10};
}
const band=[[-1.42,22.3],[2.5,20.1],[-3.4,19],[.65,18.3],[4,17.4],[-1.9,16.9],[2.11,15.8],[-4.2,15.6]];
const crowd=[[.2,11.3,3],[-1.6,13.4,2],[-3.1,12.1,1],[-1.9,10.3,0],[1.6,13.8,1],
  [3.2,12.4,2],[4.5,10.6,0],[2.1,10.1,1],[-1.3,8.5,0],[3.5,8,2],[-3.4,6.8,1],[1.9,6.3,0],[-1.7,5.1,2],[.4,4.2,0]];

/** Escena de demostración aislada. No conecta a salas, toca perfiles o suma puntos. */
function scene(){
  const s:Air=fresh(615);
  s.phase='noche';s.round=2;s.track=2;s.playing=10;s.quota=30;
  s.crew=band.map(([x,z],i)=>({...entry(i),x,z,run:1,skin:i%4,weapon:i%3,vinyl:i%3}));
  s.mobs=crowd.map(([x,z,type],id):Mob=>({x,z,id,type,lane:2,side:x,yaw:Math.PI,hp:100,max:100,
    flash:0,kick:0,slow:1,stun:0,strike:.51,last:0,tag:-1,lure:-1}));
  s.fields=pads.map((_,owner)=>({kind:owner%3,level:2,timer:0,owner,flash:.36}));
  s.horns=s.crew.map(({id})=>({owner:id,x:(id%2?1:-1)*3.1,z:5+Math.floor(id/2)*3.1,age:.5}));
  return s;
}
export class Trial {
  state=scene();
  look:Eyes={yaw:.074,pitch:.09,shoulder:1};
  quality:Preset='aula';
  samples:Reading[]=[];
  elapsed=0;
  rate=0;
  private intervals:number[]=[];
  private calls=0;
  private triangles=0;
  private last=0;
  private config:Vision;
  constructor(private stage:Stage,calm:boolean){
    stage.clear();
    this.config={quality:'aula',calm,fov:78};
  }
  reset(){
    this.last=this.elapsed=this.calls=this.triangles=this.rate=0;
    this.intervals=[];this.state=scene();this.stage.clear();
  }
  private effect(kind:Cue['kind'],from:Point,id=-1,to:Point=from,amount=1){
    this.stage.effect({kind,id,amount,txt:'',x:from.x,z:from.z,tx:to.x,tz:to.z,y:1.04},this.state,0);
  }
  private play(t:number,dt:number){
    const s=this.state,king=s.mobs[0];
    const due=(interval:number)=>!s.time||Math.floor(t/interval)>Math.floor(s.time/interval);
    this.look.yaw=.074+(this.config.calm?0:Math.sin(t*1.29)*.105);
    s.noise=3.55-t%3.55;s.counter=Math.floor((1-s.noise/3.55)*s.quota);
    for(const m of s.mobs){
      m.x=crowd[m.id][0]+.23*Math.sin(t*3+m.id);
      m.z=crowd[m.id][1]+.27*Math.cos(t*2+m.id);
      m.yaw=bearing(m,s.crew[0]);m.flash=Math.max(0,m.flash-dt);
    }
    for(const p of s.crew){
      const i=p.id,target=s.mobs[i];
      if(i)p.x=band[i][0]+.26*Math.sin(t*3+i);
      p.yaw=i?bearing(p,target):this.look.yaw;
      s.horns[i].age=.38+(t+.33*i)%4;
      s.fields[i].flash=.36-(t+.06*i)%.36;
      const period=[.195,.84,.49][p.weapon]/1.3;
      p.gun=period-t%period;
      if(!due(period))continue;
      p.shoots++;
      this.effect((['disco','bajo','rayo'] as const)[p.weapon],p,i,target);
      if(p.weapon===2)this.effect('rayo',target,-1,king);
      this.effect('golpe',target);target.flash=.07;
    }
    if(due(.36)){
      this.effect('torreta',pads[2],2,king);this.effect('espuma',s.mobs[9]);
      this.effect('rebote',s.mobs[3]);this.effect('pop',s.mobs[6]);
    }
    if(due(.92)){this.effect('pulso',king);this.effect('ritmo',king,-1,king,2)}
    s.time=s.era=t;
  }
  step(now:number){
    const dt=this.last?Math.max(0,now-this.last):0;
    this.last=now;this.elapsed+=dt/1000;
    this.play(this.elapsed,dt/1000);
    this.config.quality=this.quality;
    const g=this.stage;
    g.paint(this.state,0,this.look,this.config,Math.max(.001,dt/1000));
    if(this.elapsed-dt/1000>=warmup&&dt>0){
      this.intervals.push(dt);
      this.calls=Math.max(this.calls,g.calls);this.triangles=Math.max(this.triangles,g.triangles);
      if(this.intervals.length%6===1)this.rate=measure(this.intervals.slice(-48)).fps;
    }
    if(this.elapsed<warmup+duration||!this.intervals.length)return false;
    const score={...measure(this.intervals),quality:this.quality,width:g.width,height:g.height,calls:this.calls,triangles:this.triangles};
    this.samples.push(score);
    if(this.samples.length===2)return true;
    this.quality=score.fps<45||score.slow>34?'ahorro':'alta';
    this.reset();return false;
  }
}
