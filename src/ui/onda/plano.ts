import { barrio as B, homes, pads, trees, trucks, local, seeded, type Home, type Point } from '../../vallepino';
import { trackFor, type Air, type DJ } from '../../sim/emision';

type Brush=CanvasRenderingContext2D;
type Box={x:number;y:number;w:number;h:number};
const ink='#181727',paper='#fff1ce',red='#ef4936',sun='#ffdb35',mint='#4ce1c4',orange='#ff892b';
const {PI,sin,cos}=Math,turn=2*PI;
const middle=330,metre=6.06,side=135;
const pos=(n:number)=>middle+n*metre;

// El plano conserva la escala en toda la cuadrícula. En el dial solo se
// comprimen las cuatro esquinas del bosque, para que nadie salga del aro.
function point(p:Point,large:boolean){
  if(large)return {x:pos(p.x),y:pos(p.z)};
  const scale=101/Math.max(46.7,Math.hypot(p.x,p.z));
  return {x:side+p.x*scale,y:side+p.z*scale};
}
function circle(g:Brush,x:number,y:number,r:number,c:string,border=0,edge=ink){
  g.beginPath();g.arc(x,y,r,0,turn);g.fillStyle=c;g.fill();
  if(border){g.lineWidth=border;g.strokeStyle=edge;g.stroke()}
}
function path(g:Brush,ps:number[]){
  g.beginPath();g.moveTo(ps[0],ps[1]);
  for(let i=2;i<ps.length;i+=2)g.lineTo(ps[i],ps[i+1]);
}
function line(g:Brush,c:string,w:number,...ps:number[]){
  path(g,ps);g.lineWidth=w;g.strokeStyle=c;g.stroke();
}
function shape(g:Brush,c:string,border:number,...ps:number[]){
  path(g,ps);g.closePath();g.fillStyle=c;g.fill();
  if(border){g.lineWidth=border;g.strokeStyle=ink;g.stroke()}
}
function text(g:Brush,t:string,x:number,y:number,n:number,color:string,halo=0){
  g.font='400 '+n+'px Lilita, sans-serif';g.textAlign='center';g.textBaseline='middle';
  if(halo){g.lineWidth=halo;g.strokeStyle=paper;g.strokeText(t,x,y)}
  g.fillStyle=color;g.fillText(t,x,y);
}
function star(g:Brush,x:number,y:number,r:number){
  const ps=[];
  for(let j=0;j<10;j++){
    const a=PI*j/5,d=j%2?r*.485:r;
    ps.push(x+d*sin(a),y-d*cos(a));
  }
  shape(g,sun,3.8,...ps);
}
function tower(g:Brush,x:number,y:number,large:boolean){
  circle(g,x,y,large?19:9,mint,3);
  if(!large){circle(g,x,y,3.3,ink);return}
  line(g,ink,3.5,x-6,y+11,x,y-4,x+6,y+11);
  line(g,ink,2.4,x-4,y+6,x+4,y+6);
  circle(g,x,y-5,3.1,ink);
  for(const k of [-1,1])for(const r of [7,11.8]){
    const a=k>0?0:PI;
    g.beginPath();g.arc(x,y-5,r,a-.68,a+.68);g.lineWidth=2.2;g.strokeStyle=ink;g.stroke();
  }
}
function forest(g:Brush){
  const next=seeded(986);
  g.fillStyle=paper;g.fillRect(0,0,660,660);
  // Trama de imprenta, marcas de registro y pliegues del folio.
  g.fillStyle='#b7855127';
  for(let x=6;x<660;x+=8)for(let y=5;y<655;y+=8)g.fillRect(x,y,1.3,1.3);
  for(const k of [-1,1])for(const j of [-1,1]){
    g.save();g.translate(middle,middle);g.scale(k,j);
    shape(g,'#d7e8ba',0,42,50,73,53,128,88,195,73,251,45,314,47,314,314,44,314);
    for(let i=0;i<5;i++){
      const n=next()*146;
      line(g,'#bdcf9b',2,311,86+n,255,124+n,217,129+n,171,176+n);
    }
    g.restore();
  }
  for(const p of trees){
    if(Math.abs(p.x)>46||Math.abs(p.z)>46||Math.abs(p.x)<16)continue;
    const x=pos(p.x),y=pos(p.z),h=8+next()*11;
    const c=next()>.52?'#4d9882':'#69ad8d';
    line(g,'#2f6d64',2,x,y,x,y+5);
    shape(g,c,0,x-.49*h,y+1,x-.246*h,y-.39*h,x-.39*h,y-.39*h,x,y-h,
      x+.398*h,y-.39*h,x+.246*h,y-.39*h,x+.49*h,y+1);
    shape(g,'#2c7d72',0,x,y-h,x+.398*h,y-.39*h,x+.246*h,y-.39*h,x+.49*h,y+1,x,y);
  }
  for(let i=0;i<72;i++){
    const x=23+next()*611,y=25+next()*610;
    if(Math.abs(x-middle)<50||Math.abs(y-middle)<50)continue;
    line(g,'#63946b',1.8,x-3,y-3,x,y,x+2,y-5);
  }
  for(const v of [218,442]){
    g.fillStyle='#9464451f';g.fillRect(v-4,0,5,660);g.fillRect(0,v-4,660,5);
    g.fillStyle='#fffbea9c';g.fillRect(v+1,0,2,660);g.fillRect(0,v+1,660,2);
  }
}
function streets(g:Brush){
  // Las dos avenidas y sus pasos de cebra. La línea discontinua guía hasta
  // el umbral correcto, incluidos los dos locales orientados de lado.
  for(const h of homes){
    const t=local(h,h.yaw,0,h.d/2);
    const x=pos(t.x),y=pos(t.z),u=h.kind?x:middle,v=h.kind?middle:y;
    line(g,'#d09e62',9,x,y,u,v);line(g,'#fff7dd',5,x,y,u,v);
  }
  for(const [w,c] of [[74,ink],[69,'#e1bc7d'],[56,ink],[51,'#4e4c59']] as const){
    line(g,c,w,0,330,660,330);line(g,c,w,330,0,330,660);
  }
  for(let j=0;j<4;j++){
    g.save();g.translate(330,330);g.rotate(j*PI/2);
    for(let i=0;i<12;i++)line(g,'#ffe8ab',2,-1,-83-i*18,-1,-91-i*18);
    for(let i=-2;i<=2;i++)line(g,'#fff2ce',4.6,i*8,-33,i*8,-42);
    g.restore();
  }
  for(const p of trucks){
    g.save();g.translate(pos(p.x),pos(p.z));g.rotate(-p.yaw);
    g.fillStyle=ink;g.fillRect(-6,-13,12,26);
    g.fillStyle=p.color;g.fillRect(-5,-11,10,22);
    g.fillStyle=ink;g.fillRect(-4,3,8,4);
    g.restore();
  }
}
function imprint(g:Brush){
  g.save();g.translate(137,61);g.rotate(-.048);
  shape(g,ink,0,-114,-30,112,-25,106,29,-112,24);
  shape(g,sun,0,-119,-35,107,-31,101,17,-116,21);
  text(g,'VALLEPINO',-7,-3,40,ink);
  g.restore();
  g.save();g.translate(550,56);g.rotate(.052);
  shape(g,ink,0,-72,-23,76,-24,70,20,-79,21);
  text(g,'98.6 FM',-1,0,32,paper);
  for(let i=0;i<3;i++)line(g,red,4,-86-i*7,-7-i*4,-89-i*9,8+i*3);
  g.restore();
  // Escala y una pequeña casete al pie del mapa.
  line(g,ink,3.5,35,613,35,620,35+metre*10,620,35+metre*10,613);
  text(g,'10 m',65,601,18,ink,5);
  g.save();g.translate(573,583);g.rotate(-.143);
  shape(g,ink,0,-49,-26,49,-29,51,32,-46,35);
  shape(g,red,3,-50,-32,47,-32,47,28,-50,28);
  g.fillStyle=paper;g.fillRect(-42,-23,81,31);
  line(g,mint,6,-39,-18,36,-18);
  line(g,ink,18,-23,-4,20,-4);
  for(const k of [-1,1]){
    circle(g,-1.5+21*k,-4,5.7,paper);circle(g,-1.5+21*k,-4,2.6,ink);
  }
  shape(g,ink,0,-31,28,-23,13,22,13,29,28);
  g.restore();
  g.lineWidth=2;g.strokeStyle=ink;g.strokeRect(12,12,636,636);
}
function dial(g:Brush){
  circle(g,135,135,133,ink);
  circle(g,135,135,127,ink,3,paper);
  circle(g,135,135,109,'#34334b');
  line(g,'#858697',20,29,135,241,135);line(g,'#858697',20,135,29,135,241);
  for(let i=0;i<64;i++){
    if(i%16<2||i%16>14)continue;
    const a=i*turn/64,r=i%4?119:113;
    line(g,i%4?'#b9ad9c':sun,i%4?2:3.1,135+r*sin(a),135-r*cos(a),135+122*sin(a),135-122*cos(a));
  }
}

function house(g:Brush,h:Home,s:Air,large:boolean,reserved:Box[]){
  const {x,y}=point(h,large),loot=s.boxes[h.id],song=trackFor(s,h.id);
  const c=song>=0?B.wax[song]:sun;
  const z=local(h,h.yaw,0,h.d*.57),door=point(z,large);
  if(!large){
    g.fillStyle=ink;g.fillRect(x-13,y-13,26,26);
    g.fillStyle=loot?c:'#756e7e';g.fillRect(x-11,y-11,22,22);
    if(song>=0)text(g,String(song+1),x,y+1.6,22,ink);
    circle(g,x+13.3*sin(h.yaw),y+13.3*cos(h.yaw),3.7,paper,1.8);
    return;
  }
  g.save();g.translate(x,y);g.rotate(-h.yaw);
  const w=h.w*metre/2,d=h.d*metre/2;
  g.fillStyle='#63483655';g.fillRect(-w+4,-d+5,2*w,2*d);
  g.fillStyle=loot?h.paint:'#a89d88';g.fillRect(-w,-d,w*2,d*2);
  g.fillStyle='#1817274d';g.fillRect(-w,-d,w*2,d);
  g.lineWidth=3.1;g.strokeStyle=ink;g.strokeRect(-w,-d,w*2,d*2);
  for(const k of [-1,1])line(g,ink,1.9,w*k,-d,(w-12)*k,0,w*k,d);
  line(g,ink,2.5,-w+12,0,w-12,0);
  shape(g,paper,2.8,-7,d-3,7,d-3,7,d+7,-7,d+7);
  g.restore();
  if(loot){
    circle(g,x,y,15,song>=0?c:sun,3.8);
    if(song>=0)text(g,String(song+1),x,y+1.6,24,ink);
    else line(g,ink,4,x+4,y-8,x-5,y+1,x+4,y+1,x-4,y+9);
  }
  circle(g,door.x,door.y,4,paper,2);
  const k=h.x>0?1:-1;
  const labelX=x+k*85;
  const labelY=h.kind?y:y+(Math.abs(h.z)<20?Math.sign(h.z)*19:1);
  const n=h.kind?20:21;
  g.font='400 '+n+'px Lilita, sans-serif';
  const width=g.measureText(h.name).width;
  line(g,paper,21,labelX-width/2,labelY,labelX+width/2,labelY);
  text(g,h.name,labelX,labelY+2,n,ink);
  reserved.push({x:labelX,y:labelY,w:width/2+6,h:13},{x,y,w:w+3,h:d+3},{...door,w:9,h:9});
}
function base(g:Brush,s:Air,large:boolean){
  const reserved:Box[]=[];
  g.lineCap='round';g.lineJoin='round';
  if(large){
    forest(g);streets(g);imprint(g);
    reserved.push({x:132,y:58,w:117,h:40},{x:547,y:55,w:96,h:33});
  }else dial(g);
  for(const h of homes)house(g,h,s,large,reserved);
  const mid=large?middle:side;
  for(let i=0;i<4;i++){
    const a=PI*i/2,r=large?305:112;
    const x=mid+sin(a)*r,y=mid-cos(a)*r;
    if(large)circle(g,x,y,17,ink,2.5,paper);
    text(g,B.directions[i],x,y+1.6,large?24:20,i===0?sun:paper);
    if(!s.lanes.includes(i))continue;
    g.save();g.translate(mid,mid);g.rotate(a);
    g.translate(0,large?-267:-94);
    const v=large?15:10;
    shape(g,orange,3,-v,-v*.63,0,-v*.19,v,-v*.63,v,v*.05,0,v*.83,-v,v*.05);
    g.restore();
  }
  tower(g,mid,mid,large);
  for(let i=0;i<pads.length;i++){
    const {x,y}=point(pads[i],large),d=s.fields[i];
    if(!d.level&&!large)continue;
    const c=d.level?['#ffb631','#70ffff','#f599ff'][d.kind]:'#fff1ce';
    circle(g,x,y,large?10:4.7,c,large?2.7:1.9);
    if(large){
      if(!d.level){line(g,ink,2,x-4,y,x+4,y);line(g,ink,2,x,y-4,x,y+4)}
      else if(d.kind===0)line(g,ink,2,x-4,y+4,x+4,y+1,x-4,y-1,x+4,y-4);
      else if(d.kind===1){circle(g,x-2,y+2,3,ink);circle(g,x+3,y-3,2,ink)}
      else{circle(g,x,y,6,ink);circle(g,x,y,2.5,c)}
      if(d.level===2)circle(g,x+7.5,y-7.5,3.8,sun,1.8);
      reserved.push({x,y,w:12,h:12});
    }
  }
  return reserved;
}
type Plate={key:string;image:HTMLCanvasElement;zones:Box[];label:string};
// Dos superficies como máximo por HUD. La tinta y las etiquetas se vuelven
// a imprimir al cambiar una casa, una defensa, la canción o las calles.
const cache=new WeakMap<HTMLCanvasElement,Map<boolean,Plate>>();
function backdrop(g:Brush,s:Air,large:boolean){
  const canvas=g.canvas,slots=cache.get(canvas)??new Map<boolean,Plate>();
  if(!cache.has(canvas))cache.set(canvas,slots);
  const key=[canvas.width,s.seed,s.track,s.playlist,s.boxes,s.lanes,
    s.fields.map(d=>d.kind*4+d.level)].join('|');
  let plate=slots.get(large);
  if(!plate||plate.key!==key){
    const image=plate?.image??document.createElement('canvas');
    image.width=image.height=canvas.width;
    const bg=image.getContext('2d')!,scale=canvas.width/(large?660:270);
    bg.scale(scale,scale);
    const entries=homes.map(h=>{
      const song=trackFor(s,h.id);
      return h.name+' · '+(song>=0?(song+1)+' '+B.tracks[song]:s.boxes[h.id]?'pilas':'vacía');
    });
    const label='Plano de Vallepino. Ataques desde '+s.lanes.map(k=>B.lanes[k]).join(' y ')+'. '+entries.join('. ');
    plate={image,key,zones:base(bg,s,large),label};
    slots.set(large,plate);
    if(document.fonts.status==='loading')document.fonts.ready.then(()=>slots.clear());
  }
  if(canvas.getAttribute('aria-label')!==plate.label)canvas.setAttribute('aria-label',plate.label);
  g.setTransform(1,0,0,1,0,0);
  if(!large)g.clearRect(0,0,canvas.width,canvas.height);
  g.drawImage(plate.image,0,0);
  return plate.zones;
}

function arrow(g:Brush,p:DJ,mine:boolean,yaw:number,large:boolean,crew:DJ[]){
  const {x,y}=point(p,large),r=mine?(large?12.5:10.8):large?8.2:7;
  // En las salidas por parejas, separar ligeramente los iconos que coinciden.
  let dx=0,dy=0;
  for(const other of crew)if(other.online&&other.id!==p.id){
    const q=point(other,large),d=Math.hypot(x-q.x,y-q.y),gap=(large?18:13)-d;
    if(gap<=0)continue;
    const a=d?Math.atan2(y-q.y,x-q.x):p.id*PI/4;
    dx+=cos(a)*gap*.5;dy+=sin(a)*gap*.5;
  }
  const cap=Math.max(1,Math.hypot(dx,dy)/4);
  g.save();g.translate(x+dx/cap,y+dy/cap);g.rotate(mine?yaw:p.yaw);
  if(mine){
    g.beginPath();g.moveTo(0,0);g.arc(0,0,large?38:29,-2.083,-1.058);g.closePath();
    g.fillStyle='#ffdb3566';g.fill();
  }
  shape(g,mine?'#fff':B.palette[p.id],mine?3.5:2.8,0,-1.21*r,.816*r,.926*r,0,.54*r,-.816*r,.926*r);
  g.restore();
}
function tag(g:Brush,p:DJ,zones:Box[]){
  const at=point(p,true),name=B.aliases[p.id];
  g.font='400 17px Lilita, sans-serif';
  const w=Math.ceil(g.measureText(name).width*.5)+6;
  // Los jugadores salen por parejas. Elegir el hueco libre más próximo,
  // apartando el rótulo de la emisora y de los discos.
  const a=Math.atan2(at.y-middle,at.x-middle);
  for(const distance of [25,47,70,95,124,154,184,215])for(let n=0;n<24;n++){
    const t=a+Math.ceil(n/2)*(n%2?1:-1)*PI/12;
    const x=at.x+(distance+w*.56)*cos(t),y=at.y+distance*sin(t);
    if(x<w+16||x>644-w||y<31||y>629)continue;
    if(zones.some(q=>Math.abs(q.x-x)<w+q.w+2&&Math.abs(q.y-y)<13+q.h))continue;
    zones.push({x,y,w,h:11});
    const c=B.palette[p.id];
    line(g,ink,3.8,at.x,at.y,x,y);line(g,c,2,at.x,at.y,x,y);
    g.fillStyle=ink;g.fillRect(x-w,y-11,2*w,22);
    text(g,name,x,y+1,17,c);
    return;
  }
}
export function radar(g:Brush,s:Air,me:DJ,yaw:number,large:boolean){
  const reserved=backdrop(g,s,large);
  const scale=g.canvas.width/(large?660:270);
  g.setTransform(scale,0,0,scale,0,0);
  g.lineJoin='round';g.lineCap='round';
  const labels=large&&s.crew.length>1;
  const zones=labels?[...reserved,{x:330,y:330,w:23,h:23}]:[];
  for(const m of s.mobs){
    const {x,y}=point(m,large),king=m.type===3,r=king?(large?14:9):large?7.4:5;
    circle(g,x,y,r,red,2.4);
    if(king)shape(g,sun,1.3,x-.67*r,y+.36*r,x-.73*r,y-.5*r,x-.32*r,y-.15*r,
      x,y-.72*r,x+.32*r,y-.15*r,x+.73*r,y-.5*r,x+.67*r,y+.36*r);
    else if(large)line(g,paper,1.9,x-3,y-1,x,y+2,x+3,y-1);
    if(labels)zones.push({x,y,w:r,h:r});
  }
  if(s.starPad>=0){
    const {x,y}=point(pads[s.starPad],large),r=large?22:14;
    star(g,x,y,r);
    if(labels)zones.push({x,y,w:r,h:r});
  }
  for(const p of s.crew)if(p.online){
    if(labels)zones.push({...point(p,true),w:12,h:12});
    if(p.ping>0){
      const {x,y}=point({x:p.pingX,z:p.pingZ},large);
      circle(g,x,y,large?12:8,B.palette[p.id],2.7);circle(g,x,y,large?6:4,ink);
      if(labels)zones.push({x,y,w:13,h:13});
    }
  }
  if(labels)for(const p of s.crew)if(p.online&&p.id!==me.id)tag(g,p,zones);
  for(const p of s.crew)if(p.online&&p.id!==me.id)arrow(g,p,false,p.yaw,large,s.crew);
  arrow(g,me,true,yaw,large,s.crew);
  if(!large){
    g.save();g.translate(135,135);g.rotate(yaw);
    shape(g,red,2.5,-7,-133,7,-133,0,-122);g.restore();
  }
}
