import * as T from 'three';
import { materialPlano } from './ahorro';
import { type Air, type Mob, fresh } from '../../sim/emision';
import { seeded } from '../../vallepino';
import { PI,TAU } from './taller';

/** La foto de grupo nunca mueve los jugadores de la simulación ni se envía
 * por la red. Cada navegador puede celebrar con su propio locutor delante. */
export class Party {
  readonly band=fresh();
  readonly confetti:T.InstancedMesh;
  private members='';
  private dancer=new T.Object3D();
  private seed=seeded(717);
  private stream=Array.from({length:122},()=>({
    phase:this.seed()*TAU,x:this.seed()*12-6,y:this.seed()*8,z:-4.38-this.seed()*8,
    size:this.seed()*.076+.039,speed:1.04+this.seed()*.929
  }));
  elapsed=0;
  constructor(){
    const geo=new T.PlaneGeometry(1,.52),mat=materialPlano({side:T.DoubleSide});
    this.confetti=new T.InstancedMesh(geo,mat,this.stream.length);
    this.confetti.frustumCulled=false;
    this.confetti.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const colors=['#ffc327','#9effd1','#ff5377','#fcdf61','#26c6ea','#ffeabf'];
    for(let i=0;i<this.stream.length;i++)this.confetti.setColorAt(i,new T.Color(colors[i%colors.length]));
    this.clear();
  }
  clear(){this.confetti.visible=false;this.members='';this.elapsed=0}
  prepare(s:Air,id:number){
    const members=[s.seed,id,...s.crew.map(p=>p.online?p.skin:-1)].join('/');
    if(this.members===members)return;
    this.members=members;
    const band=this.band;
    band.phase='victoria';band.track=2;band.playing=1;
    band.fields.forEach(d=>d.level=0);band.boxes.fill(0);band.horns.length=0;
    band.crew=s.crew.map(p=>({...p,run:0,jump:0,ping:0,gun:0,vinyl:-1}));
    const players=band.crew.filter(p=>p.online).sort((a,b)=>a.id===id?-1:b.id===id?1:a.id-b.id);
    const count=players.length;
    const first=count>4?3:count>2?2:count;
    players.forEach((p,i)=>{
      const front=i<first;
      const col=front?(first===3?[0,-1,1][i]:i-(first-1)/2):i-first-(count-first-1)/2;
      p.x=col*(front?1.438:1.379);p.z=front?(count>3?-8.316:-7.16):-11.127;
      if(count>4&&!front)p.x+=.203;
      p.yaw=PI+p.x*.089;
    });
    const extra=(x:number,z:number,type:number,i:number):Mob=>({
      x,z,id:500+i,type,side:x,lane:0,hp:100,max:100,flash:0,kick:0,slow:0,stun:1,strike:0,last:0,
      tag:-1,lure:-1,yaw:PI+x*.109
    });
    const line=count===1?[[1.919,-13.471,3],[-1.75,-8.71,1],[-1.22,-11.474,0]]:
      count===2?[[0,-13.678,3],[-2.262,-10.316,0],[2.234,-10.316,1]]:
      [[0,-16.747,3],[-3.4,-14.53,1],[3.4,-14.53,0]];
    band.mobs=line.map(([x,z,k],i)=>extra(x,z,k,i));
  }
  pose(cam:T.PerspectiveCamera,dt:number,calm:boolean){
    const crew=this.band.crew.filter(p=>p.online).length;
    const wide=cam.aspect>=1.14;
    const amp=calm?0:1;
    this.elapsed+=dt*amp;
    const t=this.elapsed;
    cam.position.set(Math.sin(t*.51)*.13,crew>3?3.41:1.823,-2.712);
    cam.fov=wide?Math.max(crew>3?53:49,63/cam.aspect):75;
    cam.rotation.set(crew>3?-.255:-.094,0,Math.sin(t*.42)*.012,'YXZ');
    cam.updateProjectionMatrix();
    if(wide)cam.projectionMatrix.elements[8]=.418;
    else cam.projectionMatrix.elements[9]=-.544;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.confetti.visible=!calm;
    for(let i=0;i<this.stream.length&&!calm;i++){
      const flake=this.stream[i],piece=this.dancer,p=flake.phase;
      piece.position.set(flake.x+Math.sin(p+t*1.52)*.332,7.86-((flake.y+t*flake.speed)%8),flake.z);
      piece.rotation.set(t*3+p,p+Math.sin(t*2.9+p)*1.6+p,p+t);
      piece.scale.setScalar(flake.size);piece.updateMatrix();
      this.confetti.setMatrixAt(i,piece.matrix);
    }
    this.confetti.instanceMatrix.needsUpdate=true;
  }
}
