import type {GameConfig} from '../config';
import {FUERTE} from '../config';
import {MAPAS,NIVELES,NOMBRES_FUERTE} from '../maps';
import {frente} from '../sim/fuerte';
import {waveBrief} from '../sim/waves';
import type {GameState,PlayerState} from '../sim/types';
import {icon} from './icons';
import './fuerte.css';

type Resultado={medallas:number; mejor:number; racha:number; victorias:number};
const vacio:Resultado={medallas:0,mejor:0,racha:0,victorias:0};
const clave=(mapa:string,nivel:number)=>'ultima-horda.fuerte.1.'+mapa+'.'+nivel;
function leer(mapa:string,nivel:number):Resultado{
  const v={...vacio};
  try{
    const j=JSON.parse(localStorage.getItem(clave(mapa,nivel))??'{}');
    for(const k of Object.keys(v) as (keyof Resultado)[])if(Number.isSafeInteger(j[k])&&j[k]>=0)v[k]=j[k];
    v.medallas=Math.min(3,v.medallas);v.mejor=Math.min(FUERTE.oleadas.length,v.mejor);
  }catch{ /* modo privado */ }
  return v;
}
const insignia=(n:number)=>'<span class="medallas" aria-label="'+n+' de 3 estrellas">'+'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i></span>';
const escudo='<svg class="blason" viewBox="0 0 64 72" aria-hidden="true"><path fill="#ffc34c" stroke="#ffe897" stroke-width="3" d="M32 3 60 15 56 48 32 68 8 48 4 15Z"/><path fill="#aa4910" d="M32 9 54 18 51 45 32 61 13 45 10 18Z"/><path fill="#142d50" d="M32 12 52 20 48 44 32 57 16 44 12 20Z"/><path fill="#7cffe8" d="M30 18h14L34 31h10L22 53l6-17H18Z"/></svg>';

export function menuFuerte(sel:{mapa:string;nivel:number},online:boolean){
  const cur=NOMBRES_FUERTE[sel.mapa],rec=leer(sel.mapa,sel.nivel);
  const maps=MAPAS.map(m=>{
    const v=NOMBRES_FUERTE[m.id],r=leer(m.id,sel.nivel);
    return `<button class="mapcard${m.id===sel.mapa?' on':''}" data-map="${m.id}"><span class="tarjeta-titulo">${v.nombre}</span><small>${m.entradas.length} entradas ${insignia(r.medallas)}</small></button>`;
  }).join('');
  const niv=NIVELES.map(l=>`<button class="lvl${l.n===sel.nivel?' on':''}" data-lvl="${l.n}">${l.nombre}</button>`).join('');
  return `<div class="card fort-menu">
    <div class="fort-hero">
      <div class="fort-hero-art"></div>
      <div class="fort-hero-label">${escudo} Defensa del fuerte</div>
      <div class="fort-title"><h1>LA ÚLTIMA <em>HORDA</em></h1>
      <p>Construye tu defensa y resiste <b>5 oleadas</b>. Si cae el núcleo, cae el fuerte.</p></div>
    </div>
    <div class="fort-choices">
      <div class="fort-bar"><strong>Elige tu fuerte</strong><span>1–2 jugadores</span></div>
      <div class="fort-maps">${maps}</div>
      <div class="fort-tactic">${icon('escudo')}<div><b>${cur.marca}</b><p>${cur.pista}</p></div></div>
      <div class="fort-bar"><strong>Dificultad</strong><span>${rec.mejor?'Mejor defensa '+rec.mejor+'/5':'5 oleadas'}</span></div>
      <div class="fort-lvl">${niv}</div>
      <div class="fort-buttons">
        <button id="local" type="button"><span>▶</span> Defender el fuerte</button>
        <button id="host" type="button">${icon('equipo')} Crear sala</button>
      </div>
      <div class="fort-join"><input id="code" maxlength="5" autocomplete="off" placeholder="Código de sala" spellcheck="false"><button id="join">Unirse</button></div>
      <div class="fort-local">${online?'Cooperativo en línea':'Cooperativo local · Únete desde otra pestaña de este navegador.'}</div>
      <div id="msg" role="status"></div>
      <div class="fort-other"><div class="complementos"></div><button id="modo-clasico">Clásico · 30 oleadas</button></div>
    </div>
  </div>`;
}

export function resultadoFuerte(cfg:GameConfig,s:GameState){
  const h=s.fuerte!, victoria=s.phase==='victoria';
  const anterior=leer(cfg.mapa.id,cfg.nivel);
  const salud=Math.round(100*s.radioHp/s.radioMax);
  const requisitos=[victoria,victoria&&h.mejor>=12,victoria&&s.radioHp>=s.radioMax*.75];
  const estrellas=requisitos.filter(Boolean).length;
  const r={mejor:Math.max(anterior.mejor,victoria?cfg.oleadas.total:s.wave),
    racha:Math.max(anterior.racha,h.mejor),medallas:Math.max(anterior.medallas,estrellas),
    victorias:anterior.victorias+(victoria?1:0)};
  let guardado=true;
  try{localStorage.setItem(clave(cfg.mapa.id,cfg.nivel),JSON.stringify(r))}catch{guardado=false}
  const pista=victoria?estrellas===3?'¡Defensa perfecta! Prueba el siguiente nivel o cambia de mapa.':
    !requisitos[1]?'Prueba a encadenar 12 bajas. Agrupa zombis con frenos y reserva una granada para el grupo.':
      'Intenta salvar al menos el 75 % del núcleo. Cubre la segunda entrada con una torreta.':
    h.jefe>0?'Al ver el círculo naranja del Farero, lánzale una granada o un cohete para detener su golpe.':
    h.estallidos<2?'Pulsa F y coloca una mina en la puerta. Al acercarse el primer grupo, la mina estallará sola.':
    'Frena a la horda antes de los pinchos. Dispara a los hinchados lejos del muro.';
  return `<div class="card panel fort-fin"><div class="fin-hero">${escudo}<strong>${cfg.mapa.nombre} · ${NIVELES[cfg.nivel-1].nombre}</strong></div>
    <h1>${victoria?'¡Fuerte a salvo!':'Cayó el fuerte'}</h1>
    <div class="fin-resumen">${victoria?'5 oleadas superadas':'Llegaste a la oleada '+(s.wave+1)} · ${s.kills} bajas · ${salud} % de integridad</div>
    <div class="fin-objetivos">${['Vencer al Farero y a su horda','Lograr una racha de 12','Salvar el 75 % del núcleo'].map((a,i)=>'<div class="'+(requisitos[i]?'cumplido':'')+'"><b>★</b>'+a+'</div>').join('')}</div>
    <p>Mayor racha <b>×${h.mejor}</b> · Minas activadas <b>${h.estallidos}</b> · Golpes del jefe interrumpidos <b>${h.interrumpido}</b></p>
    <p class="fin-pista">${pista}</p>
    <div class="fin-record">${guardado?'Récord local · '+r.mejor+'/5 oleadas · Racha ×'+r.racha+' · '+insignia(r.medallas):'El navegador no ha permitido guardar el resultado.'}</div>
    <button class="btn" id="again">${victoria?'Volver a defender':'Reintentar'}</button>
    <button class="btn alt" id="menu">Elegir otro mapa</button></div>`;
}
export const AYUDA_FUERTE=`<h4 id="helpTitle">Defensa del fuerte</h4>
  <p>Defiende el núcleo del rayo durante cinco oleadas. Los enemigos atacan el fuerte. Tú puedes correr entre las entradas y construir incluso durante el combate.</p>
  <p><kbd>WASD</kbd> Movimiento · Ratón para mirar · Clic para usar lo equipado · Rueda para cambiar</p>
  <p><kbd>1</kbd> Metralleta · <kbd>R</kbd> Recargar · <kbd>2</kbd> Escopeta · <kbd>3</kbd> Bazuca</p>
  <p><kbd>G</kbd> Granada y clic para lanzar · <kbd>F</kbd> Mina y clic en el suelo. El anillo interior detecta zombis y el exterior marca la explosión.</p>
  <p><kbd>4</kbd> Muro · <kbd>5</kbd> Pinchos · <kbd>6</kbd> Freno · <kbd>7</kbd> Torreta · <kbd>Q</kbd> Volver al arma · <kbd>X</kbd> Desmontar una pieza propia en preparación</p>
  <p><kbd>C</kbd> Táctica · <kbd>V</kbd> Rutas · <kbd>Enter</kbd> Empezar · <kbd>8 9 0</kbd> Elegir mejora · <kbd>P</kbd> Pausa · <kbd>M</kbd> Sonido · <kbd>H</kbd> Cerrar</p>
  <p>Cada seis bajas encadenadas, el equipo obtiene 10 de chatarra y una granada por persona. El Farero prepara un ataque en círculo que se corta con un explosivo.</p>
  <p>Mando · Gatillo derecho para usar, botones superiores para cambiar, botón inferior para empezar. En pantalla táctil, toca una casilla de equipo y pulsa Usar.</p>`;

/** Radar orientado al norte. No revela ubicaciones que la simulación no haya confirmado. */
export class PanelFuerte {
  private root=document.createElement('div');
  private radar=document.createElement('canvas');
  private racha=document.createElement('div');
  private jefe=document.createElement('div');
  private rotulo=document.createElement('div');
  private nombre=document.createElement('strong');
  private indicador=document.createElement('i');
  private brillo=document.createElement('b');
  private contador=document.createElement('small');
  private ultimo=0;
  private texto='';
  constructor(parent:HTMLElement){
    this.root.className='fort-data';this.root.hidden=true;
    this.radar.width=this.radar.height=270;this.radar.setAttribute('aria-label','Radar táctico de los accesos');
    this.racha.className='fort-streak';this.jefe.className='fort-boss';this.rotulo.className='fort-zone';
    this.jefe.append(this.nombre,this.indicador,this.contador);
    this.indicador.append(this.brillo);
    this.root.append(this.radar,this.rotulo,this.racha,this.jefe);parent.append(this.root);
  }
  reset(){this.root.hidden=true;this.ultimo=-1;this.texto=''}
  update(cfg:GameConfig,s:GameState,p:PlayerState|undefined,yaw:number,top:boolean){
    const f=s.fuerte;
    if(!f||!p||s.phase==='victoria'||s.phase==='derrota'){this.root.hidden=true;return}
    this.root.hidden=false;
    const total=waveBrief(cfg,s.wave,s.players.length).total;
    const lado=frente(cfg.mapa,s.wave,s.phase==='preparacion'?0:Math.max(0,total-s.spawnQueue.length),total);
    const zona=s.phase==='oleada'&&!s.spawnQueue.length?'Último grupo':'Entrada '+lado;
    if(zona!==this.texto)this.rotulo.textContent=this.texto=zona;
    this.radar.hidden=top;this.rotulo.hidden=top;
    this.racha.hidden=f.racha<2||s.phase!=='oleada';
    if(!this.racha.hidden){
      this.racha.textContent='Racha ×'+f.racha;
      this.racha.style.setProperty('--avance',100*f.margen/FUERTE.intervaloRacha+'%');
    }
    const b=s.zombies.find(z=>z.id===f.jefe);
    this.jefe.hidden=!b;
    if(b){
      this.nombre.textContent='EL FARERO';
      const aviso=f.carga>0?'¡Usa un explosivo! '+f.carga.toFixed(1)+' s':f.aturdido>0?'Aturdido · ¡Dispara!':Math.ceil(b.hp)+' / '+b.maxHp;
      this.contador.textContent=aviso;
      this.jefe.classList.toggle('cargando',f.carga>0);this.brillo.style.width=Math.max(0,b.hp/b.maxHp*100)+'%';
    }
    if(top||s.time>=this.ultimo&&s.time-this.ultimo<.05)return;
    this.ultimo=s.time;
    const g=this.radar.getContext('2d')!,m=cfg.mapa,r=m.radio;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,270,270);
    const k=234/Math.max(m.ancho,m.alto);
    g.translate(135-m.ancho*k/2,135-m.alto*k/2);g.scale(k,k);
    g.fillStyle='#192e46';g.fillRect(0,0,m.ancho,m.alto);
    g.strokeStyle='#6383a0';g.lineWidth=.27;g.strokeRect(0,0,m.ancho,m.alto);
    g.fillStyle='#415779';for(const o of m.obstaculos)g.fillRect(o.x,o.y,o.ancho,o.alto);
    for(const e of m.entradas){
      const h=e.lado==='norte'||e.lado==='sur',d=e.lado==='este'?m.ancho-1:e.lado==='sur'?m.alto-1:0;
      g.fillStyle=e.lado===lado?'#ffbf3d':'#e66644';g.fillRect(h?e.desde:d,h?d:e.desde,h?4:1,h?1:4);
    }
    for(const key in s.pieces){
      const piece=s.pieces[Number(key)];
      g.fillStyle=piece.kind==='mina'?'#ffcb42':piece.kind==='torreta'?'#faf8bc':piece.kind==='barricada'?'#c98651':'#7fb0e8';
      g.fillRect(+key%m.ancho,Math.floor(+key/m.ancho),.97,.97);
    }
    g.fillStyle='#58f3d9';g.fillRect(r.x-.2,r.y-.2,2.4,2.4);
    g.fillStyle='#fff66134';g.beginPath();g.moveTo(p.x,p.y);g.arc(p.x,p.y,5.6,yaw-.65,yaw+.65);g.closePath();g.fill();
    for(const z of s.zombies){
      const jefe=z.id===f.jefe;
      g.fillStyle=jefe?'#ffbcff':'#ff6149';g.beginPath();g.arc(z.x,z.y,jefe ? .99 : z.kind==='bruto' ? .7 : .56,0,Math.PI*2);g.fill();
    }
    for(const a of s.players){
      g.save();g.translate(a.x,a.y);g.rotate(a===p?yaw:a.aim);
      g.fillStyle=a===p?'#fffef2':'#82f8ff';g.beginPath();g.moveTo(1.47,0);g.lineTo(-.92,-.88);g.lineTo(-.54,0);g.lineTo(-.92,.88);g.fill();g.restore();
    }
  }
}
