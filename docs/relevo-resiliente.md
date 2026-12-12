# Relevo local resistente: diseño y prueba de una primitiva

**No está implementada la recuperación automática de una partida.** En campaña y en el reto DEV se mantiene el comportamiento verificado: al salir ordenadamente puede cederse la partida; si el renderer anfitrión muere sin despedida, el invitado vuelve al menú. El ensayo sintético de este documento no importa código de producción, no pulsa controles del juego y no usa Supabase. El [laboratorio de Game](../tests/browser/checkpoint-game/README.md) usa un checkpoint real y un mandato de prueba entre tres pestañas del mismo origen. Solo el suplente vigente lo reclama tras caer el dueño y continúa 300 pasos sin divergencias. No concede autoridad en la campaña ni conecta una sesión.

## Qué puede decidirse con dos pestañas

Una ausencia de mensajes no distingue entre muerte, suspensión y pérdida de transporte. En dos equipos sin árbitro común, no es seguro que cada uno se declare anfitrión. Dos pestañas del **mismo origen y partición de almacenamiento en un contexto seguro** sí disponen de un árbitro local: un Web Lock exclusivo por namespace de modo y sala. No utilizar `steal`, ni conceder mando antes de obtener el lock. Una pestaña congelada que conserve el lock impide el relevo: se sacrifica disponibilidad, no consistencia. Una pestaña reabierta es otra instancia: su ID de jugador en sessionStorage permite reconocer inventario, pero no concede autoridad. La identificación por instancia debe crearse en memoria por documento, nunca copiarse junto con sessionStorage.

El lock no dice *a quién* corresponde suceder. El registro compartido debe vincular:

- Namespace de modo/sala y UUID de partida, versión de reglas/registro, época de autoridad y revisión creciente.
- Instancia del dueño y única instancia suplente vigente; `null` significa revocación. Designar o sustituir al compañero requiere una transacción, **antes** de reconocer la plaza o enviar bienvenida.
- Último checkpoint completo validado y confirmado por IndexedDB: simulación, identificadores, RNG, cola, recursos y efectos ya cobrados; para el reto también director, tick, bobina y resultado. No usar la foto compacta para esto.
- Una posición durable por operación de compra/orden o equivalente idempotente. El UUID de partida y la identidad de la operación no cambian al reintentar o promover. Si se permite reiniciar sala, usar otro UUID y nunca reciclar un antiguo registro como partida nueva.

La nueva autoridad (1) adquiere el lock, (2) relee el registro actual y valida checkpoint y configuración, (3) comprueba partida, propietario saliente, época, revisión e instancia designada, (4) sustituye propietario, limpia suplente e incrementa época y revisión en una transacción `readwrite`. El valor de `get` y el `put` no se separan por espera de red. Solo tras el evento `complete` puede anunciarse un nuevo anfitrión. El lock se conserva durante toda la autoridad. TODOS los caminos de creación y relevo deben cumplir este contrato; no puede convivir una autoridad heredada por despedida sin lock con otra elegida por recuperación.

## Qué cubre el ensayo

Desde la raíz, con Chromium y las dependencias de desarrollo instaladas:

```sh
npx playwright test -c tests/browser/mandato/playwright.config.mjs
```

La prueba sirve solo un HTML y un módulo en loopback. Dos pestañas comparten una base efímera. Se verifica la exclusión mientras el dueño está vivo, la liberación tras la señal real `Page.crash`, revocación y reasignación de suplente, ID de instancia distinto pese a una reclamación con el mismo mandato, carrera de dos transacciones `readwrite` iniciadas en dos conexiones distintas a la misma base, sin esperar a la otra y rechazo de un escritor con época/revisión caducadas. La recuperación de este **registro sintético** debe dar tick 64, saldo 80 y un único recibo de compra; el disparo que solo estaba en RAM en tick 65 no existe. No es una prueba de Checkpoint de Game, autenticación, procesos hostiles, suspensión de sistema operativo, durabilidad física tras corte eléctrico ni dos dispositivos. El lock de la prueba termina al acabar la aserción; no se crea un anfitrión de juego.

## Condiciones para integrarlo después

1. Diseñar la política de confirmación: si la UI ya confirmó una compra o disparo, su recibo y efecto deben estar en el mismo commit durable. Hasta entonces se considera provisional. Si solo se persiste cada N ticks, explicar el posible retroceso y no afirmar recuperación exacta del último cuadro. Medir coste de serializar/escribir bajo carga antes de fijar N.
2. Promover únicamente después de validar la restauración real, incluidos el modo y el director DEV. Diseñar qué hacer si el suplente muere justo después del CAS: sin nuevo suplente confirmado no hay segundo relevo automático.
3. Cercar también fotos, comandos, compras, reingreso, despedidas y reinicios con UUID y época; descartar mensajes viejos incluso si el emisor conserva el mismo ID de jugador. Una petición repetida puede devolver el recibo anterior, nunca cobrar dos veces.
4. Si el navegador no ofrece ambos mecanismos, el almacenamiento está bloqueado, hay cuota/corrupción o la partida pertenece a otra partición, no promover. Definir cierre/borrado acotado de registros terminados y desactivar el camino en sesiones sin negociación de versión.
5. Antes de activar en producto: prueba de tres documentos sucesivos (A titular, B revocado, C vigente), recarga y duplicado reales, partición unidireccional con dueño vivo, corte en las dos mitades de una compra, dos reclamaciones concurrentes y sucesión en preparación, oleada y retorno DEV. Repetir con el juego abierto en dos ventanas y con herramientas de render activas. No atribuir a Web Locks ninguna garantía WAN.
