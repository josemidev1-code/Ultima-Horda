# Cómo demostrar Onda Brava en clase

## Demostración corta

1. **Presenta el reto.** Una emisora mantiene unido a Vallepino. Para conservar la señal hay que conseguir tres vinilos de casas distintas y proteger la radio durante tres noches. Si la radio se apaga, pierde todo el equipo.
2. **Enseña una decisión.** Abre el mapa con Tab. Compara los discos antes de elegir una casa. Abre la caja con E y vuelve con R. Si otra persona está en la plaza, observa el pase. Puedes decidir entre montar una trampa ya o ir a por más pilas.
3. **Prueba la cooperación.** Votad con Intro y comparad el porcentaje de la radio y la puntuación al empezar la noche. Una persona usa la bocina para atraer zombis a un muelle. La otra cubre la plaza y contesta con V. Pisar la estrella con la plaza cubierta da 800 puntos. Enseña la diferencia entre dar un apoyo y expulsar al zombi.
4. **Prueba un caso difícil.** En una sala de prueba anota el código. Haz salir al anfitrión por el menú durante una oleada. Comprueba que el compañero continúa con el mismo marcador. Vuelve a unirte con el código. Reserva una partida terminada para enseñar el resultado y los trajes.
5. **Mide.** Enseña F3 en combate y distingue FPS, llamadas y triángulos. Aclara en qué equipo hiciste cada medición. La prueba gráfica local representa un pico de carga y la prueba de red abre navegadores independientes.

## Una regla que merece la pena explicar

Abre `src/sim/emision.ts` y busca `broadcast` y `step`. La primera entrega de la jornada fija la canción de todo el grupo y vacía las manos de los demás. La entrega normal vale 300. Con un compañero en la plaza vale 600. Abrir la caja vale otros 100. Si alguien intenta entregar otro vinilo en el mismo paso, la canción ya está fijada y el segundo intento no vuelve a sumar.

Al terminar una oleada se comprueba primero si queda radio. Si faltaba la canción, el equipo tiene 45 segundos adicionales. Si cumplió el objetivo, gana cinco puntos por cada punto de vida de la radio. La tercera noche resuelta da la victoria. Una gran puntuación por sí sola no gana la partida.

```sh
npx vitest run tests/onda-vinilos.test.ts -t "no entrega dos temas"
```

## Cómo se ponen de acuerdo dos ordenadores

En `src/net/onda.ts`, el invitado envía el movimiento y las acciones numeradas. El anfitrión procesa las órdenes a 60 pasos por segundo y comparte el estado de la partida. El invitado suaviza el movimiento entre actualizaciones. El servidor de aula distribuye archivos y mensajes. Las decisiones de la partida siguen en el anfitrión.

**Un fallo y su prueba.** Si el anfitrión había visto una orden pero todavía no la había aplicado, podía despedirse confirmando algo que no había ocurrido. El nuevo anfitrión recibía esa foto y la acción desaparecía. Ahora `seen` evita duplicados mientras la orden espera y `ack` avanza después de aplicar el paso. Ejecuta las pruebas con retrasos y pérdidas.

```sh
npx vitest run tests/onda-latencia.test.ts
```

## Una prueba que se ve desde el fondo de la clase

Comienza una noche. Mantén pulsado el clic izquierdo y, sin soltarlo, pulsa el botón derecho y después el central. La bocina aparece, la marca de ayuda también y el arma sigue disparando. Chrome solo notifica la primera pulsación mediante `pointerdown`. La aplicación lee las combinaciones posteriores en `pointermove` usando `button` y `buttons`. Enseña `src/controls/onda.ts` y `e2e/onda-raton.e2e.mjs`.

## Qué conviene distinguir al responder preguntas

- El juego se ha probado automáticamente en Chrome. Para hablar del aula hacen falta datos del Linux real.
- Los récords y los trajes se guardan en el navegador de cada jugador. No hay un ranking público compartido.
- Para mostrar el punto de partida, usa `git show --stat caa07cf`. Para enseñar el cambio de Onda Brava y su prueba, usa `git show c3fd17e -- src/controls/onda.ts e2e/onda-raton.e2e.mjs`. Explica qué parte revisaste tú y qué hizo la IA.
- La [ficha de diseño](diseno-onda-brava.md), el [registro de IA](ia-onda-brava.md), las [pruebas](pruebas-onda.md) y los [créditos](../CREDITOS.md) permiten justificar las elecciones.
