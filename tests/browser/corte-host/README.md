# Caída abrupta del anfitrión (solo BroadcastChannel)

Con las dependencias y Chromium instalados: `npx playwright test -c tests/browser/corte-host/playwright.config.mjs`. Puede indicarse un Chromium existente con `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Usa un navegador descartable: CDP **hace caer el renderer del anfitrión** durante una oleada. No debe apuntarse a un navegador personal. No usa Supabase ni credenciales.

La prueba observa el evento de crash, el mensaje de desconexión, el menú sin opción de publicar un resultado y que el identificador de pestaña del invitado permanece. No implica recuperar el progreso. Los casos de MemoryBus en `tests/perdida-host.test.ts` distinguen la última foto de un checkpoint autorizado y cubren la sustitución del compañero. El cierre ordenado continúa cubierto aparte en `e2e/relevo.e2e.mjs`.

El proyecto solo transmite el checkpoint completo en la despedida ordenada. Al caer el proceso no hay un checkpoint final ni una autoridad sucesora certificada. Un Web Lock por sí solo podría concederse a una pestaña revocada con foto antigua. Recuperación automática exige vincular de forma duradera la partida, el mandato vigente, la instancia de pestaña y el checkpoint confirmado, además de exigir exclusión en todos los caminos que crean un anfitrión. No se asciende por silencio y no se garantiza que reabrir el juego restaure la partida.
