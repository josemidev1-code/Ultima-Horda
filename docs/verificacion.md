# Comprobación de Última Señal

Guía de trabajo, no certificación del profesor. El enunciado facilitado enumera R1–R14;
la [página de Chispa](https://www.aulaenlanube.com/programacion-ia/juego-3d/) es una
referencia, no este juego. Repite la verificación después de integrar nuevos cambios.

| Requisito | Estado | Dónde o cómo comprobar |
|---|---|---|
| R1 | Verificado | [Alcance](diseno.md): mínimo jugable, 1.0, fuera. |
| R2 | Verificado | AGENTS.md en raíz y CLAUDE.md como importación. |
| R3 | Verificado | [Registro de decisiones](decisiones.md). Incluye física como capa separada. |
| R4 | Verificado | CREDITOS.md, dependencias, procedencia de GLB, fuentes y sonidos. |
| R5 | Verificado | `npm run captura` guarda la partida en `capturas/captura.png` desde Chromium/SwiftShader. |
| R6 | Verificado en los perfiles medidos | [Auditoría WebGL](auditoria-render.md): los 16 perfiles habituales y el pico simulado de 123 vivos de Muelle quedan dentro del presupuesto con el nivel de detalle lejano. Pico: primera persona 131 llamadas / 168 910 triángulos; táctica 192 / 142 530. No garantiza otras cargas ni FPS en hardware físico. [Banco local para medir el mismo pico en un portátil](auditoria-render.md#medir-en-tu-portátil-sin-automatización), todavía sin medición física. |
| R7 | Verificado | En la consola de una partida **local**, `window.ultimaSenal.adelantar(2)` ejecuta 120 pasos. El anfitrión de sala y el invitado lo rechazan. |
| R8 | Parcial | Vestíbulo, interpolación y [reconexión tras corte del invitado y relevo por menú o cierre normal en Chromium](diseno.md#cómo-se-ve-una-sala-en-el-invitado-r8) probados; ranking visible y SQL RLS comprobado en PostgreSQL embebido. Un [crash del anfitrión en Chromium local](../tests/browser/corte-host/README.md) devuelve al invitado al menú con el aviso visible y sin publicar resultado. En [un laboratorio separado de la sesión jugable](../tests/browser/checkpoint-game/README.md), tras una caída real solo la pestaña suplente vigente obtiene el mandato de prueba y restaura el checkpoint confirmado; coincide con la referencia durante 300 pasos. El mismo laboratorio comprueba que [reintentar una compra al cortar antes o después del commit](../tests/browser/checkpoint-game/README.md#compra-con-recibo-tras-perder-la-respuesta-laboratorio-dos-documentos-locales) deja una sola barricada y un único cargo. En el [mismo banco por canal local](../tests/browser/checkpoint-game/README.md#reintento-por-canal-local-al-faltar-el-acuse), el acuse anterior no confirma una orden distinta; reintentar la segunda compra tampoco duplica gasto ni revisión. El [ensayo sintético](relevo-resiliente.md) cubre el registro por separado. El [Puesto de relevo](../herramientas/laboratorio-relevo/README.md) permite construir en dos pestañas antes y después de ceder o cerrar la primera, con la misma chatarra y piezas confirmadas. Es un banco con el reloj de horda detenido. Pendientes: recuperar una sesión de campaña tras ese corte y verificar Supabase autorizado en dos equipos. |
| R9 | Verificado en emulación | FOV, sensibilidad, volumen general y [volumen musical separado](musica.md); menú, pausa, vestíbulo, ciclo de oleadas, mejoras y final. `tests/browser/r9_controls.py` prueba mando emulado, multitáctil y golpe en radio. Falta prueba en hardware físico. |
| R10 | Verificado | `vite.config.ts` usa `base: './'`. En Chromium se sirvió `dist/` bajo `/curso/dam/ultima-senal/`: menú y primera oleada, CSS, Rapier y GLB de operador y zombi cargaron desde la subcarpeta sin errores. Ver README para publicar. |
| R11 | Parcial | Commits pequeños y README. [Referencias de los tres hitos](#referencias-de-los-hitos) identificadas; faltan las etiquetas remotas y la versión 1.0.0. |
| R12 | Verificado en local | `npm run test:e2e`: dos ventanas entran por código, pasan el vestíbulo, comprueban el mismo estado, ensayan el relevo y cortan el transporte del invitado antes de reingresar. Se prueba el modo sin credenciales en el mismo perfil. |
| R13 | Verificado | Rapier en `src/fisica/`, cápsula solo en local/anfitrión; pruebas WASM y cámara en `tests/browser/r13_capsule.py`. |
| R14 | Verificado | [Generación y clips](personajes-glb.md): seis GLB originales de Blender, mallas con huesos, mezcladores y fundidos por estado, clonación de esqueletos. |

[Demostración en una ventana](defensa-clase.md#alternativa-en-solitario-una-ventana-del-patio-al-reinicio): se comprobaron muro con Rapier, compra, animación y reinicio tras derrota simulada con el avance R7. No sustituye una campaña jugada de principio a fin.

## Referencias de los hitos

El historial original ya identifica estos tres hitos. Las referencias de la tabla son commits, no etiquetas publicadas:

| Etiqueta prevista | Commit original | Entrega en ese punto |
|---|---|---|
| `hito-1` | `2d8562f` | Prototipo local: construir y desviar a los zombis con barricadas. |
| `hito-2` | `ab3459f` | Partida local completa y primeras pruebas de equilibrio con el bot. |
| `hito-3` | `27786eb` | Salas por código con anfitrión autoritativo; Realtime o BroadcastChannel. |

`v1.0.0` no apunta a ninguno de ellos. Solo debe crearse para una revisión final que pase las comprobaciones de entrega y lleve esa versión en `package.json`.

## Guion breve para la defensa

1. **Idea y alcance:** enseñar cómo una orden de construir cambia la defensa de la radio y qué se dejó fuera.
2. **Una decisión técnica:** explicar con tus palabras por qué se separaron las reglas de lo que se dibuja y qué puede decidir el invitado. Probar dos ventanas copiando el mismo código.
3. **Un fallo y su corrección:** enseñar un caso real, por ejemplo, que navegar en desarrollo mientras el test se ejecutaba reiniciaba el contexto. La prueba de navegador usa una compilación estable, verifica el campo de código y espera confirmación de los dos jugadores. Distinguir resultados de pruebas de las decisiones que realmente tomaste.
4. **Prueba visual y física:** enseñar una captura real, los modelos con clips y una pared donde se detiene el personaje. Explicar qué hizo Blender y qué calcula el anfitrión.
5. **Límites:** mostrar esta tabla sin ocultar pendientes ni confundir una ejecución local con dos equipos usando Supabase.
