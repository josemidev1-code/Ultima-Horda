# Prototipos de la interferencia

Dirección creativa: las defensas no son solo daño. La radio es lo que la horda oye, intenta sabotear y aprende a esquivar. Estos diseños **no están activados en las partidas**. El primer banco de prueba será Rebotador y Bobina de tierra.

| Prototipo | Qué cambia en combate | Cómo se entiende |
|---|---|---|
| **Rebotador** · zombi lanzador | Intenta cargar y lanzar a un común o corredor sobre **una** barricada. La zona de caída tiene que ser suelo libre. No atraviesa paredes fijas ni lanza a la radio directamente. | Agachamiento claro, chirrido breve y corchetes discontinuos en la caída. Se puede cortar la carga; arco estático como opción de movimiento reducido. |
| **Sordina** · zombi rápido | Hace una carrera corta al oír un arma pesada y queda expuesto al frenar. Si el equipo cambia de cadencia, no puede encadenar la aceleración. | Se tensa y se inclina antes de acelerar; al parar recobra el equilibrio. El comportamiento no depende de que el jugador oiga el audio. |
| **Desintonizador** · zombi torpe | Va despacio y apaga temporalmente la primera torreta activa que alcance. No hace su trabajo desde lejos: debe llegar y quedarse un instante. | Cabeza de amplificador inclinada mientras interfiere; la torreta pierde su luz de estado. El bruto conserva el papel de romper barricadas. |
| **Bobina de tierra** · trampa | Intercepta al primer pasajero que cruza por encima y lo devuelve al lado de salida. No elimina zombis automáticamente ni bloquea el paso en tierra. | Dos electrodos y una línea vertical anuncian la zona; el HUD solo confirma «Salto cortado» si la bobina recibió una intercepción real. |
| **Baliza pirata** · trampa | Emite un falso SOS para sacar a comunes del camino unos segundos. Los brutos la ignoran; no reemplaza la contramedida aérea. | Antena plegada, pulso en el suelo y pequeño icono de llamada falsa. |
| **Clavadora de eco** · arma | Un impacto marca y el siguiente, propio o del compañero, consume la marca en una sola descarga. No acumula ni refresca marcas: cambiar de blanco cuesta el bono. | Aro abierto al marcar, aro cerrado al confirmar; dos notas opcionales. |
| **Campana de guardia** · arma de apoyo | Prepara una trampa para frenar al primero que la active. Solo se puede preparar una por equipo; no multiplica un freno existente ni crea otra explosión. | Campana sobre la defensa preparada y una onda corta al activarse. |

## Regla de entrada a las oleadas

1. **Simulación pura:** toma de decisiones fija por pasos; validar destino, cancelación y aterrizaje. Un pasajero en vuelo no ataca ni cuenta dos veces. Una intercepción no teletransporta a nadie a una pared, pieza o casilla de radio.
2. **Cooperativo:** el anfitrión decide lanzamiento, alcance y consumo. Solo aparecen en el cliente los avisos confirmados. Probar pérdida de conexión y un relevo durante carga y vuelo, además de entradas simultáneas.
3. **Prueba jugable:** primero un encuentro dirigido con el lanzador solo y luego con la bobina. Medir saltos evitables, tiempos de aviso/derribo, gasto y daño a la radio en solo/dúo. Ajustar números tras medir, no declararlos definitivos.
4. **Arte y rendimiento:** animación y silueta originales cerca; comprobar que flechas, efectos y zombis caben en el mismo presupuesto de una horda. Las señales deben entenderse sin depender del color, del audio ni del movimiento.

El lanzamiento de enemigos, por sí solo, no es una novedad: [Epic documenta
un enemigo que ya lo hace](https://communities.epicgames.com/thread/save-the-world-v41-20-update-notes/7Lp3?lang=tr). La idea propia que se quiere probar es convertir el arco visible en una
jugada de defensa, con la opción futura de ajustar la bobina en contrafase para
hacer volver o desviar el salto. En el laboratorio actual se interrumpe en vuelo
y el pasajero vuelve por el mismo arco; el desvío todavía no existe.

Prueba del laboratorio: `npm test -- tests/rebote-lab.test.ts`. Está aislado de
la campaña y no cambia oleadas. Antes de conectarlo al anfitrión hay que reservar
ambos extremos y al pasajero, impedir que el zombi en vuelo ataque, y sincronizar
la pose, el consumo y las reservas tras reconectar o ceder la sala.

## Probar la mesa en el navegador

Desde la rama del PR, ejecuta `npm ci` si te faltan dependencias y luego
`npm run dev`. Abre `/herramientas/laboratorio-rebote/` en la URL local que muestra
Vite. Inicia el ensayo sin intervenir para ver el aterrizaje. Repite disparando
al lanzador durante el aviso y, una tercera vez, activa la bobina para ver el
retorno. Se puede reducir el ritmo para distinguir el aviso del vuelo.

La mesa usa el mismo módulo de simulación. No aparece en la compilación de
producción, no crea una sala y no modifica las oleadas ni tu progreso.

## Propuesta visual del Rebotador

[Hoja de modelo y archivos](../scripts/characters/propuestas/rebotador/README.md).
El personaje tiene un arnés de radio y una pose baja para leer la carga. Los
GLB cercano (2.340 triángulos) y lejano (936) se prueban fuera de la campaña;
la animación de ataque aún no está sincronizada con el evento real de vuelo.

## Encuentro experimental en el simulador

`npm test -- tests/rebote-game.test.ts` ejecuta un encuentro optativo por el
`Game.step` normal, con actores reales del mapa, un bruto como suplente visual
y una barricada. Verifica que la huella de salida y llegada quede reservada y
que el pasajero retorne si el destino se ocupa. Esta prueba no activa el nuevo
zombi en oleadas, no carga la malla experimental y no incluye transporte entre
clientes, relevo ni hitboxes tridimensionales.

## Regla de eco aislada

`npm test -- tests/eco-lab.test.ts`: el primer impacto de clavija marca al blanco
vivo durante 120 pasos. Un segundo impacto directo confirmado, del mismo
jugador o de su compañero, consume la marca y emite un único pulso. No renueva
la marca en ese paso, no encadena efectos y no aplica daño de por sí. El anfitrión
futuro debe agrupar los impactos confirmados por su paso original, sin dar una
fecha nueva a una orden repetida. El arma todavía no se equipa ni aparece en
la campaña.

## Regla de la Baliza pirata aislada

`npm test -- tests/baliza.test.ts`: un falso SOS usa una sola carga y guía a
hasta tres comunes hacia el señuelo durante 90 pasos. Solo ofrece al movimiento
normal la siguiente casilla cardinal transitable, a no más de cinco pasos del
señuelo. No corta esquinas ni desplaza actores. Si el paso se bloquea, pierde
el objetivo y no llama a otro zombi para reemplazarlo. No afecta al resto de
especies ni aparece en las oleadas.

## Transporte experimental (prueba en memoria)

`npm test -- tests/rebote-red.test.ts` comprueba la copia del arco, reservas y
bobina al reconectar y al ceder el mando con `MemoryBus`. La foto no añade este
campo si no hay encuentro. Si llega una foto con un estado de ensayo incoherente,
se omite esa parte; un checkpoint completo incoherente se rechaza. Los arcos activos
requieren oleada y extremos con espacio para la huella del pasajero.

No activa el encuentro desde la interfaz, no es una prueba de dos redes ni de
Supabase, y no reemplaza los recorridos de cooperativo normal.

El [visor 3D del Rebotador](../herramientas/laboratorio-rebote/visor/README.md)
usa ese encuentro como una maqueta de pruebas y enseña el modelo original. Con
Vite en desarrollo, abre `/herramientas/laboratorio-rebote/visor/`; además de
reproducir la escena, puedes avanzar de uno en uno y comparar las dos mallas.
La pose se deriva del paso confirmado por el simulador, no de un temporizador
de animación. No aparece en producción ni conecta con salas.

## Dos comportamientos de zombi en laboratorio

- `npm test -- tests/sordina.test.ts`: solo reacciona a un disparo pesado
  confirmado por el anfitrión que pueda oír por el suelo. Emite una intención
  de carrera corta tras un aviso; un obstáculo la frena y la deja expuesta.
  No desplaza actores ni modifica daño o velocidad de la campaña.
- `npm test -- tests/desintonizador-lab.test.ts`: la interferencia de una torreta
  tiene 1,5 s de aviso y dura 2 s. Un impacto o la pérdida de línea de visión
  cancela el intento. Dos emisores no alargan el mismo apagón.

Son reglas aisladas. Integrarlas requiere asignar IDs y ordenar sus eventos en
el anfitrión, adaptar ataques y animaciones, y volver a medir oleadas y coop.

### Campo de pruebas FPS (solo en desarrollo)

El [banco 3D](../herramientas/laboratorio-rebote/visor/README.md) enlaza al campo de pruebas en primera persona. Sirve para ensayar el mismo aviso con arma o Bobina de tierra, esta vez controlando al observador con WASD y ratón. El cuadro de resultado distingue impacto temprano, devolución completa, cruce y fallo; ninguna variante se añade al catálogo de la campaña ni puntúa.

### Doble marca: primer ensayo de la Clavadora

Con `npm run dev`, abre [el banco de eco](../herramientas/laboratorio-eco/README.md) en `/herramientas/laboratorio-eco/`. Usa dos cartuchos en blancos fijos del simulador: repetir a tiempo confirma una descarga; repartir, fallar o esperar a que caduque deja el intento sin descarga. Se puede jugar con clic, toque o teclas 1–3. Usa el impacto de la pistola de ensayo como sustituto de la clavija y no aplica daño de pulso ni habilita equipo en campaña.

### Señal fantasma: ubicación y momento de la Baliza pirata

Ejecuta `npm run dev` y abre `/herramientas/laboratorio-baliza/`. En el [banco de ensayo](../herramientas/laboratorio-baliza/README.md), un desvío emitido al tick 180 compró 160 ticks (2,67 s) contra el común. Un pulso en el cruce al mismo tiempo sí lo atrae, pero no lo retrasa. El bruto dentro de alcance no cambió su llegada en ningún caso. Una emisión vacía gasta la carga. No hay daño de pulso ni despliegue de la baliza en la campaña. [La Llamona, diseño original en tres siluetas](../scripts/characters/propuestas/baliza-pirata/README.md).

### Viabilidad del encuentro dirigido del Rebotador

`npm test -- tests/rebote-playlist.test.ts` prepara dos aproximaciones
separadas del encuentro, con una pareja que parte de celdas distintas. Se
compra la barricada mediante el comando normal (15 de chatarra), los zombis
se acercan por movimiento regular y el mismo validador del salto comprueba
sus posiciones. Pasan de aviso a vuelo y aterrizaje en ambas aproximaciones.
Sin comprar o al comprar en la otra entrada no aparece un salto en 180 ticks.
La fase y los puntos iniciales están guionizados para la prueba; no hay menú,
partida cooperativa ni cambio de oleadas.

### Intercepta el salto, partida local de desarrollo

Ejecuta `npm run dev` y abre el menú principal. Dentro de **Zona de pruebas**,
elige **Rebotador: carril norte** o **carril sur**. Arranca en cámara táctica:
pulsa **4** y coloca la barricada mediante un clic en la marca (15 chatarra).
**B** gasta 20 chatarra para armar el puerto de Bobina de tierra del carril.
**Enter** abre el paso a la pareja. **C** alterna la vista y **Q** vuelve al arma.
Sin bobina, un impacto confirmado durante el aviso corta el salto; si el
corredor aterriza al otro lado, pierdes. Sin la defensa donde corresponde
puede no haber un salto legal. **Reintentar** monta una sesión nueva.

Usa el renderer, física y controles del modo local; la bobina requiere teclado. Cada ensayo conserva
un solo cuerpo para el pasajero, cuya altura sigue la simulación. El lanzador
usa el modelo Blender original cuando carga; si falla, conserva el bruto del
juego. No se puede adelantar el reloj de práctica, no guarda progreso,
no toca clasificaciones ni permite salas. El acceso no aparece en el build.

Prueba de Chromium con teclado, ratón y sin inyectar estado:
`npx playwright test -c tests/browser/rebote-playlist/playwright.config.mjs`.

### Intercepta el salto entre dos ventanas

Desde **Zona de pruebas** en desarrollo, una persona crea una **sala de
práctica** y la otra se une con el código desde otra pestaña o ventana del
mismo navegador y perfil. Las salas del reto están en un canal local y
versionado distinto del de campaña; el código no sirve en el menú cooperativo
normal. No precisa Supabase y no funciona entre equipos ni por Internet.

Ambos deben marcarse listos en el vestíbulo. Ya en el tablero comparten
chatarra, barricada, Bobina de tierra y resultado. **4 + clic** coloca la
barricada y **B** arma la bobina del carril por 20 una sola vez. **Enter**
confirma la preparación de cada jugador. Si el anfitrión sale de forma
ordenada, el compañero puede heredar el mismo intento. El reto no guarda
progreso ni ranking; para jugar otra ronda desde el final de una sala, vuelve
al menú y crea otra sala.

Pruebas optativas: `npx playwright test -c tests/browser/rebote-playlist/playwright.config.mjs`.
