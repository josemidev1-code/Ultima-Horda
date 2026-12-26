import * as T from 'three';
import type { Air,Mob } from '../../sim/emision';
import { entry, fresh } from '../../sim/emision';
import { Art, Ink, PI, TAU } from './taller';
import { Actor,scales } from './reparto';
import { Instrumentos } from './instrumentos';

export interface ModelView{index:number;foes:boolean;weapon:number;angle:number}
function deck(ink:Ink){
  const a=new Art();
  a.pole([0,-.183,0],[0,-.138,0],.83,.976,'#161333',40);
  a.pole([0,-.141,0],[0,-.115,0],.978,.994,'!37dcd2',40,false);
  a.pole([0,-.115,0],[0,-.039,0],.991,.976,'#311945',40);
  a.pole([0,-.04,0],[0,-.012,0],.977,.966,'#e87943',40);
  a.disc(0,-.009,0,.958,.958,'#2c2049',40);
  for(let i=0;i<4;i++){const r=.877-i*.081;
    a.disc(0,-.008+i*.001,0,r,r,i%2?'#322554':'#473767',40)}
  a.disc(0,-.002,0,.516,.516,'#c14572',36);
  a.disc(0,.002,0,.452,.452,'#612e64',32);
  a.disc(0,.005,0,.396,.314,'#291743',26);
  for(let j=0;j<28;j++){
    const t=j*TAU/28;
    a.box(.985*Math.sin(t),-.073,.985*Math.cos(t),.096,.032,.024,j%4?'#aab0eb':'!ffdb65',t);
  }
  return a.mesh(ink.hero);
}
function wall(){
  const m=new T.ShaderMaterial({
    uniforms:{shift:{value:new T.Vector2()},ratio:{value:1},t:{value:0},color:{value:new T.Vector3()}},
    vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=vec4(p,.98,1.);}`,
    fragmentShader:`varying vec2 p;
    uniform vec2 shift;uniform float ratio;uniform float t;uniform vec3 color;
    void main(){
      vec2 uv=p-shift; uv.x*=ratio;
      float r=length(uv);
      float halo=1.-smoothstep(.2,1.894,r);
      vec3 shade=mix(vec3(.085,.056,.21),vec3(.273,.155,.454),.75+p.y*.23);
      float streak=.5+.5*cos(17.*atan(uv.y,uv.x)+t*.11);
      float ticks=smoothstep(.15,.43,streak)*.04;
      shade+=halo*halo*(color*.55+vec3(ticks));
      shade+=.16*color*(1.-smoothstep(.002,.012,abs(r-.872)));
      shade+=.17*color*(1.-smoothstep(.002,.007,abs(r-.814)));
      vec2 dots=fract(uv*vec2(23.,23.))-.5;
      shade+=color*.14*(1.-smoothstep(.09,.15,length(dots)))*smoothstep(.51,1.33,r);
      float floorY=shift.y-.371;
      float floorV=1.-smoothstep(floorY-.03,floorY,p.y);
      shade=mix(shade,shade*vec3(.46,.51,.7),floorV*.84);
      shade*=1.-.52*(1.-smoothstep(.37,1.,length((uv+vec2(0.,.71))*vec2(1.05,4.1))));
      gl_FragColor=vec4(shade,1.);
    }`,depthWrite:false,depthTest:false
  });
  const board=new T.Mesh(new T.PlaneGeometry(2,2),m);
  board.renderOrder=-10;board.frustumCulled=false;return board;
}
const backgrounds=[[.208,.734,.86],[1,.294,.614],[.357,.249,.985],[1,.59,.19]];
const villains=[[.392,.767,.452],[.294,.554,.998],[.916,.505,.11],[1,.263,.57]];
// Radio en metros desde el eje de giro a la punta de cada instrumento.
const reach=[1.58,1.74,1.83];
const tilt=.159;
/** La cabina usa el mismo esqueleto, armas y materiales de la partida. */
export class Cabina {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(33,1,.05,30);
  private wall=wall();
  private deck:T.Mesh;
  private suit:Air=fresh();
  private mob:Mob={id:0,type:0,side:0,lane:0,x:0,z:0,yaw:PI,hp:100,max:100,flash:0,kick:0,slow:0,stun:0,strike:0,last:0,tag:-1,lure:-1};
  private displaying?:Actor;
  constructor(private ink:Ink){
    this.deck=deck(ink);
    this.scene.add(this.wall,this.deck);
    this.suit.crew[0]={...entry(),x:0,z:0,pitch:.268};
  }
  reset(main:T.Scene){
    if(this.displaying){
      main.add(this.displaying.mesh);
      this.displaying=undefined;
    }
  }
  paint(v:ModelView,actor:Actor,main:T.Scene,renderer:T.WebGLRenderer,gear:Instrumentos,time:number,dt:number,calm:boolean){
    if(this.displaying!==actor){this.reset(main);this.displaying=actor;this.scene.add(actor.mesh)}
    const {index:k,foes,angle,weapon}=v;
    this.ink.night.value=.081;
    actor.mesh.visible=true;
    if(foes){
      this.mob.yaw=PI-angle;this.mob.type=k;
      actor.foe(this.mob,calm?0:time,calm?0:dt*.47);
    }else{
      const p=this.suit.crew[0];
      p.yaw=PI-angle;p.weapon=weapon;
      actor.hero(p,calm?0:time,calm?0:dt,true);
      gear.update(this.suit,time);
    }
    const ratio=innerWidth/Math.max(1,innerHeight),portrait=ratio<=.87,narrow=ratio<=1.22;
    const size=foes?scales[k]*(k===3?1.09:1):1;
    const lift=foes&&k===3?1.151:1.034;
    const cam=this.camera;
    cam.aspect=ratio;
    // El círculo de funda.css deja un pequeño margen al plato y al cañón.
    // Se encuadra la esfera de giro para no cambiar el zoom al arrastrar.
    const radius=portrait ? Math.min(.234,.4975*ratio) : narrow ? .2477*ratio : Math.min(.446,.26*ratio);
    const extent=foes?(k===3?1.621:1.529):reach[weapon];
    const tangent=2*radius*.983*Math.tan(cam.fov*PI/360);
    const dist=Math.max(6.21,extent*Math.hypot(1,1/tangent)/Math.hypot(1,tilt));
    cam.far=Math.max(30,(dist+3)*size);
    cam.position.set(0,(lift+dist*tilt)*size,dist*size);
    cam.lookAt(0,lift*size,0);
    cam.updateProjectionMatrix();
    const shiftX=portrait?0:narrow?-.497:-.437,shiftY=portrait?.439:.055;
    cam.projectionMatrix.elements[8]=-shiftX;cam.projectionMatrix.elements[9]=-shiftY;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const u=this.wall.material.uniforms;
    u.shift.value.set(shiftX,shiftY);u.ratio.value=ratio;u.t.value=calm?0:time;
    u.color.value.fromArray((foes?villains:backgrounds)[k]);
    this.deck.scale.setScalar(size);
    this.deck.rotation.y=angle+.424;
    renderer.render(this.scene,cam);
  }
  dispose(){this.wall.geometry.dispose();this.wall.material.dispose();this.deck.geometry.dispose()}
}
