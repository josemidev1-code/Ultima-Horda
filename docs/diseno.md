# Última Señal · Documento de diseño

## Objetivo

Dos supervivientes defienden una estación de radio en un patio abandonado. Los zombis entran por
dos puertas, una al oeste y otra al este. Si la radio aguanta **tres oleadas**, los jugadores ganan.
Si la vida de la radio llega a **cero**, pierden.

Los jugadores no pueden morir: el objetivo de los zombis es la radio. La presión viene de que la
radio no se puede reparar, así que cada golpe que llega cuenta.

## Controles

| Acción | Control |
| --- | --- |
| Moverse | `W` `A` `S` `D` (o flechas) |
| Apuntar | Ratón |
| Disparar | Clic izquierdo (mantener para ráfaga) |
| Elegir pieza | `1` Barricada · `2` Pinchos · `3` Trampa de ralentización |
| Volver al arma | `Q`, `Esc` o clic derecho |
| Colocar pieza | Clic izquierdo con una pieza elegida (mantener y arrastrar para construir en línea) |
| Empezar la oleada sin esperar | `Enter` |
| Mostrar u ocultar la ruta prevista de los zombis | `V` |
| Mostrar u ocultar los controles | `H` |
| Reiniciar al terminar | `R` o botón *Reiniciar partida* |

## Cámara e interfaz

- Cámara elevada en diagonal, fija, que encuadra todo el patio: se ven la radio y las dos puertas.
- Arriba a la izquierda: vida de la radio, chatarra, oleada actual y zombis abatidos.
- Arriba en el centro: fase (preparación con cuenta atrás, u oleada con zombis restantes).
- Abajo: barra de piezas con su coste. Abajo a la izquierda: controles y leyenda de zombis.
- Con una pieza elegida aparece la cuadrícula de construcción y una vista previa bajo el cursor:
  **verde** si se puede colocar, **roja** si la casilla está ocupada, fuera de la zona o falta chatarra.
  Un texto junto al cursor explica el motivo.
- Durante la preparación (y mientras construyes) se dibuja la **ruta prevista** del zombi común desde
  cada puerta. Los rombos amarillos marcan barricadas que esa ruta tendría que romper.

## Reglas

### Fases

1. **Preparación** (25 s al inicio, 15 s entre oleadas). Se puede construir. `Enter` la acorta.
2. **Oleada**. Los zombis aparecen poco a poco por las dos puertas. Se puede seguir construyendo.
   La oleada termina cuando no queda ningún zombi por salir ni vivo.
3. Tras la oleada 3 → **victoria**. Si la radio llega a 0 en cualquier momento → **derrota**.

### Chatarra

- Se empieza con 120. Cada zombi abatido da chatarra (común 5, corredor 4, bruto 20). Al superar una oleada, +50.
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

### Oleadas

| Oleada | Zombis (una persona) | Separación entre apariciones |
| --- | --- | --- |
| 1 | 16 comunes | 0,8 s |
| 2 | 14 comunes y 16 corredores | 0,5 s |
| 3 | 12 comunes, 10 corredores y 4 brutos | 0,8 s |

Con dos jugadores salen 1,8 veces más zombis y más seguidos.

### Equilibrio comprobado

Las pruebas de `tests/partida.test.ts` juegan partidas completas con un jugador automático que
apunta con algo de error. Con los números actuales:

- Un jugador que solo dispara pierde en la oleada 2 o 3. Dos jugadores que solo disparan, también.
- Con un embudo (barricadas que cierran los bordes de cada puerta y un pasillo con ralentizadores y
  pinchos) ganan tanto uno como dos jugadores.

Es decir, construir es lo que decide la partida.

### Disparo

Disparo instantáneo (12 de daño, unos 5,5 disparos por segundo, alcance 15 casillas). Las balas pasan por encima
de las barricadas pero no atraviesan muros ni contenedores.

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
