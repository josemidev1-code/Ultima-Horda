import { FOV_RANGE, readPreferences, updatePreferences } from './preferences';

export function mountSettings(card: HTMLElement) {
  const panel = document.createElement('details');
  panel.className = 'settings-panel interactive';
  panel.innerHTML = `<summary>Ajustes y controles</summary>
    <div class="setting-row"><label for="sense">Sensibilidad del ratón</label><output for="sense"></output>
      <input id="sense" type="range" min="0.4" max="2" step="0.1"></div>
    <div class="setting-row"><label for="mix">Volumen general</label><output for="mix"></output>
      <input id="mix" type="range" min="0" max="1" step="0.05"></div>
    <div class="setting-row"><label for="musicMix">Volumen de música</label><output for="musicMix"></output>
      <input id="musicMix" type="range" min="0" max="1" step="0.05"></div>
    <div class="setting-row"><label for="viewAngle">Campo de visión en primera persona</label><output for="viewAngle"></output>
      <input id="viewAngle" type="range" min="${FOV_RANGE.min}" max="${FOV_RANGE.max}" step="1"></div>
    <label class="motion-option"><input id="lessMotion" type="checkbox"> Reducir movimiento de cámara y animaciones de interfaz</label>
    <p>WASD: moverse · Ratón: apuntar · C: táctica / primera persona · Clic: usar equipo · 1–7: equipar · H: ver controles durante la partida.</p>`;
  card.append(panel);
  const prefs = readPreferences();
  const sliders = [['sense', 'sensitivity'], ['mix', 'volume'], ['musicMix', 'musicVolume'], ['viewAngle', 'fov']] as const;
  for (const [id, key] of sliders) {
    const input = panel.querySelector<HTMLInputElement>('#' + id)!;
    const value = panel.querySelector<HTMLOutputElement>('output[for="' + id + '"]')!;
    const show = (n: number) => {
      const shown = (key === 'volume' || key === 'musicVolume') ? Math.round(n * 100) + ' %' : key === 'fov' ? Math.round(n) + '°' : n.toFixed(1).replace('.', ',') + '×';
      value.value = shown;
      input.setAttribute('aria-valuetext', shown);
    };
    input.value = String(prefs[key]);
    show(prefs[key]);
    input.addEventListener('input', () => show(updatePreferences({ [key]: input.valueAsNumber })[key]));
  }
  const motion = panel.querySelector<HTMLInputElement>('#lessMotion')!;
  motion.checked = prefs.reducedMotion;
  motion.addEventListener('change', () => {
    document.documentElement.classList.toggle('reduce-motion', updatePreferences({ reducedMotion: motion.checked }).reducedMotion);
  });
}
