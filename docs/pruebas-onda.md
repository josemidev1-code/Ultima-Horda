# Onda Brava · Registro de pruebas

**26 de diciembre de 2026.** Windows, Google Chrome 159.0.8154.113, gráfica NVIDIA RTX 5080. La simulación se ejecuta en el anfitrión. Las pruebas en sala utilizan conexiones WebSocket reales contra el servidor local de aula. Los perfiles de navegador se abren en un mismo equipo. No se ha medido el Intel Linux del aula, la red física del instituto ni un proyecto remoto de Supabase.

## Qué se comprobó

| Ejercicio | Evidencia local |
|---|---|
| Código y compilación | TypeScript estricto y compilación de producción correctos. Vite avisa del tamaño del módulo de Rapier, que incluye el motor de física WebAssembly. |
| Vitest | 506 pruebas superadas en 103 archivos de todo el repositorio. Dos estudios del modo clásico se activan por separado y también pasaron. |
| Playwright | 15 recorridos superados en Chrome. Incluyen el modo clásico, la partida nueva, la pausa, los dos tamaños del mapa, el ratón, los cambios de anfitrión y la reentrada. |
| Manejo | Las teclas y el ratón permiten completar las tres noches. Se probó mantener el disparo mientras se usan el botón derecho y el central. También se restringió la captura del ratón y la lectura del mando dentro de un marco. El arrastre y las flechas mantuvieron el giro. |
| Ayuda | Al arrancar aparecen WASD y ratón. Si no se encuentra la casa, Tab sugiere el mapa. El cofre anuncia el poder, E lo abre y R permite volver. La sugerencia de adelantar la noche espera a la entrega. El jugador puede seguir usando Intro antes. |
| Red | HTML y archivos del mismo origen, dos salas aisladas, ocho plazas, noveno sin plaza, relevo y vuelta por código. En una derrota, los siete invitados pidieron revancha y los ocho volvieron al día uno. Al cerrar quedaron cero salas y conexiones. |
| Interfaz | 14 pantallas de menú y resultado en 30 tamaños de ventana. 420 combinaciones sin desbordamientos detectados, incluso con ocho participantes, tres cifras en apoyos y expulsiones y siete votos de revancha. El tacto se simuló en Chrome. Falta un móvil físico. |
| Recuperación | Tras provocar una pérdida del contexto WebGL 2 en solitario, el reloj se detuvo, reapareció la pausa y la misma partida continuó. El navegador devolvió cero errores gráficos al reanudar. |

## Tres partidas completas en dificultad Brava

Los scripts juegan con las entradas del navegador. Se usan perfiles nuevos y la lectura del estado para comprobar cada paso. No se escribe el resultado ni se adelanta el reloj en estos recorridos. Las capturas son de partidas automatizadas. La semilla, las rutas y la puntería cambian las cifras de cada repetición.

| Jugadores | Puntos de equipo | Expulsiones | Radio final | Prueba destacada |
|---:|---:|---:|---:|---|
| 1 | 17.750 | 86 | 100 % | Teclado y ratón, tres casas, tres temas, dos mejoras, estrella y un solo interrumpido |
| 2 | 35.180 | 130 | 100 % | Tres pases, 20 y 38 apoyos, 185 XP cada uno y trajes distintos tras recargar |
| 8 | 52.690 | 205 | 100 % | Tres estrellas, dos solos interrumpidos y los ocho marcadores iguales, con 40 apoyos en total |

Verificar una victoria y una derrota da más información que limitarse a contar victorias. En el ensayo de red se dejó caer la radio deliberadamente y se compararon los resultados de todos los usuarios antes de repetir. La puntuación y los trajes se guardan por perfil y dirección de la web. No existe una clasificación central del instituto.

## Rendimiento

El [laboratorio del curso](https://aulaenlanube.com/programacion-ia/juego-3d/laboratorio/) toma como orientación 60 FPS, unos 16 ms por fotograma, menos de 200 llamadas de dibujo, unos 300.000 triángulos y texturas de referencia de 1024 px. Los números siguientes son medidas de desarrollo. No pronostican el resultado del aula.

La prueba externa dibuja ocho personajes, catorce rivales y ocho trampas en un escenario sintético. Se fuerza una vista exigente, sin el límite normal del juego, el menú, el audio ni los mensajes de la sala. El p95 es el tiempo que no supera el 95 % de los intervalos observados. Se muestran los máximos de llamadas y triángulos.

| Dispositivo | Perfil | Resolución | FPS | p95 | Llamadas | Triángulos |
|---|---|---|---:|---:|---:|---:|
| RTX 5080 | Aula | 960 × 540 | 239,98 | 4,3 ms | 118 | 178.455 |
| RTX 5080 | Alta | 1280 × 720 | 239,98 | 4,3 ms | 118 | 207.087 |
| SwiftShader | Aula | 960 × 540 | 24,92 | 42,2 ms | 118 | 178.359 |
| SwiftShader | Alta | 1280 × 720 | 19,57 | 54,8 ms | 118 | 206.583 |

SwiftShader dibuja por software. El perfil Ahorro evita el suavizado por múltiples muestras al dibujar a 720 × 405. A igual resolución, las dos comparaciones por software pasaron de 26,76 y 26,37 FPS a 41,30 y 39,03 FPS. Hay una llamada extra. La aplicación normal limita el dibujo durante la partida y baja la frecuencia de los menús. En las muestras de la sala de ocho se observaron unos 80 FPS por vista con aceleración en este ordenador.

La prueba gráfica repitió diez arranques por configuración, sin errores WebGL. Se revisó aparte la trayectoria de cámara con Rapier en diez edificios, a tres velocidades, en tres posiciones y por ambos hombros. En las 180 entradas se pudo alcanzar la caja. Los cruces del segmento entre ojos y cámara con la malla bajaron de 1.736 a cero en 143.038 pasos. Al forzar un giro oblicuo en El mirador aún se registró un instante con la línea hacia el centro del cofre tapada. La caja se podía abrir.

## Comprobaciones para el aula

- **Cuatro salas simultáneas.** En el ensayo local de Node se abrieron 32 clientes WebSocket, repartidos en cuatro grupos. Cada partida conservó su propia semilla. Durante la noche salieron los cuatro anfitriones, tomaron el relevo cuatro invitados y los anteriores pudieron volver a su plaza. Al finalizar no quedaron salas ni conexiones. Se comprueba la red con reglas reales, sin representar 32 escenas 3D.
- **Teclado y ratón con carga.** En una partida completa en SwiftShader con la CPU de la pestaña ralentizada por un factor 2,5, el perfil automático pasó de 1280 × 720 a 720 × 405. Las muestras durante el combate de la última noche dieron de 46 a 52 FPS. La radio acabó al 100 % y el marcador en 18.600. La comparación se hizo en el PC de desarrollo. Una repetición posterior se detuvo al pausar el proyecto.
- **Descarga.** En Chrome con una ventana de 960 × 540 se midió la suma de `transferSize` desde la portada hasta iniciar la noche sin disco. La primera carga con dos temas pasó de 4.580.000 a 2.590.197 bytes al comprimir el código. En una recarga normal inmediata de ese recorrido se registraron 2.223 bytes usando la caché. Los valores excluyen el tráfico de juego en red.

## Equilibrio

El ensayo de reglas utiliza 13 combinaciones de estrategia, dificultad y tamaño de grupo, con 32 semillas por combinación. En solitario, Aprende ganó 32 de 32 partidas en Paseo y 25 de 32 en Brava. El perfil quieto perdió las 32 en Brava. Con varias personas simuladas, la puntería coordinada produjo victorias demasiado regulares para estimar la dificultad de una clase.

Para decidir el ritmo se compararon las mismas semillas antes y después de adelantar refuerzos entre grupos tras despejar todas las calles y dar un respiro si la radio estaba en peligro. En las 669 victorias individuales comunes, el tiempo de espera acumulado medio cayó de 22,06 a 16,02 segundos. La prueba con personas debe registrar si hay margen para pensar y si la gente quiere repetir. Véanse los [referentes y preguntas de clase](referentes-onda.md).

## Cómo repetirlo

Se necesitan Node.js 22.12 o posterior, Chrome y WebGL 2. Ejecuta las órdenes desde la carpeta del código fuente. Para usar Chrome instalado con Playwright, define `PLAYWRIGHT_CHROMIUM_EXECUTABLE` con la ruta del ejecutable. Sin esa variable, la batería general de Playwright usa su Chromium instalado. Las utilidades de partidas largas lanzan Chrome.

```sh
npm ci
npm test
npm run build
npm run test:aula
npm run test:clase -- ../pruebas/clase
npm run test:e2e
npm run test:solo -- ../pruebas/solo --raton
npm run test:solo -- ../pruebas/lento --raton --software-lento
npm run test:pareja -- ../pruebas/pareja
npm run test:ocho -- ../pruebas/relevo
npm run test:victoria-ocho -- ../pruebas/banda
npm run test:estres -- --out ../pruebas/graficos
npm run test:estres -- --swiftshader --out ../pruebas/software
npm run balance:onda -- 32
```

Cada prueba de partida larga guarda capturas e informe en su directorio. Usa carpetas nuevas en las repeticiones. La herramienta de estrés mide el dibujo y tiene su propio informe. La revisión de cruces geométricos, la comparación histórica de ritmo y la matriz de pantallas se hicieron durante el desarrollo y no forman parte de `npm test`.

Para activar los estudios largos del clásico por separado en Linux, usa estas órdenes.

```sh
VITE_BALANCE_STUDY=patio-60 npx vitest run tests/balance-estudio.test.ts
VITE_BALANCE_STUDY=pico-30 npx vitest run tests/balance-estudio.test.ts
```

## Hoja de aula

Apunta el equipo, procesador, GPU, versión de Linux y del navegador y si hay aceleración. Abre **Ajustes → Probar este PC** y copia el resumen de los dos perfiles. Conserva una captura de **F3** durante la última noche. Si la página va lenta, prueba Ahorro. Si faltase WebGL 2, hay que comprobar el soporte de ese navegador y equipo antes de continuar.

| Caso | Perfil | Resolución | FPS | p95 si aparece | Llamadas | Triángulos | Incidencia |
|---|---|---|---|---|---|---|---|
| Prueba 1 | | | | | | | |
| Prueba 2 | | | | | | | |
| Noche 3, equipo A | | | | | | | |
| Noche 3, equipo B | | | | | | | |

Comprueba el enlace autorizado en dos equipos físicos. Verifica una entrega, la misma puntuación al final, la salida del anfitrión, la reentrada y la revancha. Anota si el equipo pide otra partida sin sugerírselo. Conserva recuentos sin nombres. Más detalles en [red del aula](aula-local.md) y [autoevaluación](autoevaluacion-onda.md).
