# Banco 3D del Rebotador (sólo desarrollo)

Ejecutar `npm run dev` y abrir `/herramientas/laboratorio-rebote/visor/`. Es una entrada independiente: no forma parte del menú ni del build de campaña. Utiliza únicamente GLB procedurales del proyecto. El bruto de ensayo de la simulación se dibuja con el modelo propuesto Rebotador, sin cambiar el catálogo del juego.

- **Cruce libre**: reproducir o avanzar por ticks. El aviso dura 72; el vuelo, 36. A mitad del vuelo el pasajero sube 1,65 unidades. El indicador verde sólo aparece al confirmar `aterrizado`.
- **Con bobina**: durante el vuelo aparece `retorno`; la bobina se apaga al consumirse. Sin desplazar el origen, el pasajero recorre el mismo arco en sentido inverso. Termina cancelado, no aterrizado en el destino.
- **Disparar durante la carga**: usa el input de disparo del jugador de ensayo, no un botón que fuerce el resultado. Un impacto confirmado por la simulación cancela el aviso.
- **Vista lejana**: cambia de cámara y sustituye sólo la geometría (2.340 → 936 triángulos), sin cambiar de esqueleto, mezclador ni tick. La trayectoria usa `poseRebote` y la animación Attack sólo muestrea la fase recibida.

Comienza en pausa. **Avanzar un tick** permite inspeccionar la postura sin reproducir el movimiento.

## Campo de pruebas en primera persona

Desde «Jugar en primera persona» o `/herramientas/laboratorio-rebote/visor/jugar/` con `npm run dev`. Requiere ratón y teclado. No usa perfiles, récords, Supabase ni la pantalla de campaña. Comparte las mallas, la pose y el campo con el banco 3D, pero no sus botones de avance.

1. Elige **Pistola**, pulsa **Empezar** y apunta con el ratón al Rebotador. Un impacto confirmado durante la carga cancela el lanzamiento. Si no impactas, el corredor cruza. El gesto que captura el puntero no dispara.
2. Elige **Pistola + Bobina de tierra** y deja que lance al corredor. Se agota la carga al interceptarlo y el éxito solo se confirma cuando el pasajero vuelve al suelo.
3. Usa **WASD** mientras carga. **Esc** libera el ratón y pausa el reloj del encuentro. **Reanudar** conserva la situación; **Reintentar** o **R** después de un resultado crean un intento limpio.

El disparo reutiliza el simulador planar del juego con un límite vertical en este reto para no confirmar impactos apuntando al suelo o al cielo. No es un sistema nuevo de colisión 3D ni una nueva oleada de campaña. El directorio y los GLB del Rebotador no salen en `dist`.
