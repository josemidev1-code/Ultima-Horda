/** Plano de Vallepino. Un metro por unidad, norte hacia -Z. Compartido por
 * navegación, cámara, colocación del decorado y colisiones del anfitrión. */
export type Point = { x:number; z:number };
export type Box = Point & { w:number; d:number; h:number; y:number; tag:string };
export const barrio = {
  half:48, speed:5.2, body:.32, tick:1/60, days:[75,65,60], health:100,
  radioHalf:2.285, reach:2.24,
  starStart:9, starTime:10, starRadius:2.45,
  lanes:['Norte','Este','Sur','Oeste'], directions:['N','E','S','O'],
  names:['La primera emisión','A dos bandas','La gran sintonía'],
  waves:[18,29,39], cadence:[1.65,1.31,1.12], limit:[8,11,14],
  prices:[2,2,4], traps:['Muelle','Espuma','Altavoz'],
  mods:['Doble pista','Potencia','Frecuencia'],
  weapons:['Lanzadiscos','Bajo Boom','Chispero'],
  tips:['Preciso a distancia','Empuja a grupos cercanos','Encadena descargas'],
  ranges:[35,9.3,19],
  titles:['Sintonía','Ritmo','Tormenta'],
  upgrades:['Rebotes, cono más ancho y un salto eléctrico extra','Más daño y empuje con todas las armas','Dispara un 30 % más rápido'],
  challenge:['Paseo','Brava','Tormenta'],
  tracks:['Ritmo turbo','Bajo cero','Fiebre disco'],
  powers:['Disparo rápido','Frena a la horda','Los zombis bailan'],
  wax:['#ffbd35','#54f6f7','#fc89ee'],
  foes:['El Rockero','Patín','Tuerca','El Rey del Ruido'],
  aliases:['Chispa','Eco','Rayo','Luna','Turbo','Sol','Nube','Bajo'],
  palette:['#47e8db','#f493dc','#f8ca53','#8cbaff','#fd8d67','#a9ef6a','#bc9efe','#ff737a'],
} as const;
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export const dist2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2;
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const heading=(angle:number)=>({x:Math.sin(angle),z:-Math.cos(angle)});
export const bearing=(a:Point,b:Point)=>Math.atan2(b.x-a.x,a.z-b.z);
export const ORIGIN={x:0,z:0};
export const DIRS=[{x:0,z:-1},{x:1,z:0},{x:0,z:1},{x:-1,z:0}];
export function onRoad(lane:number,along:number,side=0):Point{
  const {x,z}=DIRS[lane]; return {x:x*along-z*side,z:z*along+x*side};
}
export function local(p:Point,angle:number,x:number,z:number){
  const c=Math.cos(angle),s=Math.sin(angle);
  return {x:p.x+x*c+z*s,z:p.z-x*s+z*c};
}
export function seeded(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export const obstacles:Box[]=[];
function block(x:number,z:number,w:number,d:number,h:number,tag:string,y=0){
  obstacles.push({x,z,w,d,h,tag,y});
}
export type Home=Point & {yaw:number;w:number;d:number;id:number;name:string;paint:string;roof:string;kind:number};
export const homes:Home[]=[];
const paint=['#d55737','#219888','#f7a83e','#548acd','#9561b3','#e67f45','#50afa7','#db626c','#3e8b9b','#ffc95e'];
const roofs=['#2e5b72','#77364b','#593b63','#633750','#284e67','#6f3652','#294966','#3d5067','#c25449','#427375'];
const names=['El mirador','La menta','El panal','La nube','El trébol','La naranja','Los abetos','La cereza','Taller','Lavandería'];
export const cases:Point[]=[];
function home(x:number,z:number,yaw:number,kind=0){
  const id=homes.length,w=kind?10:8,d=kind?8:7;
  const h:Home={x,z,w,d,yaw,id,kind,name:names[id],paint:paint[id],roof:roofs[id]};
  homes.push(h);
  const piece=(u:number,v:number,width:number,depth:number,high=3.65,tag='casa',y=0)=>{
    const p=local(h,yaw,u,v),swap=Math.abs(Math.sin(yaw))>.5;
    block(p.x,p.z,swap?depth:width,swap?width:depth,high,tag,y);
  };
  const door=kind?3.9:2.55;
  piece(0,-d/2,w+.26,.25);
  for(const s of [-1,1]){
    piece(s*w/2,0,.26,d);
    piece(s*(w+door)/4,d/2,(w-door)/2,.28);
    // Alféizar, contraventanas y flores sobresalen hasta 84 cm de la fachada.
    // Los topes no invaden el hueco de la puerta, ni la acera junto a la casa.
    const windowX=s*(w+door)/4;
    piece(windowX,d/2+.34,!kind&&id%3===0&&s<0?2.11:1.83,.44,1.98,'ventana',.81);
    if(!kind)piece(windowX,d/2+.24,2.46,.24,1.69,'ventana',1.006);
    if(!kind&&(id%3!==0||s>0))piece(windowX,d/2+.67,1.54,.36,.63,'jardinera',.615);
    for(const dir of [-1,1]){
      piece(s*(w/2+.25),dir*1.72,.26,1.81,1.81,'ventana',1.033);
      if(!kind&&id%3!==1)piece(s*(w/2+.342),dir*1.72,.304,1.56,.63,'jardinera',.697);
    }
    piece(s*(door/2+.24),d/2+.91,.18,.18,2.88,'poste');
    // La riostra solo alcanza a la cámara alta. Está por encima del jugador.
    piece(s*(door/2+.24)*.89,d/2+.91,.608,.134,.684,'ménsula',2.133);
    piece(s*(w/2-.64),-d/2+1.3,1,2.15,1.38,'mueble');
  }
  piece(0,d/2,door,.3,1.04,'dintel',2.61);
  piece(0,d/2+.786,door+1.12,1.598,.52,'porche',2.681);
  piece(0,0,w+.3,d+.5,.25,'techo',3.54);
  piece(0,-.8,1.34,.943,1.069,'caja');
  cases.push(local(h,yaw,0,-.8));
}
home(-10.2,-16,0); home(10.2,-17.2,0); home(10.4,15.9,Math.PI); home(-10.1,17.4,Math.PI);
home(-10.7,-32.6,0); home(10.1,-33.5,0); home(10.7,32.5,Math.PI); home(-10.2,33.6,Math.PI);
home(-25,-11.1,Math.PI/2,1); home(25,11.1,-Math.PI/2,2);
export const pads=Array.from({length:8},(_,i)=>({...onRoad(i%4,i<4?7.4:15.1,i<4?0:-.5),lane:i%4}));
export const trucks=[
  {x:4.53,z:-10.28,yaw:-.41,color:'#f4482f'},
  {x:-4.7,z:10.4,yaw:Math.PI-.3,color:'#ffb428'},
  {x:18.4,z:-4.72,yaw:-Math.PI*.5+.09,color:'#41b7ae'},
  {x:-24.2,z:4.8,yaw:Math.PI*.5-.16,color:'#e45243'},
];
for(const t of trucks){
  // Cinco secciones siguen la carrocería inclinada. La caja grande anterior
  // dejaba las esquinas fuera y creaba una pared invisible junto a la puerta.
  const c=Math.abs(Math.cos(t.yaw)),s=Math.abs(Math.sin(t.yaw));
  for(let i=-2;i<=2;i++){
    const p=local(t,t.yaw,0,i*.907+.052),w=i===0?2.287:2.396;
    block(p.x,p.z,c*w+s*.824,s*w+c*.824,i<0?1.44:i===0?2.284:1.381,'furgón');
  }
  block(t.x,t.z,2*c+1.79*s,2*s+1.79*c,2.284,'cabina',1.389);
}
// Incluye los cuatro altavoces, que sobresalen 38 cm del cuerpo central.
block(0,0,2*barrio.radioHalf,2*barrio.radioHalf,3.19,'radio');block(0,0,2.2,2.2,12,'torre',3.1);
for(const s of [-1,1]){
  block(48.5*s,0,1,100,10,'límite');block(0,48.5*s,100,1,10,'límite');
}
export const posts:Point[]=[];
for(let lane=0;lane<4;lane++){
  for(const s of [-1,1])for(const along of [9,20.8,30.4,41]){
    const p=onRoad(lane,along,5.66*s);
    if(trucks.some(t=>dist2(p,t)<5.5))continue;
    posts.push(p);block(p.x,p.z,.28,.28,5.4,'poste');
  }
}
export const trees:(Point&{h:number})[]=[];
const forest=seeded(1612);
function tree(x:number,z:number,h:number){
  // Los remates elevados de las fachadas no cambian la siembra del bosque.
  if(obstacles.some(o=>o.y===0&&Math.abs(o.x-x)<o.w/2+.9&&Math.abs(o.z-z)<o.d/2+.9)||cases.some(a=>dist2(a,{x,z})<29))return;
  trees.push({x,z,h});block(x,z,.56,.56,h*.86,'pino');
}
for(const s of [-1,1])for(const t of [-1,1]){
  tree(17.91*s,6.947*t,7.95+forest()*2.2);
  tree(14.97*s,11.2*t,8+forest()*2);
  tree(7.24*s,22.17*t,6.6+forest()*2.5);
  for(let j=0;j<52;j++){
    const x=6.9+39*forest(),z=7+39*forest();
    if(x>15&&z>16||x>33||z>38)tree(s*x,t*z,4+7*forest());
  }
}
export const bushes:Point[]=[];
for(let i=0;i<148;i++){
  const x=(6+40*forest())*(i%2?1:-1),z=(6.1+40*forest())*(i%4>1?1:-1);
  if(!homes.some(h=>Math.abs(h.x-x)<5.7&&Math.abs(h.z-z)<5.9))bushes.push({x,z});
}
/** Consultar solo las celdas que cruza un segmento. */
const size=8,buckets=new Map<number,Box[]>();
const cell=(n:number)=>Math.floor(n/size);
for(const o of obstacles)for(let i=cell(o.x-o.w/2-1);i<=cell(o.x+o.w/2+1);i++)
  for(let j=cell(o.z-o.d/2-1);j<=cell(o.z+o.d/2+1);j++){
    const k=100*i+j; if(!buckets.has(k))buckets.set(k,[]);buckets.get(k)!.push(o);
  }
export const nearby=(x:number,z:number)=>buckets.get(100*cell(x)+cell(z))??[];
/** Primer impacto a lo largo del segmento, 1 si está despejado.
 * El margen permite proteger también las esquinas de la cámara. */
export function ray(a:Point,ay:number,b:Point,by:number,pad=0):number{
  let hit=1;
  const dx=b.x-a.x,dz=b.z-a.z,dy=by-ay;
  // DDA. Visita también las celdas que se tocan de forma oblicua
  // (una muestra cada ocho metros se saltaba postes y esquinas).
  let ix=cell(a.x),iz=cell(a.z);
  const endX=cell(b.x),endZ=cell(b.z);
  const sx=Math.sign(dx),sz=Math.sign(dz);
  const tx=dx===0?Infinity:size/Math.abs(dx),tz=dz===0?Infinity:size/Math.abs(dz);
  let u=dx===0?Infinity:((ix+(sx>0?1:0))*size-a.x)/dx;
  let v=dz===0?Infinity:((iz+(sz>0?1:0))*size-a.z)/dz;
  const count=Math.abs(endX-ix)+Math.abs(endZ-iz);
  for(let j=0;j<=count;j++){
    for(const o of buckets.get(100*ix+iz)??[]){
      const rim=pad<=.1?0:o.tag==='casa'?.12:o.tag==='cabina'||o.tag==='furgón'?.135:0;
      const w=o.w*.5+pad+rim,d=o.d*.5+pad+rim,lo=o.y-pad;
      const hi=o.y+o.h+pad+(pad>.1&&o.tag==='mueble'?.91:0);
      let s=0,e=hit;
      if(Math.abs(dx)<1e-8){if(Math.abs(o.x-a.x)>w)continue}
      else {const x=(o.x-a.x)/dx,r=w/Math.abs(dx);s=Math.max(s,x-r);e=Math.min(e,x+r);if(s>e)continue}
      if(Math.abs(dz)<1e-8){if(Math.abs(o.z-a.z)>d)continue}
      else {const z=(o.z-a.z)/dz,r=d/Math.abs(dz);s=Math.max(s,z-r);e=Math.min(e,z+r);if(s>e)continue}
      if(Math.abs(dy)<1e-8){if(ay<lo||ay>hi)continue}
      else {const v=(lo-ay)/dy,u=(hi-ay)/dy;s=Math.max(s,Math.min(v,u));e=Math.min(e,Math.max(v,u))}
      if(s<=e)hit=s;
    }
    if(hit<=Math.min(u,v))return hit;
    if(u<v){u+=tx;ix+=sx}else{v+=tz;iz+=sz}
  }
  return hit;
}
