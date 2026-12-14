# Continuar un Game real desde IndexedDB (laboratorio)

Desde la raíz, con las dependencias y Chromium de Playwright instalados:

```sh
npx playwright test -c tests/browser/checkpoint-game/playwright.config.mjs
```

El ensayo arranca Vite solo en loopback. Puede indicarse un Chromium existente con `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. No carga la pantalla de juego ni Supabase. El primer caso aísla la restauración de una simulación real de campaña desde un checkpoint confirmado.

1. Un documento crea una partida de semilla fija, confirma el estado inicial en IndexedDB, construye una barricada e inicia la oleada. Tras 60 pasos de 1/60 s confirma una nueva revisión, con saldo reducido, inventario, posiciones, zombis vivos, cola pendiente y estado de RNG.
2. En la misma instancia, otra compra legítima reduce el saldo y crea otra pieza, **sin guardar**. CDP provoca la caída real del renderer (`Page.crash`); la prueba exige el evento de caída antes de cerrar esa pestaña descartable. El siguiente documento abre IndexedDB de nuevo; no recibe el checkpoint ni el juego por parámetros.
3. La restauración conserva saldo y propietario de la primera pieza, descarta el gasto y la pieza provisionales y no reproduce eventos anteriores. Una referencia reconstruida por separado desde la semilla y las órdenes sirve de oráculo. Se comparan todos los campos del checkpoint y los eventos nuevos en cada uno de los 300 pasos siguientes, comprobando además que el RNG ha avanzado.

El primer caso no prueba autoridad, exactly-once de mensajes, transición de host, almacenamiento tras pérdida de alimentación, Rapier/renderer, director DEV ni la última acción que la interfaz dijo haber aceptado. No se conectó el laboratorio a la campaña: aquí solo se lee el registro para validar la simulación. El [ensayo separado de mandato](../mandato/mandato.lab.mjs) comprueba que épocas/revisiones obsoletas no pueden confirmar ni reclamar; este ensayo no concede un mandato. Un cambio futuro que confirme compras antes del commit seguiría permitiendo perderlas: la barrera durable debe preceder a esa confirmación.

El segundo caso combina el registro y ese mismo Game en tres documentos del mismo origen.
A designa inicialmente a B y confirma el punto de la oleada cambiando el suplente a C.
Mientras A vive, C no obtiene el Web Lock. Tras `Page.crash`, B sí lo obtiene, pero
IndexedDB rechaza tanto su revisión antigua como su identidad en la vigente. C reclama
bajo el lock desde dos conexiones concurrentes: solo una transacción devuelve el punto;
la época del escritor anterior ya no permite escribir. El nuevo titular restaura **ese**
punto, conserva una sola compra y pasa la comparación de 300 pasos. El checkpoint no
circula por Playwright. Probar este orden de operaciones local no añade promoción
automática al juego, recibos de red idempotentes, validación de WAN ni recuperación
tras un apagón del equipo.

### ¿Cada cuánto guardar? Diagnóstico optativo, no política de juego

```sh
MEDIR_PERSISTENCIA=1 npx playwright test -c tests/browser/checkpoint-game/playwright.config.mjs -g 'coste local'
```

Usa el JSON exacto publicado de Muelle (tick 1241, 123 enemigos), comprueba su
hash y lo restaura con las reglas locales de Muelle/Normal. Repite el mismo
estado congelado sin render, IA ni tráfico. Imprime bytes de JSON UTF‑8 (no
bytes físicos en disco), 30 conversiones JSON y, para 1, 5 y 20 Hz, 12
mediciones por frecuencia de creación del checkpoint y del CAS de IndexedDB
con durabilidad strict, hasta `oncomplete`. Las escrituras no se solapan.
Da mediana y máximo observados, frecuencia efectiva, retraso de arranque y
cuántos commits terminaron pasada la fecha de la muestra siguiente. Verifica
que el último registro en disco restaura el estado completo. No se fija un
umbral: pestaña, equipo, caché y almacenamiento afectan al resultado.

Los intervalos nominales entre puntos son 1000, 200 y 50 ms respectivamente.
Si un commit tarda o falla, el retroceso posible supera ese intervalo. Para
una compra no basta con subir los Hz: confirmar al jugador **después** del
commit atómico de recibo y efecto, y reconocer reintentos sin volver a cobrar.
Este diagnóstico no implementa esos recibos, recuperación de host ni red, no
simula un apagón y no estima el coste de un portátil en una partida real.

### Compra con recibo tras perder la respuesta (laboratorio, dos documentos locales)

Ejecutar el comando inicial con `-g 'reintento de compra'`. El jugador reenvía
la misma orden; no envía al nuevo titular ni un saldo ni un resultado calculado.
Aquí el *único* comando admitido es construir una barricada. La partida, tipo y
emisor pertenecen al namespace del ensayo; el cuerpo acepta exactamente número
de orden y dos coordenadas enteras dentro del mapa. Un número se vincula a sus
coordenadas. Un número ya procesado con contenido distinto se rechaza.

El punto persistido v1 contiene el checkpoint íntegro y **dos** casillas de
recibos (una por identidad fija, no por una plaza reutilizable). Cada casilla
guarda únicamente la última secuencia, orden normalizada, aceptación o motivo
de rechazo y saldo después de resolverla. El reintento idéntico devuelve ese
resultado, no lo recalcula sobre el saldo presente. No se guarda historial
ilimitado: cada jugador debe esperar la respuesta antes de pasar a la secuencia
siguiente; una orden anterior a la última o un salto se rechazan. La secuencia
positiva se limita a 31 bits; al agotarla no vuelve a cero en esta partida.

El titular bajo Web Lock restaura una copia, llama a `Game.apply` y confirma
efecto y recibo juntos con el mismo CAS en IndexedDB (`durability:'strict'`,
esperando `oncomplete`). **Antes** del CAS se corta el renderer con el gasto
todavía privado. **Después** de completar el CAS se corta antes de devolver
el recibo. No se simula un corte dentro del motor de almacenamiento. En los dos
casos el suplente, sin permiso mientras A vive, reclama tras el crash; obtiene
una única barricada de 15, saldo 105 y el mismo recibo sin añadir otra revisión
en un duplicado. Se comparan checkpoint y eventos durante 300 pasos nuevos
contra un Game independiente. También se ensayan reuso con distinta celda,
saltos, remitente desconocido y recibo de una compra denegada.

Esto no implementa recibos en el protocolo de campaña, no autentica clientes
remotos, no sustituye al servidor ni demuestra recuperación tras corte eléctrico
o pérdida del perfil. Sigue siendo un ensayo del mismo origen con dos identidades
conocidas, no una garantía de entrega exactamente una vez por WAN.

### Reintento por canal local al faltar el acuse

Ejecuta la orden inicial con `-g BroadcastTransport`. En dos pestañas del mismo
perfil, Playwright solo reparte el nombre de una sala de prueba. El invitado
se presenta con un UUID de documento; el titular lo designa en IndexedDB
antes de enviar la bienvenida con el UUID de partida. Tanto el saludo como
la orden de construir viajan por el `BroadcastTransport` de la aplicación,
en un canal separado. El titular cae una vez confirmado el gasto pero
antes de enviar su respuesta.

La pestaña invitada no puede reclamar mientras la primera conserve el lock.
Tras la caída real, la prueba solicita explícitamente el relevo. La pestaña
superviviente abre otro extremo del canal bajo el nuevo mandato y reenvía
su orden pendiente. El recibo recuperado es del jugador B: 105 de chatarra,
una barricada y ninguna escritura extra. Se inyectan una orden y un acuse
de la época anterior, un acuse de otra partida y otro de distinta celda;
el cliente tampoco aplica dos veces una respuesta válida duplicada.

Es un adaptador de ensayo con dos documentos de confianza y un único pedido,
no una sesión jugable ni detección automática de caídas. Después del corte
los dos extremos residen en la misma pestaña. No se prueba autenticación,
la pérdida de la pestaña invitada, una red entre equipos ni Supabase.

**Dos compras, épocas 0 y 1.** Después del relevo local, el mismo invitado solicita una barricada distinta (6,10; n=2). Antes de confirmar recibe el recibo auténtico de la primera con el sello anterior y con el vigente: ninguno completa el pedido nuevo. La primera compra confirmada deja 105 de chatarra y una pieza; la segunda, 90 y dos. Reenviar n=2 devuelve su recibo sin otra revisión ni cobro. La comparación usa dos extremos BroadcastTransport del documento superviviente tras perder el titular, no dos dispositivos, una tercera autoridad ni migración de campaña.
