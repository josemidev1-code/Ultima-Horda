import type {MapDef} from '../config';

// Pintura y oclusión precalculadas en el plano que ya recibe las sombras.
// No añade mallas, colisiones ni pasadas de pantalla.
export function asfalto(g:CanvasRenderingContext2D,m:MapDef,s:number,rnd:()=>number){
  const bases:Record<string,string>={emisora:'#242c44',gasolinera:'#412837',muelle:'#283950',hospital:'#233941'};
  if(!bases[m.id])return;
  g.save();
  g.scale(s,s);
  const W=m.ancho,H=m.alto;
  g.globalAlpha=m.tema.nieve?.56:.7;
  g.fillStyle=bases[m.id];
  g.fillRect(0,0,W,H);
  g.globalAlpha=1;
  for(let i=0;i<11500;i++){
    g.fillStyle=i%3?'#1314232b':'#d5e0ed13';
    g.fillRect(rnd()*W,rnd()*H,.014+rnd()*.086,.014+rnd()*.061);
  }
  for(const e of m.entradas){
    const ang={oeste:0,este:Math.PI,norte:Math.PI/2,sur:-Math.PI/2}[e.lado];
    const c=(e.desde+e.hasta+1)/2;
    g.save();
    g.translate(e.lado==='oeste'?0:e.lado==='este'?W:c,e.lado==='norte'?0:e.lado==='sur'?H:c);
    g.rotate(ang);
    g.fillStyle='#1118313a'; g.fillRect(0,-2.16,9,4.32);
    for(const d of [-1,1]){
      g.fillStyle='#f6d79d96';
      for(let j=2.2;j<8.5;j+=1.46)g.fillRect(j,d*2.08,.94,.085);
      g.fillStyle='#131b2f3b';
      for(let j=2;j<9;j+=.145)g.fillRect(j,d*1.12,.073,.22);
      const grad=g.createRadialGradient(1,d*4.4,0,1,d*4.4,4.25);
      grad.addColorStop(0,'#ffb75fa0');grad.addColorStop(.38,'#ff934458');grad.addColorStop(1,'#ff953300');
      g.fillStyle=grad;g.fillRect(0,d*4.4-4.25,4.25,8.5);
      // Reflejos quebrados bajo las farolas.
      for(let j=0;j<68;j++){
        g.fillStyle=j%3?'#ffcd7843':'#ffa04330';
        const x=1+rnd()*5;
        g.fillRect(x,d*(4.4-.23*x)+(rnd()-.5)*1.3,.018+rnd()*.06,.06+rnd()*.43);
      }
    }
    g.fillStyle='#f5d6a86a';
    for(let i=0;i<4;i++)g.fillRect(2.5+i*1.75,-.08,.93,.16);
    g.restore();
  }
  for(const o of [...m.obstaculos,m.radio]){
    const {x,y,ancho:w,alto:h}=o;
    for(let i=1;i<=9;i++){
      const b=i*.058;
      g.fillStyle='#0b112015'; g.beginPath();g.roundRect(x-b,y-b,w+2*b,h+2*b,.18+b);g.fill();
    }
    for(const X of [x,x+w])for(const Y of [y,y+h]){
      g.save();g.translate(X,Y);g.scale(X===x?1:-1,Y===y?1:-1);
      g.strokeStyle='#ffcb6eae'; g.lineWidth=.07;
      g.beginPath();g.moveTo(-.12,.33);g.lineTo(-.12,-.12);g.lineTo(.33,-.12);g.stroke();g.restore();
    }
  }
  const shade=g.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#12143099');shade.addColorStop(.16,'#12143000');
  shade.addColorStop(.84,'#12143000');shade.addColorStop(1,'#12143099');
  g.fillStyle=shade;g.fillRect(0,0,W,H);
  g.restore();
}