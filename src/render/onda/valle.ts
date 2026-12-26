import * as T from 'three';
import { decor, poster, rug, shelf, sign } from './postales';
import { flyer } from './pintadas';
import { truck } from './garaje';
import { homes, type Home, type Point, trucks, posts, seeded, onRoad, trees, bushes, pads, distance } from '../../vallepino';
import { Art, Ink, PI, TAU, tint, type V } from './taller';
const {sin,cos}=Math;
const iron='#363048',metal='#5c5870',plank='#915339',darkWood='#5f3943',cream='#ffdfa1',
  warm='!ffbf53',cool='!65f8ef',gold='#ffac32',blue='#087c89',ink='#24273e',pumpkin='#ec5832';
const pair=[-1,1];
function pine(a:Art,h:number,rng:()=>number,simple=false){
  const c=['#147c67','#288651','#165669','#23806d','#2b6879'][Math.floor(rng()*5)];
  const n=simple?7:9;
  const drift=.031*h;
  const lift=Math.max(0,3.64-h*.228);
  a.pole([0,-.08,0],[drift,h*.73+lift,0],h*.041,h*.017,darkWood,simple?5:7,false);
  // Tres faldas asimétricas. Se cierra el envés de cada rama para que al
  // mirar hacia arriba se vea la sombra del follaje y no huecos de cielo.
  for(let i=0;i<3;i++){
    const y=h*(.239+i*.196)+lift,w=h*(.239-i*.04);
    const mid=a.point(i*.47*drift,y,0);
    const top=a.point((.77+i*.38)*drift,y+h*(i===2?.398:.349),-.044*h);
    const hem:V[]=[],shoulder:V[]=[];
    for(let j=0;j<n;j++){
      const t=j*TAU/n+i*.72,r=w*(.97+.1*sin(j*9.39+1.81*i));
      const low=y+(j%2===0?.033:-.006)*h+cos(t*3)*.008*h;
      hem.push(a.point(r*sin(t)+i*.47*drift,low,r*cos(t)));
      shoulder.push(a.point(r*.67*sin(t)+i*.47*drift,y+h*.118,r*.67*cos(t)-.012*h));
    }
    const under=a.point(0,y+.024*h,0);
    for(let j=0;j<n;j++){
      const k=(j+1)%n,x=hem[j],p=hem[k],l=shoulder[j],d=shoulder[k];
      const out:V=[x[0]-mid[0],0,x[2]-mid[2]];
      const shade=.755+i*.164+.097*cos(j+4*i);
      a.tri(under,p,x,tint(c,.554+i*.083),[0,-1,0]);
      if(simple)a.tri(x,p,top,tint(c,shade),out);
      else{
        a.quad(x,p,d,l,tint(c,shade*.899),out);
        a.tri(l,d,top,tint(c,shade*1.065),out);
      }
    }
  }
  if(!simple){
    a.disc(0,.019,0,.197*h,.19*h,'#466247',9);
    a.disc(0,.024,0,.078*h,.093*h,'#374f43',8);
  }
}
function planter(a:Art,x:number,y:number,z:number,kind:number){
  const {box,ball}=a;
  box(x,y,z,1.412,.296,.386,'#98432f');
  box(x,y+.122,z,1.516,.115,.459,'#ee8250');
  box(x,y+.171,z,1.382,.046,.33,darkWood);
  for(let j=0;j<5;j++){
    const at=x+(j-2)*.253;
    const h=y+.27+.063*sin(kind+j*9.4);
    ball(at,h-.034,z,.238,.179,.162,j%2?'#68a142':'#248449',5,3);
    const flower=['#ff6441','#ffc638','#fa619a','#fff3b1'][(kind+j)%4];
    a.pole([at,h+.057,z+.051],[at,h+.127,z+.172],.128,.096,flower,5);
    a.pole([at,h+.121,z+.164],[at,h+.139,z+.193],.044,.034,'!fff996',4);
  }
}
function outside(a:Art,h:Home){
  const {box,pole}=a,w=h.w/2,d=h.d/2,z=d+.349,k=h.kind;
  const green=h.id%2===0?'#279a89':'#af4261';
  const accent=decor[h.id].sign;
  const ombre=tint(h.roof,.62);
  const post=k?1.95:1.275;
  // Canalones, pies de poste, recercado iluminado y faroles de porche.
  for(const s of pair){
    const u=s*(post+.24),x=s*(w+post)/2;
    box(u,.612,d+.91,.296,.083,.301,cream);
    box(u,2.68,d+.91,.277,.106,.251,cream);
    box(s*(post+.23),2.073,d+.25,.223,.057,.214,iron);
    box(s*(post+.23),2.473,d+.24,.106,.132,.095,iron);
    const v=s*(w-.31);
    box(v,1.78,-d-.21,.119,3.54,.11,tint(h.roof,.92));
    box(v,3.262,-d-.312,.142,.54,.127,cream,0,0,.476);
    if(s>0)box(0,.133,d+.76,post*2+.512,.105,.436,'#b88661',0,0,0);
    if(!k){
      // Las contraventanas tienen pequeñas lamas solo en la cara exterior.
      const shutter=tint(h.roof,1.29);
      for(const sign of pair){
        const at=x+sign*1.051;
        box(at,1.849,z-.106,.369,1.667,.105,ombre);
        for(let l=0;l<6;l++)box(at,1.23+l*.249,z-.055,.317,.196,.083,shutter,0,0,-.117);
      }
      if(h.id%3!==0||s>0)planter(a,x,.771,z+.263,h.id+(s>0?1:0));
      else box(x,1.72,z+.201,1.998,.146,.094,'#bd6c36',0,.231);
      for(const t of pair){
        box(x+.25*t,2.168,z-.018,.076,.539,.034,'!ffeb99',0,-.434);
        box(x+.415*t,1.557,z-.018,.073,.281,.032,'!ffb762',0,-.434);
      }
    }
    // Remate bajo el alero con una pequeña ménsula.
    box(s*(w+.207),3.436,d-.21,.648,.144,.21,cream);
    box(s*(w+.351),3.248,d-.21,.589,.109,.177,tint(h.roof,.81),0,.746*s);
    for(const t of pair){
      const zz=1.72*t,u=s*(w+.299);
      box(u,1.946,zz+.811,.154,1.708,.099,cream);
      box(u,1.946,zz-.811,.154,1.708,.099,cream);
      box(u,1.938,zz,.128,1.633,.072,'#442e40');
      box(u,1.924,zz,.13,.076,1.539,'#442e40');
      box(u+s*.038,2.316,zz-.389,.073,.481,.105,'!ffcf79',0,0,.456);
      if(!k&&h.id%3!==1){
        box(u,.87,zz,.275,.327,1.436,tint(h.paint,.714));
        box(u,1.015,zz,.318,.063,1.547,cream);
        for(let j=-1;j<=1;j++){
          a.ball(u+s*.052,1.111,zz+j*.396,.136,.178,.33,j?'#499343':'#71b544',5,3);
          box(u+s*.141,1.207,zz+j*.398,.108,.141,.133,j?'#ff8b3c':'#f44354',0,0,j*.63+.41);
        }
      }
    }
  }
  if(h.id===2)flyer(a,w);
  box(0,.147,d+.446,1.713,.036,.864,darkWood);
  box(0,.17,d+.446,1.594,.022,.757,green);
  for(let j=-1;j<=1;j++)a.tile(j*.317,.189,d+.466,.113,.371,cream,.147*j);
  if(!k){
    // Aleros con toldos a rayas en tres casas, vigas vistas en el resto.
    if(h.id%3===1||h.id===6){
      for(let j=-4;j<=4;j++){
        const colour=j%2?ivory:green;
        box(j*.416,3.068,d+.773,.412,.092,1.619,colour,0,0,.166);
        box(j*.416,2.84,d+1.571,.412,.217,.132,colour);
        pole([j*.416,2.776,d+1.521],[j*.416,2.776,d+1.644],.208,.208,colour,8);
      }
    }else{
      for(let j=-3;j<=3;j++)box(j*.508,3.035,d+.798,.082,.097,1.502,tint(h.roof,1.24),0,0,.166);
      for(const s of pair){
        box(s*2.445,4.118,d+.21,.126,.956,.136,cream);
        box(s*1.874,3.977,d+.193,.111,1.229,.131,cream,0,s*.931);
      }
    }
    box(.33,3.531,z+.079,1.436,.542,.212,darkWood,0,.041);
    box(.33,3.565,z+.182,1.351,.426,.068,accent,0,.041);
    sign(a,h);
    box(-w*.54,6.273,-1.08,.54,.061,.543,iron);
  }
}
const ivory='#ffe1a3';
function windowFrame(a:Art,x:number,y:number,z:number){
  const {box}=a;
  box(x,y,z,1.64,1.78,.18,iron);
  for(const s of pair)for(const t of pair)
    box(x+.341*s,y+.369*t,z+.113,.599,.652,.063,t>0?'!ffce62':'!ff9844');
  box(x,y-.88,z+.12,1.81,.117,.37,cream);
  box(x,y+.91,z+.14,1.82,.145,.32,cream);
  for(const s of pair)box(x+.832*s,y,z+.08,.087,1.78,.18,'#dca873');
}
function house(a:Art,h:Home,rand:()=>number){
  const {box,pole}=a,w=h.w/2,d=h.d/2,col=h.paint,roof=h.roof,k=h.kind;
  const door=k?1.95:1.275,peak=k?5.19:5.86,off=k?-.48:.33;
  const P=(x:number,y:number,z:number)=>a.point(x,y,z);
  a.tile(0,.016,.06,h.w+.88,h.d+.86,'#435042');
  // Fachada partida para que el hueco de la puerta sea transitable.
  box(0,1.808,-d,h.w+.25,3.7,.26,col);
  box(0,3.09,d,door*2,1.024,.28,iron);
  for(const s of pair){
    const x=(w+door)/2*s;
    box(x,1.82,d,w-door,3.68,.251,col);
    box(s*w,1.82,0,.26,3.68,h.d,col);
    // Dos triángulos por lama. La pared maciza que hay debajo da el relieve.
    const facing:V=[sin(h.yaw),0,cos(h.yaw)],side:V=[cos(h.yaw)*s,0,-sin(h.yaw)*s];
    for(let j=0;j<13;j++){
      const y=.019+j*.278,x1=x-(w-door)*.498,x2=x+(w-door)*.498;
      const plank=tint(col,.865+rand()*.194);
      if(!k)a.quad(P(x1,y,d+.168),P(x2,y,d+.168),P(x2,y+.244,d+.14),P(x1,y+.244,d+.14),plank,facing);
      const u=s*(w+.173),v=s*(w+.145);
      a.quad(P(u,y,-d),P(u,y,d),P(v,y+.241,d),P(v,y+.241,-d),plank,side);
    }
    for(const z of [-d,d]){
      box(s*(w-.036),1.833,z,.29,3.77,.426,cream);
    }
    box(x,.241,d+.174,w-door,.42,.188,tint(col,.56));
    box(s*w,.242,0,.327,.4,h.d,tint(col,.61));
    windowFrame(a,x,1.826,d+.212);
    if(h.id%3===0&&s<0)box(x,1.68,d+.477,2.1,.183,.111,plank,0,-.32);

    // Ventanas laterales con contraventanas.
    for(const q of [-1,1]){
      const z=q*1.72;
      box(s*(w+.16),1.93,z,.126,1.64,1.52,iron);
      for(const u of pair)box(s*(w+.236),1.93,z+.329*u,.04,1.405,.57,'!ffae4b');
      box(s*(w+.21),1.89,z,.17,.1,1.54,iron);
      box(s*(w+.22),1.134,z,.27,.12,1.66,cream);
      box(s*(w+.27),2.742,z,.39,.181,1.88,roof);
    }
    // Porche y recercado.
    const u=s*(door+.24);
    box(u,1.405,d+.91,.169,2.81,.185,cream);
    box(u,.294,d+.91,.253,.57,.256,roof);
    box(u*.89,2.475,d+.91,.153,.762,.127,cream,0,-s*.698);
    box(s*door,1.35,d+.162,.153,2.68,.19,cream);
    box(s*(door+.23),2.25,d+.25,.195,.303,.165,warm);
    box(s*(door+.23),2.405,d+.25,.275,.093,.265,iron);
    const slope=peak-3.54,len=Math.hypot(w-s*off,slope)+.91,tilt=-s*Math.atan2(slope,w-s*off);
    const rx=(s*w+off)/2,ry=(peak+3.54)/2;
    box(rx,ry,0,len,.293,h.d+1.26,roof,0,tilt);
    for(let i=0;i<6;i++)box(rx,ry+.155,(i-2.5)*(h.d+.97)/5.5,len,.102,.107,tint(roof,1.37),0,tilt);
    for(const q of pair)box(rx,ry,q*(d+.64),len+.05,.33,.138,cream,0,tilt);
  }
  for(const s of pair){
    const z=(d+.12)*s;
    a.tri(P(-w,3.55,z),P(w,3.55,z),P(off,peak,z),tint(col,.88),[sin(h.yaw)*s,0,cos(h.yaw)*s]);
    box(0,3.57,z,h.w,.124,.19,cream);
    if(!k){
      pole([off,4.492,z],[off,4.492,z+.16*s],.46,.46,cream,10);
      pole([off,4.492,z+.157*s],[off,4.492,z+.192*s],.367,.367,iron,10);
      pole([off,4.492,z+.185*s],[off,4.492,z+.205*s],.27,.27,warm,10);
      box(off,4.492,z+.222*s,.065,.647,.04,iron);
      box(off,4.492,z+.22*s,.63,.064,.04,iron);
    }
  }
  box(off,peak+.116,0,.32,.231,h.d+1.385,tint(roof,1.21));
  box(0,2.74,d+.19,2*door+.29,.201,.25,cream);
  box(0,2.934,d+.72,door*2+1.09,.239,1.53,roof,0,0,.166);
  box(0,2.77,d+1.5,door*2+1.14,.161,.141,k?pumpkin:cream);
  box(0,.048,d+.785,door*2+.96,.086,1.58,'#b49580');
  box(0,.058,d+1.67,door*2+1.12,.107,.338,'#84757a');
  a.tile(0,.047,d+3.01,2.02,2.9,'#bb9665');
  for(const s of pair)for(let j=0;j<3;j++)
    a.tile(s*.477,.053,d+2.1+j*.773,.883,.682,'#ccab82',.083*s);
  if(!k){
    box(-w*.54,4.881,-1.08,.72,2.279,.78,'#b3453c');
    box(-w*.54,6.037,-1.08,.965,.31,1,iron);
    box(-w*.54,6.181,-1.08,.723,.2,.77,'#934332');
    for(let j=0;j<3;j++)box(-w*.54+j*.152-.15,5.3+j*.237,-.68,.322,.111,.071,'#da7348');
  }else{
    box(0,3.893,d+.47,4.15,1.53,.39,iron);
    box(0,3.893,d+.69,3.913,1.312,.078,k===1?pumpkin:blue);
    if(k===1){
      for(const s of pair){
        box(0,3.9,d+.763,1.66,.154,.105,cream,0,s*.619);
        pole([s*.613,4.366,d+.69],[s*.613,4.366,d+.839],.226,.226,cream);
      }
    }else{
      for(let j=-1;j<2;j++)pole([j*.73,3.852+.119*j,d+.71],[j*.73,3.852+.119*j,d+.824],.332-.054*j,.332-.054*j,'!9ffaff',11);
    }
  }
}
function room(a:Art,h:Home){
  const {box,pole,ball}=a,w=h.w/2,d=h.d/2;
  // El parquet conserva las juntas y la cota superior. La cara inferior
  // y los cantos ocultos de cada tabla dejan sitio al detalle de la habitación.
  a.tile(0,.081,0,h.w,h.d,'#6a4438');
  for(let j=0;j<12;j++)
    a.tile(0,.085,((j+.5)/12-.5)*h.d,h.w,h.d/12-.014,j%2?'#bb8056':'#b37a52');
  box(0,3.596,0,h.w+.1,.162,h.d+.125,'#85585b');
  for(let i=-1;i<=1;i++)box(i*2.7,3.491,0,.259,.245,h.d,darkWood);
  box(0,2.03,-d+.128,h.w-.12,3,.1,decor[h.id].wall);
  box(0,.52,-d+.19,h.w-.14,.9,.13,beltColor);
  box(0,1.02,-d+.225,h.w-.19,.11,.17,cream);
  for(const s of pair){
    box(s*(w-.13),1.86,0,.079,3.552,h.d-.171,tint(decor[h.id].wall,.811));
    // El zócalo de la pared del fondo continúa a ambos lados.
    const inset=s*(w-.174),n:V=[-s*cos(h.yaw),0,s*sin(h.yaw)];
    const panel=(low:number,high:number,c:string)=>{
      const point=(y:number,z:number)=>a.point(inset,y,z);
      a.quad(point(low,-d+.15),point(low,d-.12),point(high,d-.12),point(high,-d+.15),c,n);
    };
    panel(.081,.979,beltColor);
    panel(.979,1.071,cream);
    panel(3.292,3.54,darkWood);
    box(s*(w-.19),2.146,-d+.196,.091,2.389,.091,darkWood);
    const x=s*(w-.71);
    if(h.kind===2){
      for(const k of pair){
        box(x,.785,-d+1.531+.66*k,1.09,1.39,1.266,'#ebe2cc');
        pole([x, .711,-d+1.531+.66*k],[x-.58*s,.711,-d+1.531+.66*k],.526,.476,iron,11);
        pole([x-.57*s,.711,-d+1.531+.66*k],[x-.621*s,.711,-d+1.531+.66*k],.339,.339,blue,11);
      }
    }else{
      box(x,.72,-d+1.312,1.131,1.31,2.22,beltColor);
      box(x,1.393,-d+1.312,1.255,.14,2.263,cream);
      for(let j=0;j<3;j++){
        box(x-.57*s,.336+j*.384,-d+1.312,.061,.302,2.02,plank);
        box(x-.607*s,.336+j*.384,-d+1.312,.15,.062,.28,gold);
      }
    }
    shelf(a,h,s);
  }
  poster(a,h);rug(a,h);
  pole([0,3.59,.04],[0,3.165,.04],.029,.026,iron);
  pole([0,3.015,.04],[0,3.233,.04],.392,.119,gold,9);
  ball(0,3.029,.04,.16,.119,.16,warm);
}
const beltColor='#663238';

function tower(a:Art){
  const {box,pole,ball}=a;
  a.disc(0,.029,0,3.22,3.22,'#363048',24);
  pole([0,.034,0],[0,.112,0],2.628,2.628,metal,12);
  for(let i=0;i<12;i++){
    const t=i*PI/6;
    a.tile(sin(t)*2.327,.117,cos(t)*2.327,.728,.097,cool,t);
  }
  box(0,1.511,0,3.77,2.788,3.77,blue);
  box(0,.348,0,3.865,.574,3.865,iron);
  box(0,2.966,0,4.27,.294,4.27,iron);
  box(0,3.11,0,4.32,.097,4.32,gold);
  for(let i=0;i<4;i++){
    a.place(0,0,0,i*PI/2);
    for(const s of pair){
      box(s*1.765,1.653,1.914,.177,2.471,.121,cream);
      box(s*1.358,1.414,1.914,.59,1.725,.227,iron);
      for(const q of [-1,0,1])pole([s*1.358,1.413+q*.501,1.99],[s*1.358,1.413+q*.501,2.08],.23,.214,metal);
      box(s*.831,2.654,1.955,.332,.12,.099,cool);
    }
    box(0,1.432,1.918,1.972,1.929,.142,darkWood);
    box(0,1.45,2,1.804,1.772,.141,iron);
    box(0,2.08,2.09,1.56,.337,.078,blue);box(0,2.183,2.131,1.472,.066,.029,cool);
    for(let n=-7;n<=7;n++)box(n*.095,2.061,2.136,.032,n%3?.148:.245,.031,cool);
    pole([0,1.273,2.06],[0,1.273,2.141],.577,.577,gold,16);
    pole([0,1.273,2.14],[0,1.273,2.198],.506,.496,ink,16);
    pole([0,1.273,2.19],[0,1.273,2.26],.269,.261,metal,12);
    pole([0,1.273,2.26],[0,1.273,2.281],.176,.176,cool,12);
    box(0,2.644,2.13,1.314,.399,.18,redPaint);
    for(let n=-3;n<=3;n++)box(n*.15,2.637,2.227,.07,.07+.22*Math.abs(Math.cos(n*1.256)),.041,'!ffe397');
  }
  a.place();
  const post=(i:number,k:number):V=>[cos(i*TAU/3)*(1.55-k*.167),3.12+k*1.48,sin(i*TAU/3)*(1.55-k*.167)];
  for(let k=0;k<7;k++)for(let i=0;i<3;i++){
    const c=k%3===1?cream:redPaint;
    pole(post(i,k),post(i,k+1),.115,.106,c,6,false);pole(post(i,k),post(i+1,k),.065,.065,iron,5,false);pole(post(i,k),post(i+1,k+1),.064,.064,c,4,false);
  }
  pole([0,13.3,0],[0,15.46,0],.111,.079,cream);
  for(const s of pair){box(s*.45,12.681,0,.92,.1,.11,iron);box(s*.95,12.73,0,.152,1.341,.158,cream)}
  ball(0,15.53,0,.243,.281,.239,'!ffb256');box(0,11.31,0,2.28,.22,1.8,iron);
}
const redPaint='#d84736';
function garland(a:Art,rand:()=>number){
  const cable=(t:number):V=>[t*11.34-5.67,5.067-1.128*sin(t*PI),.54*t];
  for(let i=0;i<19;i++){
    const u=cable(i/19),v=cable((i+1)/19);
    a.pole(u,v,.026,.026,ink,4,false);
    if(i%6!==2){
      const m=cable((i+.5)/19);m[1]-=.474+rand()*.136;m[0]+=.087;
      const col=[pumpkin,gold,'#32bcc6',cream][i%4];
      const p=a.point(...u),q=a.point(...cable((i+.81)/19)),b=a.point(...m);
      a.tri(p,q,b,col);a.tri(q,p,b,col);
    }
  }
}
function road(a:Art,rand:()=>number,n:number){
  const {box,tile}=a;
  tile(0,.006,0,9.52,10.01,'#635873');
  for(const s of pair){
    tile(4.44*s,.014,0,.083,10,'#eed0a6');
    for(let j=0;j<4;j++)tile(s*.119,.017,3.75-j*2.5,.092,1.634,'#ffb73c');
    for(let j=0;j<3;j++){
      box(5.447*s,.026,3.31-j*3.315,1.304,.173,3.264,'#a79bb0');
      box(4.783*s,.04,3.31-j*3.315,.138,.152,3.279,'#cfbda7');
    }
    if(!n)for(let k=0;k<4;k++)tile(s*(.55+k*1.041),.018,3.96,.622,.439,'#d7c8ab');
  }
  for(let j=0;j<66;j++){
    const u=(rand()-.5)*8.55;
    if(Math.abs(u)<.295)continue;
    const leaf=j%4===0;
    tile(u,.021,(rand()-.5)*9.94,.054+rand()*(leaf?.143:.393),.039+rand()*.119,
      (leaf?['#de9449','#c25b34','#dfa552']:['#766880','#5b526a','#534b68'])[j%3],rand()*3);
  }
}
function fence(a:Art,length:number){
  const {box}=a;
  for(let i=0;i<length;i++){
    const h=1.03+.089*cos(i*4.8);
    box(.412*i,h/2,0,.347,h,.12,i%3?'#ac6238':'#ce9158',0,.064*sin(i*8.6));
  }
  for(const v of [.25,.71])box((length-1)*.206,v,-.081,length*.412,.114,.091,darkWood);
}
export class Town{
  group=new T.Group();
  private meshes:{mesh:T.Mesh;center:Point;far:number}[]=[];
  constructor(palette:Ink){
    const rng=seeded(327);
    const floors=homes.map(({x,z,w,d,yaw})=>{
      const side=Math.abs(sin(yaw))>.5;
      return {x,z,rx:(side?d:w)/2,rz:(side?w:d)/2};
    });
    const add=(a:Art,center:Point={x:0,z:0},far=160)=>{
      if(!a.length)return;
      const mesh=a.mesh(palette.world);this.group.add(mesh);this.meshes.push({mesh,center,far});
    };
    const station=new Art();
    tower(station);add(station);
    const soil=new Art();
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)
      soil.tile(i*9,-.055,j*9,9.033,9.033,'#8eac44');
    soil.tile(0,.005,0,9.54,9.54,'#635873');
    for(let i=0;i<4;i++){
      const p=onRoad(i,5.46,5.46);soil.box(p.x,.011,p.z,1.553,.17,1.546,'#b09fb2');
    }
    add(soil);
    for(let lane=0;lane<4;lane++){
      const theta=-lane*PI*.5;
      const a=new Art();
      for(let j=0;j<5;j++){
        const p=onRoad(lane,9.764+j*10);
        a.place(p.x,0,p.z,theta);road(a,rng,j);
      }
      for(const pos of [12.5,31.89]){
        const p=onRoad(lane,pos);a.place(p.x,0,p.z,theta);garland(a,rng)
      }
      for(const s of pair){
        const p=onRoad(lane,43.65,7.19*s);
        a.place(p.x,0,p.z,theta+PI/2);fence(a,10);
        for(let l=0;l<14;l++){
          const q=onRoad(lane,6+rng()*35,s*(6.173+rng()*.78));
          if(homes.some(h=>Math.abs(h.x-q.x)<4.6&&Math.abs(h.z-q.z)<5.4))continue;
          a.place(q.x,0,q.z,theta);
          a.ball(0,.187,0,.39+rng()*.52,.31+rng()*.53,.52+rng()*.43,['#418247','#589933','#228865'][l%3],6,4);
        }
        let last:V|undefined;
        for(const z of [9,20.8,30.4,41]){
          const p=onRoad(lane,z,s*5.66);
          if(!posts.find(o=>distance(p,o)<.02))continue;
          const y=5.24+rng()*.396;
          a.place(p.x,0,p.z,theta);
          a.pole([0,.045,0],[.151,y+.39,0],.142,.092,darkWood,7);
          a.box(.151,y,0,1.959,.143,.152,'#583548',0,.071*s);
          a.box(.03,1.935,0,.237,.29,.238,cream);
          a.box(.006,.493,0,.286,.91,.289,iron);
          for(const k of pair){
            a.box(.151+k*.784,y+.148,0,.13,.282,.122,ink);
            if(last){
              const dz=z-last[2];let v:V=[last[0]+k*.784,last[1]+.263,dz];
              for(let j=1;j<=7;j++){
                const t=j/7,Q:V=[.151+k*.784,last[1]+(y-last[1])*t+.263-.86*sin(t*PI),dz*(1-t)];
                a.pole(v,Q,.024,.024,ink,4,false);v=Q;
              }
            }
          }
          last=[.151,y,z];
        }
        for(let j=0;j<60;j++){
          const p=onRoad(lane,5.8+rng()*31.8,(6.15+rng()*1.28)*s);
          a.place(p.x,0,p.z,theta);
          for(let k=0;k<4;k++){
            const l=k*.112,g=.137+rng()*.351,z=(rng()-.5)*.242;
            const A=a.point(l-.063,0,z),D=a.point(l+.063,0,z),E=a.point(l+rng()*.338-.161,g,.12+z);
            const c=['#d9b036','#afbc31','#709633','#547c49'][k];
            // No dibujar las briznas que nacían a través del parquet.
            // Se conservan las tiradas del generador para el resto del barrio.
            if(floors.some(f=>Math.abs(f.x-E[0])<f.rx&&Math.abs(f.z-E[2])<f.rz))continue;
            a.tri(A,D,E,c);a.tri(A,E,D,c);
          }
        }
      }
      // Al final del valle, carretera cortada y señal reflectante.
      const gate=onRoad(lane,48.25);
      a.place(gate.x,0,gate.z,theta);
      for(const s of pair){
        a.box(s*2.634,.651,0,.198,1.302,.253,iron);
        a.ball(s*2.634,1.431,0,.148,.176,.141,warm);
      }
      a.box(0,1.064,0,8.589,.439,.163,cream);
      for(let i=-6;i<=6;i++)a.box(i*.665,1.064,.095,.34,.527,.021,pumpkin,0,-.489);
      add(a);
    }
    for(const h of homes){
      const ext=new Art(),inside=new Art(),detail=new Art();
      ext.place(h.x,0,h.z,h.yaw);house(ext,h,rng);
      inside.place(h.x,0,h.z,h.yaw);room(inside,h);
      detail.place(h.x,0,h.z,h.yaw);outside(detail,h);
      add(ext,h,63);add(inside,h,14);add(detail,h,27);
    }
    for(const [i,t] of trucks.entries()){
      const car=new Art();
      car.place(t.x,0,t.z,t.yaw);truck(car,t.color,i);add(car,t,57);
    }
    // Los sectores se pueden descartar independientemente con el frustum.
    const patches=new Map<string,Art>();
    const forPatch=(x:number,z:number)=>{
      const key=Math.floor(x/20)+','+Math.floor(z/20);
      if(!patches.has(key))patches.set(key,new Art());
      const a=patches.get(key)!;a.place(x,0,z,rng()*TAU);return a;
    };
    for(const {x,z,h} of trees)pine(forPatch(x,z),h,rng);
    for(const {x,z} of bushes){
      const a=forPatch(x,z);
      a.ball(0,.068,0,.741+rng()*.702,.532+rng()*.733,.811+rng()*.804,
        ['#23865c','#4b8c33','#92ae33','#27846b'][Math.floor(rng()*4)],7,4);
    }
    for(let i=0;i<155;i++){
      const angle=i*TAU/155,r=52+6*rng();
      const scalar=r/Math.max(Math.abs(sin(angle)),Math.abs(cos(angle)));
      const x=scalar*sin(angle),z=scalar*cos(angle);
      pine(forPatch(x,z),5+9*rng(),rng,true);
    }
    for(const [key,a] of patches){
      const [x,z]=key.split(',').map(Number);add(a,{x:x*20+10,z:z*20+10},76);
    }
    const lots=new Art();
    for(const p of pads){
      lots.place(p.x,0,p.z);
      lots.pole([0,.027,0],[0,.076,0],1.132,1.083,iron,14);
      lots.pole([0,.078,0],[0,.092,0],.881,.881,metal,14);
      for(let j=0;j<8;j++){
        const t=j*PI/4;
        lots.tile(.943*sin(t),.1,.943*cos(t),.339,.116,'#ffb145',t);
      }
      lots.tile(0,.099,0,.782,.179,cream);lots.tile(0,.1,0,.179,.782,cream);
    }
    add(lots);
  }
  show(p:Point){
    for(const entry of this.meshes)entry.mesh.visible=distance(p,entry.center)<entry.far;
  }
}
