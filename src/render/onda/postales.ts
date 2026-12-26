import type { Home } from '../../vallepino';
import { Art, PI, TAU, tint, type Pigment, type V } from './taller';

const {cos,sin}=Math;
const ivory='!fff2bf',mint='!78eac1',gold='!ffbd38',red='!ff544d',navy='!202443',
  sea='!128d9c',lime='!b8ed61',pink='!ff80a5',sky='!86e5ff',white='!fff9ea';
const sides=[-1,1];

// Colores de la pared, la alfombra, la lámina y el letrero del porche.
export const decor=[
  {wall:'#ffd493',rug:'#178795',print:'!ff8067',sign:'#ec5832'}, // El mirador
  {wall:'#a0e3c2',rug:'#1b7c68',print:'!164b61',sign:'#20b998'}, // La menta
  {wall:'#ffcf79',rug:'#c06a28',print:'!88394a',sign:'#f0a63e'}, // El panal
  {wall:'#a8d1ff',rug:'#4e66c0',print:'!4046a0',sign:'#4885cd'}, // La nube
  {wall:'#d7b5ee',rug:'#386e4b',print:'!503273',sign:'#805199'}, // El trébol
  {wall:'#ffae78',rug:'#cc5431',print:'!087f94',sign:'#e86b35'}, // La naranja
  {wall:'#99d4ce',rug:'#247268',print:'!374f86',sign:'#0c7372'}, // Los abetos
  {wall:'#ffb6ba',rug:'#b72c58',print:'!652753',sign:'#f06475'}, // La cereza
  {wall:'#a2c2bf',rug:'#2d4d69',print:'!34445b',sign:'#ac4231'}, // Taller
  {wall:'#afe9ec',rug:'#227b9d',print:'!289dce',sign:'#26769f'}, // Lavandería
];

// Recortes planos de color en el mismo lote de la casa. Los discos se
// triangulan desde el borde y las tiras solo tienen la cara que se ve.
function paper(a:Art,h:Home,x:number,y:number,z:number,scale=1){
  const front:V=[sin(h.yaw),0,cos(h.yaw)];
  const p=(u:number,v:number)=>a.point(x+u*scale,y+v*scale,z);
  const step=scale<1?.0019:.00094;
  function tri(c:Pigment,x1:number,y1:number,x2:number,y2:number,x3:number,y3:number){
    z+=step;
    a.tri(p(x1,y1),p(x2,y2),p(x3,y3),c,front);
  }
  function quad(c:Pigment,x1:number,y1:number,x2:number,y2:number,x3:number,y3:number,x4:number,y4:number){
    z+=step;
    a.quad(p(x1,y1),p(x2,y2),p(x3,y3),p(x4,y4),c,front);
  }
  function rect(c:Pigment,u:number,v:number,w:number,r:number){
    quad(c,u-w/2,v-r/2,u+w/2,v-r/2,u+w/2,v+r/2,u-w/2,v+r/2);
  }
  function line(c:Pigment,x1:number,y1:number,x2:number,y2:number,w:number){
    const len=Math.hypot(x2-x1,y2-y1);
    const dx=.5*w*(y2-y1)/len,dy=.5*w*(x1-x2)/len;
    quad(c,x1-dx,y1-dy,x1+dx,y1+dy,x2+dx,y2+dy,x2-dx,y2-dy);
  }
  function oval(c:Pigment,u:number,v:number,rx:number,ry=rx,n=10,angle=0){
    z+=step;
    const at=(i:number)=>p(u+rx*cos(i*TAU/n+angle),v+ry*sin(i*TAU/n+angle));
    const first=at(0);
    for(let i=1;i<n-1;i++)a.tri(first,at(i),at(i+1),c,front);
  }
  function star(u:number,v:number,r:number,c:Pigment=ivory){
    quad(c,u-r,v,u,v+.028,u+r,v,u,v-.028);
    quad(c,u,v-r*1.35,u+.035,v,u,v+r*1.35,u-.035,v);
  }
  function note(u:number,v:number,r:number,c:Pigment=gold){
    oval(c,u,v,.12*r,.089*r,7);
    rect(c,u+.087*r,v+.151*r,.056*r,.326*r);
    tri(c,u+.06*r,v+.314*r,u+.258*r,v+.185*r,u+.073*r,v+.156*r);
  }
  return {tri,quad,rect,line,oval,star,note};
}
type Paper=ReturnType<typeof paper>;

function leaves(g:Paper,x:number,y:number,s:number){
  for(const k of sides){
    const u=x+k*.62*s,v=y+(k<0?.47:.66)*s;
    g.quad(k<0?mint:lime,x,y,x+.05*s*k,v-.039*s,u,v,u-.136*s*k,y+.063*s);
    g.tri(sea,x,y,x+k*.235*s,y+.096*s,x+k*.48*s,v-.135*s);
  }
}
function clover(g:Paper,x:number,y:number,s:number){
  g.line(mint,x,y,x+.252*s,y-.746*s,.087*s);
  for(let i=0;i<4;i++){
    const u=cos(i*PI/2+.24)*s,v=sin(i*PI/2+.24)*s;
    for(const k of sides){
      const X=x+u*.323+v*.277*k,Y=y+v*.323-u*.277*k;
      const A=x+u*.542+v*.251*k,B=y+v*.542-u*.251*k;
      const col=k<0?'!42d883':'!98eb72';
      g.quad(col,x,y,X,Y,A,B,x+.494*u,y+.494*v);
      g.tri(col,A,B,x+.633*u+.122*v*k,y+.633*v-.122*u*k,x+.494*u,y+.494*v);
    }
  }
  g.oval(gold,x,y,.078*s,.078*s,7);
}
function cherries(g:Paper,x:number,y:number,s:number){
  for(const k of sides){
    const u=x+k*.405*s,v=y+(.076*k-.19)*s;
    g.line(mint,u+.082*s,v,x+.226*s,y+.48*s,.084*s);
    g.oval('!ae214c',u,v-.039*s,.37*s,.365*s,11);
    g.oval(k<0?red:'!ff3359',u,v+.031*s,.352*s,.32*s,11);
    g.oval(ivory,u-.13*s,v+.159*s,.084*s,.058*s,7);
  }
  g.quad(lime,x+.194*s,y+.48*s,x+.49*s,y+.71*s,x+.812*s,y+.686*s,x+.542*s,y+.487*s);
}
function pine(g:Paper,x:number,y:number,s:number,col:Pigment,snow=false){
  for(let i=0;i<3;i++){
    const w=s*(.47-i*.091),t=y+i*.298*s;
    g.tri(col,x-w,t,x+w,t,x,t+.654*s);
    if(snow)g.tri(white,x-w*.46,t+.355*s,x+w*.46,t+.355*s,x,t+.654*s);
  }
}
function cloud(g:Paper,x:number,y:number,s:number){
  g.oval(sky,x,y,.884*s,.278*s,12);
  for(const k of sides)g.oval(white,x+k*.48*s,y+.076*s,.39*s,.333*s,9);
  g.oval(white,x-.031*s,y+.286*s,.487*s,.507*s);
}
function lighthouse(g:Paper,x:number,y:number,s:number){
  g.quad(white,x-.239*s,y,x+.239*s,y,x+.14*s,y+.938*s,x-.14*s,y+.938*s);
  g.quad('!e83338',x-.21*s,y+.261*s,x+.18*s,y+.561*s,x+.168*s,y+.742*s,x-.188*s,y+.486*s);
  g.rect(navy,x,y+.925*s,.493*s,.098*s);
  g.rect(ivory,x,y+1.12*s,.29*s,.294*s);
  g.tri(navy,x-.285*s,y+1.214*s,x+.285*s,y+1.214*s,x,y+1.473*s);
}
// El mismo símbolo se alcanza a ver desde la calle, sin modificar la
// silueta de la fachada ni cargar los adornos más allá de los 27 metros.
export function sign(a:Art,h:Home){
  const g=paper(a,h,.33,3.562,h.d/2+.566,.242);
  for(const k of sides){
    g.line('#ffe1a3',.956*k,.218,1.426*k,-.22,.216);
    g.line('!ffed98',1.731*k,-.091,2.227*k,-.014,.266);
  }
  g.oval('#ffe0a2',0,0,.982,.982,10);
  g.oval(navy,0,0,.851,.851,10);
  switch(h.id){
    case 0:lighthouse(g,0,-.653,.944);break;
    case 1:leaves(g,0,-.512,1.49);break;
    case 2:g.oval(gold,0,0,.785,.785,6,PI/6);g.oval('!d15126',0,0,.389,.389,6,PI/6);break;
    case 3:cloud(g,0,-.174,.931);break;
    case 4:clover(g,0,.075,.946);break;
    case 5:g.oval(gold,0,0,.657);g.tri(lime,0,.43,.32,.747,.746,.687);break;
    case 6:pine(g,0,-.664,1.083,mint);break;
    case 7:cherries(g,0,0,.956);break;
  }
}

function postcard(g:Paper,id:number){
  const {tri,quad,rect,line,oval,star,note}=g;
  switch(id){
    case 0:{ // Faro al atardecer
      oval(gold,.764,.291,.46,.46,16);
      quad(ivory,-.412,.36,-.412,.447,1.682,.583,1.682,.364);
      rect(sea,0,-.52,3.36,.63);
      tri('!285472',-1.68,-.815,-1.68,.03,-.324,-.528);
      lighthouse(g,-.474,-.534,.856);
      quad(navy,-1.68,-.827,-1.68,-.456,-.24,-.423,.326,-.827);
      tri(white,.914,-.349,.914,.143,.536,-.349);
      tri(gold,.97,-.349,.97,.059,1.229,-.349);
      quad(navy,.503,-.406,1.274,-.406,1.157,-.507,.62,-.507);
      for(const k of sides){
        line(white,-1.238,.372,-1.238+.18*k,.492,.048);
        line(mint,.88+.33*k,-.652,.759+.644*k,-.652,.041);
      }
      break;
    }
    case 1:{ // Infusión de menta
      oval(sea,0,-.55,1.07,.153,12);
      oval(ivory,.651,-.165,.337,.244);
      oval(sea,.651,-.165,.223,.139);
      quad(white,-.687,.071,.678,.071,.441,-.541,-.46,-.541);
      oval(ivory,0,.065,.69,.129,12);
      oval('!2e967b',0,.067,.581,.075,12);
      leaves(g,0,.063,.982);
      note(-.085,-.37,.841,sea);
      for(const k of sides){
        star(k*1.193,.203,.127,gold);star(k*1.404,-.345,.08);
        line(mint,k*.896,.327,k*1.031,.578,.048);
      }
      break;
    }
    case 2:{ // La abeja del panal
      for(const k of sides)for(let i=0;i<3;i++){
        const x=k*(i===1?1.352:1.074),y=(i-1)*.471;
        oval('!e8802a',x,y,.277,.277,6,PI/6);oval('!ad4937',x,y,.195,.195,6,PI/6);
      }
      oval(sky,-.419,.345,.258,.355);oval(white,-.05,.375,.235,.358);
      tri(navy,-.973,-.1,-.543,.062,-.562,-.286);
      oval(navy,-.06,-.121,.697,.492,14);
      oval(gold,.219,-.12,.472,.413,13);
      quad(gold,-.519,.171,-.343,.297,-.323,-.536,-.498,-.458);
      oval(navy,.369,-.033,.061,.084,7);
      oval(red,.174,-.175,.102,.062,8);
      line(navy,.435,.169,.63,.413,.048);oval(gold,.63,.413,.077,.077,7);
      break;
    }
    case 3:{ // Arcoíris sobre el barrio
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const a=i*PI/9,b=(i+1)*PI/9,r=1.073-.136*j;
        quad([red,gold,mint][j],r*cos(a),r*sin(a)-.429,r*cos(b),r*sin(b)-.429,
          (r-.14)*cos(b),(r-.14)*sin(b)-.429,(r-.14)*cos(a),(r-.14)*sin(a)-.429);
      }
      for(const k of sides){
        cloud(g,.937*k,-.39,.681);
        star(k*1.339,.37,.11);note(k*.355,-.584,.661);
      }
      break;
    }
    case 4:{
      clover(g,0,.064,1.066);
      for(const k of sides){
        star(1.34*k,.39,.155,gold);star(.894*k,-.41,.1);
        note(.989*k,-.09,.906,mint);line('!d37bcb',1.281*k,-.219,1.515*k,-.312,.067);
      }
      break;
    }
    case 5:{ // Rodaja de naranja
      leaves(g,.286,.216,.83);
      oval('!ff812a',0,-.052,.715,.715,18);
      oval(ivory,0,-.052,.621,.621,18);
      for(let i=0;i<8;i++){
        const u=(i+.053)*PI/4,v=(i+.945)*PI/4;
        tri(i%2?gold:'!ff892a',.101*cos((u+v)/2),.101*sin((u+v)/2)-.052,
          .563*cos(u),.563*sin(u)-.052,.563*cos(v),.563*sin(v)-.052);
      }
      for(const k of sides){
        line(gold,1.014*k,.16,1.377*k,.386,.088);
        line(white,.963*k,-.084,1.544*k,-.058,.064);
        star(k*1.175,-.421,.1,gold);
      }
      break;
    }
    case 6:{ // El valle nevado
      oval(ivory,.621,.327,.352,.352,14);
      tri('!6782be',-1.674,-.532,-.632,.535,.566,-.532);
      tri(white,-.968,.192,-.632,.535,-.238,.192);
      rect(sky,0,-.665,3.36,.34);
      for(let i=-2;i<=2;i++)pine(g,.599*i,-.721+.143*Math.abs(i),i===0?1.02:i%2?.588:.74,i%2?sea:navy,true);
      star(-1.292,.491,.096);star(1.351,.418,.076);
      break;
    }
    case 7:{
      cherries(g,0,-.038,1.056);
      for(const k of sides){
        note(1.186*k,.171,.943,k<0?mint:gold);
        star(.891*k,.084,.093);star(1.396*k,-.391,.158,pink);
      }
      break;
    }
    case 8:{ // Una cinta de ensayo para reparar
      for(const k of sides)for(let i=-1;i<=1;i++)
        line(gold,1.136*k,.43*i-.145,1.461*k,.43*i+.145,.161);
      rect(navy,0,0,1.989,1.241);rect(red,0,.138,1.841,.781);
      rect(ivory,0,.317,1.828,.395);rect(navy,0,.205,1.456,.042);
      rect(navy,0,-.048,.943,.352);
      for(const k of sides){
        oval(navy,k*.493,-.043,.252);oval(ivory,k*.493,-.043,.169);oval(sea,k*.493,-.043,.09,.09,6);
      }
      quad('!546584',-.551,-.578,.551,-.578,.433,-.339,-.433,-.339);
      break;
    }
    case 9:{ // Tendedero musical
      for(const k of sides){
        line(navy,k*1.67,.531,0,.287,.047);
        line(white,k*.974,.398,k*1.066,-.221,.275);
        line(white,k*1.054,-.218,k*.744,-.343,.235);
        line(red,k*.831,.225,k*1.122,.284,.093);
        oval(sky,k*1.394,-.413,.156);oval(white,k*1.443,-.373,.042,.042,6);
      }
      quad(pink,-.364,.363,.364,.363,.413,-.558,-.413,-.558);
      for(const k of sides)line(pink,k*.263,.255,k*.582,.049,.299);
      oval('!289dce',0,.348,.169,.111);note(-.048,-.323,1.088,navy);
      break;
    }
  }
}

export function poster(a:Art,h:Home){
  const z=-h.d/2+.24;
  a.box(0,2.284,z,3.681,1.996,.127,'#593748');
  const g=paper(a,h,0,2.284,z+.065);
  g.rect('#ffe5a7',0,0,3.53,1.866);
  g.rect(decor[h.id].print,0,0,3.383,1.693);
  postcard(g,h.id);
  // Dos sencillos enmarcados en la pared. El color enlaza con la lámina.
  for(const k of sides){
    const x=2.279*k,y=k*.132;
    g.oval(navy,x,y,.304,.304,11);
    g.oval(k<0?gold:mint,x,y,.116,.116,8);
    g.oval(navy,x,y,.032,.032,5);
    g.line('!6575a0',x-.213,y+.068,x-.101,y+.201,.039);
  }
}

// El atrezzo se apoya en las cómodas o las lavadoras que ya tienen colisión.
// Cada accesorio cabe en la zona de su encimera, sin ocupar suelo jugable.
export function shelf(a:Art,h:Home,k:number){
  const {box,pole,disc,ball}=a,x=k*(h.w/2-.658),z=-h.d/2+1.781;
  const {rug,wall}=decor[h.id],y=h.kind===2?1.481:1.464;
  if(h.kind===2){
    for(let i=0;i<3;i++)box(x,y+.086+.168*i,z+.276,.719,.161,.549,[rug,'#ffd64b','#ff7082'][i],k*i*.053);
    box(x,y+.308,z-.768,.371,.617,.38,k<0?'#229fc6':'#de5392');
    box(x,y+.666,z-.768,.216,.11,.21,'#ffe576');
    box(x,y+.283,z-.571,.268,.261,.029,'#fff2bf',0,.232);
    paper(a,h,x,y+.283,z-.553).oval(sea,0,0,.092,.092,7);
    return;
  }
  if(h.kind===1){
    if(k<0){
      box(x,y+.215,z,.785,.427,.64,'#ac303b');
      box(x,y+.246,z,.817,.091,.662,'#562942');
      for(const s of sides)box(x+.181*s,y+.489,z,.078,.147,.089,'#333047');
      box(x,y+.564,z,.426,.074,.093,'#333047');
      box(x,y+.261,z+.34,.146,.14,.047,'#ffa435');
    }else{
      pole([x,y,z],[x,y+.338,z],.234,.23,'#d75b2e',7);
      for(const s of sides){
        box(x+.163*s,y+.539,z,.081,.638,.093,'#a9c5df',0,-s*.287);
        for(const n of sides)box(x+.258*s+.089*n,y+.869,z,.069,.184,.131,'#d6ecfd',0,-s*.326-n*.213);
        box(x+.219*s,y+.768,z,.213,.094,.126,'#a9c5df',0,-s*.298);
      }
    }
    return;
  }
  for(let i=0;i<3;i++){
    const height=.571-.049*i;
    box(x,y+height/2,z-1.153+i*.218,.507,height,.196,[wall,rug,'#ffb946'][i],0,0,i===2?.121:0);
  }
  if(k<0){
    // Tocadiscos con aguja sobre el vinilo.
    box(x,y+.122,z,.854,.245,.701,rug);
    box(x,y+.223,z,.884,.081,.717,'#ffe1a3');
    disc(x-.069,y+.272,z,.29,.29,'#20243b',12);
    disc(x-.069,y+.278,z,.103,.103,'#ff8059',7);
    box(x+.242,y+.313,z,.056,.072,.44,'#c7eaf1',-.307);
    box(x,y+.118,z+.36,.397,.067,.041,gold);
    return;
  }
  switch(h.id){
    case 0:{
      for(let j=-1;j<2;j++){
        const t=j*TAU/3;
        pole([x+.309*cos(t),y,z+.302*sin(t)],[x,y+.479,z],.039,.028,'#7c3b39',4,false);
      }
      pole([x-.358,y+.631,z+.106],[x+.271,y+.441,z-.109],.162,.092,'#ffac29',8);
      pole([x-.393,y+.642,z+.118],[x-.314,y+.616,z+.092],.133,.164,'#243047',8);
      pole([x-.398,y+.644,z+.122],[x-.406,y+.647,z+.125],.094,.093,'#339cc6',7);
      break;
    }
    case 1:case 4:case 6:{
      pole([x,y,z],[x,y+.304,z],.164,.242,'#e77148',7);
      if(h.id===6){
        for(let i=0;i<3;i++)pole([x,y+.262+.19*i,z],[x,y+.698+.19*i,z],.336-i*.067,0,i%2?'#48be85':'#187563',7);
      }else{
        // Hojas plegadas alrededor del tallo, visibles también de perfil.
        const center:V=[x,y+.311,z];
        const n=h.id===4?4:6;
        for(let i=0;i<n;i++){
          const t=i*TAU/n+.39,r=i%2?.389:.321;
          const end:V=[x+r*cos(t),y+(i%2?.714:.862),z+r*sin(t)];
          const mid:V=[x+r*.678*cos(t),end[1]-.147,z+r*.678*sin(t)];
          const root=a.point(...center),tip=a.point(...end),ridge=a.point(...mid);
          for(const j of sides){
            const edge=a.point(mid[0]+sin(t)*.172*j,mid[1]-.085,mid[2]-cos(t)*.172*j);
            const c=j<0?'#279d69':'#8adc55';
            a.tri(root,edge,ridge,c);a.tri(root,ridge,edge,c);
            a.tri(tip,ridge,edge,c);a.tri(tip,edge,ridge,c);
          }
        }
      }
      break;
    }
    case 2:{
      pole([x,y,z],[x,y+.463,z],.256,.276,'#ff9222',9);
      pole([x,y+.46,z],[x,y+.552,z],.297,.291,'#cc3c2c',9);
      box(x,y+.231,z+.271,.262,.241,.041,'#ffe692',0,.1);
      paper(a,h,x,y+.242,z+.293).oval('!dc5f2c',0,0,.089,.092,6,PI/6);
      break;
    }
    case 3:{
      pole([x,y,z],[x,y+.192,z],.252,.211,rug,7);
      for(let i=-1;i<=1;i++)ball(x+i*.223,y+(i?.303:.452),z,.207,i?.177:.231,.19,i?'#bcf4ff':'#fff8df',6,3);
      break;
    }
    case 5:{
      pole([x,y,z],[x,y+.167,z],.213,.384,rug,8);
      for(let j=-1;j<2;j++)ball(x+.164*j,y+(j?.252:.487),z,.157,.157,.169,'#ff8515',6,3);
      box(x+.078,y+.681,z,.25,.084,.144,'#78bb42',0,.444);
      break;
    }
    case 7:{
      pole([x,y,z],[x,y+.506,z],.131,.219,'#ff7499',8);
      ball(x,y+.532,z,.21,.128,.202,'#ffedcb',7,3);
      pole([x-.05,y+.61,z],[x+.212,y+.873,z],.019,.011,'#27834f',4,false);
      ball(x-.043,y+.675,z,.093,.092,.093,'#db1c3e',6,3);
      break;
    }
  }
}

export function rug(a:Art,h:Home){
  const {tile}=a;
  const colour=decor[h.id].rug;
  for(let i=0;i<3;i++)tile(0,.092+.005*i,.114,4.38-i*.31,4.65-i*.31,['#363048','#ffdfa1',colour][i]);
  for(const k of sides){
    tile(k*1.632,.105,.114,.046,3.319,tint(colour,1.57));
    for(let j=-1;j<=1;j++){
      tile(1.626*k,.108,1.573*j+.114,.172,.172,'#ffc980',PI/4);
      tile(1.626*k,.111,1.573*j+.114,.087,.087,colour,PI/4);
    }
  }
}
