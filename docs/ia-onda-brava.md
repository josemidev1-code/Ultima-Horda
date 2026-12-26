# Registro de trabajo con IA · Onda Brava

**26 de diciembre de 2026.** El alumno pidió pausar el desarrollo, guardar la versión y subirla a GitHub. Se registraron por separado los cambios que ya estaban en la copia de partida (`caa07cf`) y el trabajo de Onda Brava con asistencia de IA (`c3fd17e`). Ambos se guardaron durante la misma sesión de cierre. Quedan la revisión personal, las pruebas con alumnos y el ajuste posterior de las mecánicas.

## Indicaciones y decisiones

| Petición del alumno, resumida | Propuesta y trabajo de la IA | Razón y comprobación |
|---|---|---|
| Conservar el saqueo de día y la defensa de noche, cambiar la cámara y mejorar los modelos. | Se propuso Onda Brava. Se construyeron un pueblo compacto y personajes originales articulados. El alumno aprobó la dirección visual. | La silueta, los colores y los movimientos se distinguen a distancia. Se comprobaron puertas, esquinas y cambios de hombro. |
| Hacerlo fácil de aprender y divertido también en pareja. | Una tecla contextual, una radio común sin eliminaciones, una canción que cambia el combate y un pase a quien se queda defendiendo la plaza. | Las dos personas pueden contribuir de distinta forma. Se comprobó una victoria desde dos perfiles independientes con puntuación idéntica. |
| Incluir grupos de hasta ocho. | El modo nuevo permite salas de dos u ocho plazas. El anfitrión arbitra y hay relevo. La versión clásica mantiene su límite original. | Se probó el límite de plazas, la salida de quien dirige, el regreso y la coincidencia del resultado. Ocho jugadores es una elección de alcance inspirada en el ejemplo Chispa. |
| Armas diferenciadas, progresión y zombis con más personalidad. | Lanzadiscos, Bajo Boom y Chispero. Tres mejoras, cuatro trajes y cuatro tipos de rivales, con el Rey del Ruido como cierre. | Se ensayaron alcance, rebote, empuje, cadenas, obstáculos, interrupción del jefe y persistencia de los trajes. El equipo conserva las mismas reglas de daño sin importar su traje. |
| Que vaya bien en ordenadores antiguos. | Se contrastaron dos niveles de detalle, se agruparon caras de las mallas y se limitó la resolución. | Se verificó la misma geometría al expandir los índices de los modelos cercanos. Se midió una escena cargada. Falta repetir en el equipo del centro. |

## Cambios a raíz de las pruebas

- **La casa de siempre.** Se podía resolver la misión repitiendo el trayecto más corto. La casa que proporciona un disco queda agotada. El recorrido de prueba ya visita tres casas.
- **Reparación.** En una prueba sin acceso al código, el jugador estaba junto a la radio y recibía una instrucción sobre cajas. Ahora se mide la distancia al borde de la caseta. Cuatro fachadas y una esquina forman parte de la prueba automática.
- **Interfaz.** A 960 × 540 una acción de resultados quedaba fuera del primer vistazo. Se compactó el panel. En pantalla táctil una regla de estilos impedía ampliar el mapa. Se verificaron ambas orientaciones en Chrome.
- **Relevo.** Un antiguo anfitrión podía confirmar antes del paso de simulación. También se podía perder un pase o duplicar un gasto al cambiar de anfitrión. Ahora se distinguen órdenes recibidas y aplicadas, se conserva la confirmación de cada puesto y se reenvían intenciones pendientes. Las pruebas incluyen pérdidas selectivas y mensajes duplicados.
- **Decoración.** Se sustituyeron cuadros repetidos por motivos del barrio y se eliminaron briznas de hierba que atravesaban el suelo. Se compararon 61 vistas.

- **Interés del equipo.** Se añadió la estrella de oro y la opción de pedir otra partida. Primero se probó a aumentar el alcance de las armas de apoyo. Al acercarse a los enemigos, los apoyos podían participar mejor sin alterar el alcance. Ahora se ven las distancias, hay consejos por arma y el marcador reconoce preparaciones de un remate y reparaciones.
- **Controles reales.** Una prueba en Chrome mostró que un segundo botón del ratón no generaba otro evento de pulsación. Se corrigió la lectura de los cambios con varios botones y se volvió a probar mientras se disparaba.
- **Peor rincón de la cámara.** La prueba visual encontró una pared entre cámara y personaje al rozar la jardinera de La menta. Se corrigió su volumen y se midieron 143.038 posiciones y giros.
- **Qué no se da por hecho.** Las partidas con agentes usan Chrome automatizado. La diversión y las ganas de repetir se comprueban con gente en el instituto. Hay un [guion de observación](referentes-onda.md) para hacerlo sin recoger nombres.

## Cómo revisarlo

El alumno puede cambiar el precio de una defensa en `src/vallepino.ts`, anticipar cómo afectará a las primeras compras y contrastarlo en las pruebas. Para distinguir el trabajo previo, revisa `git diff caa07cf c3fd17e` y registra los cambios posteriores que decidas hacer. Ninguna sesión o etiqueta se ha recreado a posteriori.
