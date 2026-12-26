import { Art, PI, tint, sub, type Pigment } from './taller';
import { badge, plate } from './pintadas';
const ink='#201d38',tyre='#24223b',steel='#615971',trim='#e1d6b7',silver='#a7a5b8',ivory='#ffedb9';
const sides=[-1,1];
/** Carrocería de la camioneta. Cada sección transversal es un octógono
 * irregular. Así se curvan los hombros y la luna sin subdividir los planos. */
type Section=[z:number,l:number,bottom:number,top:number,bevel:number,lean?:number,taper?:number];
function press(a:Art,colour:Pigment,rows:Section[]){
  const slices=rows.map(([z,l,lo,hi,r,lean=0,taper=0])=>{
    const cut=Math.min(r,(hi-lo)*.396,l*.5),profiles=[
      [-l+cut,lo],[l-cut,lo],[l,lo+cut],[l,hi-cut],[l-cut,hi],[-l+cut,hi],[-l,hi-cut],[-l,lo+cut]];
    return profiles.map(([x,y])=>a.point(x*(1-(y-lo)/(hi-lo)*taper),y,z+lean*(y-lo)));
  });
  for(let k=0;k<slices.length;k++){
    const ring=slices[k],other=slices[k-1];
    if(k===0||k===slices.length-1)for(let i=1;i<7;i++){
      if(k===0)a.tri(ring[0],ring[i+1],ring[i],colour);
      else a.tri(ring[0],ring[i],ring[i+1],colour);
    }
    if(!k)continue;
    for(let i=0;i<8;i++){
      const n=(i+1)%8;
      const shade=i===0?.73:i===3||i===5?1.09:i===6||i===2?.935:1;
      a.quad(other[i],other[n],ring[n],ring[i],tint(colour,shade));
    }
  }
}
function mudguard(a:Art,s:number,z:number,c:string){
  const axle=a.point(0,.54,z);
  const arch=(x:number,r:number,i:number)=>{
    const t=-.162+i*(PI+.324)/8;
    return a.point(s*x,.54+Math.sin(t)*r,z+Math.cos(t)*r);
  };
  for(let i=0;i<8;i++){
    const p=arch(1.286,.595,i),q=arch(1.286,.595,i+1),n=sub(p,axle);
    a.quad(p,q,arch(1.253,.674,i+1),arch(1.253,.674,i),tint(c,.87),n);
    a.quad(arch(1.253,.674,i),arch(1.253,.674,i+1),arch(.951,.7,i+1),arch(.951,.7,i),c,n);
    a.quad(p,q,arch(1.285,.562,i+1),arch(1.285,.562,i),ink,n);
  }
  const hub=(x:number,xf:number,r:number,rf:number,col:Pigment,segments=12,caps=false)=>
    a.pole([s*x,.546,z],[s*xf,.546,z],r,rf,col,segments,caps);
  hub(.868,1.197,.534,.534,tyre);
  hub(1.197,1.255,.534,.454,'#36324b');hub(1.251,1.258,.456,.443,tyre,12,true);
  hub(1.256,1.284,.328,.307,silver,10,true);hub(1.28,1.292,.237,.238,ink,10,true);
  hub(1.292,1.328,.167,.118,trim,8,true);
}
export function truck(a:Art,paint:string,variant:number){
  const {box,pole}=a;
  const dark=tint(paint,.61),middle=tint(paint,.81),sun=tint(paint,1.21);
  const cab=variant===1||variant===2?ivory:paint;
  a.disc(0,.027,0,1.53,2.573,'#393349');
  // Bastidor, caja abierta y morro saliente.
  box(0,.509,0,1.813,.38,4.163,tyre);
  press(a,paint,[[-2.196,1.004,.613,1.156,.116],[-2.034,1.111,.497,1.277,.102],[.901,1.107,.488,1.312,.098],[1.962,1.103,.492,1.251,.137],[2.159,1.029,.576,1.129,.087]]);
  press(a,paint,[[.673,.897,1.239,1.457,.114],[1.961,.834,1.116,1.374,.11],[2.132,.76,1.1,1.265,.071]]);
  press(a,cab,[[-.929,.943,1.137,2.132,.116,.082,.084],[.976,.994,1.161,2.168,.101,-.282,.154]]);
  // Perfil de la luna. Los reflejos se pintan en el mismo plano que el cristal.
  press(a,ink,[[.854,.927,1.423,2.104,.069,-.3,.092],[.923,.934,1.423,2.104,.06,-.293,.082]]);
  press(a,'#25566c',[[.905,.865,1.477,2.068,.055,-.295,.069],[.914,.879,1.477,2.068,.052,-.293,.071]]);
  const lens=(x:number,y:number,d=0)=>a.point(x,y,.931-.293*(y-1.423)+d);
  const strip=(x:number,u:number,v:number,y:number,h:number,colour:string,d=.004)=>
    a.quad(lens(x,y,d),lens(u,y,d),lens(u+v,h,d),lens(x+v,h,d),colour);
  strip(-.835,.835,.017,1.477,2.031,'#276179');
  strip(-.834,.845,.004,1.478,1.658,'#1f405c',.006);
  strip(-.801,.813,0,1.989,2.061,'#193550',.007);
  strip(-.726,-.463,.439,1.664,1.977,'#4187a1',.011);
  strip(-.349,-.252,.438,1.664,1.977,'#6dabc0',.012);
  strip(.234,.363,.338,1.666,1.97,'#387a92',.012);
  // Techo bicolor y visera de chapa curvada.
  press(a,middle,[[-.998,.941,2.078,2.163,.031],[.91,1.016,2.083,2.166,.046]]);
  press(a,ivory,[[-.987,.866,2.144,2.222,.03],[-.744,1.004,2.132,2.319,.093],[.512,1.024,2.14,2.321,.092],[.934,.964,2.129,2.229,.043]]);
  box(0,2.193,.937,1.727,.031,.024,'#fff6d3');
  for(const s of sides){
    for(const z of [-1.411,1.407])mudguard(a,s,z,paint);
    box(s*1.072,.692,-.032,.113,.321,1.562,dark);
    box(s*1.125,.557,-.045,.22,.102,1.642,silver);
    box(s*1.121,.629,-.029,.14,.046,1.401,tyre);
    box(s*1.103,.948,-.029,.041,.494,1.51,middle);
    box(s*1.134,.972,-.004,.032,.448,1.417,paint);
    box(s*1.144,1.147,-.058,.061,.084,1.505,ivory);
    box(s*1.176,1.021,-.517,.071,.061,.233,trim);
    box(s*.944,1.739,-.078,.049,.662,1.274,ink,0,s*.14);
    box(s*.956,1.744,-.064,.05,.569,1.184,'#285f77',0,s*.14);
    box(s*.962,1.751,-.373,.056,.602,.072,ink,0,s*.14);
    pole([s*.93,1.481,.621],[s*1.219,1.638,.568],.036,.039,steel,5);
    box(s*1.235,1.71,.56,.236,.214,.132,ink,s*.21);
    box(s*1.237,1.719,.631,.218,.173,.062,paint,s*.21);
    box(s*1.231,1.716,.477,.183,.158,.019,silver,s*.21);
    box(s*.467,1.56,.913,.673,.037,.052,tyre,0,-s*.13);
    box(s*.501,1.516,.925,.336,.031,.039,tyre,0,-s*.456);
    box(s*.452,1.403,1.519,.067,.028,.873,sun,0,0,.068);
    // Guardabarros frontal y faros con aro, cristal y reflejo.
    box(s*.894,1.183,1.49,.328,.228,1.083,paint,0,0,.055);
    const head=(z:number,to:number,r:number,rf:number,c:Pigment,caps=false)=>
      pole([s*.837,.976,z],[s*.837,.976,to],r,rf,c,12,caps);
    head(2.013,2.148,.288,.279,dark);head(2.146,2.202,.278,.249,trim);
    head(2.2,2.221,.249,.205,ink);head(2.22,2.266,.206,.175,'!ffb54b',true);
    head(2.262,2.278,.151,.137,'!fff1af',true);
    box(s*.871,1.066,2.288,.085,.023,.009,'!ffffff',0,-.343);
    box(s*.874,.697,2.232,.244,.079,.047,'!ff9229');
    box(s*1.021,1.317,-1.538,.224,.28,1.286,paint);
    box(s*1.035,1.473,-1.527,.24,.063,1.365,trim);
    box(s*.89,.968,-2.185,.239,.446,.09,ink);
    box(s*.89,1.019,-2.239,.184,.228,.039,'!ff4240');
    box(s*.89,.856,-2.239,.172,.07,.041,warmYellow);
  }
  press(a,trim,[[2.109,.655,.671,1.226,.112],[2.218,.627,.68,1.193,.103]]);
  press(a,ink,[[2.209,.594,.711,1.169,.092],[2.237,.589,.72,1.151,.081]]);
  for(let i=-1;i<=1;i++)box(0,.936+i*.119,2.25,1.118-Math.abs(i)*.055,.046,.041,silver);
  if(variant===0)badge(a);
  else{
    box(0,.951,2.284,.265,.265,.039,trim,0,PI/4);
    box(0,.951,2.317,.198,.198,.04,paint,0,PI/4);
    box(0,.951,2.344,.119,.052,.016,ivory,0,.136);
  }
  press(a,trim,[[2.022,1.186,.407,.641,.079],[2.237,1.247,.404,.657,.081],[2.388,1.101,.435,.629,.086]]);
  for(const s of sides)box(s*.82,.527,2.349,.155,.352,.147,steel);
  box(-.23,.491,2.403,.614,.243,.054,ink,0,.089);
  if(variant===0)plate(a);
  else{
    box(-.23,.491,2.436,.544,.178,.028,'#ffb742',0,.089);
    for(let i=-2;i<=2;i++)box(-.23+i*.086,.491+i*.008,2.458,.038,i%2?.09:.06,.018,dark,0,.089);
  }
  // Caja con remaches, tablones y bulto diferente en cada calle.
  box(0,1.277,-1.582,1.883,.062,1.201,'#754342');
  box(0,1.35,-2.11,2.095,.256,.169,paint);
  box(0,.59,-2.206,2.293,.214,.219,trim);
  box(0,1.277,-2.218,.496,.082,.063,iron);
  if(variant%2===0){
    box(-.32,1.627,-1.518,1.067,.686,.877,'#a56037',.045);
    for(const y of [1.404,1.873])box(-.32,y,-1.514,1.117,.106,.954,'#efad5c',.045);
    box(-.32,1.644,-1.997,.935,.123,.063,'#eb9f52',0,.488);
    box(.551,1.638,-1.452,.542,.683,.676,steel,-.22);
    pole([.493,1.648,-1.737],[.459,1.648,-1.875],.193,.227,ink,10);
  }else{
    for(let i=0;i<3;i++)pole([-.874+i*.627,1.596,-2.137],[-.874+i*.627,1.596,-.926],.337,.319,'#b97548',7);
  }
}
const warmYellow='!ffc05a',iron='#363048';
