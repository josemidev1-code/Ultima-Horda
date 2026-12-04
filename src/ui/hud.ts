// Interfaz HTML superpuesta: vida de la radio, chatarra, oleada, piezas, controles y pantallas.
import type { GameConfig, PieceKind, UpgradeId, WeaponKind } from '../config';
import type { BuildBlock, GameState, PlayerState } from '../sim/types';

export const PIECE_ORDER: PieceKind[] = ['barricada', 'pinchos', 'ralentizador', 'torreta'];
/** Teclas para elegir cada carta de mejora. */
export const OFFER_KEYS = ['8', '9', '0'];
export const WEAPON_ORDER: WeaponKind[] = ['pistola', 'escopeta', 'bazuca'];
export const SLOTS: (WeaponKind | PieceKind)[] = [...WEAPON_ORDER, ...PIECE_ORDER];

const REASONS: Record<BuildBlock | 'lejos', string> = {
  fuera: 'Fuera de la zona',
  ocupado: 'Casilla ocupada',
  chatarra: 'Falta chatarra',
  fase: 'No se puede construir ahora',
  bloqueada: 'Aún no la tienes: sale como mejora',
  lejos: 'Demasiado lejos',
};
export const reasonText = (r: BuildBlock | 'lejos') => REASONS[r];

const waveTag = (cfg: GameConfig, n: number) => (n % cfg.oleadas.jefeCada === 0 ? ' · JEFE' : '');
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

export class Hud {
  private el: Record<string, HTMLElement> = {};
  private lastScrap = -1;
  private toastTimer = 0;
  private offerKey = '';
  /** Se llama al pulsar una carta de mejora con el ratón. */
  onPick?: (id: UpgradeId) => void;

  constructor(
    root: HTMLElement,
    private cfg: GameConfig,
  ) {
    root.innerHTML = `
      <div class="readout panel">
        <div class="brand"><span>ÚLTIMA SEÑAL</span><small id="freq">TX 98.6 MHz</small></div>
        <div class="row"><span class="label">Radio</span><b id="hpTxt"></b></div>
        <div class="bar" id="hpBar"><i id="hpFill"></i></div>
        <div class="row"><span class="label">Chatarra</span><b class="scrap" id="scrap"></b></div>
        <div class="row"><span class="label">Oleada</span><b id="wave"></b></div>
        <div class="row"><span class="label">Abatidos</span><b id="kills"></b></div>
      </div>
      <div class="phase panel" id="phase"></div>
      <div class="net panel hidden" id="net"></div>
      <div class="toast panel hidden" id="toast"></div>
      <div class="offer hidden" id="offer"></div>
      <div class="toolbar" id="toolbar"></div>
      <div class="help panel" id="help">
        <h4>Controles</h4>
        <kbd>W A S D</kbd> moverse · <kbd>Ratón</kbd> mirar<br/>
        <kbd>Clic izq.</kbd> disparar / colocar pieza<br/>
        <kbd>1</kbd> Pistola <kbd>2</kbd> Escopeta <kbd>3</kbd> Bazuca<br/>
        <kbd>4</kbd>-<kbd>7</kbd> piezas · <kbd>Rueda</kbd> cambiar<br/>
        <kbd>8</kbd> <kbd>9</kbd> <kbd>0</kbd> elegir mejora<br/>
        <kbd>Q</kbd>/<kbd>Clic der.</kbd> volver al arma<br/>
        <kbd>C</kbd> vista cenital para planear<br/>
        <kbd>Enter</kbd> listo para la oleada · <kbd>V</kbd> ruta zombi<br/>
        <kbd>M</kbd> sonido · <kbd>H</kbd> ocultar
        <div class="legend">
          <span><i class="swatch" style="background:#7d9a48"></i>Común</span>
          <span><i class="swatch" style="background:#d9cf6a"></i>Corredor</span>
          <span><i class="swatch" style="background:#8a3358"></i>Bruto</span>
          <span><i class="swatch" style="background:#b98a4e"></i>Hinchado</span>
        </div>
      </div>
      <div class="crosshair hidden" id="cross"><i></i><i></i><i></i><i></i></div>
      <div class="lockhint panel hidden" id="lockhint">Haz clic para controlar la cámara</div>
      <div class="tip hidden" id="tip"></div>
      <div id="banners"></div>
      <div class="screen hidden" id="screen"></div>
    `;
    for (const id of ['hpTxt', 'hpBar', 'hpFill', 'scrap', 'wave', 'kills', 'phase', 'net', 'toast', 'toolbar', 'help', 'tip', 'banners', 'screen', 'freq', 'cross', 'lockhint', 'offer'])
      this.el[id] = root.querySelector('#' + id)!;
    const short = (n: string) => n.replace('Trampa de ralentización', 'Ralentizador');
    this.el.toolbar.innerHTML = SLOTS.map((k, i) => {
      const isW = (WEAPON_ORDER as string[]).includes(k);
      const name = isW ? cfg.armas[k as WeaponKind].nombre : short(cfg.piezas[k as PieceKind].nombre);
      const sub = isW ? '' : `${cfg.piezas[k as PieceKind].coste} chatarra`;
      return `<div class="slot ${isW ? 'weapon' : ''}" data-k="${k}"><span class="key">${i + 1}</span><div class="name">${name}</div><div class="cost">${sub}</div></div>`;
    }).join('');
  }

  /** Mira central y aviso para capturar el ratón (solo en primera persona). */
  view(fps: boolean, locked: boolean, inGame: boolean) {
    this.el.cross.classList.toggle('hidden', !(fps && inGame));
    this.el.lockhint.classList.toggle('hidden', !(fps && inGame && !locked));
  }

  toggleHelp() {
    this.el.help.classList.toggle('hidden');
  }

  update(s: GameState, active: WeaponKind | PieceKind, me: PlayerState | undefined, dt: number) {
    const hp = Math.max(0, s.radioHp);
    const frac = hp / s.radioMax;
    this.el.hpTxt.textContent = `${Math.ceil(hp)} / ${s.radioMax}`;
    this.el.hpFill.style.width = `${frac * 100}%`;
    this.el.hpBar.classList.toggle('low', frac < 0.35);
    this.el.freq.textContent = frac > 0.5 ? 'TX 98.6 MHz' : frac > 0.2 ? 'TX 98.6 · INESTABLE' : 'TX ··· SEÑAL DÉBIL';
    if (s.scrap !== this.lastScrap) {
      this.el.scrap.textContent = String(s.scrap);
      if (s.scrap < this.lastScrap) {
        this.el.scrap.classList.remove('flash');
        void this.el.scrap.offsetWidth;
        this.el.scrap.classList.add('flash');
      }
      this.lastScrap = s.scrap;
    }
    const total = this.cfg.oleadas.total;
    this.el.wave.textContent = `${Math.min(s.wave + 1, total)} / ${total}`;
    this.el.kills.textContent = String(s.kills);

    const ph = this.el.phase;
    if (s.phase === 'preparacion') {
      ph.className = 'phase panel';
      const n = s.players.length;
      const ready = me && s.ready.includes(me.slot);
      const who = n > 1 ? ` · Listos ${s.ready.length}/${n}` : '';
      const next = waveTag(this.cfg, s.wave + 1);
      ph.innerHTML = `<div class="big">PREPARACIÓN ${fmt(s.phaseTimer)}</div><small>Oleada ${s.wave + 1}${next} en camino${who} · ${ready ? 'esperando a tu compañero' : 'Enter si estás listo'}</small>`;
    } else if (s.phase === 'oleada') {
      const left = s.zombies.length + s.spawnQueue.length;
      ph.className = `phase panel wave${(s.wave + 1) % this.cfg.oleadas.jefeCada === 0 ? ' boss' : ''}`;
      ph.innerHTML = `<div class="big">OLEADA ${s.wave + 1}${waveTag(this.cfg, s.wave + 1)}</div><small>Quedan ${left} zombis</small>`;
    } else {
      ph.className = 'phase panel hidden';
    }

    for (const slot of this.el.toolbar.querySelectorAll<HTMLElement>('.slot')) {
      const k = slot.dataset.k!;
      slot.classList.toggle('active', k === active);
      if (slot.classList.contains('weapon')) {
        const a = me?.ammo[k as WeaponKind] ?? -1;
        slot.querySelector('.cost')!.textContent = a < 0 ? '∞' : `${a} disparos`;
        slot.classList.toggle('poor', a === 0);
      } else {
        const req = this.cfg.piezas[k as PieceKind].requiere;
        const locked = !!req && !(s.upgrades[req] ?? 0);
        slot.classList.toggle('locked', locked);
        slot.classList.toggle('poor', !locked && s.scrap < this.cfg.piezas[k as PieceKind].coste);
        slot.querySelector('.cost')!.textContent = locked ? 'mejora' : `${this.cfg.piezas[k as PieceKind].coste} chatarra`;
      }
    }

    // Cartas de mejora: aparecen al acabar cada oleada; se elige una (o se aplica la primera al empezar).
    const offer = s.phase === 'preparacion' ? s.offer : null;
    const key = offer ? offer.join(',') : '';
    if (key !== this.offerKey) {
      this.offerKey = key;
      const o = this.el.offer;
      o.classList.toggle('hidden', !offer);
      if (offer) {
        o.innerHTML = `<div class="offer-title">Elige una mejora</div><div class="cards">${offer
          .map((id, i) => {
            const d = this.cfg.mejoras[id];
            const lv = s.upgrades[id] ?? 0;
            const pips = d.max > 1 ? `<div class="pips">${Array.from({ length: d.max }, (_, j) => `<i class="${j < lv ? 'on' : j === lv ? 'next' : ''}"></i>`).join('')}</div>` : '';
            return `<button class="upg" data-id="${id}"><span class="key">${OFFER_KEYS[i]}</span><b>${d.nombre}</b><small>${d.descripcion}</small>${pips}</button>`;
          })
          .join('')}</div><div class="offer-note">Si nadie elige, se aplica la primera al empezar la oleada.</div>`;
        for (const b of o.querySelectorAll<HTMLElement>('.upg')) b.addEventListener('click', () => this.onPick?.(b.dataset.id as UpgradeId));
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.classList.add('hidden');
    }
  }

  tip(screenX: number, screenY: number, text: string | null, bad: boolean) {
    const t = this.el.tip;
    if (!text) {
      t.classList.add('hidden');
      return;
    }
    t.className = `tip ${bad ? 'bad' : 'ok'}`;
    t.textContent = text;
    t.style.left = `${screenX}px`;
    t.style.top = `${screenY}px`;
  }

  toast(text: string) {
    this.el.toast.textContent = text;
    this.el.toast.classList.remove('hidden');
    this.toastTimer = 1.6;
  }

  banner(text: string, cls = '') {
    const b = document.createElement('div');
    b.className = `banner ${cls}`;
    b.textContent = text;
    this.el.banners.appendChild(b);
    setTimeout(() => b.remove(), 2300);
  }

  net(html: string | null) {
    this.el.net.classList.toggle('hidden', !html);
    if (html) this.el.net.innerHTML = html;
  }

  /** Muestra una pantalla modal. Devuelve el contenedor para engancharle eventos. */
  screen(html: string | null) {
    const s = this.el.screen;
    s.classList.toggle('hidden', !html);
    s.innerHTML = html ?? '';
    return s;
  }
}
