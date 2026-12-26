import * as T from 'three';
import { materialPlano } from './ahorro';
import { type Air, type Cue } from '../../sim/emision';
import { distance, seeded, type Point } from '../../vallepino';
import { PI, TAU } from './taller';
type Particle={x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;t:number;
  color:number;scale:number;rot:number;spin:number;gravity:number};
type Pulse=Point & {scale:number;t:number;color:number;life:number};
type Shot=Point & {endX:number;endZ:number;y:number;endY:number;color:number;t:number;life:number;local:boolean};
type Contact=Point & {y:number;t:number;accent:boolean};
const rand=seeded(6235),gold=0xffd041,red=0xff5d3e,aqua=0x5cffff,pink=0xf495ff,white=0xfff6d5;
const Y=new T.Vector3(0,0,1);
function instances(geo:T.BufferGeometry,max:number){
  const m=new T.InstancedMesh(geo,materialPlano({side:T.DoubleSide}),max);
  m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.setColorAt(0,new T.Color());return m;
}

type Burst={cue:Cue;t:number;life:number;y:number;spread:number;seed:number;local:boolean};
const coral=0xff4b2d,pearl=0xfff598,arc=0x38d6ff,plasma=0x826bff;
const ribbons=2048;
/** Una sola malla dinámica para todos los frentes de onda y descargas.
 * Los segmentos miran a cámara para no perder la silueta desde un lado. */
class Waves{
  private readonly xyz=new T.BufferAttribute(new Float32Array(ribbons*12),3);
  private readonly rgba=new T.BufferAttribute(new Uint8Array(ribbons*16),4,true);
  private readonly geo=new T.BufferGeometry();
  readonly mesh=new T.Mesh(this.geo,materialPlano({
    vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false
  }));
  private readonly active:Burst[]=[];
  private readonly eye=new T.Vector3();
  private readonly a=new T.Vector3();
  private readonly b=new T.Vector3();
  private readonly c=new T.Vector3();
  private readonly dir=new T.Vector3();
  private readonly normal=new T.Vector3();
  private readonly color=new T.Color();
  private count=0;
  constructor(scene:T.Scene){
    const ix=new Uint16Array(ribbons*6);
    for(let i=0;i<ribbons;i++){
      const n=i*4;
      ix[i*6]=n;ix[i*6+1]=n+1;ix[i*6+2]=n+2;
      ix[i*6+3]=n+2;ix[i*6+4]=n+1;ix[i*6+5]=n+3;
    }
    this.geo.setIndex(new T.BufferAttribute(ix,1));
    this.geo.setAttribute('position',this.xyz.setUsage(T.DynamicDrawUsage));
    this.geo.setAttribute('color',this.rgba.setUsage(T.DynamicDrawUsage));
    this.mesh.material.forceSinglePass=true;
    this.mesh.visible=false;this.mesh.frustumCulled=false;
    scene.add(this.mesh);
  }
  clear(){this.active.length=0;this.mesh.visible=false}
  send(e:Cue,s:Air,id:number){
    const p=s.crew[e.id],boom=e.kind==='bajo';
    const last=this.active[this.active.length-1];
    // Un eslabón puede salir de un jefe más alto que el resto de la horda.
    const chained=e.id<0&&last?.cue.kind==='rayo'&&last.cue.tx===e.x&&last.cue.tz===e.z;
    const jump=p?Math.max(0,Math.sin(p.jump/.53*PI))*.534:0;
    const y=p?1.57+jump-p.pitch*.85-Math.min(1,p.run*.21)*.105:chained?last.cue.y:1.04;
    const local=chained?last.local:e.id===id;
    this.active.push({cue:e,t:0,life:boom?.365:.18,y,spread:.594+(p?.upgrades[0]??0)*.109,seed:rand()*TAU,local});
    if(this.active.length>48)this.active.splice(Math.max(0,this.active.findIndex(b=>!b.local)),1);
  }
  private line(a:T.Vector3,b:T.Vector3,w:number,tint:number,alpha:number,tip=w){
    if(this.count>=ribbons||alpha<=.005)return;
    const dir=this.dir.subVectors(b,a),n=this.normal.subVectors(this.eye,a).cross(dir).normalize();
    const k=this.count++*4,c=this.color.setHex(tint);
    this.xyz.setXYZ(k,a.x+w*n.x,a.y+w*n.y,a.z+w*n.z);
    this.xyz.setXYZ(k+1,a.x-w*n.x,a.y-w*n.y,a.z-w*n.z);
    this.xyz.setXYZ(k+2,b.x+tip*n.x,b.y+tip*n.y,b.z+tip*n.z);
    this.xyz.setXYZ(k+3,b.x-tip*n.x,b.y-tip*n.y,b.z-tip*n.z);
    for(let i=k;i<k+4;i++)this.rgba.setXYZW(i,c.r,c.g,c.b,alpha);
  }
  private bass(v:Burst,calm:boolean,busy:boolean){
    const {cue:e,spread}=v,f=v.t/v.life;
    const yaw=Math.atan2(e.tx-e.x,e.z-e.tz),reach=Math.hypot(e.tx-e.x,e.tz-e.z);
    const strength=Math.min(1,(1-f)*3.2)*(v.local?1:busy?.32:.62);
    const simple=calm||!v.local&&busy;
    const {a,b,c}=this;
    // El primer arco alcanza el límite del cono del golpe. Una segunda
    // cresta y las barras del ecualizador se omiten con movimiento reducido.
    for(let j=0;j<(simple?1:2);j++){
      const age=f-j*.135;
      if(age<=0)continue;
      const q=calm?.90:1-(1-age)**1.62;
      const r=1.5+(reach-1.5)*q,off=.52*(1-q)**3;
      const sx=e.x+off*Math.cos(yaw),sz=e.z+off*Math.sin(yaw);
      const h=.39+(v.y-.46)*(1-q)**2+j*.23;
      const w=(j?.022:.046)*(v.local?1:.73),alpha=strength*(calm?.65:j?.65:1);
      const n=v.local?24:12;
      for(let i=0;i<=n;i++){
        const angle=yaw+(i/n*2-1)*spread*(.14+.86*Math.min(1,q*2.7));
        const dx=Math.sin(angle),dz=-Math.cos(angle);
        const wobble=simple?0:q*(.08+.076*Math.sin(i*1.52+f*10));
        b.set(sx+dx*r,h+wobble,sz+dz*r);
        if(i){
          if(!simple)this.line(a,b,w*2.9,coral,alpha*.42);
          this.line(a,b,w*1.52,j?coral:gold,alpha);
          if(!j&&v.local)this.line(a,b,w*.61,pearl,alpha);
        }
        if(!simple&&!j&&i%2===0){
          const height=.13+(.5+.5*Math.sin(i*1.97+f*10))*.54;
          c.copy(b);c.y+=height*Math.min(1,q*3);
          this.line(b,c,.034,i%4?gold:pearl,alpha*.9,.023);
          const trail=Math.min(.91,q*2.7);
          c.set(b.x-dx*trail,h-.07,b.z-dz*trail);
          this.line(b,c,.047,coral,alpha*.81,0);
        }
        a.copy(b);
      }
    }
  }
  private bolt(v:Burst,s:Air,calm:boolean,busy:boolean){
    const {cue:e}=v,p=s.crew[e.id],f=v.t/v.life;
    const cos=p?Math.cos(p.yaw):0,sin=p?Math.sin(p.yaw):0;
    const sx=p?p.x+cos*.533+sin*1.504:e.x,sz=p?p.z+sin*.533-cos*1.504:e.z;
    const dx=e.tx-sx,dz=e.tz-sz,dy=e.y-v.y,len=Math.hypot(dx,dz)||.01;
    const simple=calm||!v.local&&busy;
    const n=simple?3:Math.max(4,Math.min(p?16:9,Math.ceil(len*2.15)));
    const u=(p?.036:.024)*(1-f*.52)*(v.local?1:.76);
    const alpha=Math.min(1,(1-f)*2.65)*(calm?.76:1)*(v.local?1:busy?.29:.56);
    const amp=Math.min(.41,len*.114)*(simple?.23:1);
    const {a,b,c}=this;
    a.set(sx,v.y,sz);
    for(let i=1;i<=n;i++){
      const t=i/n,seed=i*2.65+v.seed;
      const jitter=i===n?0:amp*(.67+.33*Math.sin(seed*6+(simple?0:f*4)));
      const side=Math.sin(seed)*jitter/len;
      const arch=simple||p?0:.24*Math.sin(t*PI);
      b.set(sx+dx*t+dz*side,v.y+dy*t+arch+Math.cos(seed*1.15)*jitter,sz+dz*t-dx*side);
      if(!simple&&p){
        this.line(a,b,u*3.4,plasma,alpha*.41);
        if(i%4===2&&i<n){
          c.copy(b);c.x+=Math.cos(seed)*.29;c.y+=Math.sin(seed)*.33;
          this.line(a,c,u*.73,arc,alpha*.84,0);
        }
      }
      this.line(a,b,u*1.69,p?arc:plasma,alpha);
      if(v.local)this.line(a,b,u*.69,p?0xeaffff:aqua,alpha);
      a.copy(b);
    }
  }
  update(s:Air,p:Point&{y?:number},dt:number,calm:boolean,busy:boolean){
    this.eye.set(p.x,p.y??2.1,p.z);this.count=0;
    for(let i=this.active.length-1;i>=0;i--){
      const v=this.active[i];
      v.t+=dt;
      if(v.t>=v.life){this.active.splice(i,1);continue}
      if(!v.local){
        if(v.cue.kind==='bajo')this.bass(v,calm,busy);else this.bolt(v,s,calm,busy);
      }
    }
    // Las cintas son translúcidas. Superponer al final el trazo del tirador.
    for(const v of this.active)if(v.local){
      if(v.cue.kind==='bajo')this.bass(v,calm,busy);else this.bolt(v,s,calm,busy);
    }
    this.mesh.visible=this.count>0;
    if(!this.count)return;
    this.geo.setDrawRange(0,this.count*6);
    for(const attr of [this.xyz,this.rgba]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,this.count*4*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
}
export class Sparks{
  private readonly waves:Waves;
  private chips=instances(new T.BoxGeometry(1,1,1),480);
  private pulse=instances(new T.RingGeometry(.947,1,40).rotateX(-PI*.5),96);
  private beam=instances(new T.BoxGeometry(1,1,1),96);
  private discs=instances(new T.TorusGeometry(.144,.043,5,11),96);
  private temp=new T.Object3D();
  private v=new T.Vector3();
  private col=new T.Color();
  private particles:Particle[]=[];private circles:Pulse[]=[];private shots:Shot[]=[];
  private readonly remote=new Float32Array(8);
  private readonly hits:Cue[]=[];
  private hitAge=0;
  private busy=false;
  private core?:Contact;
  private accentWait=0;
  private wind=Array.from({length:64},()=>({x:rand()*34-17,z:rand()*34-17,y:rand()*9,id:rand()}));
  private all=[this.chips,this.pulse,this.beam,this.discs];
  constructor(scene:T.Scene){scene.add(...this.all);this.waves=new Waves(scene)}
  private put(m:T.InstancedMesh,color:number){
    if(m.count>=m.instanceMatrix.count)return;
    const o=this.temp;o.updateMatrix();
    m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count,this.col.setHex(color));m.count++;
  }
  private ring(x:number,z:number,scale:number,color:number,t:number,y=.152){
    const o=this.temp;o.position.set(x,y+t*.15,z);
    o.rotation.set(0,0,0);o.scale.setScalar(Math.max(.001,scale*t));
    this.put(this.pulse,color);
  }
  clear(){
    this.particles.length=this.circles.length=this.shots.length=this.hits.length=0;
    this.core=undefined;this.accentWait=this.hitAge=0;this.busy=false;this.remote.fill(0);this.waves.clear();
  }
  private contact(e:Cue,s:Air){
    let x=e.tx,z=e.tz,y=e.y;
    if(e.kind==='bajo'){
      // Bajo Boom notifica los daños antes del disparo. Su destino es el
      // límite del cono, así que elegimos una víctima real cercana al eje.
      const dx=x-e.x,dz=z-e.z;
      let best=Infinity;
      for(let i=this.hits.length-1;i>=Math.max(0,this.hits.length-e.amount);i--){
        const q=this.hits[i],ox=q.x-e.x,oz=q.z-e.z;
        const error=Math.abs(ox*dz-oz*dx)/Math.max(.01,Math.hypot(ox,oz));
        if(error>=best)continue;
        x=q.x;z=q.z;best=error;
        y=(q.kind==='pop'?q.y===3:s.mobs.some(m=>m.type===3&&distance(q,m)<1))?1.77:1.04;
      }
      this.hits.length=0;
      if(best===Infinity)return;
    }
    // Un acierto continuo sostiene la señal. La ráfaga no vuelve a encenderla.
    if(this.core?.t===0&&this.core.x===x&&this.core.z===z)return;
    const accent=this.accentWait<=0&&!this.core;
    if(accent)this.accentWait=.36;
    this.core={x,y,z,t:0,accent};
  }
  private impact(p:Point,dt:number,reduced:boolean){
    const m=this.core;
    if(!m)return;
    m.t+=dt;
    // Cubre los .20 s entre discos normales para que el fuego continuo
    // no abra un hueco de un solo fotograma entre aciertos.
    if(m.t>=.23){this.core=undefined;return}
    // Dos cuñas en el mundo, con borde oscuro, dejan visible la cara y el
    // centro. Comparten la malla de las chispas incluso en movimiento reducido.
    const o=this.temp,dx=p.x-m.x,dz=p.z-m.z,len=Math.hypot(dx,dz);
    if(len<.6)return;
    const nx=dx/len,nz=dz/len,yaw=Math.atan2(nx,nz);
    const k=Math.min(1.65,Math.max(.48,len*.083)),front=m.y>1.5?1.12:.69;
    const flare=!reduced&&m.accent?Math.max(0,1-m.t/.12):0;
    for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
      const off=i*(.366+.063*flare)*k;
      o.rotation.set(0,yaw,i*j*.685,'YXZ');
      o.position.set(m.x+front*nx+off*nz,m.y+.226+j*.088*k,m.z+front*nz-off*nx);
      o.scale.set(.36*k,.14*k,.025);this.put(this.chips,0x331943);
      o.position.x+=nx*.026;o.position.z+=nz*.026;
      o.scale.set(.28*k,(.065+.023*flare)*k,.019);
      this.put(this.chips,flare>0?white:pearl);
    }
  }
  send(e:Cue,s:Air,id=0){
    const {x,z,kind}=e;
    const local=e.id===id;
    if((kind==='disco'||kind==='bajo'||kind==='rayo')&&e.id>=0){
      if(!local)this.remote[e.id]=.29;
      else if(e.amount>0)this.contact(e,s);
    }
    if(local&&(kind==='golpe'||kind==='pop')){
      this.hitAge=0;this.hits.push(e);
      if(this.hits.length>14)this.hits.shift();
    }
    let n=0,r=0,h=1.1,color=gold;
    switch(kind){
      case 'bajo':case 'rayo':this.waves.send(e,s,id);return;
      case 'disco':case 'torreta':{
        const p=e.id>=0?s.crew[e.id]:null,hero=p&&kind==='disco';
        const length=Math.hypot(e.tx-x,e.tz-z);
        const sx=hero?x+Math.cos(p.yaw)*.498+Math.sin(p.yaw)*1.35:x;
        const sz=hero?z+Math.sin(p.yaw)*.498-Math.cos(p.yaw)*1.35:z;
        const y=hero?1.61-p.pitch*.76+.534*Math.sin(p.jump/.53*PI)-Math.min(1,p.run*.21)*.11:1.291;
        this.shots.push({x:sx,z:sz,y,endX:e.tx,endZ:e.tz,endY:e.y,color:hero?gold:pink,t:0,life:Math.min(.205,.092+length*.003),local:local&&kind==='disco'});
        if(this.shots.length>36)this.shots.splice(Math.max(0,this.shots.findIndex(b=>!b.local)),1);
        return;
      }
      case 'golpe':color=local?gold:aqua;n=local?2:1;break;
      case 'pop':color=[aqua,pink,gold,red][e.y]||gold;n=e.y===3?55:local?15:7;r=1.4;break;
      case 'cofre':n=25;r=2;break;
      case 'obra':case 'vender':n=14;r=2;h=.32;break;
      case 'pulso':color=pink;r=33;n=73;h=2.6;break;
      case 'rebote':color=gold;n=20;r=3.4;h=.29;break;
      case 'espuma':color=aqua;n=29;r=4.26;h=.31;break;
      case 'salto':n=6;color=white;r=.9;h=.32;break;
      case 'cura':case 'vuelve':h=1.4;n=22;color=aqua;r=3;break;
      case 'alarma':color=red;n=9;r=4;break;
      case 'marca':
        if(e.receiver==null){color=red;n=9;r=4}
        else if(local||e.receiver===id){color=aqua;n=4;r=1.9}
        break;
      case 'radio':color=red;n=13;break;
      case 'fase':if(e.txt==='victoria'){n=153;h=5;r=16}else return;break;
      default:return;
    }
    if(r>0){
      if(this.circles.length>=44)this.circles.shift(); // Reservar sitio para 8 bocinas, 8 marcas y 14 enemigos.
      this.circles.push({x,z,scale:r,t:0,life:r>10?.89:.39,color});
    }
    for(let i=0;i<n&&this.particles.length<366;i++){
      const angle=rand()*TAU,v=(1.34+3.474*rand())*(r>10?3.5:1);
      const short=n<=6;
      this.particles.push({x,y:h,z,vx:Math.cos(angle)*v,vy:(rand()*5.72+1.79)*(short?.44:1),vz:Math.sin(angle)*v,
        life:short?.173:.393+rand()*.41,t:0,color:kind==='golpe'||i%4?color:(rand()<.5?white:pink),scale:short?.063:.078+.078*rand(),
        rot:rand()*TAU,spin:rand()*19,gravity:14})
    }
  }
  update(s:Air,p:Point,dt:number,t:number,reduced:boolean){
    // Los paquetes de 64 eventos pueden separar el disparo de sus daños.
    if(this.hits.length&&(this.hitAge+=dt)>.21)this.hits.length=0;
    this.accentWait=Math.max(0,this.accentWait-dt);
    // Se cuentan tiradores, no eslabones. Tres ráfagas simultáneas cargan
    // la escena y una sola la despeja, sin parpadeos al alternar dos y tres.
    let count=0;
    for(let i=0;i<this.remote.length;i++)if(this.remote[i]>0){
      this.remote[i]=Math.max(0,this.remote[i]-dt);count++;
    }
    this.busy=count>=(this.busy?2:3);
    this.waves.update(s,p,dt,reduced,this.busy);
    for(const m of this.all)m.count=0;
    this.impact(p,dt,reduced);
    const o=this.temp;
    if(!reduced&&!this.busy)for(const d of this.wind){
      const x=(d.x+102+t*.65-p.x)%34-17+p.x,z=(d.z+102+t*.153-p.z)%34-17+p.z;
      const y=(d.y+9-(t*.393%9))%9;
      o.position.set(x+.42*Math.sin(d.z+t),y,z);o.rotation.set(t+d.x,t*.7+d.y,t+d.z);
      o.scale.set(.026+.024*d.id,.014,.017);
      this.put(this.chips,d.id>.5?gold:0xff9a53);
    }
    for(let i=this.particles.length-1;i>=0;i--){
      const v=this.particles[i];v.t+=dt;
      if(v.t>v.life){this.particles.splice(i,1);continue}
      v.x+=v.vx*dt;v.z+=v.vz*dt;v.y+=v.vy*dt;v.vy-=v.gravity*dt;
      if(reduced&&(v.life<=.173||i%3!==0)||v.y<0)continue;
      o.position.set(v.x,v.y,v.z);o.rotation.set(v.rot+v.t*v.spin,0,v.rot-v.t*v.spin);
      o.scale.setScalar(v.scale*(1-v.t/v.life));o.scale.y*=1.93;o.scale.z*=.54;
      this.put(this.chips,v.color);
    }
    for(let i=this.circles.length-1;i>=0;i--){
      const b=this.circles[i];b.t+=dt;
      if(b.t>=b.life){this.circles.splice(i,1);continue}
      this.ring(b.x,b.z,b.scale,b.color,b.t/b.life)
    }
    for(const h of s.horns)for(let j=0;j<2;j++)this.ring(h.x,h.z,3.8,red,(t*1.67+j*.5)%1);
    for(const dj of s.crew)if(dj.online&&dj.ping>0)this.ring(dj.pingX,dj.pingZ,1.3,aqua,.67+.24*Math.cos(t*7));
    for(const m of s.mobs){
      if(m.slow>0&&distance(m,p)<32)this.ring(m.x,m.z,.65,aqua,1,.031);
      if(m.strike>.38)this.ring(m.x,m.z,.49,red,1+Math.sin(t*9)*.3);
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const b=this.shots[i];b.t+=Math.min(.043,dt);
      if(b.t>b.life){this.shots.splice(i,1);continue}
      const f=reduced?.83:b.t/b.life;
      this.v.set(b.endX-b.x,b.endY-b.y,b.endZ-b.z);
      const length=this.v.length();
      o.quaternion.setFromUnitVectors(Y,this.v.normalize());
      const point=(k:number)=>o.position.set(b.x+(b.endX-b.x)*k,b.y+(b.endY-b.y)*k,b.z+(b.endZ-b.z)*k);
      const weight=b.local?1:this.busy?.48:.73;
      point(f);o.scale.setScalar(.97*weight);
      this.put(this.discs,b.color);
      const l=Math.min((reduced?.31:.57)*weight,f);
      point(f-l/2);o.scale.set(.041*weight,.041*weight,l*length);
      this.put(this.beam,b.local?white:b.color);
    }
    for(const m of this.all){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true}
  }
}
