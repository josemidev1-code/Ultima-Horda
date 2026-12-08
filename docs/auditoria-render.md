# Auditoría WebGL del presupuesto

En cualquier partida, **F3** muestra FPS calculados entre cuadros y las llamadas de dibujo y triángulos del último cuadro de `WebGLRenderer.info.render` (incluye sombras). F3 lo vuelve a ocultar. “Presupuesto superado” se refiere a más de **200 llamadas** o **300.000 triángulos**, no al rendimiento garantizado de un ordenador concreto.

## Repetir la carga

Con `npm ci`, Chrome/Chromium y desde la raíz, ejecuta:

```sh
CHROME_BIN=/ruta/a/chromium CHECK_F3=1 node scripts/auditar-render.mjs
```

El comando abre Vite únicamente en loopback y una pestaña con perfil temporal, sin Supabase. Se pueden usar una URL Vite local existente como argumento, `CAPTURE_DIR` para conservar imágenes y `SOFTWARE_WEBGL=1` **solo en una nube de pruebas aislada** para usar SwiftShader sin sandbox del navegador. La auditoría sale con código distinto de cero cuando se supera cualquiera de los dos límites, aparece un error de consola/WebGL o falla la prueba opcional del panel.

Carga determinista: cuatro mapas, dos operadores, 32 zombis (ocho de cada tipo; ocho heridos y cinco ralentizados), 16 defensas de cuatro tipos en celdas construibles y rutas visibles. La cámara FPS mira el tablero desde el oeste; la táctica muestra el conjunto. Los modelos y el recorrido de render son los del juego. `renderer.info` no mide latencia de GPU: el FPS observado en SwiftShader no representa un portátil con aceleración física.
