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
