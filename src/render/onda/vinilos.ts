import * as T from 'three';
import { materialPlano } from './ahorro';
import { trackFor, type Air, type Cue, type DJ } from '../../sim/emision';
import { barrio as B, cases, clamp, dist2, ray, type Point } from '../../vallepino';
import { Art, type Ink, PI, TAU, type V } from './taller';

const {sin,cos,hypot}=Math;
const colors=B.wax.map(c=>new T.Color(c));
const paper=new T.Color('#fff5cc'),dark=new T.Color('#201933'),alert=new T.Color('#ff563e'),ok=new T.Color('#6fffd1');
const black='!19172f',rim='!3b3655';
const ease=(t:number)=>1-(1-t)**2;

/** Caras del vinilo. La etiqueta lleva un símbolo distinto para poder
 * reconocer la canción incluso cuando cuesta distinguir los colores. */
function record(i:number){
  const a=new Art(),wax='!'+B.wax[i].slice(1);
  const segments=24;
  a.pole([0,0,-.04],[0,0,.04],1,1,wax,segments,false);
  for(const s of [-1,1]){
    const face:V=[0,0,s];
    const p=(u:number,r:number,h=.04):V=>[r*cos(u),r*sin(u),h*s];
    const band=(inside:number,outside:number,color:string)=>{
      for(let j=0;j<segments;j++){
        const l=j*TAU/segments,r=(j+1)*TAU/segments;
        if(!inside)a.tri([0,0,.04*s],p(l,outside),p(r,outside),color,face);
        else a.quad(p(l,inside),p(l,outside),p(r,outside),p(r,inside),color,face);
      }
    };
    if(s<0){
      band(.932,1,wax);band(.421,.932,black);band(0,.421,wax);
      continue;
    }
    band(.932,1,wax);band(.798,.932,black);band(.776,.798,rim);
    band(.618,.776,black);band(.59,.618,rim);band(.461,.59,black);
    band(.415,.461,'!f7edd1');band(0,.415,wax);
    for(const angle of [0,PI]){
      for(const [offset,width] of [[0,.22],[.313,.057]]){
        const t=angle+offset;
        a.quad(p(t,.493,.045),p(t,.913,.045),p(t+width,.913,.045),p(t+width,.493,.045),'!686789',face);
      }
    }
    const label=(x:number,y:number):V=>[x*s,y,s*.055];
    if(i===0){
      a.quad(label(.048,.36),label(.254,.36),label(.017,.016),label(-.265,-.028),black,face);
      a.tri(label(-.206,.035),label(.264,.082),label(-.19,-.36),black,face);
    }else if(i===1){
      for(let j=0;j<6;j++){
        const t=j*PI/3;
        a.quad(p(t-.59,.074,.055),p(t-.13,.332,.055),p(t+.13,.332,.055),p(t+.59,.074,.055),black,face);
      }
    }else{
      for(let j=0;j<4;j++){
        const t=j*PI*.5;
        a.quad(p(t-.785,.147,.055),p(t,.362,.055),p(t+.785,.147,.055),[0,0,s*.055],black,face);
      }
    }
    a.pole([0,0,.055*s],[0,0,.069*s],.064,.064,'!fffbe4',7);
  }
  return a.geometry();
}

// Una sola pasada transparente para ondas, notas, rastros y aviso del rey.
const capacity=6144;
class MusicFX{
  private readonly pos=new T.BufferAttribute(new Float32Array(capacity*3),3);
  private readonly rgba=new T.BufferAttribute(new Uint8Array(capacity*4),4,true);
  private readonly geo=new T.BufferGeometry();
  readonly mesh=new T.Mesh(this.geo,materialPlano({
    vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false
  }));
  private n=0;
  private tone=paper;private alpha=1;
  private ox=0;private oy=0;private oz=0;private dx=0;private dz=0;private scale=1;
  private eye:Point&{y?:number}={x:0,z:0};
  constructor(){
    this.mesh.visible=false;this.mesh.frustumCulled=false;this.mesh.renderOrder=2;
    this.mesh.material.forceSinglePass=true;
    this.geo.setAttribute('position',this.pos.setUsage(T.DynamicDrawUsage));
    this.geo.setAttribute('color',this.rgba.setUsage(T.DynamicDrawUsage));
  }
  begin(eye:Point){this.n=0;this.eye=eye}
  private brush(c:T.Color,opacity:number){this.tone=c;this.alpha=opacity}
  private vertex(x:number,y:number,z:number){
    if(this.n>=capacity)return;
    const c=this.tone;
    this.pos.setXYZ(this.n,x,y,z);this.rgba.setXYZW(this.n,c.r,c.g,c.b,this.alpha);this.n++;
  }
  private face(x:number,y:number,z:number,size:number){
    const u=this.eye.x-x,v=this.eye.z-z,r=size/(hypot(u,v)||1);
    this.dx=v*r;this.dz=-u*r;this.scale=size;
    this.ox=x;this.oy=y;this.oz=z;
  }
  private dot(x:number,y:number){
    this.vertex(this.ox+x*this.dx,this.oy+y*this.scale,this.oz+x*this.dz);
  }
  private panel(x:number,y:number,u:number,v:number,p:number,q:number,i:number,j:number){
    this.dot(x,y);this.dot(u,v);this.dot(p,q);
    this.dot(p,q);this.dot(i,j);this.dot(x,y);
  }
  ring(x:number,y:number,z:number,r:number,width:number,c:T.Color,opacity:number,start=0,span=TAU,n=40){
    if(opacity<.012||r<=0)return;
    this.brush(c,opacity);
    const inner=Math.max(.001,r-width);
    let u=sin(start),v=cos(start);
    for(let i=1;i<=n;i++){
      const t=start+span*i/n,s=sin(t),k=cos(t);
      this.vertex(x+u*r,y,z+v*r);this.vertex(x+s*r,y,z+k*r);this.vertex(x+u*inner,y,z+v*inner);
      this.vertex(x+u*inner,y,z+v*inner);this.vertex(x+s*r,y,z+k*r);this.vertex(x+s*inner,y,z+k*inner);
      u=s;v=k;
    }
  }
  glint(x:number,y:number,z:number,r:number,c:T.Color,opacity:number){
    this.face(x,y,z,r);this.brush(c,opacity);
    this.panel(-1,0,0,.31,1,0,0,-.31);
    this.panel(0,1,.26,0,0,-1,-.26,0);
  }
  note(x:number,y:number,z:number,size:number,c:T.Color,opacity:number){
    if(opacity<.018||size<.02||(x-this.eye.x)**2+(z-this.eye.z)**2<1.9)return;
    this.face(x,y,z,size);
    this.brush(c,opacity);
    this.panel(.109,-.198,.248,-.191,.314,.53,.174,.555);
    this.panel(.231,.563,.533,.32,.534,.142,.222,.329);
    for(let j=0;j<8;j++){
      const t=j*PI*.25,u=t+PI*.25;
      this.dot(0,-.25);this.dot(.253*cos(t),-.25+.199*sin(t)+.071*cos(t));
      this.dot(.253*cos(u),-.25+.199*sin(u)+.071*cos(u));
    }
  }
  meter(x:number,z:number,h:number,c:T.Color,opacity:number){
    if((x-this.eye.x)**2+(z-this.eye.z)**2<4.2)return;
    this.face(x,.169,z,1);this.brush(c,opacity);
    this.panel(-.039,0,.039,0,.039,h,-.039,h);
  }
  private above(x:number,z:number,lift:number,size:number){
    const dx=x-this.eye.x,dz=z-this.eye.z,d=hypot(dx,dz)||1,y=this.eye.y??2;
    // Si hay línea de visión al rey, acerca el aviso por el mismo rayo
    // proyectado para que las banderolas no corten el signo de peligro.
    const fraction=ray(this.eye,y,{x,z},2.86)>.999?Math.min(1,.748/d):1;
    this.face(this.eye.x+dx*fraction,y+(5.085+lift-y)*fraction,
      this.eye.z+dz*fraction,Math.max(size,d*.034)*fraction);
  }
  checked(x:number,z:number,f:number){
    this.above(x,z,0,.82);this.brush(ok,1-f);
    this.panel(-.619,.022,-.432,.213,-.032,-.174,-.218,-.369);
    this.panel(-.306,-.242,.422,.561,.592,.377,-.156,-.415);
  }
  warning(x:number,z:number,life:number,damage:number,t:number,calm:boolean){
    const wave=calm?0:sin(t*7.3);
    this.above(x,z,wave*.044,.714+wave*.033);
    // Triángulo sobre la corona, cuenta atrás en el suelo. La parte verde
    // indica el progreso del equipo hacia la interrupción del acorde.
    this.brush(dark,.92);this.dot(-.765,-.545);this.dot(0,.784);this.dot(.765,-.545);
    this.brush(alert,.95);this.dot(-.658,-.48);this.dot(0,.655);this.dot(.658,-.48);
    this.brush(paper,1);
    this.panel(-.081,.287,.081,.287,.051,-.099,-.051,-.099);
    this.panel(-.074,-.187,.074,-.187,.074,-.339,-.074,-.339);
    this.ring(x,.136,z,1.397,.175,alert,.29);
    this.ring(x,.138,z,1.395,.079,alert,.92,0,life*TAU);
    if(damage>.01)this.ring(x,.14,z,1.276,.065,ok,.94,0,damage*TAU);
  }
  finish(){
    this.mesh.visible=this.n>0;
    this.geo.setDrawRange(0,this.n);
    if(this.n)for(const attr of [this.pos,this.rgba]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,this.n*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  dispose(){this.geo.dispose();this.mesh.material.dispose()}
}

type Timed={start:number;track:number};
type Pickup=Timed&{x:number;z:number};
type Delivery=Timed&{id:number;from:V;via?:V;to:V;first:number;duration:number};
type Flash={x:number;z:number;start:number};
function age(cue:{start:number},t:number){
  if(cue.start<0)cue.start=t;
  return Math.max(0,t-cue.start);
}
const socket=(p:DJ):V=>{
  const u=sin(p.yaw),v=cos(p.yaw);
  return [p.x-.286*v-.471*u,1.451+.528*sin(p.jump*PI/.53),p.z-.286*u+.471*v];
};
function arc(f:Delivery,time:number,out:T.Vector3){
  const first=f.via&&time<f.first;
  const a=first?f.from:f.via??f.from,b=first?f.via!:f.to;
  const u=clamp(first?time/f.first:(time-f.first)/(f.duration-f.first),0,1);
  const x=b[0]-a[0],z=b[2]-a[2],d=hypot(x,z);
  const lift=sin(PI*u);
  out.set(a[0]+x*u,a[1]+(b[1]-a[1])*u+lift*Math.min(3.2,.82+d*.14),a[2]+z*u);
}

/** Los vinilos de las cajas sustituyen al icono de pila mientras quede una
 * canción por elegir. Los portadores comparten mallas con las casas. */
export class Vinilos{
  private readonly group=new T.Group();
  private readonly vinyl=B.wax.map((_,i)=>record(i));
  private readonly fx=new MusicFX();
  private readonly stocks:T.Mesh[];
  private readonly carriers:T.Mesh[];
  private readonly speakers:T.Mesh[];
  private readonly flying:T.Mesh;
  private readonly picked=new Map<number,Pickup>();
  private readonly point=new T.Vector3();
  private delivery?:Delivery;
  private pulse?:Timed;
  private cut?:Flash;
  private charge?:Flash;
  constructor(scene:T.Scene,ink:Ink){
    const mount=()=>{
      const m=new T.Mesh(this.vinyl[0],ink.hero);
      m.visible=false;this.group.add(m);return m;
    };
    this.stocks=cases.map(mount);
    this.carriers=Array.from({length:8},mount);
    this.speakers=Array.from({length:4},(_,i)=>{
      const m=mount(),a=i*PI*.5;
      m.position.set(2.327*sin(a),1.273,2.327*cos(a));m.scale.setScalar(.475);
      m.rotation.order='YXZ';m.rotation.y=a;
      return m;
    });
    this.flying=mount();
    this.group.add(this.fx.mesh);
    scene.add(this.group);
  }
  clear(){
    this.picked.clear();this.delivery=undefined;this.pulse=undefined;
    this.charge=undefined;this.cut=undefined;
    for(const obj of this.group.children)obj.visible=false;
  }
  dispose(){
    this.clear();this.group.removeFromParent();
    for(const geo of this.vinyl)geo.dispose();
    this.fx.dispose();
  }
  send(e:Cue,s:Air){
    const track=e.amount===1||e.amount===2?e.amount:0;
    switch(e.kind){
      case 'vinilo':
        this.picked.set(e.id,{start:-1,track,x:e.x,z:e.z});
        break;
      case 'pase':
      case 'temazo':{
        // La simulación emite pase y entrega seguidos. Se enlazan en un solo
        // recorrido desde el primer hombro, por el compañero, hasta la radio.
        const pass=e.kind==='pase';
        if(!pass&&this.delivery?.id===e.id&&this.delivery.via&&this.delivery.start<0)break;
        const carry=this.carriers[e.id],p=s.crew[e.id];
        const from:V=carry?.visible?carry.position.toArray():pass?[e.x,1.48,e.z]:p?socket(p):[e.x,1.48,e.z];
        const via:V|undefined=pass?[e.tx,e.y,e.tz]:undefined;
        const [x,,z]=via??from;
        const to:V=Math.abs(x)>Math.abs(z)?[Math.sign(x)*2.34,1.3,0]:[0,1.3,(Math.sign(z)||1)*2.34];
        const first=via?clamp(hypot(via[0]-from[0],via[2]-from[2])*.021,.208,.416):0;
        const duration=first+clamp(hypot(x-to[0],z-to[2])*.041,.244,.49);
        this.delivery={id:e.id,track,from,via,to,first,duration,start:-1};
        this.picked.delete(e.id);
        break;
      }
      case 'ritmo':this.pulse={start:-1,track};break;
      case 'ruido':this.charge={x:e.x,z:e.z,start:-1};break;
      case 'corte':this.cut={x:e.x,z:e.z,start:-1};this.charge=undefined;break;
    }
  }
  private houses(s:Air,observer:Point,t:number,calm:boolean){
    for(let i=0;i<cases.length;i++){
      const m=this.stocks[i],c=cases[i];
      const track=dist2(observer,c)<24*24?trackFor(s,i):-1;
      m.visible=track>=0;
      if(!m.visible)continue;
      let space=1;
      for(const p of s.crew)if(p.online)space=Math.min(space,dist2(p,c));
      const lift=.923*(1-space)**2;
      const r=i>=8?.398:.348;
      m.geometry=this.vinyl[track];m.scale.setScalar(r);
      m.position.set(c.x,1.792+lift+(calm?0:.086*sin(t*2.7+i)),c.z);
      const swirl=calm?0:.226*sin(t*1.7+i);
      m.rotation.set(-.127,Math.atan2(observer.x-c.x,observer.z-c.z)+swirl,calm?0:t*1.17+i,'YXZ');
    }
  }
  private shoulders(s:Air,observer:Point,t:number,calm:boolean){
    for(let i=0;i<this.carriers.length;i++){
      const m=this.carriers[i],p=s.crew[i];
      if(!p?.online||!this.vinyl[p.vinyl]){m.visible=false;this.picked.delete(i);continue}
      const pick=this.picked.get(i),u=pick&&!calm?clamp(age(pick,t)/.316,0,1):1;
      const [x,y,z]=socket(p);
      m.position.set(x,y,z);
      if(pick&&u<1){
        const f=ease(u);
        m.position.set(pick.x+(x-pick.x)*f,1.791+(y-1.791)*f+.454*sin(u*PI),pick.z+(z-pick.z)*f);
        this.fx.ring(pick.x,.116,pick.z,.341+u*.779,.083,colors[pick.track],1-u);
      }else this.picked.delete(i);
      m.visible=dist2(m.position,observer)>.61;
      m.geometry=this.vinyl[p.vinyl];m.scale.setScalar(.181+.148*(1-u));
      m.rotation.set(-.137,-p.yaw-.089,calm?.15:.19+.07*sin(t*2+i)+TAU*(u-1),'YXZ');
    }
  }
  private deliver(f:Delivery,observer:Point,t:number,calm:boolean){
    const elapsed=age(f,t),c=colors[f.track],m=this.flying,pt=this.point;
    const time=calm?f.duration+elapsed:elapsed;
    if(time<f.duration){
      arc(f,time,m.position);
      const u=time/f.duration;
      m.visible=dist2(observer,m.position)>.59;
      m.geometry=this.vinyl[f.track];
      m.rotation.set(-.31,Math.atan2(observer.x-m.position.x,observer.z-m.position.z),u*TAU*1.54,'YXZ');
      m.scale.setScalar(.207+.102*sin(PI*u));
      for(let j=1;j<=9;j++){
        const d=time-.015*j;
        if(d<=0)break;
        arc(f,d,pt);
        this.fx.glint(pt.x,pt.y,pt.z,.126-j*.01,j%3?c:paper,.89-j*.075);
      }
    }
    const progress=(time-f.duration)/.66;
    if(progress<0)return;
    if(progress>=1){this.delivery=undefined;return}
    const [x,y,z]=f.to;
    const r=calm?2.862:2.483+ease(progress)*2.88;
    this.fx.ring(0,.141,0,r,.122,c,(1-progress)*.86);
    if(calm)return;
    for(let j=0;j<7;j++){
      const a=TAU*j/7;
      this.fx.glint(x+.58*cos(a),y+.77*sin(a)+progress,z+.58*sin(a),.156,c,1-progress);
    }
  }
  private rhythm(v:Timed,t:number,calm:boolean){
    const f=age(v,t)/1.44;
    if(f>=1){this.pulse=undefined;return}
    const c=colors[v.track],gain=Math.min(1,(1-f)*3.47);
    if(calm){
      this.fx.ring(0,.154,0,3.04,.139,c,.61*gain);
      for(let j=0;j<4;j++)this.fx.note(1.59*sin(j*PI*.5),3.72,1.59*cos(j*PI*.5),.69,c,.84*gain);
      return;
    }
    // El barrido se abre en cuatro arcos para no iluminar el interior de las
    // casas. La segunda cresta llega con retraso, como un eco.
    for(let j=0;j<2;j++){
      const u=(f-.132*j)/.866;
      if(u<0||u>1)continue;
      const r=2.7+38*(1-(1-u)**1.39);
      const half=Math.asin(Math.min(.707,4.23/r)),alpha=Math.min(1,(1-u)*3.9)*gain;
      for(let lane=0;lane<4;lane++){
        const a=lane*PI*.5;
        this.fx.ring(0,.145,0,r,.63,c,.197*alpha,a-half,half*2,12);
        this.fx.ring(0,.157,0,r,j?.142:.208,j?paper:c,.818*alpha,a-half,half*2,12);
        const side=j?2.232:-1.84;
        const x=sin(a)*r+cos(a)*side,z=cos(a)*r-sin(a)*side;
        this.fx.note(x,.864+.202*sin(u*TAU+lane),z,.636,j?paper:c,alpha*.861);
        if(!j)for(let k=-4;k<=4;k++){
          const d=.883*k,h=.15+.291*(.5+.5*cos(k*1.378+u*13));
          const px=sin(a)*r+cos(a)*d,pz=cos(a)*r-sin(a)*d;
          this.fx.meter(px,pz,h,c,.821*alpha);
          if(v.track===1&&k%2===0)this.fx.glint(px,.32+h,pz,.139,paper,.82*alpha);
          if(v.track===2&&k%4===0)this.fx.note(px,.62+h,pz,.399,paper,.707*alpha);
        }
      }
    }
    this.fx.ring(0,.16,0,3.05+.096*sin(f*PI*5),.141,c,.893*gain);
    this.fx.ring(0,3.35+f*2.7,0,2.38+f*.863,.111,c,.755*gain);
    for(let j=0;j<9;j++){
      const a=j*TAU/9+f*.844,r=2.28+.283*sin(a*3+f);
      const y=3.46+f*2.47+.529*sin(a*4+f*TAU);
      this.fx.note(r*sin(a),y,r*cos(a),.75,j%3?c:paper,.89*gain);
    }
  }
  private boss(s:Air,t:number,calm:boolean){
    const target=s.noise>0?s.mobs.find(p=>p.type===3&&p.hp>0):undefined;
    if(target)this.fx.warning(target.x,target.z,clamp(s.noise/3.55,0,1),clamp(s.counter/Math.max(1,s.quota),0,1),t,calm);
    if(this.charge){
      const f=age(this.charge,t)/.53;
      if(f>=1||!target)this.charge=undefined;
      else if(!calm)this.fx.ring(target.x,.16,target.z,1.5+3*(1-f),.124,alert,.793*f);
    }
    if(this.cut){
      const f=age(this.cut,t)/.723;
      if(f>=1){this.cut=undefined;return}
      const {x,z}=this.cut,r=calm?1.77:1.04+ease(f)*3.67;
      this.fx.ring(x,.16,z,r,.154,ok,.84*(1-f));
      this.fx.checked(x,z,f);
      if(calm)return;
      this.fx.ring(x,.158,z,r*.836,.067,paper,.737*(1-f));
      for(let i=0;i<8;i++){
        const a=TAU*i/8,d=.882+ease(f)*1.46;
        this.fx.note(x+sin(a)*d,1.671+i%3*.416+f*1.12,z+cos(a)*d,.53,i%2?ok:paper,1-f);
      }
    }
  }
  update(s:Air,observer:Point,t:number,calm:boolean){
    this.fx.begin(observer);
    this.houses(s,observer,t,calm);
    this.boss(s,t,calm);
    this.shoulders(s,observer,t,calm);
    this.flying.visible=false;
    if(this.delivery)this.deliver(this.delivery,observer,t,calm);
    // El disco encaja sobre el altavoz de la emisora. Como máximo se ven
    // dos de sus cuatro caras desde la posición de la cámara.
    for(const m of this.speakers){
      const {x,z}=m.position;
      m.visible=!!this.vinyl[s.track]&&!this.flying.visible&&x*observer.x+z*observer.z>5.42;
      if(!m.visible)continue;
      m.geometry=this.vinyl[s.track];m.rotation.z=calm?0:t*1.94;
    }
    if(this.pulse)this.rhythm(this.pulse,t,calm);
    this.fx.finish();
  }
}
