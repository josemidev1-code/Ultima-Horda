# Onda Brava · Autoevaluación

**16 de 18 apartados preparados o comprobados.** El recuento incluye 14 comprobados localmente, 2 que necesitan intervención del alumno y 2 pendientes del instituto. Es un 88,9 % de cobertura de esta lista de trabajo. No equivale a una nota, a un baremo de Edu ni a un porcentaje de rendimiento garantizado.

La referencia es el apartado 5 de «Proyecto 3 - Juego 3D - Requisitos y rúbrica.txt». La [guía del juego 3D](https://aulaenlanube.com/programacion-ia/juego-3d/) marca los hitos. La [sesión 1](https://aulaenlanube.com/programacion-ia/juego-3d/sesion-01/) describe el trabajo en el repositorio y la publicación. El [laboratorio](https://aulaenlanube.com/programacion-ia/juego-3d/laboratorio/) aporta referencias técnicas. Se consultaron el 26 de diciembre de 2026. La tabla numérica del juego 2D no se ha aplicado al 3D. Las salas de hasta ocho son una elección de este proyecto inspirada en el ejemplo Chispa.

**V** indica que la función o el documento dispone de evidencia repetible en el entorno de desarrollo. **F** indica trabajo preparado que necesita demostración personal. **P** indica una comprobación que requiere el centro. La comprensión del código y la exposición solo las puede demostrar el alumno.

## Primer hito · 10 de 11

| Apartado | Estado | Qué enseñar y qué queda |
|---|:---:|---|
| Diseño | **V** | Explicar la partida y los límites con la ficha de una página. [diseno-onda-brava.md](diseno-onda-brava.md) |
| Escena 3D | **V** | Cambiar de tamaño, mostrar F3 y comparar el mismo reloj a 15, 30, 60 y 144 FPS. [onda-ritmo.test.ts](../tests/onda-ritmo.test.ts) |
| Escenario | **V** | Regenerar las diez casas, entrar por cada puerta y revisar la cámara junto a las jardineras. [vallepino.ts](../src/vallepino.ts) |
| Protagonista | **V** | Correr, girar, cambiar de hombro, saltar y disparar mientras se activa la bocina. [onda-raton.e2e.mjs](../e2e/onda-raton.e2e.mjs) |
| Físicas | **V** | Intentar atravesar una casa y salir del barrio con la cápsula de Rapier. [onda.test.ts](../tests/onda.test.ts) |
| Rivales | **V** | Llegar hasta el Rey del Ruido y cortar su solo con disparos o una onda. [solo-onda.mjs](../herramientas/solo-onda.mjs) |
| Resultado | **V** | Completar las tres noches o perder por radio apagada o por agotar el tiempo sin disco. [onda-vinilos.test.ts](../tests/onda-vinilos.test.ts) |
| Pruebas | **V** | Repetir las pruebas de lógica, puntería, temporización, puntuación y relevo. `npm test` |
| Rendimiento | **P** | Medir en el Intel con Linux del aula y guardar también una lectura de F3 en partida. `Ajustes → Probar este PC` |
| Autoría | **F** | Se conserva el [trabajo anterior](https://github.com/josemidev1-code/Ultima-Horda/commit/caa07cfd6c487a729767e8fc7ab3590fd8f869b7) y el [cambio de Onda Brava](https://github.com/josemidev1-code/Ultima-Horda/commit/c3fd17e2851b9eaf7858a6aa725df17b2950c195). El alumno debe explicar una decisión, su prueba y el papel de la IA. [ia-onda-brava.md](ia-onda-brava.md) |
| Créditos | **V** | Localizar los modelos propios, las licencias de fuentes y el origen de la música. [CREDITOS.md](../CREDITOS.md) |

## Versión en red · 6 de 7

| Apartado | Estado | Qué enseñar y qué queda |
|---|:---:|---|
| Salas | **V** | Crear un dúo y un grupo de ocho. Rechazar al noveno sin expulsar a nadie. [probar-ocho.mjs](../herramientas/probar-ocho.mjs) |
| Sincronización | **V** | Comparar discos, resultado, puntos y contadores de todos los miembros en la victoria. [victoria-ocho.mjs](../herramientas/victoria-ocho.mjs) |
| Continuidad | **V** | Cerrar al anfitrión, continuar con un compañero y volver con el código. Hay pruebas con pérdida y retraso. [onda-latencia.test.ts](../tests/onda-latencia.test.ts) |
| Clasificación | **V** | Recargar el navegador, comprobar récords y conservar trajes. El registro es local a cada perfil. [pareja-onda.mjs](../herramientas/pareja-onda.mjs) |
| Interfaz y audio | **V** | Revisar la ayuda, el mapa, el volumen y la revancha. Probar los tres botones del ratón a la vez. [onda-audio.test.ts](../tests/onda-audio.test.ts) |
| Publicación | **P** | Faltan el alojamiento autorizado por el centro y la partida desde un segundo ordenador físico. [aula-local.md](aula-local.md) |
| Defensa | **F** | El guion está preparado. Queda que el alumno explique una regla, su prueba y un fallo ante el profesor. [defensa-onda-brava.md](defensa-onda-brava.md) |

## Cómo cerrar los pendientes

1. **Rendimiento.** En el ordenador del centro, anota el modelo, Linux, navegador, si se usa aceleración, resolución, FPS, tiempo de fotograma p95, llamadas y triángulos. Compara los perfiles propuestos y repite en la noche tres con varias personas. El [registro de pruebas](pruebas-onda.md) incluye una tabla vacía.
2. **Publicación.** En la dirección que facilite el centro, abre dos ordenadores, crea una sala, comparte un disco, comprueba los resultados, cierra el anfitrión y vuelve con el código. Conserva una captura de ambos lados. El servidor de aula es una alternativa de red local. Una dirección 127.0.0.1 solo funciona en el propio PC.
3. **Trabajo personal.** Revisa los cambios, señala una corrección real y ensaya la [defensa](defensa-onda-brava.md). Con `git show c3fd17e -- src/controls/onda.ts e2e/onda-raton.e2e.mjs` puedes relacionar la lectura de los botones del ratón con su prueba de Chrome. El guardado del código en GitHub no acredita una demostración personal ni la publicación jugable en el centro.

## Lo que interesa saber antes de enseñar el juego a todo el instituto

En una primera partida, observa si cada persona abre una caja y vuelve a la plaza sin ayuda. Anota si el equipo pide repetir y qué momento recuerda. Los resultados de Chrome validan el programa. Las ganas de jugar otra vez se comprueban con personas. [Prueba de clase y referentes](referentes-onda.md).
