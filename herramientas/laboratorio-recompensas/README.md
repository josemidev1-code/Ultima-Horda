# Alijo de guardia (solo desarrollo)

Abre `/herramientas/laboratorio-recompensas/` con `npm run dev`. Es un puesto local de tres oleadas abreviadas: elige **Empezar oleada** y mantén espacio o el botón de disparo para fijar al enemigo más cercano. También puedes apuntar en el mapa con ratón o toque. Cambia de arma con 1/2/3. No usa la campaña, el ranking, almacenamiento, Supabase ni el perfil del navegador.

Al despejar las oleadas 1 y 2, el puesto recibe **una sola entrega para la siguiente defensa**. No basta pulsar empezar, abandonar o perder. Tras la tercera oleada ya se ha ganado y no hay un premio sin uso. Las bajas siguen dando su chatarra habitual, pero el escenario *sustituye* las 50 automáticas entre oleadas: no las suma dos veces. No hay tiradas, rarezas ni tareas repetitivas.

- **Munición:** hasta 6 cartuchos y 1 cohete, con capacidad de ensayo de 12 cartuchos / 2 cohetes. No sustituye la pistola infinita; se usa directamente en las armas de Game. Aquí no se regala munición automática al pasar de ronda.
- **Soldadura:** recupera hasta 80 puntos sin sobrepasar el máximo. El puesto comienza con 60 de daño, así que el beneficio real se ve ya en la primera elección.
- **Chatarra:** 50 al fondo de la guardia. Se pueden invertir en dos filas de pinchos reales, a 25 cada una, o reservarlas para el siguiente descanso. Si ya puedes pagar todos los puestos libres o ambos están construidos, no se ofrece más chatarra.

La pantalla muestra la ganancia efectiva y desactiva paquetes que no aportan nada. El autor local de la partida solo consume el alijo activo con el número de la oleada que se acaba de superar. Los intentos repetidos o de una oleada anterior no pagan nada. Son valores de **prototipo**, no la economía de campaña. No se ha implementado persistencia, autoridad distribuida ni entrega garantizada tras desconexión.

Comprobación de reglas y navegador:
```sh
npm test -- tests/recompensa-alijo.test.ts
npx playwright test -c tests/browser/alijo/playwright.config.mjs
```
Puede indicarse `PLAYWRIGHT_CHROMIUM_EXECUTABLE` con un Chromium compatible. La prueba de navegador usa teclado y el bucle normal de juego: gana una oleada, canjea munición y gasta el cohete en la siguiente, sin sembrar premios ni saltar fases.
