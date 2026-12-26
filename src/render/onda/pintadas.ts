import { Art, PI, TAU, sub, type V } from './taller';

const soot='!1a192b',cream='!fff2cd',gold='!ffdc39',mint='!47e6c6',
  vermilion='!f34732',shine='!84759a';
type Print=(u:number,v:number,layer:number)=>V;

// Recortes convexos pintados en el mismo lote que la pared o la chapa.
// u y v están en las coordenadas del dibujo, con el origen en el centro.
function screen(a:Art,point:Print){
  const front=sub(point(0,0,1),point(0,0,0));
  function cut(colour:string,z:number,...xy:number[]){
    const first=point(xy[0],xy[1],z);
    for(let i=2;i<xy.length-2;i+=2)
      a.tri(first,point(xy[i],xy[i+1],z),point(xy[i+2],xy[i+3],z),colour,front);
  }
  function dot(colour:string,z:number,x:number,y:number,r:number,h=r,n=16,slant=0){
    const xy:number[]=[];
    for(let j=0;j<n;j++){
      const t=j*TAU/n;
      xy.push(x+r*Math.cos(t)-slant*Math.sin(t),y+h*Math.sin(t));
    }
    cut(colour,z,...xy);
  }
  function arc(colour:string,z:number,x:number,y:number,r:number,width:number,from:number,to:number,n:number){
    for(let i=0;i<n;i++){
      const t=from+(to-from)*i/n,u=from+(to-from)*(i+1)/n;
      const c=Math.cos(t),s=Math.sin(t),d=Math.cos(u),v=Math.sin(u);
      cut(colour,z,x+c*r,y+s*r,x+d*r,y+v*r,x+d*(r-width),y+v*(r-width),x+c*(r-width),y+s*(r-width));
    }
  }
  return {cut,dot,arc};
}

// La sonrisa, las ranuras y el micro de Púa siguen la pegatina de la emisora.
function pua(a:Art,project:Print,small=false){
  const {cut,dot,arc}=screen(a,(u,v,k)=>project(.978*u-.208*v,.208*u+.978*v,k));
  const n=small?16:24;
  dot(cream,0,0,-1,67,67,n);
  arc(soot,1,0,-10,71,22,PI-.16,TAU+.138,12);
  arc(mint,2,0,-10,65,11,PI-.04,TAU+.06,12);
  arc(cream,3,0,-10,64,3.8,4.156,5.067,4);
  dot(soot,4,0,0,61,61,n);
  if(!small){
    arc(shine,5,0,0,49,2.4,3.43,5.603,10);
    arc(shine,5,0,0,52,2.4,.51,2.413,9);
    cut(shine,5,-55,-12,-35,-16,-31,-24,-48,-32);
    cut(shine,5,49,26,34,17,29,25,42,37);
  }
  dot('!ff8932',5,0,1,39,39,n);
  dot(gold,6,0,-2.5,39,37,n);
  for(const s of [-1,1]){
    dot(soot,7,13.8*s,-12,5.55,9.43,10,1.3);
    cut(soot,5,42*s,-16,48*s,-23,68*s,-23,76*s,-16,79*s,25,70*s,33,49*s,33,43*s,26);
    cut(mint,6,49*s,-12,53*s,-16,65*s,-16,70*s,-12,72*s,22,67*s,27,54*s,27,50*s,22);
  }
  cut(cream,7,-66,-7,-61,-8,-60,12,-65,13);
  cut(soot,7,-24,2,-11,5,-11,22,-18,16);
  cut(soot,7,-11,5,0,6,0,26,-11,22);
  cut(soot,7,0,6,12,4,12,22,0,26);
  cut(soot,7,12,4,24,0,19,15,12,22);
  cut(soot,7,-27,6,-23,0,-20,2,-24,9);
  cut(soot,7,21,-1,25,-2,28,4,25,5);
  cut(cream,8,-17,7,0,9,0,14,-11,12);
  cut(cream,8,0,9,17,5,12,11,0,14);
  cut(vermilion,8,-9,19,0,16,9,19,4,23,-4,23);
  cut(soot,5,55,26,65,26,57,51,43,59,25,57,25,50,45,46);
  dot(soot,6,30,53,16,10,9,1);
  dot(vermilion,7,30,53,11,6,9,1);
}

// Numerales recortados de una plantilla inclinada, reutilizados a dos escalas.
function frequency(a:Art,project:Print,background:string){
  const {cut}=screen(a,(u,v,k)=>project(u-.112*v,v,k));
  for(const [x,digit] of [[-17,9],[-5,8],[12,6]]){
    cut(soot,0,x-5,-5,x-3,-8,x+4,-8,x+5,-6,x+5,6,x+3,8,x-3,8,x-5,6);
    cut(background,1,x-1.6,-5,x+1.6,-5,x+1.6,-1.62,x-1.6,-1.62);
    cut(background,1,x-1.6,1.62,x+1.6,1.62,x+1.6,5,x-1.6,5);
    if(digit===9)cut(background,1,x-6,1.62,x-1.6,1.62,x-1.6,5,x-6,5);
    if(digit===6)cut(background,1,x+1.6,-5,x+6,-5,x+6,-1.62,x+1.6,-1.62);
  }
  cut(soot,0,1.8,4.1,5.67,4.1,5.67,8,1.8,8);
}

export function flyer(a:Art,wall:number){
  // Panel entre las ventanas de El panal. El papel queda a ras de las lamas.
  const sheet:Print=(u,v,z)=>a.point(wall+.182+.00148*z,
    2.071-.00684*(v-.041*u),-.00684*(u+.041*v));
  const {cut}=screen(a,sheet);
  cut('#582438',0,-100,-131,103,-134,106,141,-99,141);
  cut('#fff1ce',1,-103,-137,101,-137,101,111,79,137,-103,137);
  cut('#2acaae',2,-94,-127,93,-127,93,48,-94,86);
  cut('#197c85',3,-94,4,93,-91,93,49,-94,87);
  cut('#ef4936',4,-94,56,89,-52,93,-9,-94,102);
  cut(gold,5,-95,-107,-63,-86,-95,-94);
  cut(cream,5,75,-120,80,-97,75,-81,71,-97);
  cut(cream,5,60,-97,75,-103,92,-97,75,-94);
  cut(soot,5,-96,69,89,45,94,105,-88,128);
  cut(gold,6,-93,64,91,39,89,99,-88,123);
  pua(a,(x,y,k)=>sheet(x*1.04-2,y*1.04-35,k+7));
  frequency(a,(x,y,k)=>sheet(3.14*x+8,3.05*y+79-.43*x,k+7),gold);
  cut('#e4aa71',3,78,137,101,111,78,112);
  cut('!d1ad71',4,-105,-118,-45,-146,-41,-134,-100,-105);
  cut('!d1ad71',4,57,127,99,89,108,97,68,137);
}

export function badge(a:Art){
  pua(a,(x,y,k)=>a.point(.00296*x,.944-.00296*y,2.283+.0011*k),true);
}
export function plate(a:Art){
  const yellow='#ffdc50';
  a.box(-.23,.491,2.436,.544,.178,.028,yellow,0,.089);
  const mark:Print=(x,y,k)=>a.point(-.23+.00857*(x+.089*y),.491+.00857*(.089*x-y),2.453+.0013*k);
  frequency(a,(x,y,k)=>mark(x+7,y,k),yellow);
  const {cut}=screen(a,mark);
  cut('!d73b24',0,-24,-8,-17,-8,-23,1,-29,1);
  cut('!d73b24',0,-26,1,-19,1,-28,8);
}
