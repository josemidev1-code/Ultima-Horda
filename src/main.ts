import './style.css';
import { CONFIG, type PieceKind } from './config';
import { Input } from './input';
import { Renderer } from './render/scene';
import { LocalSession, type Session } from './net/session';
import { HostSession } from './net/host';
import { GuestSession } from './net/guest';
import { newPeerId, newRoomCode, normalizeCode } from './net/protocol';
import { BroadcastTransport, type Transport } from './net/transport';
import { SupabaseTransport, supabaseConfigured } from './net/supabase';
import { Hud, PIECE_ORDER, reasonText } from './ui/hud';
import type { GameEvent } from './sim/types';
import { YardMap } from './sim/grid';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const hud = new Hud(document.getElementById('hud')!, CONFIG);
const input = new Input(canvas);
const renderer = new Renderer(canvas, new YardMap(CONFIG), CONFIG);

let session: Session | null = null;
let selected: PieceKind | null = null;
let showRoutes = true;
let lastBuildCell = -1;
let endShown = false;
let mouseScreen = { x: 0, y: 0 };
canvas.addEventListener('mousemove', (e) => (mouseScreen = { x: e.clientX, y: e.clientY }));

// ---------- Menú principal ----------
const online = supabaseConfigured();
function makeTransport(room: string): Transport {
  return online ? new SupabaseTransport(room) : new BroadcastTransport(room);
}

function showMenu(message = '') {
  const s = hud.screen(`
    <div class="card panel">
      <h1>ÚLTIMA <span>SEÑAL</span></h1>
      <div class="sub">Defended la estación de radio durante tres oleadas.</div>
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

function start(sess: Session) {
  session?.dispose();
  session = sess;
  selected = null;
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
  const st = session.game.state;
  const s = hud.screen(`
    <div class="card panel">
      <h1>${victory ? 'SEÑAL <span>A SALVO</span>' : 'SEÑAL <span style="color:var(--danger)">PERDIDA</span>'}</h1>
      <div class="sub">${victory ? 'La radio aguantó las tres oleadas.' : 'La radio ha caído.'}</div>
      <div class="stats">Oleada ${Math.min(st.wave + 1, CONFIG.oleadas.length)} · ${st.kills} abatidos · radio ${Math.max(0, Math.ceil(st.radioHp))}/${CONFIG.radio.vida}</div>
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
    const pick = renderer.pick(input.mouseNdc.x, input.mouseNdc.y);
    const ended = game.state.phase === 'victoria' || game.state.phase === 'derrota';

    for (const k of input.pressed) {
      const n = Number(k);
      if (n >= 1 && n <= PIECE_ORDER.length) selected = PIECE_ORDER[n - 1];
      else if (k === 'q' || k === 'escape') selected = null;
      else if (k === 'enter') session.send({ t: 'listo' });
      else if (k === 'h') hud.toggleHelp();
      else if (k === 'v') showRoutes = !showRoutes;
      else if (k === 'r' && ended) restart();
    }
    if (input.rightClicked) selected = null;

    // Construcción: vista previa bajo el cursor y colocación al hacer clic.
    let shoot = false;
    if (selected && pick && !ended) {
      const block = game.canBuild(selected, pick.cx, pick.cy);
      renderer.setGhost(selected, pick.cx, pick.cy, block);
      hud.tip(mouseScreen.x, mouseScreen.y, block ? reasonText(block) : `${CONFIG.piezas[selected].nombre} · ${CONFIG.piezas[selected].coste}`, !!block);
      const cell = pick.cy * game.map.w + pick.cx;
      if (input.clicked || (input.mouseDown && cell !== lastBuildCell)) {
        lastBuildCell = cell;
        if (game.map.inside(pick.cx, pick.cy)) session.send({ t: 'construir', slot: session.mySlot, kind: selected, cx: pick.cx, cy: pick.cy });
      }
    } else {
      renderer.setGhost(null, 0, 0, null);
      hud.tip(0, 0, null, false);
      shoot = input.mouseDown;
    }
    if (!input.mouseDown) lastBuildCell = -1;

    const mv = input.move();
    const aim = me && pick ? Math.atan2(pick.y - me.y, pick.x - me.x) : (me?.aim ?? 0);
    const events: GameEvent[] = session.tick(dt, { mx: mv.x, my: mv.y, aim, shoot });

    for (const ev of events) {
      if (ev.t === 'oleada') hud.banner(`OLEADA ${ev.n}`);
      if (ev.t === 'construido' && ev.slot !== session.mySlot) hud.toast('Tu compañero ha construido');
    }
    const st = game.state;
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
    renderer.sync(st, dt, session.smooth);
    hud.update(st, selected, dt);
    hud.net(session.status());
  } else {
    renderer.sync({ ...idleState }, dt, 1);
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
  /** Posición en pantalla (px) del centro de una casilla. */
  cellToScreen(cx: number, cy: number) {
    const v = renderer.project(cx + 0.5, cy + 0.5);
    return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight };
  },
};
