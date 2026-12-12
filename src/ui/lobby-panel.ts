/** Vista del vestíbulo. No crea participantes, no adelanta el reloj ni confirma cambios por su cuenta. */
export interface LobbyView {
  room: string;
  map: string;
  mySlot: number;
  players: readonly { slot: number; ready: boolean; name?: string }[];
}

export function lobbyRows(s: LobbyView) {
  return [0, 1].map(slot => {
    const player = s.players.find(p => p.slot === slot);
    return {
      title: (slot === 0 ? 'Anfitrión' : 'Invitado') + (slot === s.mySlot ? ' · Tú' : ''),
      name: player?.name ?? '',
      presence: !player ? 'Sin conectar' : player.ready ? 'Listo' : 'No listo',
    };
  });
}
export function lobbyStatus(s: LobbyView) {
  const local = s.players.find(p => p.slot === s.mySlot);
  if (!local) return 'Conectando tu puesto…';
  const other = s.players.find(p => p.slot === 1 - s.mySlot);
  if (!other) return s.mySlot === 0 ? 'Comparte el código: tu compañero debe escribirlo en el menú y pulsar «Unirse».' : 'Esperando conexión con el anfitrión.';
  if (local.ready && other.ready) return 'Equipo listo. Esperando el inicio de la misión.';
  if (local.ready) return 'Listo. Falta la confirmación del ' + (other.slot === 0 ? 'anfitrión.' : 'invitado.');
  return 'Confirma cuando estés listo para defender la radio.';
}

export const lobbyMarkup = `<section class="card panel lobby-card">
  <div class="panel-tag">CANAL COOPERATIVO · 2 PUESTOS</div>
  <h1>VESTÍBULO DE <span>RADIO</span></h1>
  <div class="lobby-meta"><div><small>Código de sala</small><strong data-room></strong></div>
    <div><small>Mapa de la misión</small><strong data-map-name></strong></div></div>
  <ul class="lobby-roster" aria-label="Jugadores conectados y disponibilidad">
    ${[0, 1].map(slot => `<li data-slot="${slot}"><div><b data-title></b><small data-player></small></div><strong data-presence></strong></li>`).join('')}
  </ul>
  <p class="panel-lead" data-lobby-status role="status" aria-live="polite"></p>
  <button class="btn" type="button" id="lobbyReady"></button>
  <button class="btn alt" type="button" id="leaveLobby">Salir del vestíbulo</button>
</section>`;

function setText(el: Element, value: string) {
  if (el.textContent !== value) el.textContent = value;
}
export class LobbyPanel {
  private snapshot = '';
  private toggle?: (ready: boolean) => void;
  private leave?: () => void;
  private nextReady = false;
  private readyButton: HTMLButtonElement;
  constructor(private root: HTMLElement) {
    this.readyButton = root.querySelector<HTMLButtonElement>('#lobbyReady')!;
    this.readyButton.addEventListener('click', () => this.toggle?.(this.nextReady));
    root.querySelector('#leaveLobby')!.addEventListener('click', () => this.leave?.());
    this.readyButton.focus({ preventScroll: true });
  }
  update(s: LobbyView, toggle: (ready: boolean) => void, leave: () => void) {
    this.toggle = toggle;
    this.leave = leave;
    const key = JSON.stringify([s.room, s.map, s.mySlot, s.players]);
    if (this.snapshot === key) return;
    this.snapshot = key;
    // Datos externos como el alias nunca entran en innerHTML.
    setText(this.root.querySelector('[data-room]')!, s.room);
    setText(this.root.querySelector('[data-map-name]')!, s.map);
    lobbyRows(s).forEach((player, slot) => {
      const row = this.root.querySelector<HTMLElement>('[data-slot="' + slot + '"]')!;
      row.dataset.status = player.presence;
      setText(row.querySelector('[data-title]')!, player.title);
      setText(row.querySelector('[data-player]')!, player.name);
      setText(row.querySelector('[data-presence]')!, player.presence);
    });
    setText(this.root.querySelector('[data-lobby-status]')!, lobbyStatus(s));
    const me = s.players.find(p => p.slot === s.mySlot);
    this.nextReady = !me?.ready;
    this.readyButton.disabled = !me;
    this.readyButton.setAttribute('aria-pressed', String(!!me?.ready));
    setText(this.readyButton, !me ? 'Conectando…' : me.ready ? 'Listo · Cambiar a no listo' : 'Marcarme listo');
  }
}
