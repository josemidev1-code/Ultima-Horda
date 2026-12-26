import * as T from 'three';
import { materialPlano } from './ahorro';
import type { Air, Cue } from '../../sim/emision';
import { barrio as B, clamp, dist2, pads, type Point } from '../../vallepino';
import { Art, type Ink, PI, TAU, type V } from './taller';

const {sin,cos,hypot}=Math;
const gold=new T.Color('#ffbf25'),cream=new T.Color('#fff9b6'),orange=new T.Color('#ff7833');
const mint=new T.Color('#67ffdb');
const height=3.12;
const sat=(u:number)=>clamp(u,0,1);

/** Cinco puntas redondeadas, doble bisel y facetas distintas a cada lado
 * del pliegue. Los reflejos claros conservan su color durante la noche. */
function medal(){
  const a=new Art();
  const tip=(i:number):V=>{
    const angle=i*PI/5,r=i%2?.498:1;
    return [sin(angle)*r,cos(angle)*r,0];
  };
  const path:V[]=[];
  for(let i=0;i<10;i++){
    const [x,y]=tip(i),r=i%2?.093:.121;
    const around=(j:number):V=>[x+(tip(j)[0]-x)*r,y+(tip(j)[1]-y)*r,0];
    const p=around(i-1),q=around(i+1);
    path.push(p,[(2*x+p[0]+q[0])*.25,(2*y+p[1]+q[1])*.25,0],q);
  }
  const at=(i:number,r:number,z:number):V=>{
    const [x,y]=path[i%path.length];
    return [r*x,r*y,z];
  };
  for(let i=0;i<path.length;i++){
    const direction=at(i,1,0);
    const lit=direction[1]-.43*direction[0];
    const right=i%6<3;
    a.quad(at(i,1,-.078),at(i+1,1,-.078),at(i+1,1,.078),at(i,1,.078),
      lit>0?'!fba92b':'!be4f20',direction);
    for(const s of [-1,1]){
      const normal:V=[0,0,s];
      const rim=(r1:number,z1:number,r2:number,z2:number,c:string)=>
        a.quad(at(i,r1,z1*s),at(i+1,r1,z1*s),at(i+1,r2,z2*s),at(i,r2,z2*s),c,normal);
      rim(1,.078,.933,.147,lit>0?'!fffec7':'!ffb02e');
      rim(.933,.147,.878,.159,'!ffdc56');
      rim(.878,.159,.831,.146,lit>0?'!e98714':'!fff496');
      const shade=right?(lit>.15?'!fff575':'!ffd13e'):(lit>.15?'!ffce2a':'!ff9a19');
      a.tri(at(i,.831,.146*s),at(i+1,.831,.146*s),[0,0,.252*s],shade,normal);
    }
  }
  return a.geometry();
}

/** El sello musical se mantiene legible mientras gira la estrella exterior. */
function seal(){
  const a=new Art(),plum='!4d2045';
  const face:V=[0,0,1];
  a.pole([0,0,.212],[0,0,.251],.316,.296,'!d86b17',18);
  a.pole([0,0,.252],[0,0,.266],.288,.265,'!fff6a2',18);
  for(let i=0;i<12;i++){
    const at=(t:number):V=>[-.062+.103*cos(t),-.084+.075*sin(t)+.027*cos(t),.27];
    a.tri([-.062,-.084,.27],at(i*PI/6),at((i+1)*PI/6),plum,face);
  }
  a.quad([-.023,-.086,.271],[.041,-.086,.271],[.066,.177,.271],[.004,.182,.271],plum,face);
  a.quad([.022,.177,.272],[.062,.177,.272],[.18,.068,.272],[.166,-.017,.272],plum,face);
  return a.geometry();
}

// Los aros, el halo suave y las chispas se dibujan en una única pasada.
const capacity=2040;
class Lights{
  private readonly pos=new T.BufferAttribute(new Float32Array(capacity*3),3);
  private readonly rgba=new T.BufferAttribute(new Uint8Array(capacity*4),4,true);
  private readonly geo=new T.BufferGeometry();
  readonly mesh=new T.Mesh(this.geo,materialPlano({
    vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false
  }));
  private n=0;
  private camera=new T.Vector3();
  constructor(){
    this.mesh.frustumCulled=false;this.mesh.renderOrder=2;
    this.mesh.material.forceSinglePass=true;
    this.geo.setAttribute('position',this.pos.setUsage(T.DynamicDrawUsage));
    this.geo.setAttribute('color',this.rgba.setUsage(T.DynamicDrawUsage));
  }
  begin(camera:T.Vector3){this.camera=camera;this.n=0}
  private point(x:number,y:number,z:number,c:T.Color,a:number){
    if(this.n>=capacity)return;
    this.pos.setXYZ(this.n,x,y,z);this.rgba.setXYZW(this.n,c.r,c.g,c.b,a);
    this.n++;
  }
  band(x:number,z:number,r:number,w:number,c:T.Color,alpha:number,fade=1,span=TAU,y=.122,n=44){
    if(alpha<.005||span<=0)return;
    let u=0,v=1;
    const inner=Math.max(.001,r-w);
    for(let i=1;i<=n;i++){
      const t=span*i/n,s=sin(t),k=cos(t);
      this.point(x+u*r,y,z+v*r,c,alpha);
      this.point(x+s*r,y,z+k*r,c,alpha);
      this.point(x+u*inner,y,z+v*inner,c,alpha*fade);
      this.point(x+u*inner,y,z+v*inner,c,alpha*fade);
      this.point(x+s*r,y,z+k*r,c,alpha);
      this.point(x+s*inner,y,z+k*inner,c,alpha*fade);
      u=s;v=k;
    }
  }
  glint(x:number,y:number,z:number,r:number,c:T.Color,a:number){
    if(a<.006||r<.004)return;
    const dx=this.camera.x-x,dz=this.camera.z-z,d=hypot(dx,dz);
    if(d<1.38)return;
    r=Math.min(r,d*.035);
    const u=r*dz/d,v=-r*dx/d;
    for(let j=0;j<4;j++){
      const t=j*PI*.5,l=t+PI*.5;
      this.point(x+u*cos(t),y+r*sin(t)*1.265,z+v*cos(t),c,a);
      this.point(x+.143*u*(cos(t)+cos(l)),y+.16*r*(sin(t)+sin(l)),z+.143*v*(cos(t)+cos(l)),c,a);
      this.point(x,y,z,c,a);
      this.point(x,y,z,c,a);
      this.point(x+.143*u*(cos(t)+cos(l)),y+.16*r*(sin(t)+sin(l)),z+.143*v*(cos(t)+cos(l)),c,a);
      this.point(x+u*cos(l),y+r*sin(l)*1.265,z+v*cos(l),c,a);
    }
  }
  glow(p:T.Vector3,r:number,c:T.Color,a:number){
    const dx=this.camera.x-p.x,dz=this.camera.z-p.z,d=hypot(dx,dz)||1;
    const u=r*dz/d,v=-r*dx/d;
    for(let i=0;i<22;i++){
      const t=i*TAU/22,k=(i+1)*TAU/22;
      this.point(p.x,p.y,p.z,c,a);
      this.point(p.x+u*cos(t),p.y+r*sin(t),p.z+v*cos(t),c,0);
      this.point(p.x+u*cos(k),p.y+r*sin(k),p.z+v*cos(k),c,0);
    }
  }
  finish(){
    this.mesh.visible=this.n>0;this.geo.setDrawRange(0,this.n);
    if(this.n)for(const attr of [this.pos,this.rgba]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,this.n*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  dispose(){this.geo.dispose();this.mesh.material.dispose()}
}

type Encore={receiver?:number;start:number;from:T.Vector3;to:T.Vector3;duo:boolean;flight:number};
function arc(f:Encore,u:number,out:T.Vector3){
  out.lerpVectors(f.from,f.to,u);
  const dx=f.to.x-f.from.x,dz=f.to.z-f.from.z,d=hypot(dx,dz)||1;
  const bend=4*u*(1-u);
  out.y+=bend*clamp(d*.081,.79,1.46);
  // El lanzamiento curva hacia un lado para que se vea el recorrido incluso
  // cuando el jugador mira de frente al compañero que lo recibe.
  out.x-=bend*dz/d;out.z+=bend*dx/d;
  return out;
}

export class Estrella{
  private readonly root=new T.Group();
  private readonly token=new T.Group();
  private readonly shape:T.Mesh;
  private readonly label:T.Mesh;
  private readonly fx=new Lights();
  private readonly point=new T.Vector3();
  private active=-1;
  private encore?:Encore;
  private born=-1;
  constructor(scene:T.Scene,ink:Ink){
    this.shape=new T.Mesh(medal(),ink.hero);
    this.label=new T.Mesh(seal(),ink.hero);
    this.token.add(this.shape,this.label);
    this.root.add(this.token,this.fx.mesh);
    this.root.visible=false;scene.add(this.root);
  }
  send(e:Cue,s:Air){
    if(e.kind==='estrella'){
      this.active=e.amount;this.born=-1;this.encore=undefined;
    }else if(e.kind==='bis'){
      // El anfitrión ya ha retirado la estrella del estado. También se puede
      // recibir el premio en el mismo paso en que aparece, sin un frame previo.
      const pad=pads[this.active]??pads[s.starPad]??pads.find((p,i)=>i>=4&&dist2(e,p)<=B.starRadius**2);
      const from=this.token.visible&&this.root.visible?this.token.position.clone():
        new T.Vector3(pad?.x??e.x,height,pad?.z??e.z);
      const duo=e.amount>=800;
      const to=new T.Vector3(e.tx,duo?2.54:3.481,e.tz);
      const receiver=duo?s.crew.find(q=>q.online&&q.id!==e.id&&dist2(q,to)<.64)?.id:undefined;
      if(!duo){
        const d=hypot(from.x,from.z)||1;
        to.x+=1.994*from.x/d;to.z+=1.994*from.z/d;
      }
      this.encore={receiver,start:-1,from,to,duo,flight:clamp(from.distanceTo(to)*.038,.386,.688)};
      this.active=-1;
    }
  }
  private pose(camera:T.Vector3,t:number,size:number,calm:boolean){
    const p=this.token.position,dx=camera.x-p.x,dz=camera.z-p.z;
    const dist=hypot(dx,dz);
    this.token.visible=dist>1.17&&size>.015;
    if(!this.token.visible)return;
    const scale=size*sat((dist-1.17)/1.605);
    this.token.scale.setScalar(scale);
    this.token.rotation.set(.132,Math.atan2(dx,dz)+(calm?-.19:.547*sin(t*2.18)),0,'YXZ');
    this.shape.rotation.z=calm?0:t*.917;
    this.fx.glow(p,1.426*scale,gold,calm?.274:.436);
  }
  private mark(at:Point,left:number,camera:T.Vector3,t:number,calm:boolean){
    if(this.born<0)this.born=t;
    const age=t-this.born,enter=calm?1:sat(age/.332);
    const urgent=left<3,accent=urgent?orange:gold;
    const size=.883*(1+.138*sin(enter*PI));
    const {x,z}=at,r=B.starRadius;
    this.token.position.set(x,height+(calm?0:.119*sin(t*3.06)),z);
    this.pose(camera,t,size,calm);
    // El borde exterior coincide exactamente con el círculo de recogida.
    // La línea interior se vacía durante los diez segundos disponibles.
    this.fx.band(x,z,r,.475,accent,.37,0);
    this.fx.band(x,z,r,.103,accent,.94);
    this.fx.band(x,z,r-.171,.056,cream,.889,1,TAU*sat(left/B.starTime));
    if(calm)return;
    const look=Math.atan2(camera.x-x,camera.z-z);
    for(let i=0;i<11;i++){
      const a=i*TAU/11+t*.567,f=(i*.382+t*.422)%1,d=.961+(1-f)*.958;
      const k=sin(f*PI);
      const y=.157+f*3.928;
      if(Math.abs(y-this.token.position.y)<.58&&Math.abs(d*sin(a-look))<.612)continue;
      this.fx.glint(x+sin(a)*d,y,z+cos(a)*d,(.093+.041*(i%3))*k,
        i%2?cream:accent,.91*k);
    }
    const p=this.token.position,yaw=this.token.rotation.y;
    for(let i=0;i<2;i++){
      const a=t*.917+i*PI*.78;
      const k=.5+.5*cos(t*4.12+i*PI);
      this.fx.glint(x+.898*cos(a)*cos(yaw),p.y+.903*sin(a),z-.898*cos(a)*sin(yaw),.207*k,cream,k);
    }
  }
  private reward(f:Encore,s:Air,camera:T.Vector3,t:number,calm:boolean){
    if(f.start<0)f.start=t-(s.bis>0?clamp(1.4-s.bis,0,.24):0);
    const age=t-f.start,travel=calm?0:f.flight;
    const {from,to,duo}=f,accent=duo?mint:cream;
    const ally=f.receiver===undefined?undefined:s.crew[f.receiver];
    if(ally?.online&&dist2(ally,to)<16&&age<=travel)
      to.set(ally.x,2.54+.528*sin(ally.jump*PI/.53),ally.z);
    this.token.visible=false;
    if(age<travel){
      const u=sat(age/travel);
      arc(f,u,this.token.position);
      this.pose(camera,t+u*3.73,.887-.491*u,false);
      for(let j=1;j<=13;j++){
        const step=u-.024*j;
        if(step<0)break;
        const p=arc(f,step,this.point);
        this.fx.glint(p.x,p.y,p.z,.187-.012*j,j%3?gold:accent,1-j*.066);
      }
    }
    if(age<.494){
      const q=age/.494;
      this.fx.band(from.x,from.z,calm?B.starRadius:1.381+4.17*q,.216,gold,.892*(1-q),.184);
    }
    if(age<travel)return;
    const p=sat((age-travel)/.623);
    if(p>=1){this.encore=undefined;return}
    const y=duo?.141:3.311;
    this.fx.band(to.x,to.z,calm?1.614:.227+2.861*p,.166,accent,.769*(1-p),.22,TAU,y);
    this.fx.glow(to,calm?.93:1.746,gold,.62*(1-p));
    const n=calm?5:21;
    for(let i=0;i<n;i++){
      const a=TAU*i/n,k=calm?1:.062+Math.sqrt(p)*(.983+.48*(i%3));
      const h=calm?.254*sin(a):p*(1.079+(i%5)*.775)-2.418*p*p;
      this.fx.glint(to.x+k*cos(a),to.y+h,to.z+k*sin(a),(.135+.076*(i%3))*(1-p*p),
        i%3?accent:gold,1-p*p);
    }
  }
  update(s:Air,camera:T.Vector3,t:number,calm:boolean){
    const at=s.starPad>=4&&s.starLeft>0?pads[s.starPad]:undefined;
    if(!at&&s.bis<=0&&s.phase!=='noche')this.encore=undefined;
    if(!at&&!this.encore){this.root.visible=false;this.active=-1;return}
    this.root.visible=true;this.fx.begin(camera);
    if(at){
      if(this.active!==s.starPad){this.active=s.starPad;this.born=t;this.encore=undefined}
      this.mark(at,s.starLeft,camera,t,calm);
    }else if(this.encore)this.reward(this.encore,s,camera,t,calm);
    this.fx.finish();
    if(!this.token.visible&&!this.fx.mesh.visible)this.root.visible=false;
  }
  clear(){
    this.root.visible=false;this.active=-1;this.born=-1;this.encore=undefined;
  }
  dispose(){
    this.clear();this.root.removeFromParent();
    this.shape.geometry.dispose();this.label.geometry.dispose();this.fx.dispose();
  }
}
