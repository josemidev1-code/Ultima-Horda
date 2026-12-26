import type {MapDef} from '../config';

export function patioFuerte(g:CanvasRenderingContext2D,m:MapDef,s:number,rnd:()=>number){
  const c=m.radio.x+1,d=m.radio.y+1;
  g.save();g.scale(s,s);
  const hielo=m.id==='muelle',roca=m.id==='gasolinera',hospital=m.id==='hospital';
  const base=hielo?'#91b6d945':roca?'#ec7c4257':hospital?'#209d8a44':'#2414521a';
  g.fillStyle=base;g.fillRect(0,0,m.ancho,m.alto);
  if(hospital)for(const e of m.entradas){
    const ang={norte:0,sur:Math.PI,oeste:-Math.PI/2,este:Math.PI/2}[e.lado];
    g.save();g.translate(c,d);g.rotate(ang);g.translate(0,-10);
    g.strokeStyle='#c9fafa75';g.lineWidth=.11;g.beginPath();g.arc(0,0,1.52,0,Math.PI*2);g.stroke();
    g.fillStyle='#a5ffe9ac';g.fillRect(-.34,-1.04,.68,2.08);g.fillRect(-1.04,-.34,2.08,.68);
    g.restore();
  }
  for(let i=0;i<175;i++){
    const x=rnd()*m.ancho,y=rnd()*m.alto;
    if(Math.abs(x-c)<5||Math.abs(y-d)<5)continue;
    g.save();g.translate(x,y);g.rotate(rnd()*.4);
    g.fillStyle=hielo?'#dceeff64':roca?'#de814a49':hospital?'#3cecb923':'#8291ba26';
    g.beginPath();g.ellipse(0,0,rnd()*1.7+.23,.04+rnd()*.36,0,0,2*Math.PI);g.fill();g.restore();
  }
  g.translate(c,d);
  g.fillStyle='#101625c0';g.fillRect(-5.09,-5.09,10.18,10.18);
  for(let i=0;i<25;i++){
    let left=-5;
    const top=-5+.4*i;
    while(left<4.99){
      const w=Math.min(5-left,1+rnd()*3.5);
      g.fillStyle=['#85645c','#8f6654','#9d735c','#855e49'][Math.floor(rnd()*4)];
      g.fillRect(left+.011,top+.018,w-.022,.37);
      g.fillStyle='#4428327d';g.fillRect(left+.061,top+.194,.047,.045);
      g.fillRect(left+w-.123,top+.194,.047,.045);
      for(let j=0;j<5;j++)g.fillRect(left+.09+rnd()*w*.49,top+.04+rnd()*.27,w*rnd()*.39,.013);
      left+=w;
    }
  }
  const shade=g.createRadialGradient(0,0,.7,0,0,5.25);
  shade.addColorStop(0,'#1c1126ae');shade.addColorStop(.58,'#1224402d');shade.addColorStop(1,'#11193699');
  g.fillStyle=shade;g.fillRect(-5,-5,10,10);
  for(let i=0;i<4;i++){
    g.rotate(Math.PI/2);
    g.fillStyle='#ffbf5bcd';
    for(const dir of [-1,1])g.fillRect(dir*.97,-5.14,.083*dir,2.03);
    for(const z of [-5.37,-5.95]){
      g.beginPath();g.moveTo(-.62,z+.27);g.lineTo(0,z);g.lineTo(.62,z+.27);g.lineTo(.62,z+.44);g.lineTo(0,z+.17);g.lineTo(-.62,z+.44);g.closePath();g.fill();
    }
  }
  g.restore();
}