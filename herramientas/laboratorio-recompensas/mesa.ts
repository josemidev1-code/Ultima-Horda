import {sello,inventario,emitir} from './albaran';
import {crearGuardia,avanzarGuardia,iniciarOleada,cobrarAlijo,cederSinBeneficio,ganancias,montarPinchos,PUESTOS,type Opcion} from './guardia';
import type {WeaponKind} from '../../src/config';
if(!import.meta.env.DEV)throw Error('Solo disponible en desarrollo');
const el=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const btn=(id:string)=>el<HTMLButtonElement>(id),canvas=document.querySelector('canvas')!,g=canvas.getContext('2d')!;
let e=crearGuardia(),arma:WeaponKind='pistola',espacio=false,pulsado=false,manual=false,tiro=false,aim=0,tope=0,anterior=0,mostrado=-1;
const armas:WeaponKind[]=['pistola','escopeta','bazuca'],avisar=(s:string,recibo=false)=>{el('aviso').classList.toggle('lectura-recibo',recibo);el('aviso').textContent=s;};
const tiroLibre=()=>e.game.state.phase==='oleada';
function soltar(){espacio=pulsado=manual=tiro=false;}
function mapa(){
 const s=e.game.state,p=s.players[0],k=26,ox=24,oy=-110;
 g.fillStyle='#11333c';g.fillRect(0,0,720,336);
 const x=(v:number)=>ox+v*k,y=(v:number)=>oy+v*k;
 g.strokeStyle='#21505a';g.lineWidth=1;
 for(let i=0;i<30;i++){g.beginPath();g.moveTo(x(i),0);g.lineTo(x(i),336);g.stroke();}
 for(let j=0;j<23;j++){g.beginPath();g.moveTo(0,y(j));g.lineTo(720,y(j));g.stroke();}
 g.fillStyle='#407781';g.fillRect(x(0),y(10.27),x(14)-x(0),10);
 g.font='bold 14px system-ui';g.fillStyle='#c2fbec';g.fillText('ENTRADA  →',x(.3),y(9.7));
 const r=e.game.cfg.mapa.radio;g.fillStyle='#80e1ca';g.fillRect(x(r.x),y(r.y),k*r.ancho,k*r.alto);g.fillStyle='#16313e';g.fillText('RADIO',x(14.1),y(11.25));
 for(const c of PUESTOS){const lista=!!e.game.pieceAt(c.x,c.y);g.strokeStyle=lista?'#ffe28e':'#8baeb0';g.strokeRect(x(c.x),y(c.y),k,k);if(lista){g.fillStyle='#ffe28e';g.fillText('▲',x(c.x+.18),y(c.y+.7));}}
 for(const z of s.zombies){g.fillStyle=z.kind==='bruto'?'#ff8b67':z.kind==='corredor'?'#f8cb74':'#b8da89';g.beginPath();g.arc(x(z.x),y(z.y),z.kind==='bruto'?12:8,0,2*Math.PI);g.fill();g.fillStyle='#1b2832';g.fillRect(x(z.x)-5,y(z.y)-2,10,3);g.fillStyle='#e7ffbd';g.fillRect(x(z.x)-7,y(z.y)-14,14*z.hp/z.maxHp,2);}
 g.fillStyle='#85ddff';g.beginPath();g.arc(x(p.x),y(p.y),8,0,2*Math.PI);g.fill();g.strokeStyle='#85ddff';g.lineWidth=3;g.beginPath();g.moveTo(x(p.x),y(p.y));g.lineTo(x(p.x)+13*Math.cos(p.aim),y(p.y)+13*Math.sin(p.aim));g.stroke();
}
function dibujar(){
 const s=e.game.state,p=s.players[0],fin=['victoria','derrota'].includes(s.phase);
 el('estado').textContent=s.phase==='victoria'?'Puesto defendido':s.phase==='derrota'?'Se perdió la señal':s.phase==='oleada'?'Oleada '+(s.wave+1)+' de 3':'Preparación · '+(s.wave+1)+'/3';
 el('inventario').textContent='Radio '+Math.ceil(s.radioHp)+'/'+s.radioMax+'  ·  Chatarra '+s.scrap+'  ·  Cartuchos '+p.ammo.escopeta+'  ·  Cohetes '+p.ammo.bazuca;
 btn('arma').textContent='Arma: '+arma;btn('arma').disabled=fin;btn('disparo').disabled=!tiroLibre();
 btn('inicio').disabled=e.arrancada||e.pendiente!==null||fin;btn('pinchos').disabled=fin||e.arrancada||e.pendiente!==null||s.scrap<25||PUESTOS.every(c=>e.game.pieceAt(c.x,c.y));
 if(mostrado!==(e.pendiente??-1)){
  mostrado=e.pendiente??-1;el('alijo').hidden=mostrado<0;
  if(mostrado>0){
    soltar();el('recibo').hidden=true;const n=mostrado,b=ganancias(e);el('titulo-alijo').textContent='Alijo ganado · oleada '+n;
    el('opciones').replaceChildren();const opciones:[Opcion,string,string,boolean][]=[
      ['municion','Munición','+'+b.cartuchos+' cartuchos · +'+b.cohetes+(b.cohetes===1?' cohete':' cohetes'),!!(b.cartuchos||b.cohetes)],
      ['reparacion','Soldadura','+'+b.radio+' de radio',b.radio>0],['chatarra','Chatarra','+'+b.chatarra+' · pinchos a 25',b.chatarra>0]];
    for(const [id,nombre,sub,activo] of opciones){const b=document.createElement('button');b.type='button';b.disabled=!activo;b.append(sello(id),document.createTextNode(nombre));const nota=document.createElement('small');nota.textContent=activo?sub:'Sin beneficio: completo';b.append(nota);b.onclick=()=>{const antes=inventario(e);if(cobrarAlijo(e,n,id)){avisar(emitir(e,antes,id,n),true);dibujar();btn('inicio').focus();}};el('opciones').append(b);}
    const llena=opciones.every(o=>!o[3]);
    if(llena){const c=document.createElement('button');c.textContent='Continuar sin entrega';c.onclick=()=>{if(cederSinBeneficio(e,n)){avisar('Puesto abastecido. Entrega cedida.');dibujar();btn('inicio').focus();}};el('opciones').append(c);}
    el('titulo-alijo').focus();avisar(llena?'Puesto completamente abastecido. Puedes continuar sin entrega.':'Has ganado una entrega. Elige antes de continuar.');
  }
 }
 if(fin){btn('inicio').disabled=true;soltar();}
 mapa();
}
btn('inicio').onclick=()=>{if(iniciarOleada(e)){el('recibo').hidden=true;avisar('Defiende la radio.');dibujar();}};
btn('pinchos').onclick=()=>{if(montarPinchos(e))avisar('Fila de pinchos instalada por 25.');dibujar();};
btn('arma').onclick=()=>{arma=armas[(armas.indexOf(arma)+1)%3];dibujar();};
btn('reiniciar').onclick=()=>{e=crearGuardia();el('recibo').hidden=true;arma='pistola';soltar();avisar('Nueva guardia: no se conservan entregas.');dibujar();btn('inicio').focus();};
btn('disparo').onpointerdown=ev=>{if(tiroLibre()){ev.currentTarget&&btn('disparo').setPointerCapture(ev.pointerId);pulsado=true;tiro=true;}};
btn('disparo').onpointerup=()=>pulsado=false;
btn('disparo').onclick=()=>{if(tiroLibre())tiro=true;};
function mira(ev:PointerEvent){const r=canvas.getBoundingClientRect(),p=e.game.state.players[0];
 aim=Math.atan2(((ev.clientY-r.top)*336/r.height+110)/26-p.y,((ev.clientX-r.left)*720/r.width-24)/26-p.x);}
canvas.onpointerdown=ev=>{if(tiroLibre()){canvas.setPointerCapture(ev.pointerId);manual=true;tiro=true;mira(ev);}};
canvas.onpointermove=ev=>{if(manual)mira(ev);};canvas.onpointerup=()=>manual=false;
for(const n of [canvas,btn('disparo')])n.onpointercancel=soltar;
window.addEventListener('keydown',ev=>{if(!tiroLibre())return;if(ev.code==='Space'){if(ev.target instanceof HTMLButtonElement&&ev.target!==btn('disparo')&&!ev.target.disabled)return;ev.preventDefault();espacio=true;}if(['1','2','3'].includes(ev.key)){arma=armas[Number(ev.key)-1];dibujar();}});
window.addEventListener('keyup',ev=>{if(ev.code==='Space')espacio=false;});window.addEventListener('blur',soltar);
function frame(t:number){
 tope+=Math.min(.1,(t-(anterior||t))/1000);anterior=t;
 while(tope>=1/60){tope-=1/60;const s=e.game.state,p=s.players[0];
  if(!manual){const z=s.zombies.reduce<typeof s.zombies[number]|undefined>((a,b)=>!a||Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?b:a,undefined);if(z)aim=Math.atan2(z.y-p.y,z.x-p.x);}
  avanzarGuardia(e,{mx:0,my:0,aim,weapon:arma,shoot:(espacio||pulsado||tiro||manual)&&tiroLibre()});tiro=false;
 }
 dibujar();requestAnimationFrame(frame);
}
dibujar();requestAnimationFrame(frame);
