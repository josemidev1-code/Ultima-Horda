# Continuar un Game real desde IndexedDB (laboratorio)

Desde la raíz, con las dependencias y Chromium de Playwright instalados:

```sh
npx playwright test -c tests/browser/checkpoint-game/playwright.config.mjs
```

El ensayo arranca Vite solo en loopback. Puede indicarse un Chromium existente con `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. No carga la pantalla de juego ni Supabase. Usa el registro de laboratorio de `../mandato`, pero no ejecuta su prueba de elección: aquí la única pregunta es si una simulación real de campaña puede **continuar** a partir de un checkpoint confirmado.

1. Un documento crea una partida de semilla fija, confirma el estado inicial en IndexedDB, construye una barricada e inicia la oleada. Tras 60 pasos de 1/60 s confirma una nueva revisión, con saldo reducido, inventario, posiciones, zombis vivos, cola pendiente y estado de RNG.
2. En la misma instancia, otra compra legítima reduce el saldo y crea otra pieza, **sin guardar**. CDP provoca la caída real del renderer (`Page.crash`); la prueba exige el evento de caída antes de cerrar esa pestaña descartable. El siguiente documento abre IndexedDB de nuevo; no recibe el checkpoint ni el juego por parámetros.
3. La restauración conserva saldo y propietario de la primera pieza, descarta el gasto y la pieza provisionales y no reproduce eventos anteriores. Una referencia reconstruida por separado desde la semilla y las órdenes sirve de oráculo. Se comparan todos los campos del checkpoint y los eventos nuevos en cada uno de los 300 pasos siguientes, comprobando además que el RNG ha avanzado.

Esto no prueba autoridad, exactly-once de mensajes, transición de host, almacenamiento tras pérdida de alimentación, Rapier/renderer, director DEV ni la última acción que la interfaz dijo haber aceptado. No se conectó el laboratorio a la campaña: aquí solo se lee el registro para validar la simulación. El [ensayo separado de mandato](../mandato/mandato.lab.mjs) comprueba que épocas/revisiones obsoletas no pueden confirmar ni reclamar; este ensayo no concede un mandato. Un cambio futuro que confirme compras antes del commit seguiría permitiendo perderlas: la barrera durable debe preceder a esa confirmación.
