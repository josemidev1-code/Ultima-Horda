# Rebotador: prueba optativa entre dos ventanas

Desde la raíz, con las dependencias y Chromium de Playwright instalados:

```sh
npx playwright test -c tests/browser/rebote/playwright.config.mjs
```

Para usar un Chromium existente, proporciona `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. El servidor de prueba compila el juego con las variables Supabase vacías y lo sirve en `127.0.0.1:4197`. No lo ejecuta la suite normal. Tiempo máximo del caso: dos minutos, más el arranque.

**Acciones reales:** el anfitrión crea una sala, el invitado escribe el código, ambos se declaran listos, comienzan la oleada y el anfitrión sale por el menú. Dos ventanas Chromium comparten el perfil que requiere BroadcastChannel. Las fotos y la despedida viajan por el transporte habitual de la aplicación.

**Acciones de laboratorio:** solo en el anfitrión, la prueba usa `window.__us` para colocar los dos actores y la barricada, armar la bobina e iniciar el encuentro. Durante el ensayo se controla el reloj de las reglas a pasos de 1/60 s; no se detienen ni reemplazan la difusión de fotos ni los latidos de sesión. El invitado recibe el aviso, vuelo y retorno con la identidad y los extremos del arco, su tick y la carga de la bobina. Al heredar el mando, conserva su identidad, código, tick y bobina ya gastada; la nueva autoridad termina el retorno sin rearmarla.

**No verifica** activación desde controles del juego, acabado visual, suavidad con latencia, recuperación tras matar el proceso, dos equipos físicos ni Supabase/WAN.
