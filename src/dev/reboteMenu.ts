/** Sin efectos secundarios: main enlaza los controles solo en el menú de desarrollo. */
export function reboteMenu(): string {
  if (!import.meta.env.DEV) return '';
  return `<details>
    <summary>Zona de pruebas</summary>
    <h2>Intercepta el salto</h2>
    <p class="note">Una práctica sin progreso de campaña ni ranking.</p>
    <h3>Partida local</h3>
    <button class="btn alt" type="button" id="rebote-norte">Rebotador: carril norte</button>
    <button class="btn alt" type="button" id="rebote-sur">Rebotador: carril sur</button>
    <h3>Cooperativo de práctica</h3>
    <p class="note" id="rebote-sala-ayuda">Usa dos pestañas del mismo navegador y perfil. Crea la sala aquí; en la otra pestaña, abre esta zona e introduce el código. No funciona por Internet.</p>
    <button class="btn alt" type="button" id="rebote-host-norte">Crear sala de práctica: carril norte</button>
    <button class="btn alt" type="button" id="rebote-host-sur">Crear sala de práctica: carril sur</button>
    <form id="rebote-join-form" aria-label="Unirse a una sala de práctica">
      <label for="rebote-code">Código de práctica (5 caracteres)</label>
      <div class="join"><input id="rebote-code" name="codigo" type="text" minlength="5" maxlength="5" required autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="rebote-sala-ayuda rebote-msg" />
      <button class="btn alt" id="rebote-join" type="submit">Unirse a la práctica</button></div>
    </form>
    <p class="note" id="rebote-msg" role="status" aria-atomic="true"></p>
  </details>`;
}
