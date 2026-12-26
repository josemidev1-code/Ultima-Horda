import * as T from 'three';
import { Ahorro } from './ahorro';
import { type Air, type Cue, type Mob, entry, fresh } from '../../sim/emision';
import { type Point, bearing, cases, homes, local, clamp, distance, ray } from '../../vallepino';
import { Ink, PI, skyDome } from './taller';
import { Actor, offBeat, operator, scales } from './reparto';
import { Town } from './valle';
import { BlobShadows, Items } from './objetos';
import { Sparks } from './chispas';
import { Instrumentos } from './instrumentos';
import { Cabina,type ModelView } from './cabina';
import { Vinilos } from './vinilos';
import { Estrella } from './estrella';
import { Party } from './fiesta';
export type Quality='auto'|'aula'|'alta'|'ahorro';
export interface Vision{
  quality:Quality;calm:boolean;fov:number;
}
export interface Eyes{yaw:number;pitch:number;shoulder:number}
const porches=homes.map(h=>({
  ...local(h,h.yaw,0,h.d*.5),box:cases[h.id],alongX:Math.abs(Math.sin(h.yaw))>.5
}));
const shots=[
 [-.16,-7.83,0],[-1.67,-10.43,1],[1.8,-12.6,2],[.78,-15.5,0],[-2.46,-15.83,0],[1.35,-18.9,1],[-.44,-18.58,2],
 [-2.48,-22.19,1],[2.03,-23.44,0],[.46,-21.72,0],[-2.68,-19.3,1],[2.23,-15.7,1],[-.16,-26.01,0],[2.56,-20,2]
];
function intro(){
  const s=fresh();
  s.phase='noche';
  s.crew=[{...entry(0),x:.64,z:-5.34,yaw:-.32,pitch:.073}];
  s.mobs=shots.map(([x,z,type],id):Mob=>({x,z,id,type,lane:0,side:x,yaw:bearing({x,z},s.crew[0]),hp:100,max:100,flash:0,kick:0,slow:0,stun:0,strike:0,last:0,tag:-1,lure:-1}));
  return s;
}
export class Stage{
  readonly camera=new T.PerspectiveCamera(54,16/9,.049,116);
  readonly renderer:T.WebGLRenderer;
  private ahorro=new Ahorro();
  readonly scene=new T.Scene();
  readonly ink=new Ink();
  private sky=skyDome(this.ink);
  private town=new Town(this.ink);
  private items=new Items(this.ink);
  // La portada solo necesita un operador. Los trajes se generan al elegirlos
  // o al entrar un compañero, una vez por combinación de aspecto y puesto.
  private outfits=new Map([[0,operator()]]);
  private crew=Array.from({length:8},()=>new Actor(this.outfits.get(0)!,this.ink,false));
  private instrumentos=new Instrumentos(this.ink,this.crew);
  private booth?:Cabina;
  exhibit?:ModelView;
  costume=0;
  private dress(id:number,skin:number,distant=false){
    const key=id*4+skin+(distant?32:0);
    if(!this.outfits.has(key))this.outfits.set(key,operator(id,skin,distant));
    this.crew[id].mesh.geometry=this.outfits.get(key)!;
  }
  private heads=[0,1,2,3].map(n=>offBeat(n));
  private smallHeads=[0,1,2,3].map(n=>offBeat(n,true));
  private actors=Array.from({length:14},()=>new Actor(this.heads[0],this.ink,true));
  private shadows=new BlobShadows();
  private spark=new Sparks(this.scene);
  private vinyl=new Vinilos(this.scene,this.ink);
  private star=new Estrella(this.scene,this.ink);
  private poster=intro();
  private party=new Party();
  private temp=new T.Vector3();
  private t=0;private arm=1;private kick=0;private rumble=0;
  private preferred=1;private flipped=false;private returnDelay=0;private side=1;private justEntered=true;
  private clipping=new T.Frustum();private matrix=new T.Matrix4();private sphere=new T.Sphere();
  private prev=0;private selected:Quality='auto';private adaptive=900;
  private elapsed=0;private frames=0;private smooth=0;
  fps=0;height=0;width=0;triangles=0;calls=0;
  constructor(canvas:HTMLCanvasElement){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'default',alpha:false,stencil:false});
    this.scene.background=new T.Color(0x714479);
    this.scene.add(this.sky,this.town.group,this.items.group,this.shadows.mesh,this.party.confetti);
    for(const a of [...this.crew,...this.actors])this.scene.add(a.mesh);
    this.camera.rotation.order='YXZ';
    this.resize('auto');
  }
  async prepare(){
    const compile=this.renderer.compileAsync(this.scene,this.camera);
    await Promise.race([compile,new Promise(resolve=>window.setTimeout(resolve,3000))]);
  }
  resize(quality:Quality){
    this.selected=quality;
    const w=window.innerWidth,h=window.innerHeight;
    const cap=quality==='ahorro'?405:quality==='aula'?540:quality==='alta'?1440:this.adaptive;
    const scale=Math.min(quality==='aula'||quality==='ahorro'?1:Math.min(1.6,window.devicePixelRatio||1),
      cap/Math.max(1,Math.min(w,h)),cap*1.94/Math.max(w,h));
    const width=Math.max(1,Math.floor(w*scale)),height=Math.max(1,Math.floor(h*scale));
    if(this.width===width&&this.height===height)return;
    this.width=width;this.height=height;
    this.camera.aspect=w/Math.max(1,h);this.camera.updateProjectionMatrix();
    this.renderer.setSize(width,height,false);
  }
  effect(e:Cue,s:Air,id:number){
    this.spark.send(e,s,id);
    this.vinyl.send(e,s);
    this.star.send(e,s);
    // El modelo absorbe la ráfaga. La cámara apenas sube un píxel a 720p.
    if(e.kind==='disco'&&e.id===id)this.kick=.00145;
    if(e.kind==='radio')this.rumble=.12;
    if(e.kind==='vuelve'&&e.id===id)this.arm=.86;
  }
  clear(){
    this.spark.clear();this.vinyl.clear();this.star.clear();this.party.clear();this.camera.updateProjectionMatrix();
    this.kick=0;this.rumble=0;this.arm=1;this.prev=0;
    this.preferred=this.side=1;this.flipped=false;this.returnDelay=0;this.justEntered=true;
  }
  project(q:Point,y:number){
    const p=this.temp.set(q.x,y,q.z).project(this.camera);
    return {x:(.5+p.x*.5)*innerWidth,y:(.5-p.y*.5)*innerHeight,visible:p.z<=1&&p.z>=-1&&Math.abs(p.x)<1.02&&Math.abs(p.y)<1.02};
  }
  private follow(s:Air,id:number,look:Eyes,config:Vision,dt:number){
    const p=s.crew[id]||s.crew[0],cam=this.camera,yaw=look.yaw,tilt=look.pitch;
    const rise=Math.sin(p.jump/.53*PI)*.311;
    const f=Math.sin(yaw),c=Math.cos(yaw);
    const aspect=cam.aspect;
    // Al pasar bajo el porche, acerca el hombro al eje de la puerta. En sus
    // laterales se conserva la vista ancha para rodear postes y jardineras.
    const porch=porches.find(o=>(o.x-p.x)**2+(o.z-p.z)**2<25);
    const range=porch?distance(p,porch):5;
    const lateral=porch?Math.abs(porch.alongX?p.z-porch.z:p.x-porch.x):0;
    const reach=Math.min(1.28,aspect*.87,.84+.306*Math.max(0,range-3,lateral-.49));
    const y=1.96+rise;
    // Acorta también la distancia horizontal para mantener la inclinación
    // al evitar los setos bajos y los travesaños de las entradas.
    const approach=clamp((5-range)*.8,0,1);
    const free=clamp(y+2.85*Math.sin(tilt),.51,4.84);
    const h=clamp(free,.51+approach*.82,4.84-approach*2.2);
    const ratio=h===free?1:(h-y)/(free-y);
    const back=2.85*Math.cos(tilt)*ratio;
    const width=reach*(.48+.52*ratio);
    const pad=porch ? .12+.06*clamp(h-2.31,0,1) : .18;
    // Si la emisora u otra pared bloquea un hombro, comprueba el otro.
    // Se deja un margen de tiempo libre antes de volver al lado preferido.
    const end=(side:number)=>({x:p.x-f*back+width*side*c,z:p.z+c*back+width*side*f});
    const target=porch&&lateral<2.68?porch.box:undefined;
    const facingBox=target&&(target.x-p.x)*f-(target.z-p.z)*c>1;
    const armAt=(side:number)=>{
      const q=end(side),open=ray(p,y,q,h,pad);
      // Un poste puede quedar entre la cámara y la caja aunque el brazo que
      // une la cámara al jugador esté libre.
      if(facingBox&&open>.8&&ray(q,h,target,1.33,.07)<1)return .55;
      if((porch||p.x*p.x+p.z*p.z<55)&&open>=.78){
        const angle=yaw-width*side*.058;
        const aim={x:q.x+Math.sin(angle)*(back+.45),z:q.z-Math.cos(angle)*(back+.45)};
        if(ray(q,h,aim,y,.065)<1)return .57;
      }
      return open;
    };
    if(this.preferred!==look.shoulder){this.preferred=look.shoulder;this.flipped=false;this.returnDelay=0}
    const front=armAt(this.preferred);
    if(!this.flipped&&front<.78&&armAt(-this.preferred)>front+.2)this.flipped=true;
    if(this.flipped){
      this.returnDelay=front>.98?this.returnDelay+dt:0;
      if(this.returnDelay>.649||armAt(-this.preferred)+.25<front){this.flipped=false;this.returnDelay=0}
    }
    const goal=this.preferred*(this.flipped?-1:1);
    this.side+=(goal-this.side)*(config.calm||this.justEntered?1:1-Math.exp(-dt*13));
    const offset=this.side*width,dest=end(this.side);
    const hit=ray(p,y,dest,h,pad);
    this.arm=Math.min(hit,this.arm+(1-this.arm)*(1-Math.exp(-dt*9.5)));
    const u=this.arm;
    const x=p.x+u*(dest.x-p.x),z=p.z+u*(dest.z-p.z),cy=y+u*(h-y);
    let slide=0;
    // Si el marco obliga a acercarse, separa la cámara de la gorra solo
    // cuando quede sitio a ese lado. La mira queda libre al girar.
    if(porch&&ratio===1&&u>.37&&u<.64){
      const extra=offset*(.64-u)*clamp((Math.abs(offset)-.47)*4,0,1);
      if(extra&&ray(p,y,{x:x+c*extra,z:z+f*extra},cy,pad)===1)slide=extra;
    }
    this.crew[id].mesh.visible=u>.37&&Math.abs(offset*u+slide)>.35;
    cam.position.set(x+c*slide,cy,z+f*slide);
    this.kick*=Math.exp(-dt*19);this.rumble=Math.max(0,this.rumble-dt);
    const sway=config.calm?0:this.rumble*Math.sin(this.t*38)*.022;
    cam.rotation.set(-tilt+(config.calm?0:this.kick)+sway,-yaw+(offset*u+slide)*.058,sway*.45,'YXZ');
    const fov=config.fov+(config.calm?0:Math.min(4.5,p.jump*10))+Math.max(0,1.08-aspect)*14;
    if(Math.abs(cam.fov-fov)>.002){cam.fov=fov;cam.updateProjectionMatrix()}
    const darkness=s.phase==='dia'?.06+.46*(1-clamp(s.left/15,0,1)):s.phase==='victoria'?0:1;
    this.ink.night.value+=(darkness-this.ink.night.value)*(this.justEntered?1:1-Math.exp(-dt*1.32));
    this.justEntered=false;
  }
  private cover(config:Vision){
    const cam=this.camera,aspect=cam.aspect;
    const w=config.calm?0:Math.sin(this.t*.34);
    const narrow=aspect<1.12;
    const p=this.poster.crew[0];
    p.x=narrow?.51:.67;
    p.z=narrow?-5.7:-5.04;
    cam.position.set(narrow?-.1:-.33+w*.062,2.067+w*.037,-2.36);
    cam.fov=narrow?70:52;cam.updateProjectionMatrix();
    cam.rotation.set(narrow?.054:-.051,narrow?.024:.214-w*.018,narrow?0:-.029,'YXZ');
    this.ink.night.value=.051;
  }
  paint(state:Air|null,id:number,look:Eyes,config:Vision,seconds:number,paused=false,playing=true){
    const dt=clamp(seconds,.001,.108);
    if(!paused)this.t+=dt;
    const t=this.t;
    this.ink.time.value=t;
    if(config.quality!==this.selected)this.resize(config.quality);
    if(this.exhibit){
      const e=this.exhibit;
      this.booth??=new Cabina(this.ink);
      if(e.foes)this.actors[0].mesh.geometry=this.heads[e.index];else this.dress(0,e.index);
      this.booth.paint(e,e.foes?this.actors[0]:this.crew[0],this.scene,this.renderer,this.instrumentos,t,dt,config.calm);
      const r=this.renderer.info.render;this.calls=r.calls;this.triangles=r.triangles;
      return;
    }
    this.booth?.reset(this.scene);
    const party=state?.phase==='victoria';
    const s=party?this.party.band:state??this.poster;
    this.items.group.visible=!party;
    if(party){
      this.party.prepare(state,id);this.party.pose(this.camera,dt,config.calm);
      this.ink.night.value=.083;
    }
    else if(state)this.follow(s,id,look,config,dt);
    else this.cover(config);
    this.camera.updateMatrixWorld();
    this.clipping.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));
    const visible=(p:Point,r:number)=>{
      this.sphere.center.set(p.x,r*.805,p.z);this.sphere.radius=r;
      return this.clipping.intersectsSphere(this.sphere)&&distance(this.camera.position,p)>.66;
    };
    this.shadows.mesh.count=0;
    // Distancia a la que un personaje normal ocupa unos 120 píxeles
    // de alto. Los primeros planos y el estudio siempre usan el modelo fino.
    const detail=config.quality==='alta'||party?Infinity:
      Math.max(6,this.height/(120*Math.tan(this.camera.fov*PI/360)));
    this.crew.forEach((a,i)=>{
      const p=s.crew[i];
      if(!p?.online){a.mesh.visible=false;return}
      this.dress(i,state?p.skin:this.costume,i!==id&&distance(p,this.camera.position)>detail);
      if(!state||i!==id||party)a.mesh.visible=visible(p,1.69);
      if(party)a.victory(p,this.party.elapsed);
      else a.hero(p,t,paused?0:dt,i===id,s.track===0&&s.playing>0);
      if(!state){
        a.bones[2].rotation.y=-.12;a.bones[3].rotation.x=-.44;a.bones[5].rotation.x=.389;
        a.bones[1].rotation.z=.061;a.bones[9].rotation.y=-.247+.14*Math.sin(t*4);
      }
      this.shadows.add(p,1-p.jump*.25);
    });
    if(!party)this.instrumentos.update(s,t);
    this.actors.forEach((a,i)=>{
      const m=s.mobs[i];
      a.mesh.visible=!!m&&distance(m,this.camera.position)<54&&visible(m,1.437*scales[m.type]);
      if(!a.mesh.visible)return;
      const small=distance(m,this.camera.position)>detail*scales[m.type];
      a.mesh.geometry=(small?this.smallHeads:this.heads)[m.type];
      a.foe(m,party?this.party.elapsed:t,paused||party&&config.calm?0:!state?dt*(config.calm?0:.218):dt,
        s.track===2&&s.playing>0,m.type===3&&s.noise>0?1-s.noise/3.55:0,config.calm?0:s.bis);
      this.shadows.add(m,scales[m.type]);
    });
    this.shadows.apply();
    this.town.show(this.camera.position);this.items.update(s,this.camera.position,t,config.calm);
    this.spark.update(s,this.camera.position,paused?0:dt,t,config.calm);
    this.vinyl.update(s,this.camera.position,t,config.calm);
    this.star.update(s,this.camera.position,t,config.calm);
    const economical=config.quality==='ahorro'||config.quality==='auto'&&this.adaptive===405;
    this.ahorro.render(this.renderer,this.scene,this.camera,economical);
    const r=this.renderer.info.render;this.calls=r.calls;this.triangles=r.triangles;
    // Los menús y las pausas se limitan deliberadamente. Evitar que esos
    // fotogramas rebajen la resolución al volver al control del personaje.
    if(!playing||paused||!state){this.elapsed=0;this.frames=0;return}
    this.elapsed+=seconds;this.frames++;
    if(this.elapsed>1){
      this.fps=Math.round(this.frames/this.elapsed);
      if(this.selected==='auto'){
        this.smooth=this.smooth?this.smooth*.55+this.fps*.45:this.fps;
        if(this.smooth<35&&this.adaptive>405&&t-this.prev>2.6){
          this.adaptive=this.adaptive===900?720:this.adaptive===720?540:405;this.prev=t;this.resize('auto');
        }else if(this.smooth>=56&&this.adaptive<900&&t-this.prev>10){
          this.adaptive=this.adaptive===405?540:this.adaptive===540?720:900;this.prev=t;this.resize('auto');
        }
      }
      this.elapsed=0;this.frames=0;
    }
  }
  dispose(){
    this.ahorro.dispose();
    this.booth?.reset(this.scene);this.booth?.dispose();
    this.items.dispose();this.vinyl.dispose();this.star.dispose();
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh){
        geometries.add(o.geometry);
        for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
        if(o instanceof T.InstancedMesh)o.dispose();
      }
    });
    for(const a of [...this.crew,...this.actors])a.dispose();
    for(const g of [...this.heads,...this.smallHeads])geometries.add(g);
    for(const g of this.outfits.values())geometries.add(g);
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
    this.sky.material.uniforms.mask.value.dispose();this.ink.dispose();this.renderer.dispose();
  }
}
