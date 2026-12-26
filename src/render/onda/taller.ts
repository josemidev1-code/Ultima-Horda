import * as T from 'three';
import { homes, posts, seeded, trees, trucks } from '../../vallepino';
export type V=[number,number,number];
export type Pigment=string|number;
export const PI=Math.PI,TAU=PI*2;
const {sin,cos,hypot}=Math;
const swatch=new Map<Pigment,number>();
function rgb(c:Pigment):number{
  if(typeof c==='number')return c;
  const cached=swatch.get(c);
  if(cached!==undefined)return cached;
  const n=Number.parseInt(c.slice(1),16)+(c.startsWith('!')?0x1000000:0);
  swatch.set(c,n);return n;
}
export function tint(c:Pigment,f:number){
  const n=rgb(c);
  return (Math.min(255,(n>>16&255)*f)<<16)|(Math.min(255,(n>>8&255)*f)<<8)|Math.min(255,(n&255)*f);
}
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=(v:V):V=>{const l=1/(hypot(...v)||1);return [v[0]*l,v[1]*l,v[2]*l]};
const up:V=[0,1,0];
const faces=[[0,2,3,1],[4,5,7,6],[1,3,7,5],[0,4,6,2],[2,6,7,3],[0,1,5,4]];
/** Taller de bajo poligonaje. Empaqueta los colores pintados, el brillo y
 * normales de cara en una sola geometría por sector o por personaje. */
export class Art{
  private pos:number[]=[];private norms:number[]=[];private ink:number[]=[];private skin:number[]=[];
  private index:number[]=[];private start=0;
  private x=0;private y=0;private z=0;private c=1;private s=0;private size=1;
  bone=0;
  constructor(private rig=false,readonly distant=false){}
  place(x=0,y=0,z=0,yaw=0,scale=1){
    this.x=x;this.y=y;this.z=z;this.c=cos(yaw);this.s=sin(yaw);this.size=scale;
  }
  point(x:number,y:number,z:number):V{
    return [this.x+this.size*(this.c*x+this.s*z),this.y+this.size*y,this.z+this.size*(this.c*z-this.s*x)];
  }
  tri(a:V,b:V,c:V,color:Pigment,dir?:V){
    let n=unit(cross(sub(b,a),sub(c,a)));
    if(dir&&n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]<0){
      const tmp=b;b=c;c=tmp;n=[-n[0],-n[1],-n[2]];
    }
    const col=rgb(color),r=col>>16&255,g=col>>8&255,k=col&255,e=col>0xffffff?255:0;
    const nx=Math.round(n[0]*127),ny=Math.round(n[1]*127),nz=Math.round(n[2]*127);
    // Los dos triángulos de una cara plana suelen compartir dos vértices.
    // Solo se reúnen si coinciden también la normal, el color y el hueso.
    const count=this.pos.length/3,ni=count*3-3,ci=count*4-4;
    if(!count||nx!==this.norms[ni]||ny!==this.norms[ni+1]||nz!==this.norms[ni+2]||
       r!==this.ink[ci]||g!==this.ink[ci+1]||k!==this.ink[ci+2]||e!==this.ink[ci+3]||
       this.rig&&this.skin[ci]!==this.bone)this.start=count;
    const floor=Math.max(this.start,count-12);
    for(let i=0;i<3;i++){
      const v=i===0?a:i===1?b:c;
      let j=count-1;
      for(;j>=floor;j--)if(this.pos[j*3]===v[0]&&this.pos[j*3+1]===v[1]&&this.pos[j*3+2]===v[2])break;
      if(j>=floor){this.index.push(j);continue}
      this.index.push(this.pos.length/3);this.pos.push(v[0],v[1],v[2]);
      this.norms.push(nx,ny,nz);this.ink.push(r,g,k,e);
      if(this.rig)this.skin.push(this.bone,0,0,0);
    }
  }
  quad(a:V,b:V,c:V,d:V,color:Pigment,dir?:V){
    this.tri(a,b,c,color,dir);this.tri(c,d,a,color,dir);
  }
  box=(x:number,y:number,z:number,w:number,h:number,d:number,col:Pigment,a=0,r=0,p=0)=>{
    if(this.distant&&Math.max(w,h,d)<.046)return;
    const vs:V[]=[],center=this.point(x,y,z),ca=cos(a),sa=sin(a),cr=cos(r),sr=sin(r),cp=cos(p),sp=sin(p);
    for(let i=0;i<8;i++){
      const X=w*((i&1)-.5),Y=h*(((i>>1)&1)-.5),Z=d*(((i>>2)&1)-.5);
      const U=Y*cp-Z*sp,V=Y*sp+Z*cp,Q=X*cr-U*sr;
      vs.push(this.point(x+Q*ca+V*sa,y+X*sr+U*cr,z+V*ca-Q*sa))
    }
    for(const [i,j,k,l] of faces)this.quad(vs[i],vs[j],vs[k],vs[l],col,sub(vs[i],center));
  };
  tile=(x:number,y:number,z:number,w:number,d:number,col:Pigment,yaw=0)=>{
    const p=(u:number,v:number)=>this.point(x+u*cos(yaw)+v*sin(yaw),y,z-u*sin(yaw)+v*cos(yaw));
    this.quad(p(-w/2,-d/2),p(-w/2,d/2),p(w/2,d/2),p(w/2,-d/2),col,up);
  };
  disc=(x:number,y:number,z:number,w:number,d:number,col:Pigment,N=12)=>{
    let a=this.point(x+w,y,z);
    const mid=this.point(x,y,z);
    for(let i=1;i<=N;i++){const t=TAU*i/N,b=this.point(x+w*cos(t),y,z+d*sin(t));
      this.tri(mid,b,a,col);a=b}
  };
  ball=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:Pigment,S=8,R=5)=>{
    if(this.distant){
      const r=Math.max(rx,ry,rz);
      if(r<.024)return;
      S=Math.min(S,r>.16?7:5);R=Math.min(R,r>.16?4:3);
    }
    let row:V[]=[];const mid=this.point(x,y,z);
    for(let i=0;i<=R;i++){
      const t=PI*(i/R-.5),p:V[]=[];
      for(let j=0;j<=S;j++){const a=j*TAU/S;
        p.push(this.point(x+rx*cos(a)*cos(t),y+ry*sin(t),z+rz*sin(a)*cos(t)))}
      if(i)for(let j=0;j<S;j++){
        const n=sub(p[j],mid);
        if(i!==R)this.tri(row[j],p[j],p[j+1],col,n);
        if(i!==1)this.tri(p[j+1],row[j+1],row[j],col,n);
      }
      row=p;
    }
  };
  pole=(from:V,to:V,r1:number,r2:number,col:Pigment,N=8,caps=true)=>{
    if(this.distant){
      if(Math.max(r1,r2)<.016&&hypot(...sub(from,to))<.077)return;
      N=Math.min(N,Math.max(r1,r2)>.14?7:5);
    }
    const a=this.point(...from),b=this.point(...to),d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[1])>.9?[0,0,1]:up)),v=cross(d,u);
    const vec=(t:number):V=>[0,1,2].map(i=>this.size*(cos(t)*u[i]+sin(t)*v[i])) as V;
    const at=(P:V,R:number,K:V):V=>[P[0]+R*K[0],P[1]+R*K[1],P[2]+R*K[2]];
    let prev=vec(0);
    for(let i=1;i<=N;i++){
      const next=vec(TAU*i/N),A=at(a,r1,prev),B=at(a,r1,next),C=at(b,r2,next),D=at(b,r2,prev);
      if(r1){this.tri(A,B,D,col,prev);if(caps)this.tri(a,B,A,col)}
      if(r2){this.tri(B,C,D,col,prev);if(caps)this.tri(b,D,C,col)}
      prev=next;
    }
  };
  get length(){return this.index.length/3}
  geometry(){
    const geo=new T.BufferGeometry();
    geo.setIndex(this.index);
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    geo.setAttribute('normal',new T.Int8BufferAttribute(this.norms,3,true));
    geo.setAttribute('ink',new T.Uint8BufferAttribute(this.ink,4,true));
    if(this.rig){
      geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(this.skin,4));
      const weights=new Uint8Array(this.skin.length);
      for(let i=0;i<weights.length;i+=4)weights[i]=255;
      geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
    }
    geo.computeBoundingSphere();
    return geo;
  }
  mesh(mat:T.Material){return new T.Mesh(this.geometry(),mat)}
}
/** Luz de ilustración por vértice en el espacio de la paleta. Destellos,
 * niebla de color y hora del día no necesitan pasadas de postprocesado. */
function bake(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,1024,1024);
  g.translate(512,512);g.scale(10,10);
  const shadow=(x:number,z:number,r:number,d:number,t:number,dark:number)=>{
    g.save();g.translate(x,z);g.rotate(t);g.scale(r,d);
    const grad=g.createRadialGradient(0,0,.33,0,0,1);
    grad.addColorStop(0,'rgba(49,31,76,'+dark+')');grad.addColorStop(1,'#30214f00');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  };
  for(const p of trees){
    shadow(p.x+p.h*.211,p.z+.366,p.h*.64,p.h*.349,.18,.48);
    shadow(p.x,p.z,.881,.71,0,.62);
  }
  for(const p of homes){
    shadow(p.x,p.z,7.9,6.93,0,.46);
    for(let i=0;i<2;i++)for(const s of [-1,1]){
      shadow(p.x+s*4.41,p.z+i-1.42,3.54,4.63,.02,.36);
    }
    shadow(p.x+2.61,p.z+.43,6.54,5.64,.15,.41);
  }
  for(const o of trucks){
    shadow(o.x+.31,o.z+.04,2.4,3.54,-o.yaw,.7);
    shadow(o.x,o.z,1.67,2.862,-o.yaw,.8);
  }
  for(const o of posts){
    shadow(o.x,o.z,.59,.56,0,.85);shadow(o.x+1.995,o.z+.37,3.02,.244,.18,.41);
  }
  for(const s of [-1,1])for(let n=-42;n<=42;n+=3.5)if(Math.abs(n)>5){
    shadow(s*5.61,n,1.47,2.719,0,.248);shadow(n,s*5.61,2.719,1.47,0,.248);
  }
  shadow(0,0,4.867,4.67,0,.76);
  shadow(2.9,.54,4.68,1.86,.18,.49);
  const map=new T.CanvasTexture(c);map.flipY=false;return map;
}
export class Ink{
  night={value:0}; angle={value:0}; time={value:0};
  private mats:T.Material[]=[];
  readonly ground=bake();
  readonly world=this.make(0);
  readonly cast=this.make(1);
  readonly flash=this.make(2);
  readonly hero=this.make(3);
  make(model:number){
    const material=new T.ShaderMaterial({
      uniforms:{night:this.night,modelKind:{value:model},ground:{value:this.ground}},
      vertexShader:`
      attribute vec4 ink;
      uniform float night;
      uniform float modelKind;
      varying vec3 vPaint;
      varying vec3 earth;
      #include <skinning_pars_vertex>
      void main(){
        vec3 transformed = vec3(position);
        vec3 n=normal;
        #ifdef USE_SKINNING
           mat4 bone=bindMatrixInverse * getBoneMatrix(skinIndex.x) * bindMatrix;
           transformed=(bone*vec4(transformed,1.)).xyz;
           n=mat3(bone)*n;
        #endif
        vec4 w=modelMatrix*vec4(transformed,1.);
        vec3 N=normalize(mat3(modelMatrix)*n);
        vec3 V=cameraPosition-w.xyz;
        earth=vec3(w.xz/102.4+.5,1.-smoothstep(.15,.83,w.y));
        float range=length(V);
        float sky=clamp(N.y*.5+.5,0.,1.);
        vec3 key=normalize(mix(vec3(-.84,.61,.23),vec3(.46,.79,-.56),night));
        float sun=max(0.,dot(N,key));
        float rim=max(0.,dot(N,vec3(.14,.4,-.9)));
        float ao=.8+.20*clamp(w.y*1.35,0.,1.);
        vec3 ambient=mix(vec3(.465,.45,.69)+sky*vec3(.245,.224,.16),vec3(.256,.294,.468)+sky*vec3(.232,.241,.331),night);
        vec3 col=ink.rgb*(ambient+sun*mix(vec3(.88,.62,.27),vec3(.34,.47,.71),night))*ao;
        col+=mix(vec3(.036,.024,.069),vec3(.04,.031,.104),night);
        col+=rim*rim*rim*rim*mix(vec3(.18,.083,.012),vec3(.066,.142,.25),night);
        float station=1.-smoothstep(2.,11.,length(w.xz));
        col+=station*night*vec3(.22,.083,.023)*(.32+sky);
        if(modelKind>.5){
          float fres=1.-max(0.,dot(N,V/max(.01,range)));
          col+=.085*ink.rgb+fres*fres*mix(vec3(.23,.125,.032),vec3(.16,.28,.31),night);
          if(modelKind==2.)col=mix(col,vec3(1.,.78,.26),.072+.35*fres*fres);
        }
        col=mix(col,ink.rgb,ink.a);
        float haze=smoothstep(6.,59.,range);
        vec3 fog=mix(vec3(.97,.54,.56),vec3(.329,.294,.614),night);
        float f=haze*.87;
        if(modelKind>.5)f*=.64;
        vPaint=mix(col,fog,f*(1.-.4*ink.a));
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader:`varying vec3 vPaint;
        varying vec3 earth;
        uniform sampler2D ground;
        uniform float modelKind;
        void main(){
          vec3 diffuse=vPaint;
          if(modelKind<.5&&earth.z>.0)diffuse*=mix(vec3(1.),texture2D(ground,earth.xy).rgb,earth.z*.86);
          gl_FragColor=vec4(diffuse,1.);
        }`
    });
    this.mats.push(material);return material;
  }
  dispose(){this.ground.dispose();for(const mat of this.mats)mat.dispose()}
}
/** Cielo envolvente. Una única textura de máscaras para nubes, estrellas
 * y dos perfiles de montaña, combinada con un sol que cambia al anochecer. */
export function skyDome(ink:Ink){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d')!,rng=seeded(717);
  g.fillStyle='#000';g.fillRect(0,0,1024,512);
  g.globalCompositeOperation='lighter';
  for(let i=0;i<320;i++){
    const x=rng()*1024,y=rng()*195+16;
    g.fillStyle='rgba(0,0,255,'+(.35+.65*rng())+')';
    g.fillRect(x,y,1+rng()*.94,1+rng()*.83)
  }
  for(let i=0;i<27;i++){
    const x=rng()*1024,y=125+111*rng(),size=.36+rng()*.79;
    for(let n=0;n<8;n++){
      const dx=x+(n-4)*9*size,dy=y+rng()*6,r=(6+rng()*16)*size,h=(2+rng()*6)*size;
      for(const q of [-1024,0,1024]){
        g.beginPath();g.ellipse(dx+q,dy,r,h,0,0,TAU);g.fillStyle='rgba(145,0,0,.62)';g.fill();
      }
    }
  }
  for(let layer=0;layer<2;layer++){
    const jump=layer===0?32:16;
    let first=0;
    g.beginPath();
    for(let i=0;i<=1024;i+=jump){
      let y=layer?233-rng()*17:232-rng()*34;
      if(i===512)y=layer?234:226;
      if(!i){first=y;g.moveTo(0,y)}else g.lineTo(i,i===1024?first:y);
    }
    g.lineTo(1024,512);g.lineTo(0,512);
    g.fillStyle=layer?'#00a000':'#005900';g.fill();
  }
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;
  const mat=new T.ShaderMaterial({uniforms:{night:ink.night,t:ink.time,mask:{value:map}},
    depthTest:false,depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 dir;void main(){dir=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader:`varying vec3 dir;
      uniform sampler2D mask;uniform float night;uniform float t;
      void main(){
        vec3 p=normalize(dir);
        vec2 uv=vec2(atan(p.x,-p.z)*.15915494+.5,asin(p.y)*.31830989+.5);
        vec3 m=textureLod(mask,uv,0.).rgb;
        float clouds=textureLod(mask,uv+vec2(t*.00065,0.),0.).r;
        vec3 sun=normalize(vec3(-.055,.292-.29*night,-1.));
        vec3 moon=normalize(vec3(.25,.91-.59*night,-1.));
        float r=length(sun-p),u=length(moon-p);
        vec3 day=mix(vec3(1.,.802,.52),vec3(1.,.519,.47),smoothstep(.0,.17,p.y));
        day=mix(day,vec3(.674,.38,.675),smoothstep(.10,.34,p.y));
        day=mix(day,vec3(.182,.155,.48),smoothstep(.265,.655,p.y));
        day+=vec3(.57,.38,.11)*exp(-r*r*22.);
        day=mix(day,vec3(1.,.69,.55),.64*clouds);
        day=mix(day,vec3(1.,.998,.824),1.-smoothstep(.056,.059,r));
        vec3 dark=mix(vec3(.705,.345,.57),vec3(.269,.234,.57),smoothstep(-.05,.26,p.y));
        dark=mix(dark,vec3(.047,.063,.217),smoothstep(.21,.6,p.y));
        dark+=vec3(.28,.39,.39)*exp(-u*u*27.)+.65*m.b;
        dark=mix(dark,vec3(.695,.50,.799),.42*clouds);
        float cr=length(moon-p-vec3(.019,-.017,0.));
        dark=mix(dark,vec3(.963,.974,.819),(1.-smoothstep(.059,.061,u))*smoothstep(.057,.061,cr));
        vec3 col=mix(day,dark,night);
        vec3 mount=mix(vec3(.934,.56,.58),vec3(.328,.26,.59),night);
        col=mix(col,mount,smoothstep(.04,.31,m.g));
        col=mix(col,mount*vec3(.75,.77,.94),smoothstep(.50,.90,m.g));
        gl_FragColor=vec4(col,1.);
      }`
  });
  const sky=new T.Mesh(new T.SphereGeometry(45,28,16),mat);sky.frustumCulled=false;sky.renderOrder=-100;
  return sky;
}
