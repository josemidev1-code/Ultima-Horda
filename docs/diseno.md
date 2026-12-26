# Última Señal · Documento de diseño del modo clásico

La entrada principal es [Onda Brava](diseno-onda-brava.md). Su ficha de una página explica el barrio, la misión, el dúo y los grupos de 2 a 8 participantes. Los límites de este documento describen la versión clásica.

## FILTRO DE ALCANCE

Este filtro define qué debe poder demostrar el alumno. Es una especificación de entrega, **no** una afirmación de que la versión 1.0 ya esté terminada.

### Mínimo jugable

- En un mapa, dos jugadores pueden entrar por código y defender juntos una radio. El anfitrión decide las reglas; el invitado envía intenciones. Sin credenciales, dos pestañas del mismo navegador permiten probar el cooperativo.
- En primera persona se puede mover, apuntar, disparar, gastar chatarra en una defensa, iniciar una oleada y observar si la radio sobrevive. Entre oleadas se elige una mejora; el ciclo tiene victoria, derrota y reinicio.
- Base verificable: TypeScript estricto, Vite y Three.js sin motor de juego; reglas puras en `src/sim`, separadas del dibujo, con paso fijo a 1/60 s y pruebas Vitest. Los ajustes del juego se centralizan en `src/config.ts`; los cambios de balance requieren partidas completas con el bot antes y después.

### Versión 1.0

- **Juego completo:** 30 oleadas, cuatro zombis base y un Lanzador exclusivo del Patio, barricadas, trampas, torretas, armas y mejoras; cuatro mapas y tres niveles. Audio, impactos, ayuda con H y progreso local. Menú, vestíbulo, preparación, oleada, elección de mejora, victoria, derrota y pausa. Ajustes de sensibilidad, volumen y FOV; temblor al dañar la radio. Teclado/ratón, mando y controles táctiles expresan las mismas intenciones (R9).
- **Cooperativo:** vestíbulo con participantes y disponibilidad, anfitrión autoritativo, interpolación temporal de compañero y zombis entre fotos, reconexión por código, relevo del anfitrión y resultados propios en Supabase con RLS y ranking visible. Incluir SQL y conservar el modo sin credenciales. Prueba Playwright con dos páginas que comprueba el estado compartido (R8, R12).
- **Físicas y animación:** cápsula y controlador Rapier contra paredes, barricadas y decorado, cámara que no atraviesa paredes; capa física aparte de las reglas puras, autoritativa en cooperativo. Zombis y compañero visible con esqueleto, clips de andar/correr/atacar/recibir daño/morir, fundidos con AnimationMixer y clonación con SkeletonUtils; modelo libre o generado, con origen documentado (R13–R14).
- **Verificación:** captura reproducible de Chromium sin pantalla mediante `herramientas/captura.mjs`, panel F3 de FPS, llamadas de dibujo y triángulos; techo de 200 llamadas y 300 000 triángulos. Avance por consola `window.ultimaSenal.adelantar(segundos)` que ejecuta los pasos normales para probar la partida (R5–R7).
- **Entrega y defensa:** este filtro (R1), instrucciones en AGENTS.md que CLAUDE.md importa (R2), decisiones numeradas con alternativas y motivos (R3) y créditos/licencias verificables (R4). Publicación desde subcarpeta con base relativa (R10); commits pequeños, etiquetas de hitos y versión 1.0.0, README para jugar/probar/desplegar (R11). El PR incluye trazabilidad R1–R14, pruebas, pendientes reales y guion de defensa. GitHub Pages es opcional, no sustituye la prueba en subcarpeta.

### Fuera (no se hace)

- PvP, fuego amigo competitivo, clanes y salas de más de dos personas.
- Mundo abierto, vehículos conducibles, campaña narrativa y editor público de niveles.
- Tienda, monedas de pago y pases de temporada. Los materiales y recursos visuales o sonoros sin derechos de uso tampoco entran.

Estos extras no forman parte del camino a 1.0; una mejora visual no desplaza un requisito obligatorio.

## Objetivo

Dos supervivientes defienden una estación de radio en un patio abandonado. Los zombis entran por
dos puertas, una al oeste y otra al este. Si la radio aguanta **30 oleadas**, los jugadores ganan.
Si la vida de la radio llega a **cero**, pierden.

Los jugadores no pueden morir: el objetivo de los zombis es la radio. La presión viene de que la
radio solo se repara con mejoras, así que cada golpe que llega cuenta.

El ritmo es siempre el mismo: **preparar la base con tu compañero → aguantar la oleada → elegir
una mejora → ampliar la base**. Cada oleada trae más zombis y más duros, y cada 5 llega una horda
con brutos.

## Controles

El juego es en **primera persona**: ves el patio desde los ojos de tu superviviente, con el arma
en la mano. Haz clic en la pantalla para que el juego capture el ratón (`Esc` lo suelta).

| Acción | Control |
| --- | --- |
| Moverse | `W` `A` `S` `D` (o flechas), relativo a donde miras |
| Mirar y apuntar | Ratón |
| Disparar | Clic izquierdo (mantener para ráfaga) |
| Armas | `1` Pistola · `2` Escopeta · `3` Bazuca |
| Piezas | `4` Barricada · `5` Pinchos · `6` Trampa de ralentización · `7` Torreta (tras desbloquearla) |
| Elegir mejora | `8` `9` `0` (o clic en la carta) |
| Cambiar de arma o pieza | Rueda del ratón |
| Volver al arma | `Q` o clic derecho |
| Colocar pieza | Clic izquierdo mirando al suelo (hasta 7 casillas de distancia). Mantén y barre para construir en línea |
| Desmontar una defensa propia | Solo en preparación. `X`, botón **Desmontar** o botón oeste del mando; apunta a la pieza cercana y pulsa clic/usar una vez. |
| Vista cenital para planear | `C` (vuelve a pulsar para regresar a primera persona) |
| Estoy listo (la oleada empieza cuando los dos lo están) | `Enter` |
| Mostrar u ocultar la ruta prevista de los zombis | `V` |
| Activar o silenciar el sonido | `M` |
| Mostrar u ocultar los controles | `H` |
| Reiniciar al terminar | `R` o botón *Reiniciar partida* |

### Banco de pruebas: adelantar segundos (R7)

Abre una **partida local** en el juego y ejecuta en la consola del navegador:

```js
window.ultimaSenal.adelantar(10)
```

El resultado incluye `pasos`, `segundosAvanzados`, `fase` y `motivo`. Por ejemplo, diez segundos completos son 600 pasos. Se acelera la preparación, la llegada de enemigos y el daño con las mismas reglas que en tiempo real; no se generan disparos del jugador, no se salta de oleada ni se protege la radio. Para probar rondas avanzadas, monta tus defensas, adelanta por tramos y vuelve a construir o a elegir mejoras entre tramos. La derrota es un resultado válido.

No simula fracciones menores de un paso. Para no bloquear la pestaña, cada llamada tiene un presupuesto de unos 60 ms de CPU y un máximo de 600 s simulados. Si devuelve `presupuesto`, la simulación queda en el último paso real: para continuar resta `segundosAvanzados` a la duración solicitada. Un paso ya iniciado termina antes de ceder. Con `fin` no hay más pasos por ejecutar. Las peticiones negativas o no finitas se rechazan. La herramienta funciona también en la build publicada, pero rechaza el menú y las salas, tanto para anfitrión como para invitado.

## Armas

| Arma | Daño | Cadencia | Alcance | Munición |
| --- | --- | --- | --- | --- |
| Pistola | 12 | 5,5 disparos/s | 15 | Infinita |
| Escopeta | 7 perdigones × 10 en abanico | 1 cada 0,8 s | 8 | 16 al empezar, +10 por oleada superada |
| Bazuca | Cohete que explota: 130 en el centro, 65 en el borde (radio 2,3) | 1 cada 1,5 s | 22 | 4 al empezar, +3 por oleada superada |

Cada jugador tiene su propia munición. Al quedarte sin cartuchos o cohetes aparece un aviso; la
pistola siempre funciona. La bazuca se lleva grupos enteros, así que conviene guardarla para cuando
los zombis se amontonan en un embudo o contra una barricada.

## Cámara e interfaz

- Primera persona con una mira en el centro. El arma se ve abajo a la derecha, con retroceso al
  disparar. El compañero ve tu modelo con el arma que llevas.
- La tecla `C` cambia a una cámara elevada en diagonal que encuadra todo el patio: sirve para
  planear las defensas y ver por dónde vienen los zombis. En esa vista se apunta con el cursor.
- Arriba a la izquierda: vida de la radio, chatarra, oleada actual y zombis abatidos.
- Arriba en el centro: fase (preparación con cuenta atrás, u oleada con zombis restantes).
- Abajo: barra de piezas con su coste. Abajo a la izquierda: controles y leyenda de zombis.
- Con una pieza elegida aparece la cuadrícula de construcción y una vista previa donde apunta la mira
  (o bajo el cursor en la vista cenital):
  **verde** si se puede colocar, **roja** si la casilla está ocupada, fuera de la zona o falta chatarra.
  Un texto junto al cursor explica el motivo.
- Durante la preparación (y mientras construyes) se dibuja la **ruta prevista** del zombi común desde
  cada puerta. Los rombos amarillos marcan barricadas que esa ruta tendría que romper.

## Reglas

### Fases

1. **Preparación** (75 s al inicio, 25 s entre oleadas). Se construye con calma. Cada jugador
   pulsa `Enter` cuando está listo; la oleada empieza antes solo si **todos** lo están.
2. **Oleada**. Los zombis aparecen poco a poco por las dos puertas. Se puede seguir construyendo.
   La oleada termina cuando no queda ningún zombi por salir ni vivo.
3. Al superarla: +50 de chatarra, recarga de escopeta y bazuca y **tres cartas de mejora**.
   Cualquiera de los dos elige una (la elección es para el equipo). Si nadie elige, se aplica la
   primera al empezar la siguiente oleada.
4. Tras la oleada 30 → **victoria**. Si la radio llega a 0 en cualquier momento → **derrota**.

### Mejoras

| Mejora | Efecto | Máx. |
| --- | --- | --- |
| Barricadas de chapa | +40 % de vida en barricadas y torretas, y se reparan todas | 3 |
| Pinchos afilados | +35 % de daño de los pinchos | 3 |
| Bobinas potentes | El ralentizador frena más y durante más tiempo | 2 |
| Antena reforzada | +100 de vida máxima de la radio | 3 |
| Soldadura de urgencia (desde la 2) | Repara 150 de vida de la radio | — |
| Munición pesada | +20 % de daño con todas las armas | 3 |
| Gatillo ligero | +15 % de cadencia | 3 |
| Botas de correr | +12 % de velocidad | 2 |
| Chatarrero | +25 % de chatarra por zombi | 3 |
| Cartuchera | +8 cartuchos y +2 cohetes, y más recarga por oleada | 3 |
| Torreta automática (desde la 2) | Desbloquea la torreta (tecla `7`) | 1 |
| Torretas mejoradas | +40 % de daño y +1 de alcance de las torretas | 2 |

### Chatarra

- Se empieza con 120. Cada zombi abatido da chatarra (común 5, corredor 4, bruto 20, hinchado 8). Desde la oleada 4 la recompensa por zombi baja poco a poco (hay muchos más), hasta el 40 %. Al superar una oleada, +50.
- En cooperativo la chatarra es **compartida**.
- Solo se gasta cuando la colocación se confirma. Si no se puede colocar, no se cobra nada.

### Zona de construcción

- Cuadrícula de 1×1 sobre el interior del patio.
- No se puede construir en muros, contenedores, la radio ni la franja amarilla de las entradas.
- Una barricada no se puede poner encima de un jugador o un zombi. Las trampas sí.

### Piezas

| Pieza | Coste | Efecto |
| --- | --- | --- |
| Barricada | 15 | Corta el paso y tiene 120 de vida. Los zombis la rodean si hay otro camino razonable; si no, la golpean hasta romperla. |
| Pinchos | 25 | 35 de daño por segundo a cada zombi que esté encima. Nunca se rompen. |
| Trampa de ralentización | 20 | Los zombis van al 38 % de su velocidad mientras la pisan y durante 1,5 s después. Ponla justo antes de los pinchos. |
| Torreta | 100 | Se desbloquea con una mejora. Bloquea como una barricada (160 de vida) y dispara sola: 9 de daño cada 0,55 s a 6 casillas. |

### Embudo de pegamento y pinchos

Coloca un **ralentizador primero y pinchos en la siguiente casilla** de la ruta. La pareja cuesta 45 de chatarra (20 + 25); puede comprar una pieza cada compañero. Los pinchos básicos pasan de 35 a **43,75 de daño por segundo** mientras el zombi aún lleva pegamento. Cuando se seca, vuelven a 35; poner los pinchos primero no aplica el bono retroactivamente. La mejora de pinchos se calcula antes del multiplicador.

**Comprobación de balance, no estimación para jugadores:** Patio Normal, un bot, plan `EMBUDO`, semillas 1/2/3 y simulación a 60 Hz. Antes cayó en las oleadas 19/14/15; con la combinación cayó en las 20/15/15 respectivamente. Sin construir, la semilla 1 cayó en la oleada 3 con 59 bajas en 63,70 s simulados en ambas versiones. Son oleadas alcanzadas, no superadas.

### Cómo deciden el camino los zombis

Cada tipo de zombi calcula un mapa de distancias hasta la radio (algoritmo de Dijkstra sobre la
cuadrícula). Atravesar una barricada cuesta lo mismo que andar *costeRomper* casillas extra:

- Si rodear es más corto que ese coste, el zombi **rodea**.
- Si el paso está cerrado o el rodeo es demasiado largo, el zombi **ataca** la barricada que tiene
  delante hasta romperla, y entonces se recalcula el camino.

Cada tipo acepta un coste distinto, lo que les da personalidad:

| Zombi | Aparece en | Velocidad | Vida | Daño a radio | Daño a barricada | costeRomper |
| --- | --- | --- | --- | --- | --- | --- |
| Común (verde, mediano) | Oleada 1 | 1,35 | 60 | 6 | 10 | 18 |
| Corredor (amarillo, flaco e inclinado) | Oleada 2 | 3,1 | 28 | 5 | 4 | 40 (busca huecos) |
| Bruto (granate, enorme) | Oleada 3 | 0,8 | 320 | 18 | 45 | 6 (va recto y rompe) |
| Hinchado (ocre, barriga con pústulas) | Oleada 5 | 1,1 | 70 | — | — | 8 |

El **hinchado** no golpea: al llegar a una barricada o a la radio **revienta** (radio 1,8): 110 de
daño a las piezas, 35 a la radio y 90 a los zombis cercanos. Si lo matas a tiros también revienta,
así que conviene abatirlo lejos de tu muro… o en medio de la horda.

### Oleadas

Las tres primeras están hechas a mano para presentar a cada zombi:

| Oleada | Zombis (una persona) | Separación entre apariciones |
| --- | --- | --- |
| 1 | 16 comunes | 0,8 s |
| 2 | 14 comunes y 16 corredores | 0,5 s |
| 3 | 12 comunes, 10 corredores y 4 brutos | 0,8 s |

Desde la 4 se generan (`src/sim/waves.ts`): 28 zombis + 4,5 por oleada, +16 % de vida por oleada,
aparecen cada vez más seguidos y la mezcla va cargándose de corredores, brutos e hinchados.
Cada 5 oleadas (5, 10, 15…) hay **horda**: más brutos y aviso en pantalla.

En pareja se conserva el presupuesto cooperativo anterior (multiplicador 1,4 con redondeo por grupo). El índice interno de la oleada empieza en 0; el jugador ve la primera como 1.

### Leer la siguiente amenaza

Las oleadas 1–3 siguen siendo el tutorial. Desde la cuarta se alternan tres perfiles, y cada quinta hay un asedio que no consume el turno de la rotación:

| Amenaza | Qué cambia | Qué preparar |
| --- | --- | --- |
| Incursión veloz | Más corredores, que buscan huecos | Cerrar atajos y ralentizar antes de los pinchos |
| Sabotaje explosivo | Más hinchados, que revientan junto a las defensas | Conservar distancia y concentrar el fuego antes de que lleguen al muro |
| Marea de comunes | Más comunes y menos corredores | Concentrar trampas en el embudo para dañar a varios a la vez |
| Asedio de brutos | Conserva el refuerzo de brutos y el ritmo espaciado de las hordas originales | Una segunda línea detrás de la primera barricada |

No se añaden enemigos al presupuesto ni se adelanta la aparición de un tipo. En los perfiles no especiales se reasigna aproximadamente el 6 % de los cuerpos. La previsión usa el mapa, nivel y número de jugadores **actuales**; si alguien se une o se va durante la preparación, puede cambiar. El anfitrión toma la misma previsión al iniciar la oleada y mezcla únicamente el orden. No se transmite una lista nueva ni se desvela la puerta del siguiente enemigo.


### Refuerzos del Patio de la emisora

La campaña del Patio (los tres niveles) estrena tres decisiones sin cambiar las 30 oleadas ni los otros mapas:

- **Lanzador:** desde la oleada 4, en cada múltiplo de cuatro sustituye a un común, sin sumar cuerpos. Busca una barricada baja con zona de aterrizaje libre hacia la radio y un común o corredor cercano. Un aviso de 1,2 s y una marca de aterrizaje permiten reaccionar: dañar al Lanzador durante la preparación corta el salto. Cada Lanzador tiene un intento; sin oportunidad válida continúa por el suelo.
- **Baliza de desvío:** tecla **B** o botón del HUD, **30 de chatarra**. No tapa casillas ni hace daño. Atrae durante 1,5 s a un máximo de tres comunes con camino transitable de hasta cinco casillas. No se gasta sin un objetivo válido; sus banderolas indican lista, activa o agotada. Pruébala a un lado de la ruta para llevar al grupo hacia pinchos, no directamente sobre la línea que ya seguía.
- **Alijo de guardia:** después de una oleada ganada y antes de la siguiente, el anfitrión elige **una** entrega (teclas **J/K/L** según las opciones visibles, o el botón). Da hasta **60** de integridad de radio, **4 cartuchos + 1 cohete por jugador presente** si el equipo va justo, o **12 de chatarra** para todos. Conserva la mejora habitual; no hay entrega por derrota ni premio pendiente una vez iniciada la siguiente oleada. Sin elección a tiempo, caduca.

**Cómo probar:** selecciona **Patio de la emisora** en el menú normal, compra una Baliza en preparación y defiende la primera oleada. Elige un envío y comprueba el recibo y la cifra del HUD (en sala, también desde el invitado). En la cuarta oleada, prepara una línea de barricadas con espacio libre detrás; observa el aviso de salto en **C** (táctica) y compáralo desde primera persona. El modelo original tiene dos LOD; el laboratorio sigue siendo un modo aparte. Los resultados de bot o navegador local no sustituyen una partida humana ni la prueba de Supabase entre dos equipos.

### Anticipación de golpes en el Patio

En campaña del Patio, los zombis preparan el golpe antes de dañar la radio o
una barricada. Dos marcas ámbar y la postura señalan al enemigo que está
preparándose. El común tarda 0,30 s, el corredor 0,15 s, el bruto 0,55 s y el
Lanzador 0,35 s. Abatir al zombi durante el aviso evita el golpe. El hinchado
no usa esta preparación: conserva el estallido, y el Lanzador conserva su
aviso de salto separado. Con contacto continuo, el intervalo entre golpes y el
daño se mantienen. Un microempujón junto al mismo objetivo pausa el aviso sin
hacer daño fuera de alcance; si se aleja más, el zombi debe prepararlo otra vez. Los otros tres mapas mantienen las reglas anteriores.

La simulación del anfitrión decide aviso, cancelación e impacto. El invitado
recibe la fase para dibujarla, nunca aplica daño por su cuenta. La animación
de locomoción, impacto y caída se distingue por clase en ambos niveles de
detalle; con movimiento reducido se conserva la señal sin el cierre animado.
Para probar: entra en Patio, coloca una barricada cerca de un paso, deja llegar a
un enemigo y compara lo que ves con **C**. No confundas el amago con un golpe
ya aplicado: el daño solo llega cuando se consuma el ataque.

### Equilibrio comprobado

Las medidas históricas de este apartado, incluido el perfil de la oleada 30, usaron el plano anterior del Muelle y del Hospital. Las medidas comparables del rediseño están en [Mapas y niveles](#mapas-y-niveles).

Resultados del bot en **Normal**, semillas 1, 2 y 3. La cifra es la oleada **alcanzada** (primera = 1), no necesariamente superada. Rangos mínimo–máximo, no promedios. Cada semilla se prueba con una y dos personas simuladas, con las mismas reglas de chatarra que una partida real.

| Mapa | Jugadores | Solo disparos | Embudo fijo | Embudo ampliado |
| --- | ---: | ---: | ---: | ---: |
| Patio | 1 | 2–3 | 14–16 | 28 |
| Patio | 2 | 3–4 | 15–18 | 27–29 |
| Gasolinera | 1 | 1 | 1 | 1 |
| Gasolinera | 2 | 1–4 | 1–20 | 1–28 |
| Muelle | 1 | 1–2 | 1–2 | 1–2 |
| Muelle | 2 | 1–2 | 1–2 | 1–2 |
| Hospital | 1 | 1 | 1 | 1 |
| Hospital | 2 | 1–3 | 1–15 | 1–30 |

**Comparación con la versión anterior** (misma semilla, mapa, equipo y estrategia). En el Patio, la expansión llegaba a 27–28 en solitario y 26–27 en pareja; con los asaltos llega a 28 y 27–29. En el Muelle, las 18 ejecuciones repiten el mismo desenlace y oleada que antes (1–2): con este bot las diferencias a partir de la cuarta no se ponen a prueba allí. No es evidencia sobre el Muelle tardío ni sobre una estrategia humana de defensa central.

La pareja que ampliaba en el Hospital con semilla 2 llegó a la 30 tanto antes como después: antes ganó con 94 puntos de radio y ahora fue derrotada en la 30. En las otras 71 partidas el bot también fue derrotado; ninguna simulación agotó el tiempo. Se descartó un prototipo que reforzaba dos veces a los brutos en las oleadas de asedio. El bot emplea pistola, sigue al enemigo visible y no adapta su plan al aviso, de modo que estas tres semillas por escenario no estiman la tasa de victoria humana.

**Los otros niveles.** Repetimos las mismas 18 combinaciones por mapa y nivel (tres semillas × uno/dos jugadores × tres estrategias). Cada celda muestra **máxima oleada alcanzada / victorias en 18 partidas**. Llegar a la 30 y perder no cuenta como victoria.

| Mapa | Tranquilo | Pesadilla |
| --- | ---: | ---: |
| Patio | 30 / 1 | 23 / 0 |
| Gasolinera | 30 / 1 | 25 / 0 |
| Muelle | 5 / 0 | 2 / 0 |
| Hospital | 30 / 3 | 25 / 0 |

El bot acabó las 144 partidas: ganó cinco en Tranquilo, todas con expansión, y ninguna en Pesadilla. Sumadas a las 72 de Normal, las 216 ejecuciones cubren los cuatro mapas y los tres niveles. El plan fijo de puertas rindió especialmente mal en Muelle; esto indica dónde probar una estrategia diferente, no que un humano no pueda ganar ese mapa.

**Paso de simulación.** Las comparaciones históricas del arnés usan pasos de 1/30 s por velocidad; la partida usa 1/60 s. Como control, repetimos solo Patio/Tranquilo/expansión con un bot a 60 Hz. Las semillas 1 y 2 ganaron con 700 y 196 puntos de radio (1 110,25 y 1 044,60 segundos **simulados**); la 3 perdió en la oleada 30 (1 105,32 s). No se mezclan estos tres resultados con los 216 anteriores: al cambiar el paso cambia también la frecuencia de decisión del bot. No son FPS ni minutos de una sesión humana.

**Reproducir.** En la raíz:

```sh
# Normal a 30 Hz (histórico). Para Tranquilo y Pesadilla, añadir VITE_BALANCE_LEVELS=1,3.
VITE_BALANCE_STUDY=1 npm test -- --run tests/balance-estudio.test.ts --disableConsoleIntercept --silent=false
# Control acotado a tres semillas a 60 Hz:
VITE_BALANCE_STUDY=patio-60 npm test -- --run tests/balance-estudio.test.ts --disableConsoleIntercept --silent=false
```

La cabecera CSV identifica mapa, nivel, Hz, semilla, número de jugadores, estrategia, oleada alcanzada, fase final, vida de la radio y segundos simulados. Sin esas variables, `npm test` comprueba el presupuesto de oleada pero omite el estudio largo.

#### Cuántos zombis coincidieron en la oleada 30

Prueba de carga de la simulación, **no una campaña en la que se ganaron las 29 anteriores**. Se salta a la preparación final con la radio y los jugadores sin mejoras acumuladas. Dos bots con pistola defienden 16 piezas iniciales (cuatro de cada tipo, misma distribución de celdas que la auditoría gráfica). La cola de oleada se crea y libera normalmente: no se añaden enemigos a mano. Se cuentan los vivos después de **cada** paso de 1/60 s hasta victoria o derrota.

| Mapa | Máximo simultáneo en Normal | Máximo simultáneo en Pesadilla |
|---|---:|---:|
| Patio | 88 | 81 |
| Gasolinera | 88 | 87 |
| Muelle | 96 | 94 |
| Hospital | 89 | 75 |

Máximo de tres semillas por celda. En los 24 ensayos cayó la radio antes de agotarse la cola: no es un límite teórico ni una estimación del FPS. La foto más densa fue **Muelle / Normal / semilla 3**, a **16,30 s**: 35 comunes, 16 corredores, 32 brutos y 13 hinchados; todavía quedaban 109 por entrar. La derrota llegó a los 16,47 s con 108 en cola.

Repetir: `VITE_BALANCE_STUDY=pico-30 npm test -- --run tests/balance-estudio.test.ts --disableConsoleIntercept --silent=false`. Cada línea `PICO30` da mapa, nivel, semilla, densidad y desenlace. Si se añade `VITE_PEAK_DUMP=1`, las líneas `FOTO30` incluyen el estado completo en el **primer** paso que alcanzó ese máximo; permiten reproducir su composición y posiciones en render sin inventar una horda.

### Disparo

Las balas y los cohetes pasan por encima de las barricadas pero no atraviesan muros ni contenedores.
Apuntar arriba o abajo no cambia a quién das: cuenta la dirección horizontal de la mira.
Los zombis y los jugadores no se atraviesan: se empujan entre sí.

### Cómo se ve una sala en el invitado (R8)

El anfitrión manda fotos con su tiempo de simulación. El invitado conserva como máximo 12 muestras de **poses** y dibuja al compañero y a los zombis entre las dos que rodean el instante visual, unos 100 ms por detrás. Si faltan fotos, mantiene la última posición: no predice ataques ni extrapola. Un reinicio o una interrupción de más de medio segundo descarta el historial. No mezcla teletransportes, no vuelve a dibujar muertos y los nuevos aparecen cuando se alcanza su muestra. El movimiento propio usa la predicción local; el HUD, la chatarra, las órdenes y la vida de la radio usan el estado más reciente del anfitrión.

La prueba `tests/interpolation.test.ts` compara la pose presentada con las fotos originales, simula llegada irregular y verifica la integración con una sesión invitada. La foto de dibujo no se usa para reconstruir reglas: le faltan la cola detallada y el RNG.

**Volver a la sala.** El invitado puede entrar con el mismo código tras salir o perder la conexión. La misma pestaña conserva una identidad por sala en `sessionStorage`; si sigue libre su plaza, el anfitrión recupera su última posición, arma y munición. El mundo sigue corriendo. Otro navegador o pestaña sin esa identidad entra como compañero nuevo y comparte el estado del equipo, no la mochila anterior. Reiniciar después de ganar o perder sí borra la reserva.

**Ceder el mando.** Si el anfitrión pulsa *Abandonar sala* con el compañero conectado, envía al suplente designado un checkpoint completo de reglas, no una foto visual. El sucesor conserva radio, defensas, cola, RNG, tiempos, proyectiles y equipo; reconstruye la física local y sigue en el mismo código. El anfitrión anterior puede volver como invitado. Si estaban en el vestíbulo, se vuelve a esperar a dos listos. La elección comprueba sala, partida, época y secuencia para no duplicar el relevo. El mismo mecanismo se intenta al cerrar la pestaña, pero la entrega de esa última despedida no está garantizada si se mata el proceso, se va la luz o se corta la red. Sin confirmación no se elige un segundo anfitrión automáticamente durante una partición. No es un sistema antitrampas ni un servidor de consenso.

Para reproducir el recorrido en dos ventanas: `npm run test:e2e -- relevo.e2e.mjs`. `npm run test:e2e -- reconexion-corte.e2e.mjs` comprueba el reingreso cuando el invitado pierde solo la subida o todo su transporte local y el anfitrión sigue activo. El código y la plaza sobreviven; no simula un fallo del proveedor ni un corte abrupto del anfitrión. La [prueba aparte de caída del renderer](../tests/browser/corte-host/README.md) provoca un crash real durante la oleada en Chromium local: el invitado vuelve al menú con el motivo visible, sin heredar autoridad ni publicar un resultado. Las pruebas `tests/relevo-sesion.test.ts` y `tests/reconexion-sesion.test.ts` comprueban además inventario, tiempo, cola, RNG, reinicio y reingreso sin depender de Supabase.

## Configuración

Todos los números (velocidades, vidas, daños, costes, oleadas, tiempos y el mapa) están en
`src/config.ts`. Cambiarlos no requiere tocar la lógica.

## Arquitectura

```
src/
  config.ts        números del juego
  sim/             reglas puras (sin Three.js ni DOM): se reutilizan en el online
    grid.ts        mapa del patio y zona construible
    pathing.ts     mapa de distancias con coste por barricada
    game.ts        partida: fases, oleadas, disparos, piezas, zombis
    types.ts       estado serializable y comandos
  render/          Three.js: solo lee el estado y dibuja
  ui/hud.ts        interfaz HTML
  net/             sesiones local / anfitrión / invitado
tests/             pruebas de las reglas con Vitest
```

## Identidad visual

Noche fría en un patio de hormigón iluminado por farolas de sodio naranjas. La radio es el único
foco cian: emite ondas de señal por el suelo que pasan de cian a rojo según pierde vida, y su
indicador cambia de "TX 98.6 MHz" a "SEÑAL DÉBIL". Interfaz con aspecto de equipo de radio
(lecturas monoespaciadas, bordes cian). Los supervivientes llevan chaleco naranja o azul y una
mochila con antena.

## Animación y sonido

- Cada zombi tiene esqueleto simple (caderas, hombros, cabeza): camina con un ciclo de paso que va a
  la velocidad real del zombi (más lento si está ralentizado), el común cojea, el corredor corre con
  los brazos atrás, el bruto arrastra los brazos y el hinchado tiene la barriga latiendo (más deprisa
  cuando va a reventar). Al atacar levantan los brazos y golpean al ritmo de su `cadenciaGolpe`.
- Salen del suelo al aparecer, destellan en rojo al recibir daño y al morir se desploman de espaldas.
- Cada zombi tiene un tono de piel y ropa ligeramente distinto.
- Fuera del patio: coches calcinados, árboles secos, bidones con fuego y ceniza flotando.
- Sonido sintetizado con WebAudio (`src/audio.ts`, sin archivos): disparos de cada arma, torretas,
  explosiones, gemidos de zombis según la distancia, golpes en la radio, sirena de oleada y de horda.


## Mapas y niveles

Se elige en el menú. El anfitrión de una sala elige por los dos: el invitado recibe el mapa y el
nivel al unirse. Los mapas están en `src/maps.ts` y se convierten en una configuración normal con
`buildConfig(mapa, nivel)`, así que las reglas no cambian.

| Mapa | Entradas | Idea |
| --- | --- | --- |
| Patio de la emisora | Oeste y este | 30 × 30; dos flancos abiertos y una explanada al sur para retroceder |
| Gasolinera de la nacional | Oeste, este y norte | Tres frentes: hay que repartir la defensa |
| Muelle helado | Norte y sur | Dos calles entre contenedores: las hordas giran hacia la radio desde lados opuestos |
| Hospital San Telmo | Las cuatro | Urgencias al oeste: dos alas dejan cuatro celdas para trampas; los otros tres frentes siguen abiertos |

**Patio ampliado.** Pasa de 30 × 22 a 30 × 30: tres filas al norte y cinco al sur,
224 casillas transitables nuevas y 208 construibles (496 → 704). Las puertas, la
radio y los cuatro obstáculos conservan su posición relativa; se prolongan los
flancos del carril de combate oeste–este en vez de alejar las puertas. La primera
oleada mantiene el coste de ruta de las ocho apariciones. En las comparaciones de
simulación sin defensa en Normal, el primer enemigo llega a la radio a los 9,80 s;
con la anticipación nueva, el primer golpe del común llega a los 10,10 s en la
repetición comprobada. No es una zona segura:
los zombis pueden recorrerla y seguir haciendo daño. **C** permite ver el nuevo
espacio en táctica; en FPS las marcas de suelo señalan los flancos sin añadir
obstáculos. En cooperativo, ambos necesitan la misma versión para compartir plano.

**Leer los flancos.** El plano del menú y las marcas pintadas distinguen
**Norte · Mantenimiento** y **Sur · Maniobra**. Norte sirve para rodear la
radio; sur tiene más fondo para tomar distancia. Son
referencias, no zonas seguras: si te persiguen, sigue moviéndote alrededor de
la radio. El equipo industrial del Patio conserva sus huellas; ni los modelos
ni la pintura cambian el movimiento, las oleadas o el cooperativo. Para probarlo,
abre Patio de campaña, alterna **C**, construye una defensa junto a la radio y
comprueba que puedes salir y volver por ambos flancos. Coloca otra defensa en
la explanada sur para comprobar que es jugable y no solo decorado.

**Qué cambia al defender.** En el Muelle, las rutas de los comunes desde el centro de las puertas norte/sur pasaron de 13/14 a 19/19 casillas contando inicio y fin; no son segundos ni metros. Hay que elegir entre minar ambas calles o concentrarse en sus giros. En el Hospital se conserva el acceso directo a la radio desde las cuatro puertas, pero se estrecha el paso oeste entre los edificios. Es posible fortificar esa entrada sin que la misma defensa proteja el este.

**Medición antes/después** (Normal, semillas 1–3, una y dos personas simuladas, tres estrategias, 36 partidas por versión). Oleada alcanzada por un bot o pareja con expansión: Muelle solo **1–2 → 2**, en pareja **1–2 → 1–3**; Hospital solo **1 → 1**, en pareja **1–30 → 27–30**. Las 72 partidas terminaron en derrota: alcanzar la 30 no significa ganarla. Otras tres semillas (7, 11, 19) en Hospital/pareja/expansión dieron **30/30/28 → 28/29/28**. Se descartó bloquear las dos líneas de tiro laterales: con semillas 1–3 aquella versión restringía esa misma pareja a las oleadas 1–2. No se han repetido aquí todas las pruebas de Tranquilo y Pesadilla; no son estimaciones para personas.

| Nivel | Vida zombis | Zombis por oleada | Chatarra | Preparación entre oleadas |
| --- | --- | --- | --- | --- |
| Tranquilo | ×0,85 | ×0,85 | ×1,25 | 30 s |
| Normal | ×1 | ×1 | ×1 | 25 s |
| Pesadilla | ×1,3 | ×1,2 | ×0,85 | 18 s |

**Estrellas** (se guardan en este navegador, `localStorage`): ★ superar la oleada 10, ★★ la 20,
★★★ aguantar las 30. *Normal* se desbloquea con 1 ★ en *Tranquilo* del mismo mapa, y *Pesadilla*
con 2 ★ en *Normal*. Todos los mapas están abiertos desde el principio.

El apartado **Equilibrio comprobado** separa las mediciones de los cuatro mapas por nivel.
