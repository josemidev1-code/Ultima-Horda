// Interfaz HTML superpuesta: vida de la radio, chatarra, oleada, piezas, controles y pantallas.
import type { GameConfig, PieceKind } from '../config';
import type { BuildBlock, GameState } from '../sim/types';

export const PIECE_ORDER: PieceKind[] = ['barricada', 'pinchos', 'ralentizador'];

const REASONS: Record<BuildBlock, string> = {
  fuera: 'Fuera de la zona',
  ocupado: 'Casilla ocupada',
  chatarra: 'Falta chatarra',
  fase: 'No se puede construir ahora',
};
export const reasonText = (r: BuildBlock) => REASONS[r];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

export class Hud {
  private el: Record<string, HTMLElement> = {};
  private lastScrap = -1;
  private toastTimer = 0;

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
      <div class="toolbar" id="toolbar"></div>
      <div class="help panel" id="help">
        <h4>Controles</h4>
        <kbd>W A S D</kbd> moverse · <kbd>Ratón</kbd> apuntar<br/>
        <kbd>Clic izq.</kbd> disparar / colocar pieza<br/>
        <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> elegir pieza · <kbd>Q</kbd>/<kbd>Clic der.</kbd> arma<br/>
        Mantén el clic para construir en línea<br/>
        <kbd>Enter</kbd> empezar oleada ya · <kbd>V</kbd> ruta zombi · <kbd>H</kbd> ocultar
        <div class="legend">
          <span><i class="swatch" style="background:#7d9a48"></i>Común</span>
          <span><i class="swatch" style="background:#d9cf6a"></i>Corredor</span>
          <span><i class="swatch" style="background:#8a3358"></i>Bruto</span>
        </div>
      </div>
      <div class="tip hidden" id="tip"></div>
      <div id="banners"></div>
      <div class="screen hidden" id="screen"></div>
    `;
    for (const id of ['hpTxt', 'hpBar', 'hpFill', 'scrap', 'wave', 'kills', 'phase', 'net', 'toast', 'toolbar', 'help', 'tip', 'banners', 'screen', 'freq'])
      this.el[id] = root.querySelector('#' + id)!;
    this.el.toolbar.innerHTML =
      PIECE_ORDER.map(
        (k, i) => `<div class="slot" data-k="${k}"><span class="key">${i + 1}</span><div class="name">${cfg.piezas[k].nombre.replace('Trampa de ralentización', 'Ralentizador')}</div><div class="cost">${cfg.piezas[k].coste} chatarra</div></div>`,
      ).join('') + `<div class="slot" data-k="arma"><span class="key">Q</span><div class="name">Arma</div><div class="cost" style="color:var(--muted)">disparar</div></div>`;
  }

  toggleHelp() {
    this.el.help.classList.toggle('hidden');
  }

  update(s: GameState, selected: PieceKind | null, dt: number) {
    const hp = Math.max(0, s.radioHp);
    const frac = hp / this.cfg.radio.vida;
    this.el.hpTxt.textContent = `${Math.ceil(hp)} / ${this.cfg.radio.vida}`;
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
    const total = this.cfg.oleadas.length;
    this.el.wave.textContent = `${Math.min(s.wave + 1, total)} / ${total}`;
    this.el.kills.textContent = String(s.kills);

    const ph = this.el.phase;
    if (s.phase === 'preparacion') {
      ph.className = 'phase panel';
      ph.innerHTML = `<div class="big">PREPARACIÓN ${fmt(s.phaseTimer)}</div><small>Oleada ${s.wave + 1} en camino · Enter para empezar ya</small>`;
    } else if (s.phase === 'oleada') {
      const left = s.zombies.length + s.spawnQueue.length;
      ph.className = 'phase panel wave';
      ph.innerHTML = `<div class="big">OLEADA ${s.wave + 1}</div><small>Quedan ${left} zombis</small>`;
    } else {
      ph.className = 'phase panel hidden';
    }

    for (const slot of this.el.toolbar.querySelectorAll<HTMLElement>('.slot')) {
      const k = slot.dataset.k!;
      slot.classList.toggle('active', k === (selected ?? 'arma'));
      if (k !== 'arma') slot.classList.toggle('poor', s.scrap < this.cfg.piezas[k as PieceKind].coste);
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

  banner(text: string) {
    const b = document.createElement('div');
    b.className = 'banner';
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
