// Interfaz HTML superpuesta: vida de la radio, chatarra, oleada, piezas, controles y pantallas.
import type { GameConfig, PieceKind, UpgradeId, WeaponKind } from '../config';
import type { BuildBlock, GameState, PlayerState } from '../sim/types';

import { buildBudget, teammateLine, equipmentLine } from './feedback';
import { isBossWave, waveBrief } from '../sim/waves';
import { waveRosterMarkup } from './wave-roster';
import { readPreferences } from './preferences';
import { mountRankingMenu, mountRankingResult } from './ranking-panel';
import type { RankingResult } from '../net/ranking';
import { LobbyPanel, lobbyMarkup, type LobbyView } from './lobby-panel';
import { fieldState, pausePanel, type MissionScreen } from './session-panels';
import { mountSettings } from './settings-panel';
import { icon, upgradeIcons } from './icons';
import { colorSwatch } from '../render/cartoon';

const setText = (node: HTMLElement, value: string) => {
  if (node.textContent !== value) node.textContent = value;
};

const pieceAction: Record<PieceKind | 'baliza', string> = {
  baliza: '1 carga · desvía hasta 3 comunes a 5 casillas',
  barricada: 'Bloquea el paso', pinchos: 'Hacen más daño si el zombi aún lleva pegamento',
  ralentizador: 'Frena al pisarlo. Coloca pinchos después para aprovechar el pegamento', torreta: 'Dispara sola',
};
export const PIECE_ORDER: PieceKind[] = ['barricada', 'pinchos', 'ralentizador', 'torreta'];
/** Teclas para elegir cada carta de mejora. */
export const OFFER_KEYS = ['8', '9', '0'];
export const WEAPON_ORDER: WeaponKind[] = ['pistola', 'escopeta', 'bazuca'];
export const SLOTS: (WeaponKind | PieceKind)[] = [...WEAPON_ORDER, ...PIECE_ORDER];

const REASONS: Record<BuildBlock | 'lejos', string> = {
  fuera: 'Fuera de la zona',
  ocupado: 'Casilla ocupada',
  chatarra: 'Falta chatarra',
  fase: 'Acción no disponible en esta fase',
  vacia: 'No hay pieza aquí',
  ajena: 'Solo puedes desmontar tus propias piezas',
  bloqueada: 'Aún no la tienes: sale como mejora',
  lejos: 'Demasiado lejos',
};
export const reasonText = (r: BuildBlock | 'lejos') => REASONS[r];

const waveTag = (cfg: GameConfig, n: number) => (isBossWave(cfg, n - 1) ? ' · ASEDIO' : '');
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

export class Hud {
  private el: Record<string, HTMLElement> = {};
  private lastScrap = -1;
  private toastTimer = 0;
  private offerKey = '';
  private hitTimer = 0;
  private phaseMarkup = '';
  private brief: {wave: number; players: number; value: ReturnType<typeof waveBrief>; roster: string} | null = null;
  private netMarkup: string | null = null;
  /** Se llama al pulsar una carta de mejora con el ratón. */
  onPick?: (id: UpgradeId) => void;
  onToggleView?: () => void;
  onDismantle?: () => void;
  onPause?: () => void;
  private lobbyPanel?: LobbyPanel;
  private modalState: MissionScreen | null = null;
  private playingState: MissionScreen = 'preparacion';

  constructor(
    root: HTMLElement,
    private cfg: GameConfig,
  ) {
    document.documentElement.classList.toggle('reduce-motion', readPreferences().reducedMotion);
    root.innerHTML = `
      <section id="fieldReadout" class="readout panel field-faceplate" aria-label="Estado de la emisora">
        <div class="brand"><span>ÚLTIMA SEÑAL</span><small id="freq">TX 98.6 MHz</small></div>
        <div class="row radio-line"><span class="label glyph-label">${icon('radio')} Radio</span><b id="hpTxt"></b></div>
        <div class="bar" id="hpBar" role="meter" aria-label="Integridad de la radio" aria-valuemin="0"><i id="hpFill"></i></div>
        <div class="field-metrics">
          <div class="row"><span class="label glyph-label">${icon('chatarra')} Chatarra</span><b class="scrap" id="scrap"></b></div>
          <div class="row"><span class="label glyph-label">${icon('oleada')} Oleada</span><b id="wave"></b></div>
          <div class="row"><span class="label glyph-label">${icon('zombi')} Abatidos</span><b id="kills"></b></div>
        </div>
        <div class="mission-actions"><button id="dismantleSwitch" class="view-switch hidden" type="button" aria-pressed="false" aria-keyshortcuts="X" aria-label="Desmontar (X)" title="Desmontar (X)">Desmontar · X</button><button id="viewSwitch" class="view-switch hidden" type="button" aria-keyshortcuts="C"></button><button type="button" class="view-switch hidden" id="pauseSwitch" aria-label="Pausar o abrir controles" aria-keyshortcuts="P" title="Pausa (P)"><i class="field-pause-icon" aria-hidden="true"></i>Pausa · P</button></div>
        <div class="wing hidden" id="wing"><small class="glyph-label">${icon('equipo')} COMPAÑERO</small><b id="wingInfo"></b></div>
      </section>
      <div class="field-kit panel field-faceplate" id="kit"><div class="kit-icon" id="kitIcon"></div><span class="label" id="kitMode"></span><b id="kitName"></b><small id="kitInfo"></small></div>
      <div class="mission-status" id="missionStatus">
        <div class="phase panel" id="phase"></div>
        <div class="toast panel hidden" id="toast" role="status"></div>
        <div class="net panel hidden" id="net"></div>
      </div>
      <div class="touch-summary" aria-label="Estado rápido de partida">
        <div class="touch-status-panel">
          <div class="touch-signal">
            <div class="touch-signal-value">${icon('radio')} <b id="touchHp"></b></div>
            <div class="touch-meter" id="touchHpBar" role="meter" aria-label="Integridad de la radio" aria-valuemin="0"><i id="touchHpFill"></i></div>
          </div>
          <div class="touch-scrap" aria-label="Chatarra">${icon('chatarra')} <b id="touchScrap"></b></div>
          <div class="touch-wave"><b id="touchWave"></b><small id="touchPhase"></small></div>
        </div>
        <button id="touchDetails" type="button" aria-controls="fieldReadout missionStatus toolbar" aria-expanded="false">Más</button>
      </div>
      <div class="touch-equipment" aria-label="Equipo seleccionado"><b id="touchKit"></b><small id="touchKitInfo"></small></div>
      <div class="offer hidden" id="offer"></div>
      <div class="toolbar" id="toolbar"></div>
      <div class="help panel interactive hidden" id="help" role="region" aria-labelledby="helpTitle" tabindex="0">
        <h4 id="helpTitle">Controles</h4>
        <p class="repair-help" data-patio-guide hidden><b>Patio · Entradas oeste y este.</b> Al norte, mantenimiento. Al sur, zona de maniobra. <kbd>C</kbd> cambia la vista · <kbd>B</kbd> selecciona la Baliza. Las puntas ámbar avisan de un golpe: abate al zombi antes de que descargue el golpe.</p>
        <kbd>W A S D</kbd> moverse · <kbd>Ratón</kbd> apuntar / mirar en FPS<br/>
        <kbd>Clic izq.</kbd> disparar / colocar pieza<br/>
        <kbd>1</kbd> Pistola <kbd>2</kbd> Escopeta <kbd>3</kbd> Bazuca<br/>
        <kbd>4</kbd>–<kbd>7</kbd> elegir pieza · apunta al suelo cercano y haz clic para colocar<br/>
        <b>×N</b>: piezas de ese tipo que puedes pagar con la chatarra del equipo. No se reservan.<br/>
        <kbd>X</kbd> / botón oeste del mando: desmontar una pieza propia durante preparación · apunta y usa<br/>
        <kbd>8</kbd> <kbd>9</kbd> <kbd>0</kbd> elegir mejora<br/>
        <kbd>Q</kbd> / <kbd>Clic der.</kbd> volver al arma · <kbd>Rueda</kbd> cambiar equipo<br/>
        <kbd>C</kbd> alternar táctica elevada / primera persona<br/>
        <kbd>Enter</kbd> listo para la oleada · <kbd>V</kbd> ruta zombi<br/>
        <kbd>P</kbd> abrir pausa · <kbd>M</kbd> sonido · <kbd>H</kbd> ocultar<br/>
        <kbd>Esc</kbd> libera el ratón capturado en FPS; no pausa.
        <p class="repair-help"><b>¿Radio dañada?</b> Si se ofrece «${cfg.mejoras.reparacion.nombre}», elige esa carta. «${cfg.mejoras.barricadas.nombre}» repara barricadas y torretas.</p>
        <div class="legend">
          <span><i class="swatch" style="background:${colorSwatch('comun')}"></i>Común</span>
          <span><i class="swatch" style="background:${colorSwatch('corredor')}"></i>Corredor</span>
          <span><i class="swatch" style="background:${colorSwatch('bruto')}"></i>Bruto</span>
          <span><i class="swatch" style="background:${colorSwatch('hinchado')}"></i>Hinchado</span>
        </div>
      </div>
      <div class="crosshair hidden" id="cross"><i></i><i></i><i></i><i></i></div>
      <div id="hitmark" class="hitmark hidden" aria-hidden="true">×</div>
      <div class="lockhint panel hidden" id="lockhint"><b>Clic para tomar el control</b><small>El primer clic solo activa el ratón · C: vista táctica</small></div>
      <div class="tip hidden" id="tip"></div>
      <div id="banners"></div>
      <div class="screen hidden" id="screen"></div>
    `;
    for (const id of ['hpTxt', 'hpBar', 'hpFill', 'scrap', 'wave', 'kills', 'phase', 'net', 'toast', 'toolbar', 'help', 'tip', 'banners', 'screen', 'freq', 'cross', 'lockhint', 'offer', 'hitmark', 'kit', 'kitMode', 'kitIcon', 'kitName', 'kitInfo', 'wing', 'wingInfo', 'viewSwitch', 'pauseSwitch', 'dismantleSwitch', 'touchHp', 'touchHpBar', 'touchHpFill', 'touchScrap', 'touchWave', 'touchPhase', 'touchKit', 'touchKitInfo', 'touchDetails'])
      this.el[id] = root.querySelector('#' + id)!;
    this.el.help.addEventListener('keydown', (e) => {
      // Si la ayuda tiene el foco, las flechas y espacio deben poder desplazarla.
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) e.stopPropagation();
    });
    this.el.dismantleSwitch.addEventListener('click', () => this.onDismantle?.());
    this.el.dismantleSwitch.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
    this.el.touchDetails.addEventListener('click', () => {
      this.setTouchDetails(this.el.touchDetails.getAttribute('aria-expanded') !== 'true');
    });
    this.el.touchDetails.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
    this.el.pauseSwitch.addEventListener('click', () => this.onPause?.());
    this.el.pauseSwitch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
    this.el.viewSwitch.addEventListener('click', (event) => {
      this.onToggleView?.();
      if (event.detail > 0) this.el.viewSwitch.blur();
    });
    this.el.viewSwitch.addEventListener('keydown', (e) => {
      // Activar el botón con Enter no debe marcar al jugador como listo.
      if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
    const short = (n: string) => n.replace('Trampa de ralentización', 'Ralentizador');
    this.el.toolbar.innerHTML = SLOTS.map((k, i) => {
      const isW = (WEAPON_ORDER as string[]).includes(k);
      const name = isW ? cfg.armas[k as WeaponKind].nombre : short(cfg.piezas[k as PieceKind].nombre);
      const cost = isW ? '' : String(cfg.piezas[k as PieceKind].coste);
      const budget = isW ? '' : `<span class="budget-badge" aria-hidden="true"></span><span class="budget-lock" aria-hidden="true">${icon('candado')}</span><span class="budget-label"></span>`;
      return `<div class="slot ${isW ? 'weapon' : ''}" data-k="${k}"><span class="key">${i + 1}</span>${budget}<div class="slot-figure">${icon(k)}</div><div class="name">${name}</div><div class="cost"><span class="cost-icon">${icon(isW ? 'municion' : 'chatarra')}</span><span class="cost-value">${cost}</span><span class="cost-unit">${isW ? ' de munición' : ' de chatarra'}</span></div></div>`;
    }).join('');
  }

  private challenge?: { lane: 'norte' | 'sur' };
  private campaignHelp?: string;

  setMissionConfig(cfg: GameConfig, challenge?: { lane: 'norte' | 'sur' }) {
    if (import.meta.env.DEV) {
      this.challenge = challenge;
      this.campaignHelp ??= this.el.help.innerHTML;
      this.el.help.innerHTML = challenge
        ? '<h4 id="helpTitle">Intercepta el salto</h4><p>En preparación: elige la barricada (4) y colócala con clic en la marca. B arma la bobina del carril por 20 de chatarra. Enter inicia el intento.</p><p>Durante el aviso, apunta al Rebotador y dispara con la pistola. La bobina, si la armaste, espera al corredor en vuelo.</p><kbd>C</kbd> cambiar vista · <kbd>P</kbd> pausa · <kbd>H</kbd> cerrar ayuda'
        : this.campaignHelp;
      this.el.help.classList.add('hidden');
      for (const id of ['wave', 'hpTxt', 'kills']) this.el[id].closest('.row')?.classList.toggle('hidden', !!challenge);
      for (const id of ['hpBar','kit']) this.el[id].classList.toggle('hidden', !!challenge);
      for (const slot of this.el.toolbar.querySelectorAll<HTMLElement>('.slot')) {
        slot.classList.toggle('hidden', !!challenge && slot.dataset.k !== 'pistola' && slot.dataset.k !== 'barricada');
      }
    }
    const guide = this.el.help.querySelector<HTMLElement>('[data-patio-guide]');
    if (guide) guide.hidden = !cfg.patio;
    this.cfg = cfg;
    this.brief = null;
  }

  /** Mira central y aviso para capturar el ratón (solo en primera persona). */
  view(fps: boolean, locked: boolean, inGame: boolean) {
    this.el.dismantleSwitch.classList.toggle('hidden', !inGame || !!this.challenge || this.playingState !== 'preparacion' || !this.onDismantle);
    this.el.pauseSwitch.classList.toggle('hidden', !inGame || !this.onPause);
    const toggle = this.el.viewSwitch;
    toggle.classList.toggle('hidden', !inGame);
    const mode = fps ? 'fps' : 'top';
    if (toggle.dataset.view !== mode) {
      toggle.dataset.view = mode;
      toggle.textContent = fps ? 'FPS · C' : 'Táctica · C';
      toggle.setAttribute('aria-label', fps ? 'FPS · C: cambiar a vista táctica' : 'Táctica · C: cambiar a primera persona');
      toggle.title = toggle.getAttribute('aria-label')!;
    }
    this.el.cross.classList.toggle('hidden', !(fps && inGame));
    this.el.lockhint.classList.toggle('hidden', !(fps && inGame && !locked && !this.offerKey));
  }

  /** Solo se activa tras un impacto confirmado del jugador local. */
  hit() {
    this.hitTimer = 0.15;
  }

  toggleHelp() {
    this.el.help.classList.toggle('hidden');
  }

  update(s: GameState, active: WeaponKind | PieceKind | 'desmontar', me: PlayerState | undefined, dt: number, viewYaw = me?.aim ?? 0) {
    this.playingState = fieldState(s.phase, !!s.offer?.length);
    this.reflectState();
    const hp = Math.max(0, s.radioHp);
    const frac = hp / s.radioMax;
    const markerVisible = this.hitTimer > 0;
    this.hitTimer = Math.max(0, this.hitTimer - dt);
    this.el.hitmark.classList.toggle('hidden', !markerVisible || this.el.cross.classList.contains('hidden'));
    const other = me && s.players.find(p => p.slot !== me.slot);
    this.el.wing.classList.toggle('hidden', !other);
    if (me && other) setText(this.el.wingInfo, teammateLine(me, other, viewYaw));
    const usingWeapon = active in this.cfg.armas;
    if (this.el.kitIcon.dataset.kind !== active) {
      this.el.kitIcon.dataset.kind = active;
      this.el.kitIcon.innerHTML = icon(active === 'desmontar' ? 'reparacion' : active);
    }
    this.el.dismantleSwitch.setAttribute('aria-pressed', String(active === 'desmontar'));
    if (active === 'desmontar') {
      setText(this.el.kitMode, 'HERRAMIENTA');
      setText(this.el.kitName, 'Desmontar');
      setText(this.el.kitInfo, 'Apunta a una pieza propia · usar para recuperar chatarra');
    } else {
      if (usingWeapon) setText(this.el.kitMode, 'EQUIPO ACTIVO');
      else {
        const budget = buildBudget(this.cfg, active as PieceKind, s.scrap, s.upgrades);
        setText(this.el.kitMode, !this.challenge && budget.badge ? budget.label : 'CONSTRUCCIÓN');
      }
      setText(this.el.kitName, usingWeapon ? this.cfg.armas[active as WeaponKind].nombre : this.cfg.piezas[active as PieceKind].nombre);
      const info = equipmentLine(this.cfg, active, s.scrap, s.upgrades, me?.ammo);
      setText(this.el.kitInfo, usingWeapon ? info : pieceAction[active as PieceKind] + ' · ' + info);
    }
    this.el.hpBar.setAttribute('aria-valuenow', String(Math.ceil(hp)));
    this.el.hpBar.setAttribute('aria-valuemax', String(s.radioMax));
    this.el.hpTxt.textContent = `${Math.ceil(hp)} / ${s.radioMax}`;
    this.el.hpFill.style.width = `${frac * 100}%`;
    this.el.hpBar.classList.toggle('low', frac < 0.35);
    this.el.hpTxt.classList.toggle('low', frac < 0.35);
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
    setText(this.el.touchHp, this.el.hpTxt.textContent!);
    const hpNow = String(Math.ceil(hp)), hpMax = String(s.radioMax);
    if (this.el.touchHpBar.getAttribute('aria-valuenow') !== hpNow)
      this.el.touchHpBar.setAttribute('aria-valuenow', hpNow);
    if (this.el.touchHpBar.getAttribute('aria-valuemax') !== hpMax)
      this.el.touchHpBar.setAttribute('aria-valuemax', hpMax);
    this.el.touchHpBar.classList.toggle('low', frac < .35);
    const hpWidth = `${frac * 100}%`;
    if (this.el.touchHpFill.style.width !== hpWidth) this.el.touchHpFill.style.width = hpWidth;
    setText(this.el.touchScrap, String(s.scrap));
    setText(this.el.touchWave, `Oleada ${Math.min(s.wave + 1, total)}/${total}`);
    const left = s.zombies.length + s.spawnQueue.length;
    setText(this.el.touchPhase, s.phase === 'oleada' ? `${left} ${left === 1 ? 'zombi' : 'zombis'}` : `Prep. ${fmt(s.phaseTimer)}`);
    setText(this.el.touchKit, this.el.kitName.textContent!);
    let touchKitInfo = '';
    if (usingWeapon) {
      const ammo = me?.ammo[active as WeaponKind];
      touchKitInfo = ammo === undefined ? '' : ammo < 0 ? '∞' : ammo === 0 ? 'Sin munición' : String(ammo);
    } else if (active !== 'desmontar') {
      const budget = buildBudget(this.cfg, active as PieceKind, s.scrap, s.upgrades);
      touchKitInfo = budget.locked || !budget.badge ? budget.price : `${budget.price} chatarra`;
    }
    setText(this.el.touchKitInfo, touchKitInfo);
    const detailsOpen = this.el.touchDetails.getAttribute('aria-expanded') === 'true';
    setText(this.el.touchDetails, detailsOpen ? 'Cerrar' : s.alijo && !s.alijo.chosen ? 'Alijo' : 'Más');


    const ph = this.el.phase;
    let phaseMarkup = '';
    if (import.meta.env.DEV && this.challenge) {
      ph.className = 'phase panel';
      const setup = s.phase === 'preparacion';
      phaseMarkup = `<div class="big">Intercepta el salto</div><small>Reto local · un intento · carril ${this.challenge.lane}</small><small>${setup
        ? '4 + clic: coloca la barricada en la marca. B: armar bobina (20). Enter: empezar.'
        : 'Dispara al Rebotador durante el aviso o intercepta al corredor con la bobina.'}</small>`;
    } else if (s.phase === 'preparacion') {
      ph.className = 'phase panel field-faceplate';
      const n = s.players.length;
      const ready = me && s.ready.includes(me.slot);
      const who = n > 1 ? ` · Listos ${s.ready.length}/${n}` : '';
      const next = waveTag(this.cfg, s.wave + 1);
      if (!this.brief || this.brief.wave !== s.wave || this.brief.players !== n) {
        const value = waveBrief(this.cfg, s.wave, n);
        this.brief = { wave: s.wave, players: n, value, roster: waveRosterMarkup(value.groups) };
      }
      const forecast = this.brief.value;
      // Reutiliza el espacio del consejo; no tapa la mira ni compite con una carta.
      const combo = !s.offer?.length && (active === 'pinchos' || active === 'ralentizador');
      const tip = combo ? 'Hacia la radio: ralentizador primero, pinchos después.' : forecast.tip;
      phaseMarkup = `<div class="field-kicker" aria-hidden="true">PARTE DE CAMPO</div><div class="big">PREPARACIÓN <b class="field-count">${fmt(s.phaseTimer)}</b></div><small>Oleada ${s.wave + 1}${next} · ${forecast.total} zombis · ${forecast.title}</small>${this.brief.roster}<small class="assault-tip">${tip}</small><small class="field-desktop-hint">4–7: pieza · clic: colocar · ${ready ? 'listo' : 'Enter: listo'}${who}</small><small class="field-touch-hint">Flechas: equipo · Usar: colocar · ${ready ? 'listo' : 'Listo: empezar'}${who}</small>`;
    } else if (s.phase === 'oleada') {
      const left = s.zombies.length + s.spawnQueue.length;
      ph.className = `phase panel field-faceplate wave${isBossWave(this.cfg, s.wave) ? ' boss' : ''}`;
      phaseMarkup = `<div class="field-kicker">DEFENSA DE LA RADIO</div><div class="big">OLEADA ${s.wave + 1}${waveTag(this.cfg, s.wave + 1)}</div><small>${left === 1 ? 'Queda' : 'Quedan'} <b class="field-count">${left}</b> ${left === 1 ? 'zombi' : 'zombis'}</small>`;
    } else {
      ph.className = 'phase panel hidden';
    }

    if (phaseMarkup !== this.phaseMarkup) {
      this.phaseMarkup = phaseMarkup;
      ph.innerHTML = phaseMarkup;
    }

    for (const slot of this.el.toolbar.querySelectorAll<HTMLElement>('.slot')) {
      const k = slot.dataset.k!;
      slot.classList.toggle('active', k === active);
      if (k === active && !slot.hasAttribute('aria-current')) slot.setAttribute('aria-current', 'true');
      else if (k !== active && slot.hasAttribute('aria-current')) slot.removeAttribute('aria-current');
      if (slot.classList.contains('weapon')) {
        const a = me?.ammo[k as WeaponKind] ?? -1;
        setText(slot.querySelector('.cost-value')!, a < 0 ? '∞' : String(a));
        slot.classList.toggle('poor', a === 0);
      } else {
        const budget = buildBudget(this.cfg, k as PieceKind, s.scrap, s.upgrades);
        slot.classList.toggle('locked', budget.locked);
        slot.classList.toggle('poor', !budget.locked && !budget.badge);
        setText(slot.querySelector('.cost-value')!, budget.price);
        // En el reto DEV solo se admite una barricada en una casilla fija.
        const badge = this.challenge ? '' : budget.badge;
        setText(slot.querySelector('.budget-badge')!, badge);
        setText(slot.querySelector('.budget-label')!, badge || budget.locked ? budget.label : '');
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
        // Pointer Lock envía cualquier clic al canvas, incluso si una carta está bajo la mira.
        // Solo al aparecer una oferta, nunca cada frame ni al confirmar la elección.
        const locked = document.pointerLockElement;
        if (locked instanceof HTMLCanvasElement && locked.id === 'scene') document.exitPointerLock();
        o.innerHTML = `<div class="offer-title glyph-label">${icon('reparacion')} Elige una mejora · clic, toque o 8 / 9 / 0</div><div class="cards">${offer
          .map((id, i) => {
            const d = this.cfg.mejoras[id];
            const lv = s.upgrades[id] ?? 0;
            const pips = d.max > 1 ? `<div class="pips">${Array.from({ length: d.max }, (_, j) => `<i class="${j < lv ? 'on' : j === lv ? 'next' : ''}"></i>`).join('')}</div>` : '';
            return `<button type="button" class="upg" data-id="${id}" aria-keyshortcuts="${OFFER_KEYS[i]}"><span class="key">${OFFER_KEYS[i]}</span><span class="upgrade-figure">${icon(upgradeIcons[id])}</span><b>${d.nombre}</b><small>${d.descripcion}</small><span class="upgrade-step">Nivel ${Math.min(lv + 1, d.max)} / ${d.max}</span>${pips}</button>`;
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

  tip(screenX: number, screenY: number, text: string | null, bad: boolean, fps = false, action = 'colocar') {
    const t = this.el.tip;
    if (!text) {
      t.classList.add('hidden');
      return;
    }
    t.className = `tip ${bad ? 'bad' : 'ok'}${fps ? ' fps-tip' : ''}`;
    setText(t, bad ? text : text + (action === 'desmontar' ? ' · Clic / usar: desmontar' : ' · Clic: colocar'));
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
    if (html === this.netMarkup) return;
    this.netMarkup = html;
    this.el.net.classList.toggle('hidden', !html);
    if (html) this.el.net.innerHTML = html;
  }

  private setTouchDetails(open: boolean) {
    this.el.screen.parentElement?.classList.toggle('touch-details-open', open);
    this.el.touchDetails.setAttribute('aria-expanded', String(open));
  }

  private reflectState() {
    const root = this.el.screen.parentElement;
    const state = this.modalState ?? this.playingState;
    if (root && root.dataset.state !== state) {
      root.dataset.state = state;
      this.setTouchDetails(false);
    }
  }

  /** Solo para la pantalla de fin; el resultado pertenece a la partida recién terminada. */
  attachRankingResult(result: RankingResult) {
    const card = this.el.screen.querySelector<HTMLElement>('.mission-result');
    if (card) mountRankingResult(card, result);
  }

  /** Solo dibuja el estado recibido; el inicio y las confirmaciones dependen de la sesión. */
  showLobby(state: LobbyView, onToggleReady: (ready: boolean) => void, onLeave: () => void) {
    if (!this.lobbyPanel) this.lobbyPanel = new LobbyPanel(this.screen(lobbyMarkup, 'vestibulo'));
    this.lobbyPanel.update(state, onToggleReady, onLeave);
  }

  showPause(online: boolean, onResume: () => void, onMenu: () => void) {
    const s = this.screen(pausePanel(online), 'pausa');
    const resume = s.querySelector<HTMLButtonElement>('#resume')!;
    resume.addEventListener('click', onResume);
    s.querySelector('#leaveMatch')!.addEventListener('click', onMenu);
    mountSettings(s.querySelector<HTMLElement>('#breakSettings')!);
    resume.focus({ preventScroll: true });
  }

  /** Muestra una pantalla modal. Devuelve el contenedor para engancharle eventos. */
  screen(html: string | null, kind?: 'menu' | 'vestibulo' | 'pausa' | 'victoria' | 'derrota') {
    this.lobbyPanel = undefined;
    const s = this.el.screen;
    s.classList.toggle('hidden', !html);
    const focus = document.activeElement as HTMLElement | null;
    const map = focus?.dataset.map, level = focus?.dataset.lvl;
    s.parentElement?.classList.toggle('modal-open', !!html);
    s.innerHTML = html ?? '';
    const card = s.querySelector<HTMLElement>('.card');
    this.modalState = html ? kind ?? (card?.querySelector('#local') ? 'menu' : this.playingState) : null;
    this.reflectState();
    if (!card) return s;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    const title = card.querySelector('h1');
    if (title) { title.id = 'modal-title'; card.setAttribute('aria-labelledby', title.id); }
    if (card.querySelector('#local')) {
      card.classList.add('mission-menu');
      card.querySelector('#code')?.setAttribute('aria-label', 'Código de sala de cinco caracteres');
      card.querySelector('#msg')?.setAttribute('role', 'status');
      for (const choice of card.querySelectorAll<HTMLButtonElement>('.mapcard, .lvl')) {
        choice.setAttribute('aria-pressed', String(choice.classList.contains('on')));
        if ((map && choice.dataset.map === map) || (level && choice.dataset.lvl === level)) choice.focus({ preventScroll: true });
      }
      mountRankingMenu(card);
      mountSettings(card);
    } else if (card.querySelector('#again')) {
      card.classList.add('mission-result');
      card.querySelector<HTMLButtonElement>('#again')?.focus({ preventScroll: true });
    }
    return s;
  }
}
