import './style.css';
import { CONFIG, type PieceKind, type WeaponKind } from './config';
import { Input } from './input';
import { Renderer } from './render/scene';
import { LocalSession, type Session } from './net/session';
import { HostSession } from './net/host';
import { GuestSession } from './net/guest';
import { newPeerId, newRoomCode, normalizeCode } from './net/protocol';
import { BroadcastTransport, type Transport } from './net/transport';
import { SupabaseTransport, supabaseConfigured } from './net/supabase';
import { Hud, OFFER_KEYS, SLOTS, WEAPON_ORDER, reasonText } from './ui/hud';
import type { GameEvent } from './sim/types';
import { YardMap } from './sim/grid';
import { Sfx } from './audio';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const hud = new Hud(document.getElementById('hud')!, CONFIG);
const input = new Input(canvas);
const renderer = new Renderer(canvas, new YardMap(CONFIG), CONFIG);

let session: Session | null = null;
const sfx = new Sfx();
for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, () => sfx.unlock());
let selected: PieceKind | null = null;
let weapon: WeaponKind = 'pistola';
let view: 'fps' | 'top' = 'fps';
let yaw = -Math.PI / 2;
let pitch = -0.12;
const BUILD_REACH = 7; // casillas: hasta dónde se puede construir en primera persona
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

function showMenu(message = '') {
  input.unlock();
  const s = hud.screen(`
    <div class="card panel">
      <h1>ÚLTIMA <span>SEÑAL</span></h1>
      <div class="sub">Defended la estación de radio durante ${CONFIG.oleadas.total} oleadas. Construid entre oleadas y elegid una mejora tras cada una.</div>
      <button class="btn" id="local">Jugar en local</button>
      <div class="label" style="margin:18px 0 6px">Cooperativo para dos</div>
      <button class="btn alt" id="host">Crear sala</button>
      <div class="join">
        <input id="code" maxlength="5" placeholder="CÓDIGO" autocomplete="off" spellcheck="false" />
        <button class="btn alt" id="join">Unirse</button>
      </div>
      <div class="note" id="msg" style="color:var(--danger)">${message}</div>
      <div class="note">${
        online
          ? 'Conexión online mediante Supabase Realtime.'
          : 'Supabase no está configurado: las salas solo conectan pestañas o ventanas de este mismo navegador. El README explica cómo activar el online.'
      }</div>
    </div>`);
  const msg = s.querySelector<HTMLElement>('#msg')!;
  const code = s.querySelector<HTMLInputElement>('#code')!;
  code.addEventListener('input', () => (code.value = normalizeCode(code.value)));
  s.querySelector('#local')!.addEventListener('click', () => start(new LocalSession()));
  s.querySelector('#host')!.addEventListener('click', async () => {
    const room = newRoomCode();
    msg.style.color = 'var(--muted)';
    msg.textContent = 'Creando sala…';
    const t = makeTransport(room);
    try {
      await t.connect();
    } catch (e) {
      msg.style.color = 'var(--danger)';
      msg.textContent = `No se pudo crear la sala: ${(e as Error).message}`;
      return;
    }
    const host = new HostSession(t, room, newPeerId());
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
      const guest = await GuestSession.join(makeTransport(room), room, newPeerId());
      guest.onLost = () => {
        session?.dispose();
        session = null;
        showMenu('Se ha perdido la conexión con el anfitrión.');
      };
      start(guest);
    } catch (e) {
      const m = (e as Error).message;
      msg.style.color = 'var(--danger)';
      msg.textContent = m === 'llena' ? 'Esa sala ya tiene dos jugadores.' : m === 'no-encontrada' ? 'No hay ninguna sala con ese código.' : `Error: ${m}`;
    }
  };
  s.querySelector('#join')!.addEventListener('click', doJoin);
  code.addEventListener('keydown', (e) => e.key === 'Enter' && doJoin());
}

hud.onPick = (id) => session?.send({ t: 'mejora', slot: session.mySlot, id });

function start(sess: Session) {
  session?.dispose();
  session = sess;
  selected = null;
  weapon = 'pistola';
  yaw = -Math.PI / 2;
  pitch = -0.12;
  renderer.localId = sess.myId;
  renderer.localSlot = sess.mySlot;
  endShown = false;
  renderer.clearTransient();
  hud.screen(null);
  sess.onBuildResult = (ok, reason) => {
    if (!ok && reason) hud.toast(reasonText(reason));
  };
  hud.banner('PREPARAD LA DEFENSA');
}

function showEnd(victory: boolean) {
  if (!session) return;
  input.unlock();
  const st = session.game.state;
  const s = hud.screen(`
    <div class="card panel">
      <h1>${victory ? 'SEÑAL <span>A SALVO</span>' : 'SEÑAL <span style="color:var(--danger)">PERDIDA</span>'}</h1>
      <div class="sub">${victory ? `La radio aguantó las ${CONFIG.oleadas.total} oleadas.` : 'La radio ha caído.'}</div>
      <div class="stats">Oleada ${Math.min(st.wave + 1, CONFIG.oleadas.total)} · ${st.kills} abatidos · radio ${Math.max(0, Math.ceil(st.radioHp))}/${st.radioMax}</div>
      <button class="btn" id="again">Reiniciar partida</button>
      <button class="btn alt" id="menu">Menú principal</button>
    </div>`);
  s.querySelector('#again')!.addEventListener('click', restart);
  s.querySelector('#menu')!.addEventListener('click', () => {
    session?.dispose();
    session = null;
    showMenu();
  });
}

function restart() {
  if (!session) return;
  session.send({ t: 'reiniciar' });
}

// ---------- Bucle principal ----------
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (session) {
    const game = session.game;
    const me = game.state.players.find((p) => p.id === session!.myId);
    const ended = game.state.phase === 'victoria' || game.state.phase === 'derrota';
    const fps = view === 'fps';
    renderer.viewMode = view;

    // Teclas: 1-3 armas, 4-6 piezas, rueda para cambiar, C para la vista cenital.
    const pickSlot = (i: number) => {
      const k = SLOTS[(i + SLOTS.length) % SLOTS.length];
      if ((WEAPON_ORDER as string[]).includes(k)) {
        weapon = k as WeaponKind;
        selected = null;
      } else selected = k as PieceKind;
    };
    for (const k of input.pressed) {
      const n = Number(k);
      const oi = OFFER_KEYS.indexOf(k);
      if (oi >= 0 && game.state.offer?.[oi]) session.send({ t: 'mejora', slot: session.mySlot, id: game.state.offer[oi] });
      else if (n >= 1 && n <= SLOTS.length) pickSlot(n - 1);
      else if (k === 'q' || k === 'escape') selected = null;
      else if (k === 'enter') session.send({ t: 'listo', slot: session.mySlot });
      else if (k === 'h') hud.toggleHelp();
      else if (k === 'm') hud.toast(sfx.toggleMute() ? 'Sonido apagado (M)' : 'Sonido encendido (M)');
      else if (k === 'v') showRoutes = !showRoutes;
      else if (k === 'c') {
        view = view === 'fps' ? 'top' : 'fps';
        if (view === 'top') input.unlock();
      } else if (k === 'r' && ended) restart();
    }
    if (input.wheel) pickSlot(SLOTS.indexOf(selected ?? weapon) + input.wheel);
    if (input.rightClicked) selected = null;

    // En primera persona el primer clic solo captura el ratón.
    let clicked = input.clicked;
    let held = input.mouseDown;
    if (fps && !input.looking) {
      if (clicked && !ended) input.lock();
      clicked = false;
      held = false;
    }
    if (fps) {
      yaw += input.look.dx * SENS;
      pitch = Math.max(-1.25, Math.min(1.1, pitch - input.look.dy * SENS));
    }

    // Dónde apunta el jugador: en primera persona, el centro de la pantalla.
    const pick = fps ? renderer.pick(0, 0) : renderer.pick(input.mouseNdc.x, input.mouseNdc.y);
    const tipAt = fps ? { x: window.innerWidth / 2, y: window.innerHeight / 2 } : mouseScreen;

    let shoot = false;
    if (selected && !ended) {
      const far = !pick || !me || Math.hypot(pick.x - me.x, pick.y - me.y) > BUILD_REACH;
      if (pick && !far) {
        const block = game.canBuild(selected, pick.cx, pick.cy);
        renderer.setGhost(selected, pick.cx, pick.cy, block);
        hud.tip(tipAt.x, tipAt.y, block ? reasonText(block) : `${CONFIG.piezas[selected].nombre} · ${CONFIG.piezas[selected].coste}`, !!block);
        const cell = pick.cy * game.map.w + pick.cx;
        if (clicked || (held && cell !== lastBuildCell)) {
          lastBuildCell = cell;
          if (game.map.inside(pick.cx, pick.cy)) session.send({ t: 'construir', slot: session.mySlot, kind: selected, cx: pick.cx, cy: pick.cy });
        }
      } else {
        renderer.setGhost(null, 0, 0, null);
        hud.tip(tipAt.x, tipAt.y, reasonText('lejos'), true);
      }
    } else {
      renderer.setGhost(null, 0, 0, null);
      hud.tip(0, 0, null, false);
      shoot = held;
    }
    if (!held) lastBuildCell = -1;

    // Movimiento: en primera persona, relativo a hacia dónde miras.
    const mv = input.move();
    let mx = mv.x;
    let my = mv.y;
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
    const events: GameEvent[] = session.tick(dt, { mx, my, aim, shoot, weapon });
    if (me) renderer.setFirstPerson(me.x, me.y, yaw, pitch, mv.x !== 0 || mv.y !== 0);

    if (debugLog) for (const ev of events) if (ev.t !== 'disparo' || ev.weapon === 'bazuca') debugLog.push(ev);
    for (const ev of events) {
      if (ev.t === 'oleada') hud.banner(ev.jefe ? `OLEADA ${ev.n} · LLEGA UNA HORDA` : `OLEADA ${ev.n}`, ev.jefe ? 'boss' : '');
      if (ev.t === 'mejora') hud.toast(`${ev.slot < 0 ? 'Mejora automática' : ev.slot === session.mySlot ? 'Mejora' : 'Tu compañero eligió'}: ${CONFIG.mejoras[ev.id].nombre}`);
      if (ev.t === 'construido' && ev.slot !== session.mySlot) hud.toast('Tu compañero ha construido');
      if (ev.t === 'sinMunicion' && ev.slot === session.mySlot) hud.toast(`Sin munición: ${CONFIG.armas[weapon].nombre}. Se recarga al superar la oleada.`);
    }
    const st = game.state;
    if (lastPhase === 'oleada' && st.phase === 'preparacion') hud.banner(`OLEADA ${st.wave} SUPERADA`, 'good');
    lastPhase = st.phase;
    if ((st.phase === 'victoria' || st.phase === 'derrota') && !endShown) {
      endShown = true;
      showEnd(st.phase === 'victoria');
    } else if (st.phase !== 'victoria' && st.phase !== 'derrota' && endShown) {
      // Reinicio confirmado.
      endShown = false;
      hud.screen(null);
      renderer.clearTransient();
      hud.banner('PREPARAD LA DEFENSA');
    }

    // Ruta prevista del zombi común desde cada puerta.
    const midGate = CONFIG.mapa.puertas[Math.floor(CONFIG.mapa.puertas.length / 2)];
    const routes = [game.predictRoute('comun', 0, midGate), game.predictRoute('comun', game.map.w - 1, midGate)];
    renderer.updateRoutes(routes, showRoutes && (st.phase === 'preparacion' || !!selected), `${st.gridVersion}-${Object.keys(st.pieces).length}`);

    renderer.handleEvents(events);
    sfx.handle(events, st, session.mySlot, me, dt);
    renderer.sync(st, dt, session.smooth);
    hud.update(st, selected ?? weapon, me, dt);
    hud.net(session.status());
    hud.view(fps, input.looking, !endShown);
  } else {
    renderer.viewMode = 'top';
    renderer.sync({ ...idleState }, dt, 1);
    hud.view(false, false, false);
  }
  renderer.render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Estado vacío para el fondo del menú.
const idleState = new LocalSession().game.state;
idleState.players = [];

showMenu();
requestAnimationFrame(frame);

// Acceso para depuración y pruebas automatizadas.
(window as unknown as { __us: unknown }).__us = {
  get session() {
    return session;
  },
  start: () => start(new LocalSession()),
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
