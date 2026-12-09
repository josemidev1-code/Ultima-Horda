# Banco 3D del Rebotador (sólo desarrollo)

Ejecutar `npm run dev` y abrir `/herramientas/laboratorio-rebote/visor/`. Es una entrada independiente: no forma parte del menú ni del build de campaña. Utiliza únicamente GLB procedurales del proyecto. El bruto de ensayo de la simulación se dibuja con el modelo propuesto Rebotador, sin cambiar el catálogo del juego.

- **Cruce libre**: reproducir o avanzar por ticks. El aviso dura 72; el vuelo, 36. A mitad del vuelo el pasajero sube 1,65 unidades. El indicador verde sólo aparece al confirmar `aterrizado`.
- **Con bobina**: durante el vuelo aparece `retorno`; la bobina se apaga al consumirse. Sin desplazar el origen, el pasajero recorre el mismo arco en sentido inverso. Termina cancelado, no aterrizado en el destino.
- **Disparar durante la carga**: usa el input de disparo del jugador de ensayo, no un botón que fuerce el resultado. Un impacto confirmado por la simulación cancela el aviso.
- **Vista lejana**: cambia de cámara y sustituye sólo la geometría (2.340 → 936 triángulos), sin cambiar de esqueleto, mezclador ni tick. La trayectoria usa `poseRebote` y la animación Attack sólo muestrea la fase recibida.

Comienza en pausa. **Avanzar un tick** permite inspeccionar la postura sin reproducir el movimiento.
