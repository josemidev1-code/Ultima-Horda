# Auditoría WebGL del presupuesto

En cualquier partida, **F3** muestra FPS calculados entre cuadros y las llamadas de dibujo y triángulos del último cuadro de `WebGLRenderer.info.render` (incluye sombras). F3 lo vuelve a ocultar. “Presupuesto superado” se refiere a más de **200 llamadas** o **300.000 triángulos**, no al rendimiento garantizado de un ordenador concreto.

## Repetir la carga

Con `npm ci`, Chrome/Chromium y desde la raíz, ejecuta:

```sh
CHROME_BIN=/ruta/a/chromium CHECK_F3=1 node scripts/auditar-render.mjs
```

El comando abre Vite únicamente en loopback y una pestaña con perfil temporal, sin Supabase. Se pueden usar una URL Vite local existente como argumento, `CAPTURE_DIR` para conservar imágenes y `SOFTWARE_WEBGL=1` **solo en una nube de pruebas aislada** para usar SwiftShader sin sandbox del navegador. La auditoría sale con código distinto de cero cuando se supera cualquiera de los dos límites, aparece un error de consola/WebGL o falla la prueba opcional del panel.

Carga determinista: cuatro mapas, dos operadores, 32 zombis (ocho de cada tipo; ocho heridos y cinco ralentizados), 16 defensas de cuatro tipos en celdas construibles y rutas visibles. La cámara FPS mira el tablero desde el oeste; la táctica muestra el conjunto. Los modelos y el recorrido de render son los del juego. `renderer.info` no mide latencia de GPU: el FPS observado en SwiftShader no representa un portátil con aceleración física.

## Resultado medido: carga R6 con los actores esqueléticos R14

Chromium headless, SwiftShader WebGL, ventana 1280 × 800, DPR 1, con sombras. Se comprobó que los 34 actores tenían cargado su GLB antes de medir. En la variante de ráfaga se añadió una explosión y ocho disparos con impacto (cuatro de jugador y cuatro de torreta). Dos perspectivas × dos variantes × cuatro mapas = **16 capturas medidas**, ninguna con error WebGL o de consola. No se ocultó la ruta ni se desactivaron sombras para la auditoría.

| Mapa | Máx. llamadas (4 casos) | Máx. triángulos (4 casos) |
| --- | ---: | ---: |
| Patio de la emisora | 147 | 256.948 |
| Gasolinera | 151 | 256.572 |
| Muelle helado | 154 | 257.488 |
| Hospital San Telmo | 150 | 260.776 |

La carga indicada queda por debajo de ambos límites. Los contadores pueden variar ligeramente por la onda de la radio y el instante de captura; no se trata de un tope sobre cualquier número de enemigos, defensas o efectos. Para reproducir la medición completa, añadir `REQUIRE_GLBS=1 CHECK_BURST=1 CHECK_F3=1` al comando anterior. Se comprueba también que F3 abre y cierra el panel con eventos de teclado reales. Las ocho capturas estables del punto de partida (sin estas optimizaciones ni los actores R14) llegaban a **573 llamadas**; no se atribuye toda la rebaja al instanciado de defensas.

Última verificación con el común, el bruto y el hinchado retocados: los 16 perfiles y
34 modelos cargados pasaron. Máximos medidos: **154 llamadas** y **237.808
triángulos**, sin errores GL ni de consola; F3 mostró también una lectura de FPS
en SwiftShader. Esta cifra de FPS no describe una GPU de portátil.

## Comprobación adicional de una horda tardía

En Chromium/SwiftShader se simuló un fragmento de la oleada 30 con dos operadores y
16 defensas, se congeló la escena para comparar el mismo encuadre y se comprobaron
las dos vistas con los GLB cargados. En la Emisora con 44 zombis vivos, la vista
más exigente pasó de 169 llamadas y 304.424 triángulos a 149 y 245.114. Otra
muestra con 47 vivos bajó de 177 llamadas y 318.418 triángulos a 154 y 254.240.
En Hospital con 45 vivos se pasó de 174 llamadas y 311.476 triángulos a 153 y 251.506.

Se prioriza la sombra dinámica cerca del operador y de la radio, conservando el
modelo, animaciones y posición de todos los zombis; con hasta 32 se mantienen
todas las sombras. El control de 16 perfiles en cuatro mapas, con 32 zombis, dio
máximos de 155 llamadas y 237.784 triángulos. Inyectar 71 actores en una de las
escenas tardías lleva a 177 llamadas y 320.914 triángulos; con 94 se alcanzan
201 llamadas y 384.750 triángulos. La sobrecarga sintética no cumple el presupuesto
y no equivale a una partida real. Estos números
no cubren todas las distribuciones posibles ni miden FPS en hardware físico.

## Reproducir el pico simulado de una oleada

El perfil normal de 32 enemigos y el perfil de instantánea son pruebas distintas. Esta segunda prueba usa el menú local, carga el mapa y fija el estado de dos bots del estudio a 60 Hz. No añade enemigos ni ráfagas. El jugador local conserva su posición y orientación; la cámara táctica encuadra el tablero entero. La medición espera todos los GLB. Guardar los resultados fuera del repositorio:

```sh
salida="$(mktemp -d)"
VITE_BALANCE_STUDY=pico-30 VITE_PEAK_DUMP=1 npm test -- --run tests/balance-estudio.test.ts --disableConsoleIntercept --silent=false > "$salida/picos.log"
node --input-type=module - "$salida/picos.log" "$salida/pico.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const casos=readFileSync(process.argv[2],'utf8').split('\n').filter(l=>l.startsWith('FOTO30 ')).map(l=>JSON.parse(l.slice(7)));
if(casos.length!==24)throw Error('Se esperaban 24 instantáneas de la matriz de oleada 30.');
const mayor=casos.reduce((a,b)=>a.metrics.peak>=b.metrics.peak?a:b);
writeFileSync(process.argv[3],JSON.stringify(mayor));
JS
RENDER_SNAPSHOT="$salida/pico.json" CAPTURE_DIR="$salida" CHROME_BIN=chromium node scripts/auditar-render.mjs
```

En la revisión de la oleada 30, el máximo de los 24 casos fue **Muelle / Normal / semilla 3**, 96 vivos en el paso 978 (16,30 s), con 109 aún por aparecer. Es el estado de la simulación iniciada directamente en esa ronda, no una partida humana jugada de principio a fin. Con 16 defensas y 98 GLB cargados, el encuadre FPS dio **126 llamadas / 216.540 triángulos**; el táctico, **222 / 390.560**. Ningún error WebGL. Por tanto **R6 es parcial en un pico real simulado**, aunque el perfil normal cumpla. El replay guarda `pico-fps.png` y `pico-top.png` si se solicita; debe devolver código **1** al superar cualquiera de los dos límites. Un tiempo de CPU para enviar órdenes de dibujo no es tiempo de GPU ni FPS de un portátil.

## Agrupación de barras de salud

Sobre el mismo plano anterior de Muelle y la misma instantánea de 96 actores,
se pasó de **222 a 184 llamadas** en la vista táctica. Los triángulos se mantienen
en 390.560: la vista táctica sigue por encima de ese presupuesto. En primera
persona se pasó de 126 a 112 llamadas; al dibujar el lote de una vez entran en
la orden algunos planos que antes se descartaban en CPU (216.540 → 216.588
triángulos). Todos los modelos y las barras de los heridos conservan su forma y
posición. Es una comparación controlada del lote, no una medición de FPS físicos
ni una promesa de coste idéntico con el nuevo plano del mapa.

### Pico con el trazado nuevo de Muelle

Se repitieron los 24 ensayos del generador en los mapas revisados. El máximo
volvió a ser Muelle / Normal / semilla 3, ahora con **123 zombis** al cabo de
20,68 s simulados (82 aún en cola). Es una muestra más densa, no una comparación
controlada a igual cantidad. El replay, con 125 GLB y 16 defensas, dio **152
llamadas / 317.944 triángulos** en primera persona y **218 / 467.290** en vista
táctica. No hubo error WebGL: el código 1 procede de los límites. Los pasillos
nuevos retienen a la horda más tiempo en esta muestra; agrupar barras no resuelve
el coste de sus mallas. El siguiente ensayo debe probar un nivel de detalle
lejano preservando siluetas y animaciones cercanas. No se limitó la cantidad
de enemigos ni se cambió la oleada para obtener un resultado favorable.

### Nivel de detalle escalado: misma instantánea, mismo encuadre

Las cuatro especies tienen ahora una malla lejana generada en Blender. No cambia
el modelo cercano ni se retira ningún zombi. Cambia la geometría del mismo modelo
animado: esqueleto, clips y pose se conservan; se recupera el detalle al acercar
la cámara. Al medir el pico de Muelle con 123 vivos, se cargaron los 125 GLB y las
cuatro mallas lejanas, sin recurrir al respaldo.

| Vista | Llamadas antes → después | Triángulos antes → después | Zombis lejanos |
| --- | ---: | ---: | ---: |
| Primera persona | 152 → 132 | 317.944 → 199.384 | 40 de 123 |
| Táctica | 218 → 198 | 467.290 → 174.216 | 123 de 123 |

Añade `REQUIRE_LOD=1` al replay para exigir que las geometrías lejanas carguen.
La matriz habitual de 16 perfiles también pasa. El pico táctico queda solo dos
llamadas por debajo del techo; este resultado no cubre toda composición ni mide
FPS en hardware físico. No se modificaron las reglas ni la cantidad de enemigos.

### Margen adicional en el mismo pico: farolas agrupadas

Las cuatro luces puntuales conservan posición, color, intensidad y alcance.
Solo se dibujan en dos lotes sus cuatro postes y bombillas, con la misma
geometría, materiales y comportamiento de sombras. Repetición estricta
con los mismos 123 zombis, 16 defensas y 125 GLB cargados:

| Vista | Llamadas antes → después | Triángulos antes → después |
| --- | ---: | ---: |
| Primera persona | 132 → 130 | 199.384 → 199.456 |
| Táctica | 198 → 192 | 174.216 → 174.216 |

En FPS se envían 72 triángulos adicionales porque el lote contiene alguna
instancia fuera del cuadro. El margen táctico medido sube de dos a ocho
llamadas; no es una certificación de todas las escenas ni de FPS físicos.

## Pulido del bruto farero

El validador reprodujo la misma instantánea de Muelle / Normal / semilla 3,
tick 1.241: 123 zombis, 2 operadores, 16 defensas y 125 GLB cargados, sin
respaldo procedural ni errores de WebGL. El rediseño del bruto y el conjunto
de pulido conservan las llamadas y reducen los triángulos en este caso:

| Cámara | Antes | Nueva ronda |
| --- | ---: | ---: |
| Primera persona | 130 llamadas / 199.456 triángulos | 130 / 189.556 |
| Táctica | 192 llamadas / 174.216 triángulos | 192 / 166.656 |

Por separado, la marquesina de Gasolinera añade 468 triángulos y ninguna
llamada en dos encuadres reproducidos frente al portón. No se combinan ambos
resultados en un supuesto máximo global; ninguno equivale a una medición de GPU
en un portátil real.

### Segunda revisión: común operario

La revisión del común conserva los 125 GLB y el mismo instante, cámaras y
escenario. Primera persona: **131 llamadas / 180.036 triángulos** (+1 llamada
y −9.520 triángulos respecto al lote anterior); táctica: **192 / 158.656**
(mismas llamadas, −8.000 triángulos). Sin errores WebGL ni respaldo. En el
encuadre de un solo actor no cambian las llamadas; no se extrapola ese
resultado al pico completo.

### Arranque del auditor estándar

La auditoría normal espera una sesión nueva con el identificador de mapa
solicitado antes de inyectar la carga. Si no aparece en 20 segundos, informa
del mapa solicitado y del observado en vez de contar una escena anterior o
leer una sesión nula. El camino de instantánea no cambia. En una
repetición independiente en Chromium frío, los 16 perfiles normales
cargaron 34 GLB cada uno con cero errores; máximos observados de 137
llamadas y 216.532 triángulos antes del nuevo corredor.

### Tercer modelo: corredor mensajero

En el mismo replay exigente de Muelle con 123 zombis, 16 defensas y 125 GLB,
el validador obtuvo **131 llamadas / 172.990 triángulos** en primera
persona y **192 / 153.526** en táctica. No hubo error WebGL ni respaldo.
Coinciden las llamadas de la revisión del común y bajan los triángulos
en ambas vistas. Es una comparación controlada, no FPS físicos.

### Cuarto modelo: hinchado evacuado

Con el rediseño de las cuatro especies, el mismo pico de 123 zombis en
Muelle da **131 llamadas / 171.300 triángulos** en primera persona y
**192 / 151.906** en táctica. Los 125 GLB cargaron sin respaldo ni error.
La malla del hinchado añade forma al chaleco y reduce triángulos respecto
a la ronda anterior; ni estas cifras ni la prueba aislada equivalen a FPS
físicos ni a una campaña completa.

### Receptor de la estación

La carcasa, asa, dial y altavoz usan el lote estático existente; antena,
señal e interacciones no cambian. En dos planos locales de Hospital el
receptor añadió 536 triángulos sin añadir llamadas. Con la misma
instantánea estricta de Muelle, el conjunto dio **131 / 171.568** en FPS
y **192 / 152.442** en táctica, los 125 GLB cargados, sin respaldo ni
error WebGL. El dial se lee al acercarse, no desde toda la vista de mapa.

### Operador 0 y coste en partida

El técnico mantiene una primitiva y sus seis clips; el jugador local no
ve su propia malla en primera persona. El replay integrado de Muelle (123
zombis, 125 GLB, sin error ni respaldo) da **131 / 171.568** en FPS y
**192 / 148.278** en táctica. La reducción en táctica no cambia el coste
medido en primera persona ni certifica hardware físico.

### Los dos operadores

El GLB de rescate conserva una primitiva y sus seis clips. En el replay
estricto de Muelle con 123 zombis, 16 defensas y 125 GLB, la pareja
actualizada da **131 llamadas / 169.182 triángulos** en primera persona y
**192 / 143.506** en táctica, sin errores WebGL ni respaldo procedural.
En primera persona solo se dibuja la malla del compañero; en táctica
aparecen las dos. No equivale a certificar FPS en hardware físico.

### Dial de la pistola de campo

El dial original solo se dibuja en el modelo de primera persona. La aguja
acompaña el impulso visual de disparo y su recorrido se reduce con el
ajuste de movimiento. El encuadre compacto separa el accesorio de la
ficha de equipo sin mover mira, cámara o HUD. A 760×570 y 960×640, la aguja
se probó en oleada con avance y disparos, con y sin movimiento reducido.

En el replay de Muelle con 123 zombis, 16 defensas y 125 GLB, se midieron
**131 llamadas / 169.598 triángulos** en primera persona y
**192 / 143.506** en táctica, sin errores ni respaldo. Son 416 triángulos
más en FPS y sin cambios en táctica respecto al reparto completo.

### Bobina ralentizadora

La silueta elevada separa la bobina de la placa de pinchos, especialmente
cerca en FPS. La vista táctica general conserva sus marcas y el material
del fantasma; a esa escala no se distinguen los detalles finos del
carrete. Solo cambia el modelo: mismas casillas, reglas y lotes. La
bobina reduce 144 triángulos por malla. Con 123 zombis, 16 defensas y
125 GLB, el replay estricto dio **131 llamadas / 169.022 triángulos** en
primera persona y **192 / 142.930** en táctica, sin errores ni respaldo.

### Placa de pinchos facetada

La placa original procedural conserva huella, material de previsualización
y lotes. La base oscura y los dientes marfil en abanico se distinguen
mejor desde cerca, con escaso cambio en la vista táctica general. Añade
148 triángulos por placa en el encuadre probado, sin llamadas nuevas.
Con cuatro placas en el mismo pico (123 zombis, 16 defensas, 125 GLB),
el replay estricto dio **131 llamadas / 169.614 triángulos** en primera
persona y **192 / 143.522** en táctica, sin errores ni respaldo.

## Medir en tu portátil, sin automatización

Con las dependencias del proyecto ya instaladas, desde la raíz:

```sh
npm run dev -- --host 127.0.0.1 --open /scripts/portatil/
```

En tu navegador habitual, espera el rótulo **123 zombis · tick 1241 congelado**.
Pulsa **F3** (o **Fn+F3**) y anota durante 30 s el intervalo de FPS que ves;
pulsa **C**, espera unos segundos y repite en táctica. Anota también llamadas,
triángulos, navegador, GPU, tamaño de ventana y escala de pantalla. Mantén la
pestaña en primer plano y la aceleración gráfica habitual. Si el navegador usa
renderizado por software, no registres el resultado como FPS de GPU física.

Se incluye la foto del generador de 24 casos descrito arriba (Muelle, Normal,
semilla 3; 82 pendientes, 16 defensas, 125 modelos). Es el mismo replay del
auditor: cámaras fijas, simulación y compras detenidas. Mide los cuadros que
presenta este navegador en el juego de desarrollo, no el coste de IA o física,
ni el tiempo de GPU aislado. Como comprobación **separada**, abre la raíz del
mismo servidor en otra pestaña, juega una oleada local con F3 y etiqueta esa
medición como partida viva, no como réplica del pico. Cierra las pestañas y
detén el servidor con Ctrl+C. El banco no forma parte de la build distribuida.

F3 cuenta el cuadro vivo (hasta el siguiente refresco del panel); el auditor
registra un cuadro solicitado por el script. Aun con la misma foto, tamaño de
ventana y ciclo de render pueden cambiar las cifras: compáralas por separado.

### Barricada con tablón de aviso

Las franjas se leen en ambas caras. En primera persona el tablón se
inclina con el desgaste sin mover los sacos; a escala de mapa el cambio
es discreto. Es original y procedural, sin cambios de colisión, huella
ni reglas. El modelo ahorra 104 triángulos por barricada sin sumar
llamadas. El mismo pico simulado (123 zombis, 16 defensas, 125 GLB)
da **131 llamadas / 169.198 triángulos** en primera persona y
**192 / 143.106** en táctica, sin errores ni respaldo.

### Torreta de taller

La carcasa procedural con asa y dial se distingue mejor de lado en
primera persona. El trípode, la huella y el giro no cambian. Las
comparativas en dos orientaciones y en táctica mantuvieron las mismas
llamadas y redujeron 144 triángulos por encuadre con una torreta. En el
pico de Muelle (123 zombis, 16 defensas, 125 GLB), el replay estricto dio
**131 llamadas / 168.910 triángulos** en primera persona y
**192 / 142.530** en táctica, sin errores ni respaldo.

### Modelo de escopeta en primera persona

El modelo original con asa y dos bandas no cambia el arma en táctica,
la mira ni las reglas. Se encuadró a 760×570 y 960×660. En dos
mediciones con la pistola equipada, el pico de referencia dio
131–132 llamadas y 168.910–168.990 triángulos en primera persona;
192 / 142.530 en táctica. Con la escopeta en la misma escena, dio
**131–132 llamadas / 168.738–168.818 triángulos** en primera persona
y **192 / 142.634** en táctica, sin errores WebGL ni respaldo. Los
cuadros pueden variar ligeramente; no son mediciones de FPS físicos.
