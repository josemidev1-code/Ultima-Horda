import { guiaTrampas } from './ui/guiaTrampas';
import { ConfirmedStride } from './render/confirmedStride';
import { loadPhysics, type PhysicsFactory } from './fisica';
import { readPreferences } from './ui/preferences';
import './style.css';
import './ui/guardia.css';
import { CONFIG, type PieceKind, type WeaponKind } from './config';
import { adelantarSimulacion } from './sim/adelantar';
import { Input } from './input';
import { BUILD_REACH, OPENING_PITCH, FirstClickGate, openingHeading, buildAim, rangeLabel } from './ui/survivalFps';
import { mapTactics, missionPlan } from './ui/mapTactics';
import { postalMapa } from './ui/postalMapa';
import { icon, mapIcons } from './ui/icons';
import { Renderer } from './render/scene';
import { tacticalMove, TACTICAL_FORWARD } from './render/tacticalCamera';
import { FIXED_DT, LocalSession, type Session } from './net/session';
import { HostSession } from './net/host';
import { GuestSession } from './net/guest';
import { INPUT_HZ, roomPeerId, newRoomCode, newPeerId, normalizeCode } from './net/protocol';
import { BroadcastTransport, type Transport } from './net/transport';
import { SupabaseTransport, supabaseConfigured } from './net/supabase';
import { PatioPanel } from './ui/patio-panel';
import type { AlijoId, OpcionAlijo } from './sim/alijoPatio';
import { Hud, OFFER_KEYS, SLOTS, WEAPON_ORDER, reasonText } from './ui/hud';
import type { GameEvent, GameState } from './sim/types';
import { YardMap } from './sim/grid';
import { Sfx } from './audio';
import { MAPAS, NIVELES, buildConfig, configFuerte } from './maps';
import { ORDEN_FUERTE, TECLAS_FUERTE, frente } from './sim/fuerte';
import { menuFuerte, resultadoFuerte } from './ui/fuerte';
import * as progress from './ui/progress';
import { finalRankingResult } from './net/ranking';
import type { GameConfig } from './config';
import type { ReboteSession } from './dev/reboteSession';
import type { ReboteVisual } from './dev/reboteVisual';
import { poseRebote } from './sim/rebote';
import { reboteMenu } from './dev/reboteMenu';
import type { FotoDirector } from './dev/reboteDirector';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const hud = new Hud(document.getElementById('hud')!, CONFIG);
const input = new Input(canvas);
const renderer = new Renderer(canvas, new YardMap(CONFIG), CONFIG);

let session: Session | null = null;
let patioPanel: PatioPanel | null = null;
const ALIJO_NOMBRES: Record<AlijoId, string> = {municion:'Munición',soldadura:'Soldadura',chatarra:'Chatarra'};
function eligeAlijo(wave:number, id:AlijoId) {
  if (session?.mySlot === 0 && !paused && !session.lobby)
    session.send({t:'alijo',slot:0,wave,id});
}
function seleccionaBaliza() {
  if (session?.game.cfg.patio && !session.game.cfg.fuerte && !paused && !session.lobby && !endShown)
    selected = selected === 'baliza' ? null : 'baliza';
}
function etiquetaAlijo(o:OpcionAlijo) {
  if (o.id === 'municion') return `+${o.escopeta} cartuchos y +${o.bazuca} cohete por jugador`;
  return o.id === 'soldadura' ? `+${o.value} vida de radio` : `+${o.value} chatarra del equipo`;
}
type CarrilReto='norte'|'sur';
type ReboteConRed = Session & {
  readonly modoReto?: 'rebote-dev/1';
  readonly carrilReto?: CarrilReto;
  readonly fotoReto?: FotoDirector;
  comprarBobinaReto?(carril?:CarrilReto):void;
};
type ReboteVista=Pick<ReboteSession,'carril'|'resultado'|'terminado'|'bobina'|'idLanzador'> & {red:boolean};
let reboteDev: Session | null = null;
function vistaRebote():ReboteVista|null {
  if(!import.meta.env.DEV||!reboteDev)return null;
  const r=reboteDev as ReboteConRed;
  if(r.modoReto==='rebote-dev/1'){
    const f=r.fotoReto,carril=r.carrilReto;
    if(!carril)return null;
    const resultado=f?.resultado??'preparacion';
    return {carril,resultado,terminado:['interrumpido','interceptado','escapado','sinOcasion'].includes(resultado),
      bobina:f?.bobina??null,idLanzador:f&&f.lanzador>=0?f.lanzador:undefined,red:true};
  }
  const local=reboteDev as ReboteSession;
  return {carril:local.carril,resultado:local.resultado,terminado:local.terminado,bobina:local.bobina,idLanzador:local.idLanzador,red:false};
}
let visualRebote: ReboteVisual | null = null;
const sfx = new Sfx();
for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, (e) => { if (e.isTrusted) sfx.unlock(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) sfx.musica(null); });
let selected: PieceKind | 'desmontar' | null = null;
let weapon: WeaponKind = 'pistola';
let ultimaArma:WeaponKind='metralleta';
let modoFuerte=location.hash==='#fuerte';
const primary = new FirstClickGate();
// Un toque entre fotogramas debe llegar al siguiente paso o al envío del invitado.
let shortPress=0;
let view: 'fps' | 'top' = 'fps';
let orientOnSpawn = false;
const stride = new ConfirmedStride();
let yaw = -Math.PI / 2;
let pitch = OPENING_PITCH;
const SENS = 0.0024;
let debugLog: GameEvent[] | null = null;
let showRoutes = true;
let lastBuildCell = -1;
let endShown = false;
let lastPhase = '';
let mouseScreen = { x: 0, y: 0 };
canvas.addEventListener('mousemove', (e) => (mouseScreen = { x: e.clientX, y: e.clientY }));

// ---------- Menú principal ----------
const online = supabaseConfigured();
function makeTransport(room: string): Transport {
  return online ? new SupabaseTransport(room) : new BroadcastTransport(room);
}

// Mapa y nivel elegidos en el menú (se recuerdan entre visitas).
const sel = { mapa: 'emisora', nivel: 1 };
const claveMenu=()=>modoFuerte?'ultima-horda.fuerte.eleccion':'ultima-senal-eleccion';
function elegirModo(fuerte:boolean){
  modoFuerte=fuerte;
  history.replaceState(null,'',fuerte?'#fuerte':'#clasico');
  sel.mapa='emisora';sel.nivel=1;
  leerSeleccion();
  showMenu();
}
function leerSeleccion(){
try {
  Object.assign(sel, JSON.parse(localStorage.getItem(claveMenu()) ?? '{}'));
} catch {
  /* sin almacenamiento */
}
}
leerSeleccion();
const saveSel = () => {
  try {
    localStorage.setItem(claveMenu(), JSON.stringify(sel));
  } catch {
    /* sin almacenamiento */
  }
};

/** Miniatura del mapa: muros, obstáculos, puertas en rojo y la radio en turquesa. */
const minimapCache = new Map<string, string>();
function minimap(id: string) {
  const hit = minimapCache.get(id);
  if (hit) return hit;
  const cfg = buildConfig(id, 2);
  const m = new YardMap(cfg);
  const S = 4;
  const c = document.createElement('canvas');
  c.width = m.w * S;
  c.height = m.h * S;
  const g = c.getContext('2d')!;
  g.fillStyle = cfg.mapa.tema.suelo;
  g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) {
      const v = m.cells[m.idx(x, y)];
      if (v === 0) continue;
      g.fillStyle = v === 1 ? '#1a1f2a' : v === 2 ? '#8a6a4a' : '#4ff0d0';
      g.fillRect(x * S, y * S, S, S);
    }
  g.fillStyle = '#ff4a3a';
  for (const sp of m.spawns) g.fillRect(sp.x * S, sp.y * S, S, S);
  const url = c.toDataURL();
  minimapCache.set(id, url);
  return url;
}

function currentConfig(): GameConfig {
  return modoFuerte?configFuerte(sel.mapa,sel.nivel):buildConfig(sel.mapa, sel.nivel);
}

function showMenu(message = '') {
  paused = false;
  waitingLobby = false;
  input.unlock();
  if (!MAPAS.some(m => m.id === sel.mapa)) sel.mapa = MAPAS[0].id;
  if (!NIVELES.some(l => l.n === sel.nivel) || (!modoFuerte&&!progress.unlocked(sel.mapa, sel.nivel))) sel.nivel = 1;
  document.title=modoFuerte?'La Última Horda · Defensa del fuerte':'Última Señal · Clásico';
  document.getElementById('hud')!.classList.toggle('fortaleza',modoFuerte);
  if(!modoFuerte)setMenuBackground();
  const maps = MAPAS.map((m) => {
    const best = Math.max(...NIVELES.map((l) => progress.stars(m.id, l.n)));
    return `<button class="mapcard ${m.id === sel.mapa ? 'on' : ''}" data-map="${m.id}" aria-pressed="${m.id === sel.mapa}">
      ${postalMapa(m.id)}<b class="glyph-label">${icon(mapIcons[m.id] ?? 'radio')} ${m.nombre}</b><small>${m.entradas.length} entradas${best ? " · " + best + "/3 estrellas" : ""}</small></button>`;
  }).join('');
  const cur = MAPAS.find((m) => m.id === sel.mapa)!;
  const levels = NIVELES.map((l) => {
    const open = progress.unlocked(cur.id, l.n);
    const rec = progress.get(cur.id, l.n);
    const st = progress.stars(cur.id, l.n);
    const sub = !open
      ? `Consigue ${progress.NEEDED[l.n]} ${progress.NEEDED[l.n] === 1 ? 'estrella' : 'estrellas'} en ${NIVELES[l.n - 2].nombre}`
      : rec.win
        ? '¡Superado! 30/30'
        : rec.best
          ? `Récord: oleada ${rec.best}`
          : l.descripcion;
    return `<button class="lvl ${l.n === sel.nivel ? 'on' : ''} ${open ? '' : 'locked'}" data-lvl="${l.n}" aria-pressed="${l.n === sel.nivel}" ${open ? '' : 'disabled'}>
      <b class="glyph-label">${icon(open ? 'escudo' : 'candado')} ${l.nombre}</b><span class="stars">${progress.starText(st)}</span><small>${sub}</small></button>`;
  }).join('');
  const s = hud.screen(modoFuerte?menuFuerte(sel,online):`
    <div class="card panel wide" data-zona="${cur.id}">
      <div class="sintonia">
      <header class="caratula"><div class="onda">${icon('radio')} 98.6 MHz &ensp; / &ensp; FM</div>
      <h1>ÚLTIMA <span>SEÑAL</span></h1>
      <div class="sub">Defiende la radio durante ${CONFIG.oleadas.total} oleadas. Construye defensas y mejora tu equipo entre ataques.</div></header>
      <section class="mission-launch" aria-label="Entrada a la misión">
        <p class="selection-summary"><strong>${cur.nombre}</strong> · ${NIVELES[sel.nivel-1].nombre}</p>
        <div class="launch-buttons"><button class="btn" id="local">Jugar en local</button><button class="btn alt" id="host">${icon('equipo')} Crear sala con este mapa</button></div>
        <div class="join"><input id="code" maxlength="5" placeholder="CÓDIGO" autocomplete="off" spellcheck="false" /><button class="btn alt" id="join">Unirse</button></div>
        <div class="note" id="msg" role="status" style="color:var(--danger)"></div>
      </section>
      <div class="conexion">${online ? 'Cooperativo en línea' : 'Cooperativo local · Abre otra pestaña de este navegador para unirte.'}</div>
      <button id="modo-fuerte" class="btn alt">⚡ La Última Horda · Defender el fuerte</button>
      <div class="complementos"></div></div>
      <section class="misiones">
      <div class="label">Elegir mapa</div>
      <div class="maps">${maps}</div>
      <div class="mapdesc mission-brief">${missionPlan(cur.id, minimap(cur.id))}
        <div><b>${cur.nombre}</b><p>${cur.descripcion}</p><p><strong>Consejo táctico</strong> · ${mapTactics[cur.id]}</p>${cur.id==='emisora' ? '<p><strong>Solo en el Patio</strong> · Baliza de desvío, alijo entre oleadas y Lanzador desde la cuarta.</p>' : ''}</div></div>
      <div class="label">Nivel</div>
      <div class="levels">${levels}</div>
      <div class="stars-help">1 estrella: oleada 10 · 2: oleada 20 · 3: las 30. Las estrellas desbloquean el siguiente nivel.</div>
      ${import.meta.env.DEV ? reboteMenu() : ''}
      </section>
    </div>`);
  s.querySelector('#modo-clasico')?.addEventListener('click',()=>elegirModo(false));
  s.querySelector('#modo-fuerte')?.addEventListener('click',()=>elegirModo(true));
  if (message) {
    // Al volver a un menú largo, anunciar el motivo arriba. #msg sigue disponible para el formulario.
    const reason=document.createElement('p');
    reason.id='menu-reason';
    reason.className='note';
    reason.tabIndex=-1;
    reason.setAttribute('role','status');
    s.querySelector('h1')!.after(reason);
    reason.textContent=message;
    reason.focus();
  }
  for (const b of s.querySelectorAll<HTMLElement>('.mapcard'))
    b.addEventListener('click', () => {
      sel.mapa = b.dataset.map!;
      saveSel();
      showMenu();
      document.querySelector<HTMLButtonElement>('.mapcard[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
  for (const b of s.querySelectorAll<HTMLElement>('.lvl'))
    b.addEventListener('click', () => {
      sel.nivel = Number(b.dataset.lvl);
      saveSel();
      showMenu();
      document.querySelector<HTMLButtonElement>('.lvl[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
  const msg = s.querySelector<HTMLElement>('#msg')!;
  const code = s.querySelector<HTMLInputElement>('#code')!;
  code.addEventListener('input', () => (code.value = normalizeCode(code.value)));
  const localButton = s.querySelector<HTMLButtonElement>('#local')!;
  localButton.addEventListener('click', async () => {
    localButton.disabled = true;
    msg.textContent = 'Preparando la misión…';
    try {
      const physics = await loadPhysics();
      if (localButton.isConnected) start(new LocalSession(currentConfig(), physics));
    } catch {
      localButton.disabled = false;
      msg.textContent = 'No se pudo cargar la física. Reintenta para entrar en la partida.';
    }
  });
  if (import.meta.env.DEV) {
    for (const carril of ['norte', 'sur'] as const) {
      const boton=s.querySelector<HTMLButtonElement>('#rebote-'+carril);
      boton?.addEventListener('click',()=>void abrirRebote(carril,boton));
      const host=s.querySelector<HTMLButtonElement>('#rebote-host-'+carril);
      if(host)host.onclick=()=>void abrirSalaRebote(s,host,carril);
    }
    const form=s.querySelector<HTMLFormElement>('#rebote-join-form');
    if(form){
      const campo=form.querySelector<HTMLInputElement>('#rebote-code')!;
      campo.oninput=()=>{campo.value=normalizeCode(campo.value);};
      form.onsubmit=e=>{e.preventDefault();void abrirSalaRebote(s,form.querySelector<HTMLButtonElement>('#rebote-join')!,null,campo.value);};
    }
  }
  s.querySelector('#host')!.addEventListener('click', async () => {
    const room = newRoomCode();
    msg.style.color = 'var(--muted)';
    msg.textContent = 'Creando sala…';
    const t = makeTransport(room);
    let physics: PhysicsFactory;
    try {
      physics = await loadPhysics();
      if (!msg.isConnected) return;
      await t.connect();
      if (!msg.isConnected) { t.close(); return; }
    } catch (e) {
      msg.style.color = 'var(--danger)';
      msg.textContent = `No se pudo crear la sala: ${(e as Error).message}`;
      return;
    }
    const host = new HostSession(t, room, roomPeerId(room), currentConfig(), { lobby:true, physics });
    host.onPeerChange = (c) => hud.toast(c ? 'Tu compañero se ha unido' : 'Tu compañero se ha ido');
    start(host);
  });
  const doJoin = async () => {
    const room = normalizeCode(code.value);
    if (room.length !== 5) {
      msg.textContent = 'El código tiene 5 caracteres.';
      return;
    }
    msg.style.color = 'var(--muted)';
    msg.textContent = 'Buscando la sala…';
    try {
      const guest = await GuestSession.join(makeTransport(room), room, roomPeerId(room));
      guest.onHandoff=async take=>{
        try {
          const physics=await loadPhysics();
          if(session!==guest) return;
          const successor=take(physics);
          successor.onPeerChange=c=>hud.toast(c?'Tu compañero se ha unido':'Tu compañero se ha ido');
          start(successor,true);
          hud.toast('Has heredado la sala. Conservas la partida y el código.');
        } catch { if(session===guest) guest.onLost?.(); }
      };
      guest.onLost = () => {
        session?.dispose();
        session = null;
        patioPanel?.dispose(); patioPanel=null;
        showMenu('Se ha perdido la conexión con el anfitrión.');
      };
      start(guest);
    } catch (e) {
      const m = (e as Error).message;
      msg.style.color = 'var(--danger)';
      msg.textContent = m === 'llena' ? 'Esa sala ya tiene dos jugadores.' : m === 'no-encontrada' ? 'No hay ninguna sala con ese código.' : m === 'incompatible' ? 'La sala usa otra versión. Abrid ambos la misma versión del juego.' : `Error: ${m}`;
    }
  };
  s.querySelector('#join')!.addEventListener('click', doJoin);
  code.addEventListener('keydown', (e) => e.key === 'Enter' && doJoin());
}

hud.onEquipo = tecla=>{if(session&&!paused&&!session.lobby&&!endShown)input.pressed.push(tecla)};
hud.onPick = (id) => session?.send({ t: 'mejora', slot: session.mySlot, id });

let paused=false, waitingLobby=false;
let rankingRunId:string|null=null;
// Identidad de sesión, no bandera global: volver al menú no contamina campaña.
let demostracion: Session | undefined;
const sinRegistro = (s:Session|null) => !!s?.game.cfg.fuerte || import.meta.env.DEV && !!s && (s===demostracion || s===reboteDev);
function newRankingRun() {
  const api=globalThis.crypto;
  if (!api?.getRandomValues) return null;
  if (typeof api.randomUUID==='function') return api.randomUUID();
  const b=api.getRandomValues(new Uint8Array(16));
  b[6]=(b[6] & 15) | 64;
  b[8]=(b[8] & 63) | 128;
  const h=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
  return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');
}
const neutralInput = () => ({ mx:0,my:0,aim:yaw,shoot:false,weapon });

function leaveToMenu() {
  const prior=session;
  session=null;
  patioPanel?.dispose(); patioPanel=null;
  prior?.dispose();
  if(import.meta.env.DEV){reboteDev=null;visualRebote?.dispose();visualRebote=null;}
  showMenu();
}

function resume() {
  paused=false;
  hud.screen(null);
}

function togglePause() {
  if (!session || endShown || session.lobby) return;
  if (paused) {
    resume();
  } else {
    paused=true;
    shortPress=0;
    input.unlock();
    input.setPlaying(false);
    hud.showPause(!(session instanceof LocalSession), resume, leaveToMenu);
  }
}
hud.onPause=togglePause;
function toggleDismantle() {
  if (!session || paused || waitingLobby || session.game.state.phase !== 'preparacion' || (import.meta.env.DEV&&reboteDev)) return;
  selected = selected === 'desmontar' ? null : 'desmontar';
}
hud.onDismantle = toggleDismantle;

function toggleView() {
  if (!session || endShown || paused || session.lobby) return;
  view = view === 'fps' ? 'top' : 'fps';
  if (view === 'top') input.unlock();
}
hud.onToggleView = toggleView;

function start(sess: Session, heredada=false) {
  stride.reset();
  shortPress=0;
  session?.dispose();
  session = sess;
  if(import.meta.env.DEV){if(sess!==reboteDev)reboteDev=null;visualRebote?.dispose();visualRebote=null;}
  patioPanel?.dispose();
  document.getElementById('hud')!.classList.toggle('fortaleza',sess.game.cfg.fuerte);
  patioPanel=sess.game.cfg.patio&&!sess.game.cfg.fuerte ? new PatioPanel(document.querySelector<HTMLElement>('.readout')!,
    {onBaliza:seleccionaBaliza,onClaim:eligeAlijo}) : null;
  paused=false;
  waitingLobby=!!sess.lobby;
  if (!heredada) rankingRunId=sinRegistro(sess)?null:newRankingRun();
  input.unlock();
  view = 'fps';
  orientOnSpawn = true;
  selected = null;
  weapon = sess.game.cfg.fuerte ? 'metralleta' : 'pistola';
  ultimaArma=weapon;
  yaw = -Math.PI / 2;
  pitch = OPENING_PITCH;
  lastBuildCell = -1;
  lastPhase = '';
  const retoInicial=import.meta.env.DEV?vistaRebote():null;
  hud.setMissionConfig(sess.game.cfg,retoInicial?{lane:retoInicial.carril}:undefined);
  renderer.setMap(sess.game.cfg,import.meta.env.DEV&&!!reboteDev);
  renderer.localId = sess.myId;
  renderer.localSlot = sess.mySlot;
  endShown = false;
  renderer.clearTransient();
  hud.screen(null);
  sess.onBuildResult = (ok, reason) => {
    if (!ok && reason) hud.toast('No se colocó: ' + reasonText(reason));
  };
  if (!waitingLobby) hud.banner(import.meta.env.DEV&&reboteDev?'INTERCEPTA EL SALTO':sess.game.cfg.fuerte?'¡A DEFENDER!':'PREPARAD LA DEFENSA');
}

async function abrirRebote(carril:'norte'|'sur',boton:HTMLButtonElement){
  if(!import.meta.env.DEV)return;
  boton.disabled=true;
  const origen=session;
  try{
    const [{ReboteSession},{ReboteVisual},physics]=await Promise.all([import('./dev/reboteSession'),import('./dev/reboteVisual'),loadPhysics()]);
    if(!boton.isConnected||origen!==session)return;
    const ensayo=new ReboteSession(carril,physics);
    reboteDev=ensayo;start(ensayo);
    visualRebote=new ReboteVisual(renderer.scene,id=>renderer.anclaLanzadorEnsayo(id));
    view='top'; // La preparación empieza con las dos posiciones visibles. C vuelve a primera persona.
  }catch{
    if(boton.isConnected){boton.disabled=false;hud.toast('No se pudo abrir el reto local. Reintenta.');}
  }
}

function idRebote(room:string){
  const key='ultima-senal:rebote-peer:'+room;
  try{
    const id=sessionStorage.getItem(key);
    if(id&&/^[a-z0-9]{1,32}$/.test(id))return id;
    const nuevo=newPeerId();sessionStorage.setItem(key,nuevo);return nuevo;
  }catch{return newPeerId();}
}
async function abrirSalaRebote(panel:HTMLElement,boton:HTMLButtonElement,carril:CarrilReto|null,codigo=''){
  if(!import.meta.env.DEV)return;
  const msg=panel.querySelector<HTMLElement>('#rebote-msg')!;
  const room=carril?newRoomCode():normalizeCode(codigo);
  if(room.length!==5){msg.textContent='Introduce el código de cinco caracteres de la sala de reto.';return;}
  if(panel.dataset.reboteAbriendo==='true')return;
  panel.dataset.reboteAbriendo='true';boton.disabled=true;msg.textContent=carril?'Creando sala de reto…':'Buscando sala de reto…';
  const t=new BroadcastTransport(room,'rebote-dev/1');
  const origen=session;
  const vigente=()=>boton.isConnected&&origen===session;
  try{
    const [{crearHostReto,unirseReto},{ReboteVisual}]=await Promise.all([import('./dev/reboteRed'),import('./dev/reboteVisual')]);
    if(!vigente()){t.close();return;}
    const entrar=(s:Session,heredada=false)=>{
      reboteDev=s;start(s,heredada);
      visualRebote=new ReboteVisual(renderer.scene,id=>renderer.anclaLanzadorEnsayo(id));
      view='top';
    };
    if(carril){
      const physics=await loadPhysics();
      if(!vigente()){t.close();return;}
      await t.connect();
      if(!vigente()){t.close();return;}
      const host=crearHostReto(t,room,idRebote(room),carril,physics);
      host.onPeerChange=c=>hud.toast(c?'El compañero se ha unido al reto':'El compañero ha salido');
      entrar(host);
    }else{
      const guest=await unirseReto(t,room,idRebote(room));
      if(!vigente()){guest.dispose();return;}
      guest.onHandoff=async take=>{
        try{
          const physics=await loadPhysics();
          if(session!==guest)return;
          const host=take(physics);
          entrar(host,true);
          hud.toast('Has heredado el reto. Se conservan el código y el intento.');
        }catch{if(session===guest)guest.onLost?.();}
      };
      guest.onLost=()=>{if(session===guest){leaveToMenu();hud.toast('Se perdió la sala del reto.');}};
      entrar(guest);
    }
  }catch{
    t.close();
    if(vigente())msg.textContent='No hay una sala de reto compatible con ese código en este navegador.';
  }finally{if(boton.isConnected){boton.disabled=false;delete panel.dataset.reboteAbriendo;}}
}

function estadoRebote(s:ReboteVista){
  switch(s.resultado){
    case 'preparacion': return 'Carril '+s.carril+' · 4 + clic: barricada en la marca · '+
      (s.bobina?'Bobina armada':'B: armar Bobina (20 chatarra)')+' · Enter: empezar · C: vista';
    case 'aproximacion': return 'La pareja se acerca a la barrera. Pulsa Q para volver a la pistola.';
    case 'aviso': return 'Aviso: ¡interrumpe al Rebotador ahora!';
    case 'vuelo': return 'Corredor en el aire';
    case 'retorno': return 'Bobina gastada: corredor de vuelta';
    case 'interrumpido': return 'Salto interrumpido';
    case 'interceptado': return 'Salto interceptado';
    case 'escapado': return 'El corredor cruzó la defensa';
    case 'sinOcasion': return 'No hubo un salto legal';
  }
}

function presentarRebote(reto:ReboteVista,st:GameState){
  if(!import.meta.env.DEV)return;
  const arco=st.ensayoRebote?.arco;
  if(arco)renderer.alturaEnsayo(arco.pasajero,poseRebote(arco).altura);
  visualRebote?.update(st,{objetivo:{x:9,y:reto.carril==='norte'?8:12},bobina:reto.bobina,lanzador:reto.idLanzador});
}
function cerrarRebote(s:ReboteVista){
  if(!import.meta.env.DEV)return;
  input.unlock();
  paused=false;
  const ganaste=s.resultado==='interrumpido'||s.resultado==='interceptado';
  const panel=hud.screen(`
    <div class="card panel">
      <h1>${estadoRebote(s)}</h1>
      <p class="sub">Carril ${s.carril}. Este reto local no registra progreso ni ranking.</p>
      ${s.red?'':'<button class="btn" id="rebote-repetir">Reintentar</button>'}
      <button class="btn alt" id="rebote-menu">Menú principal</button>
    </div>`,ganaste?'victoria':'derrota');
  const repetir=panel.querySelector<HTMLButtonElement>('#rebote-repetir');
  if(repetir)repetir.onclick=()=>void abrirRebote(s.carril,repetir);
  panel.querySelector<HTMLButtonElement>('#rebote-menu')!.onclick=leaveToMenu;
}


function showEnd(victory: boolean) {
  if (!session) return;
  input.unlock();
  const st = session.game.state;
  paused=false;
  const s = hud.screen(session.game.cfg.fuerte?resultadoFuerte(session.game.cfg,st):`
    <div class="card panel">
      <h1>${victory ? 'SEÑAL <span>A SALVO</span>' : 'SEÑAL <span style="color:var(--danger)">PERDIDA</span>'}</h1>
      <div class="sub">${victory ? `La radio aguantó las ${session.game.cfg.oleadas.total} oleadas.` : 'La radio ha caído.'}</div>
      <div class="stats">${cfgName(session.game.cfg)} · ${victory ? session.game.cfg.oleadas.total : st.wave} oleadas superadas · ${st.kills} abatidos</div>
      ${sinRegistro(session)?'<div class="note">Escenario local · sin progreso ni ranking.</div>':`<div class="endstars">${progress.starText(progress.stars(session.game.cfg.mapa.id, session.game.cfg.nivel))}</div>
      <div class="note">Récord en este nivel: oleada ${progress.get(session.game.cfg.mapa.id, session.game.cfg.nivel).best}</div>`}
      <button class="btn" id="again">Reiniciar partida</button>
      <button class="btn alt" id="menu">Menú principal</button>
    </div>`, victory ? 'victoria' : 'derrota');
  const rank=rankingRunId && finalRankingResult(rankingRunId,session.game.cfg,st,session.myId);
  if (rank) hud.attachRankingResult(rank);
  s.querySelector('#again')!.addEventListener('click', restart);
  s.querySelector('#menu')!.addEventListener('click', () => {
    session?.dispose();
    session = null;
    showMenu();
  });
}

function cfgName(cfg: GameConfig) {
  return `${cfg.mapa.nombre} (${NIVELES[cfg.nivel - 1].nombre})`;
}

/** Guarda lo conseguido y avisa de estrellas nuevas o niveles desbloqueados. */
function saveProgress(waves: number, win: boolean) {
  if (!session || sinRegistro(session)) return;
  const cfg = session.game.cfg;
  const r = progress.record(cfg.mapa.id, cfg.nivel, waves, win);
  if (r.gained > 0) hud.banner(`${progress.starText(r.stars)}`, 'good');
  if (r.unlockedNext) hud.toast(`Desbloqueado: nivel ${NIVELES[cfg.nivel].nombre} en ${cfg.mapa.nombre}`);
}

function observeProgress(phase: string, wave: number) {
  if (lastPhase === 'oleada' && phase === 'preparacion') {
    hud.banner(`OLEADA ${wave} SUPERADA`, 'good');
    saveProgress(wave, false);
  }
  if (lastPhase !== 'victoria' && phase === 'victoria') saveProgress(CONFIG.oleadas.total, true);
  lastPhase = phase;
}

function restart() {
  if (!session || (import.meta.env.DEV && reboteDev)) return;
  session.send({ t: 'reiniciar' });
}

// ---------- Bucle principal ----------
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const preferences = readPreferences();
  sfx.setVolume(preferences.volume);
  sfx.setMusicVolume(preferences.musicVolume);
  sfx.musica(paused || waitingLobby || document.hidden || session?.lobby ? null : session?.game.state.phase ?? null);

  if (session) {
    const activeSession=session;
    const lobby=activeSession.lobby;
    if (lobby) {
      input.setPlaying(false);
      activeSession.tick(dt,neutralInput()); // heartbeat; anfitrión no avanza la simulación
      if (session===activeSession && activeSession.lobby) {
        hud.showLobby({
          room:lobby.room,map:activeSession.game.cfg.mapa.nombre,mySlot:activeSession.mySlot,
          players:activeSession.game.state.players.map(p=>({slot:p.slot,ready:lobby.ready.includes(p.slot)})),
        }, ready=>activeSession.setLobbyReady?.(ready), leaveToMenu);
        renderer.prepareView('top');
        renderer.sync(activeSession.game.state,dt,activeSession.smooth);
      }
      renderer.render();
      input.endFrame();requestAnimationFrame(frame);return;
    }
    if (waitingLobby) {
      waitingLobby=false;
      hud.screen(null);
      hud.banner(import.meta.env.DEV&&reboteDev?'INTERCEPTA EL SALTO':'PREPARAD LA DEFENSA');
    }
    if (input.pressed.includes('p') || (paused && input.pressed.includes('escape'))) {
      togglePause();input.endFrame(); // no propagar teclas de pausa a controles de partida
    }
    if (paused) {
      patioPanel?.update({baliza:null,alijo:null});
      input.setPlaying(false);
      // En sala, no congelar latidos, fotos ni órdenes de quien sigue jugando.
      if (!(activeSession instanceof LocalSession)) {
        const events=activeSession.tick(dt,neutralInput());
        if (session===activeSession) {
          renderer.handleEvents(events);
          const st=activeSession.game.state, reto=import.meta.env.DEV?vistaRebote():null;
          renderer.sync(reto?st:(activeSession.visualState?.() ?? st),dt,reto?1:activeSession.smooth);
          if(reto){
            presentarRebote(reto,st);
            if(reto.terminado&&!endShown){endShown=true;cerrarRebote(reto);}
          }else{
            observeProgress(st.phase,st.wave);
            if((st.phase==='victoria'||st.phase==='derrota')&&!endShown){endShown=true;showEnd(st.phase==='victoria');}
          }
        }
      }
      renderer.render();
      input.endFrame();requestAnimationFrame(frame);return;
    }
    const game = session.game;
    const me = game.state.players.find((p) => p.id === session!.myId);
    if (me && orientOnSpawn) {
      yaw = openingHeading(game.map, me);
      if(game.cfg.fuerte){
        const puerta=game.map.gates.find(g=>g.lado===frente(game.cfg.mapa,game.state.wave,0,1));
        if(puerta)yaw=Math.atan2(puerta.y-me.y,puerta.x-me.x);
        pitch=-.245;
      }
      orientOnSpawn = false;
    }
    if (selected === 'desmontar' && game.state.phase !== 'preparacion') selected = null;
    const ensayo=import.meta.env.DEV?vistaRebote():null;
    const ended = ensayo ? ensayo.terminado : game.state.phase === 'victoria' || game.state.phase === 'derrota';

    // Teclas: 1-3 armas, 4-6 piezas, rueda para cambiar, C alterna cámara táctica y primera persona.
    const fuerte=game.cfg.fuerte;
    const orden:readonly (WeaponKind|PieceKind)[]=fuerte?ORDEN_FUERTE:SLOTS;
    const pickSlot = (i: number) => {
      const k = orden[(i + orden.length) % orden.length];
      shortPress=0;
      if(ensayo&&k!=='pistola'&&k!=='barricada')return;
      if ((WEAPON_ORDER as string[]).includes(k)||k==='metralleta'||k==='granada') {
        weapon = k as WeaponKind;
        if(k!=='granada')ultimaArma=weapon;
        selected = null;
      } else {selected = k as PieceKind;if(fuerte)weapon=ultimaArma;}
    };
    input.setPlaying(!ended);
    input.sampleDevices(dt,view==='fps',preferences.sensitivity);
    for (const k of input.pressed) {
      const n = Number(k);
      const oi = OFFER_KEYS.indexOf(k);
      if (oi >= 0 && game.state.offer?.[oi]) session.send({ t: 'mejora', slot: session.mySlot, id: game.state.offer[oi] });
      else if(fuerte&&(TECLAS_FUERTE as readonly string[]).includes(k))pickSlot((TECLAS_FUERTE as readonly string[]).indexOf(k));
      else if(fuerte&&k==='r'&&!ended)session.send({t:'recargar',slot:session.mySlot});
      else if (!fuerte && n >= 1 && n <= SLOTS.length) pickSlot(n - 1);
      else if (k === 'x') toggleDismantle();
      else if (k === 'q' || k === 'escape') {selected=null;if(fuerte)weapon=ultimaArma}
      else if (k === 'enter') {
        session.send({ t: 'listo', slot: session.mySlot });
        if(ensayo)selected=null;
      }
      else if (k === 'b' && ensayo && !ended) {
        if(ensayo.red){
          (session as ReboteConRed).comprarBobinaReto?.(ensayo.carril);
        }else hud.toast((session as ReboteSession).comprarBobina()?'Bobina armada':'No hay una compra de bobina disponible');
      }
      else if (k === 'b' && game.cfg.patio) seleccionaBaliza();
      else if (k === 'j' || k === 'k' || k === 'l') {
        const a = game.state.alijo;
        const o = a?.options[['j','k','l'].indexOf(k)];
        if (a && !a.chosen && o) eligeAlijo(a.wave,o.id);
      }
      else if (k === 'h') hud.toggleHelp();
      else if (k === 'm') hud.toast(sfx.toggleMute() ? 'Sonido apagado (M)' : 'Sonido encendido (M)');
      else if (k === 'v') showRoutes = !showRoutes;
      else if (k === 'c') toggleView();
      else if (k === 'r' && ended) restart();
    }
    if (input.wheel) {
      if(ensayo)pickSlot(SLOTS.indexOf(selected==='barricada'?'pistola':'barricada'));
      else pickSlot(orden.indexOf((selected === 'desmontar' || selected === 'baliza') ? weapon : selected ?? weapon) + input.wheel);
    }
    if (input.rightClicked){selected=null;if(fuerte)weapon=ultimaArma}

    const fps = view === 'fps';
    // En primera persona el primer clic solo captura el ratón.
    const { capture, clicked, held } = primary.read(fps, input.looking, input.primaryPress, input.useClick, input.useHeld);
    if (capture && !ended) input.lock();
    if (fps) {
      const sensitivity = SENS * preferences.sensitivity;
      yaw += input.look.dx * sensitivity;
      pitch = Math.max(-1.25, Math.min(1.1, pitch - input.look.dy * sensitivity));
    }

    const mv = input.move();
    if (me) renderer.setFirstPerson(me.x, me.y, yaw, pitch, stride.moving, preferences.reducedMotion, preferences.fov);
    renderer.prepareView(view);
    // Dónde apunta el jugador: en primera persona, el centro de la pantalla.
    const pick = fps ? renderer.pick(0, 0) : renderer.pick(input.mouseNdc.x, input.mouseNdc.y);
    const tipAt = fps ? { x: window.innerWidth / 2, y: window.innerHeight / 2 } : input.virtualAim
      ? { x:(input.mouseNdc.x+1)*window.innerWidth/2, y:(1-input.mouseNdc.y)*window.innerHeight/2 } : mouseScreen;

    let pistaTrampa = '';
    let shoot = false;
    if(selected || ended || capture || (fps && !input.looking))shortPress=0;
    if (selected && !ended) {
      const target = buildAim(selected === 'desmontar' && pick
        ? {x: pick.cx + .5, y: pick.cy + .5} : pick, me);
      // No imprimir una orden de colocar encima del aviso de captura.
      const showTip = !fps || input.looking;
      const occluded = fps && pick && target.state === 'target' && !game.map.staticBlocked(pick.cx, pick.cy)
        && renderer.buildOccluded(pick.x, pick.y);
      if (occluded) {
        renderer.setGhost(null, 0, 0, null);
        hud.tip(tipAt.x, tipAt.y, showTip ? 'Hay un obstáculo · busca línea de visión' : null, true, fps);
      } else if (pick && target.state === 'target') {
        if (selected === 'desmontar') {
          const block = game.canDismantle(session.mySlot, pick.cx, pick.cy);
          const piece = game.state.pieces[game.map.idx(pick.cx, pick.cy)];
          renderer.setGhost(piece?.kind ?? null, pick.cx, pick.cy, block);
          const text = block ? reasonText(block) : `${game.cfg.piezas[piece.kind].nombre} · recuperas ${game.dismantleRefund(pick.cx, pick.cy)} de chatarra`;
          hud.tip(tipAt.x, tipAt.y, showTip ? `${text} · ${rangeLabel(target.distance)}` : null, !!block, fps, 'desmontar');
          // Una pulsación por pieza: nunca desmontar por arrastre o repetición.
          if (clicked && !block) session.send({t:'desmontar',slot:session.mySlot,cx:pick.cx,cy:pick.cy});
        } else {
          const block = game.canBuild(selected, pick.cx, pick.cy);
          renderer.setGhost(selected, pick.cx, pick.cy, block);
          if (!block && showTip && game.state.phase === 'preparacion' && !game.state.offer)
            pistaTrampa = guiaTrampas(game, selected, pick.cx, pick.cy);
          const piece = game.cfg.piezas[selected];
          const text = block ? reasonText(block) : `${piece.nombre} · ${piece.coste} chatarra`;
          hud.tip(tipAt.x, tipAt.y, showTip ? `${text} · ${rangeLabel(target.distance)}` : null, !!block, fps);
          const cell = pick.cy * game.map.w + pick.cx;
          if (clicked || (held && cell !== lastBuildCell)) {
            lastBuildCell = cell;
            if (game.map.inside(pick.cx, pick.cy)) session.send({ t: 'construir', slot: session.mySlot, kind: selected, cx: pick.cx, cy: pick.cy });
          }
        }
      } else {
        renderer.setGhost(null, 0, 0, null);
        const text = target.state === 'too-far' ? 'Acércate · ' + rangeLabel(target.distance)
          : target.state === 'waiting' ? 'Esperando posición del jugador'
          : fps ? 'Mira al suelo · alcance ' + BUILD_REACH + ' casillas' : 'Apunta al terreno';
        hud.tip(tipAt.x, tipAt.y, showTip ? text : null, true, fps);
      }
    } else {
      renderer.setGhost(null, 0, 0, null);
      hud.tip(0, 0, null, false);
      if(clicked)shortPress=fuerte ? .134 : session.mySlot===1 ? 1/INPUT_HZ : FIXED_DT;
      shoot = held || shortPress>0;
      shortPress=Math.max(0,shortPress-dt);
    }
    if (!held) lastBuildCell = -1;

    // Las teclas conservan los ejes de pantalla en táctica y los del jugador en FPS.
    const ground = tacticalMove(mv.x, mv.y);
    let mx = ground.x;
    let my = ground.y;
    let aim = me?.aim ?? 0;
    if (fps) {
      const f = { x: Math.cos(yaw), y: Math.sin(yaw) };
      const r = { x: -f.y, y: f.x };
      mx = f.x * -mv.y + r.x * mv.x;
      my = f.y * -mv.y + r.y * mv.x;
      aim = yaw;
    } else if (me && pick) {
      aim = Math.atan2(pick.y - me.y, pick.x - me.x);
      yaw = aim; // al volver a primera persona, miras hacia donde apuntabas
    }
    const prevX = me?.x ?? 0, prevY = me?.y ?? 0;
    const alcanceGranada=weapon==='granada'&&me ? (pick ? Math.hypot(me.x-pick.x,me.y-pick.y):game.cfg.armas.granada.alcance):undefined;
    renderer.construyendo=fuerte&&!!selected;
    renderer.asedio?.predecir(me,aim,!selected&&alcanceGranada!==undefined?alcanceGranada:null,
      selected==='mina'&&pick&&me&&Math.hypot(me.x-pick.x,me.y-pick.y)<=BUILD_REACH ? pick.cx : undefined,pick?.cy);
    const events: GameEvent[] = session.tick(dt, { mx, my, aim, shoot, weapon, alcanceGranada });
    if (me) renderer.setFirstPerson(me.x, me.y, yaw, pitch, stride.observe(dt, mv.x !== 0 || mv.y !== 0, me.x - prevX, me.y - prevY), preferences.reducedMotion, preferences.fov);

    if (debugLog) for (const ev of events) if (ev.t !== 'disparo' || ev.weapon === 'bazuca') debugLog.push(ev);
    for (const ev of events) {
      if (ev.t === 'disparo' && ev.slot === session.mySlot) {
        if(ev.hit)hud.hit();
        if(fuerte){shortPress=0;if(ev.weapon==='granada'&&weapon==='granada')weapon=ultimaArma}
      }
      if(ev.t==='racha')hud.toast('¡Racha!  +'+ev.cantidad+' granada'+(ev.cantidad>1?'s':'')+' · +'+ev.cantidad*10+' chatarra');
      if(ev.t==='jefe'){
        if(ev.estado==='llega')hud.banner('EL FARERO','boss');
        if(ev.estado==='aturdido')hud.toast('¡Golpe interrumpido! Dispara ahora.');
        if(ev.estado==='cae')hud.toast('¡El Farero ha caído!');
      }
      if (ev.t === 'avisoLanzador') hud.toast('¡Lanzador preparando el salto! Un impacto lo interrumpe.');
      if (ev.t === 'oleada' && !ensayo) hud.banner(ev.jefe ? `OLEADA ${ev.n} · LLEGA UNA HORDA` : `OLEADA ${ev.n}`, ev.jefe ? 'boss' : '');
      if (ev.t === 'mejora') hud.toast(`${ev.slot < 0 ? 'Mejora automática' : ev.slot === session.mySlot ? 'Mejora' : 'Tu compañero eligió'}: ${game.cfg.mejoras[ev.id].nombre}`);
      if (ev.t === 'desmontado') {
        const who = ev.slot === session.mySlot ? 'Has desmontado' : 'Tu compañero ha desmontado';
        hud.toast(`${who}: ${game.cfg.piezas[ev.kind].nombre} · +${ev.refund} chatarra`);
      }
      if (ev.t === 'construido') {
        const name = game.cfg.piezas[ev.kind].nombre;
        hud.toast(ev.slot === session.mySlot ? 'Colocada: ' + name : 'Tu compañero ha colocado: ' + name);
      }
      if (ev.t === 'sinMunicion' && ev.slot === session.mySlot) {
        hud.toast(`Sin munición · ${CONFIG.armas[weapon].nombre}. Se repone entre oleadas.`);
        if(fuerte){shortPress=0;weapon=ultimaArma='metralleta'}
      }
    }
    const st = game.state;
    const retoActual=import.meta.env.DEV?vistaRebote():null;
    if (retoActual) {
      if(retoActual.terminado&&!endShown){endShown=true;cerrarRebote(retoActual);}
    } else {
      observeProgress(st.phase,st.wave);
      if ((st.phase === 'victoria' || st.phase === 'derrota') && !endShown) {
        endShown = true;
        showEnd(st.phase === 'victoria');
      } else if (st.phase !== 'victoria' && st.phase !== 'derrota' && endShown) {
        // Reinicio confirmado: nueva partida y misma perspectiva que al entrar en sala.
        rankingRunId=sinRegistro(session)?null:newRankingRun();
        view = 'fps';
        orientOnSpawn = true;
        pitch = OPENING_PITCH;
        selected = null;
        weapon = game.cfg.fuerte?'metralleta':'pistola';ultimaArma=weapon;
        lastBuildCell = -1;
        input.unlock();
        endShown = false;
        hud.screen(null);
        renderer.clearTransient();
        hud.banner('PREPARAD LA DEFENSA');
      }

    }

    // Ruta prevista del zombi común desde cada puerta.
    const routes = game.map.gates.map((gt) => game.predictRoute('comun', gt.x, gt.y));
    renderer.updateRoutes(routes, showRoutes && (st.phase === 'preparacion' || !!selected), `${st.gridVersion}-${Object.keys(st.pieces).length}`);

    renderer.handleEvents(events);
    const presentationYaw = fps ? yaw : TACTICAL_FORWARD;
    sfx.handle(events, st, session.mySlot, me, dt, presentationYaw);
    renderer.sync(retoActual?st:(session.visualState?.() ?? st), dt, retoActual?1:session.smooth);
    if(import.meta.env.DEV&&retoActual)presentarRebote(retoActual,st);
    hud.update(st, selected ?? weapon, me, dt, presentationYaw, pistaTrampa,view==='top');
    const a=st.alijo;
    patioPanel?.update({
      baliza:ended ? null : {cost:game.cfg.piezas.baliza.coste,selected:selected==='baliza',disabled:!game.isUnlocked('baliza')},
      alijo:a&&!a.chosen ? {id:a.wave,canClaim:session.mySlot===0,choices:a.options.map(o=>({kind:o.id,label:etiquetaAlijo(o)}))} : null,
      receipt:a?.chosen ? `Alijo recibido: ${ALIJO_NOMBRES[a.chosen]}` : undefined,
    });
    hud.net(retoActual?estadoRebote(retoActual):session.status());
    hud.view(fps, input.looking, !endShown);
  } else {
    input.setPlaying(false);
    if(modoFuerte){input.endFrame();requestAnimationFrame(frame);return}
    renderer.viewMode = 'top';
    renderer.sync({ ...idleState }, dt, 1);
    hud.view(false, false, false);
  }
  renderer.render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Estado vacío para el fondo del menú (con el mapa elegido).
let idleState = new LocalSession().game.state;
idleState.players = [];
function setMenuBackground() {
  const cfg = currentConfig();
  renderer.setMap(cfg);
  idleState = new LocalSession(cfg).game.state;
  idleState.players = [];
}

showMenu();
if (import.meta.env.DEV) {
  const url = new URL(location.href);
  const escenario = url.searchParams.get('escenario');
  if (escenario === 'subestacion' || escenario === 'bombeo') {
    url.searchParams.delete('escenario');
    history.replaceState(null,'',url);
    const bombeo = escenario === 'bombeo';
    const titulo = bombeo ? 'ESTACIÓN DE BOMBEO' : 'SUBESTACIÓN';
    const pista = bombeo ? 'Defiende el patio interior por dos flancos: oeste abajo y este arriba. Dos oleadas.'
                         : 'Dos acometidas al oeste, un cruce central y dos oleadas.';
    const panel=hud.screen(`<div class="card panel"><h1>${titulo}</h1><p>${pista} Escenario local sin ranking.</p><button class="btn" id="entrar-estacion">Defender la radio</button><button class="btn alt" id="salir-estacion">Menú principal</button></div>`);
    panel.querySelector('#salir-estacion')!.addEventListener('click',()=>showMenu());
    const entrar=panel.querySelector<HTMLButtonElement>('#entrar-estacion')!;
    entrar.addEventListener('click',async()=>{
      const config = bombeo ? import('./dev/bombeo').then(m=>m.configBombeo)
                            : import('./dev/subestacion').then(m=>m.configSubestacion);
      const [crear,physics]=await Promise.all([config,loadPhysics()]);
      if(!entrar.isConnected)return;
      demostracion=new LocalSession(crear(),physics);
      start(demostracion);
    },{once:true});
  }
}
requestAnimationFrame(frame);

// Acceso para depuración y pruebas automatizadas.
(window as unknown as { __us: unknown }).__us = {
  get session() {
    return session;
  },
  start: async () => start(new LocalSession(CONFIG, await loadPhysics())),
  showMenu,
  renderer,
  startLog() {
    debugLog = [];
    return debugLog;
  },
  get log() {
    return debugLog;
  },
  setView(v: 'fps' | 'top') {
    view = v;
  },
  look(y: number, p: number) {
    yaw = y;
    pitch = p;
  },
  /** Posición en pantalla (px) del centro de una casilla. */
  cellToScreen(cx: number, cy: number) {
    const v = renderer.project(cx + 0.5, cy + 0.5);
    return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight };
  },
};

// API evaluable en la build servida desde cualquier subcarpeta. No expone el juego ni órdenes de red.
const ultimaSenal = {
  adelantar(segundos: number) {
    if(import.meta.env.DEV&&reboteDev)throw new Error('El reto de rebote usa el reloj real.');
    if (!(session instanceof LocalSession)) throw new Error('Adelantar solo está disponible en una partida local. No cambia una sala cooperativa.');
    const limite = performance.now() + 60;
    return adelantarSimulacion(session.game, segundos, () => performance.now() >= limite);
  },
};
declare global { interface Window { ultimaSenal: typeof ultimaSenal } }
window.ultimaSenal = ultimaSenal;

// En salida voluntaria se cede la autoridad. El navegador no garantiza entrega si se mata su proceso.
window.addEventListener('pagehide', e => { if (!e.persisted) session?.dispose(); });
