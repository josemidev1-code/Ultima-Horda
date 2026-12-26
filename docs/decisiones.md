# Registro de decisiones

## Onda Brava · 26 de diciembre de 2026

| Decisión | Motivo y verificación |
|---|---|
| OB-01 · Conservar el juego anterior con una ruta propia. | El rediseño cambia cámara, controles y objetivo. La entrada principal carga el barrio y las rutas clásicas se siguen comprobando en Chrome. |
| OB-02 · Convertir los discos en decisiones de juego. | Cada tema cambia el combate. Al pedir una casa distinta por disco, el camino más corto deja de resolver las tres noches. Hay una última oportunidad de 45 s tras el combate. |
| OB-03 · Un solo marcador y hasta ocho puestos en el modo nuevo. | La petición del alumno amplía el alcance de las salas. Se mantienen el dúo y el modo de una persona. La ayuda para apuntar se evalúa por participante. |
| OB-04 · Simulación independiente y autoridad del anfitrión. | La frecuencia de dibujo no decide el daño. Los números de acción evitan pagos dobles y solo se confirman las órdenes ya aplicadas. Se prueban relevos con mensajes tardíos. |
| OB-05 · Dar servicio en la red del aula sin exigir cuentas. | La web y WebSocket comparten origen. La escucha predeterminada es local. La dirección privada del centro solo se habilita expresamente. |
| OB-06 · Una malla articulada por personaje y menos detalle a distancia. | Se reutilizan vértices sin alterar normales ni colores. Se compara la misma escena de máxima concurrencia en dos resoluciones, se repite diez veces y se comprueba la liberación de recursos. |
| OB-07 · Recompensas estéticas locales. | El aspecto del traje demuestra progreso sin otorgar ventajas en el aula. Se comprueba cada perfil por separado tras recargar. |
| OB-08 · Dar al barrio el aspecto de una emisora pirata. | Las letras del título, la mascota Púa, los iconos, las portadas y el mapa comparten tinta, papel y colores. Hay rótulos propios en el pueblo. Se probaron 14 pantallas en 30 tamaños, con números de tres cifras. |
| OB-09 · Dejar que el equipo improvise sin micrófono. | V y el botón central piden ayuda o responden a un compañero. La estrella ofrece una elección cada noche. La plaza cubierta da más puntos. Tras el resultado se puede pedir otra partida. |
| OB-10 · Conservar el alcance de cada instrumento. | El Bajo funciona mejor adelantándose al segundo círculo. Prolongar el alcance reducía la diferencia entre las armas y abarataba la defensa. Ahora se indica la distancia útil y se explica el repliegue. Los apoyos se cuentan aparte, sin duplicar la puntuación. |
| OB-11 · Ajustar los descansos sin cambiar la física. | Tras limpiar la calle rápidamente puede adelantarse el trío siguiente. Con la radio por debajo del 75 % y tres o más enemigos se da más tiempo. No se acelera el movimiento de los rivales. |
| OB-12 · Proteger la vista al pasar bajo el porche. | Las jardineras tenían más fondo que el volumen de colisión. Se ajustaron los volúmenes y la colocación de la cámara. En 180 entradas se pudo abrir la caja. La distancia del marcador se mide siempre hasta la caja. |
| OB-13 · Dar prioridad al teclado y ratón. | Chrome entrega los cambios de botones simultáneos como movimiento de puntero. Los tres botones funcionan durante una misma ráfaga. En marcos sin permiso de captura se indica cómo arrastrar. La prueba de navegador recorre ambos casos. |
| OB-14 · Quitar el coste del suavizado a 405p. | Ahorro y el último nivel automático dibujan en una textura sin multimuestreo y la vuelcan al lienzo. Los menús dejan de reducir la calidad automática. Se compararon colores, diez reinicios y 20 cambios de perfil. |
| OB-15 · Preparar una copia de aula que funcione sin descargar paquetes. | Incluye los archivos compilados, el servidor y la biblioteca ws con su aviso. El ZIP de web estática se comprueba por separado en una subcarpeta. El código fuente no contiene dependencias instaladas ni credenciales. |
| OB-16 · Enseñar los controles en el orden de uso. | Antes de entregar el primer disco el aviso de Intro podía invitar a empezar la noche a destiempo. Se muestra Tab para buscar discos, se explica el efecto junto a la caja y se indica el botón derecho para atraer zombis. Intro sigue disponible para quien conozca las reglas. La prueba de Chrome recorre ese primer minuto. |
| OB-17 · Ahorrar descargas al entrar toda la clase. | El servidor comprime el código una vez y envía la variante adecuada. El HTML se consulta siempre. Los archivos con huella y las canciones se reutilizan en el navegador. Se probaron Gzip, la variante sin comprimir, la revalidación y la descarga en frío y tras recargar. |

## Última Señal · Modo clásico

Las entradas documentan elecciones del proyecto y su evidencia. No atribuyen al alumno decisiones no confirmadas.

| Identificador | Qué se eligió | Qué se descartó y por qué |
|---|---|---|
| DECISIÓN 001 | Three.js, Vite y TypeScript estricto, sin motor. | Un motor de propósito general ocultaría piezas de la arquitectura que interesa explicar. |
| DECISIÓN 002 | Reglas en `src/sim` y paso fijo de 1/60 s. | Ligar daño y movimiento a los FPS mezclaría presentación con reglas y haría más difícil probarlas. |
| DECISIÓN 003 | Estado autoritativo en el anfitrión; el invitado envía intenciones. | Que ambos clientes resuelvan por su cuenta una colocación concurrente puede cobrarla o aplicarla dos veces. |
| DECISIÓN 004 | BroadcastChannel en una misma sesión de navegador si no hay credenciales; Supabase Realtime para el modo online. | Hacer obligatorio un servicio externo impediría probar y defender el prototipo en un equipo sin cuenta. |
| DECISIÓN 005 | Arte y sonidos originales procedurales; estilo cartoon, lectura de siluetas y FPS por defecto con cámara elevada en C. | Copiar modelos, texturas o marca de otro juego no sirve para demostrar autoría ni encaja con sus licencias. |
| DECISIÓN 006 | Ajustar equilibrio con simulaciones reproducibles y separar resultados del bot de sensaciones de jugadores. | Un único resultado en un mapa no permite concluir que se deba rebajar la dificultad general. |
| DECISIÓN 007 | Rapier fuera de `src/sim/`, autoridad física del anfitrión y cámara con colisión visual. | Importar física del navegador en reglas rompería la separación y complicaría las pruebas del paso fijo. |
| DECISIÓN 008 | Rutas relativas en la distribución Vite para servir el juego en el servidor de clase bajo una subcarpeta. | Rutas absolutas a /assets fallan fuera de la raíz del dominio. |
| DECISIÓN 009 | Desmontaje durante preparación, a alcance corto, solo por quien construyó la defensa. La radio comparte hasta un 50 % del coste según el estado. | Devolver el precio entero o identificar al dueño solo por su plaza permitiría recuperar chatarra sin coste o quitar una defensa ajena tras reconectar. Decide el anfitrión. |
| DECISIÓN 010 | Dibujar las barras de salud de zombis heridos en un lote, con su orientación y altura originales. | Ocultarlas o limitar su número reduciría la información de combate. Agrupar baja llamadas, no los triángulos del cuerpo. |
| DECISIÓN 011 | Sin despedida ni checkpoint válido del anfitrión, volver al menú y explicar la desconexión junto al título, sin ofrecer clasificación. | Promover por silencio arriesga dos anfitriones o una foto antigua incompatible con el estado confirmado. El ensayo local prueba el aviso, no una recuperación automática. |
| DECISIÓN 012 | Música original discreta durante preparación y oleada, con prioridad para alarmas y disparos sobre el mismo control general de volumen. | Una pista ajena o una capa a volumen constante puede tapar el aviso de la radio y dificultar reproducir o licenciar el audio. El reloj musical es de presentación, no sincroniza la sesión. |
| DECISIÓN 013 | Volumen musical local independiente, al 100 % de su mezcla discreta por defecto; el general y M conservan el control de toda la salida. | Reconvertir el volumen anterior de los usuarios en «solo efectos» habría cambiado su preferencia guardada y dejado música al silenciar el juego. |
| DECISIÓN 014 | La torre, la marquesina, la grúa y el hospital se animan fuera de los límites jugables. La vista táctica despeja el horizonte. | Mover obstáculos habría cambiado la navegación. Los edificios recortados por la niebla parecían flotar sobre el tablero. |
| DECISIÓN 015 | Mantener el esqueleto, los seis clips y una única piel por zombi. Los accesorios se modelan en las dos versiones de distancia. | Añadir objetos separados encarece una horda. Los diez GLB se comparan con los originales para conservar los movimientos. |
| DECISIÓN 016 | Dar consejos de colocación sobre las rutas de los comunes durante la preparación, sin impedir compras. | El orden de paso importa. Una trampa fuera de la ruta también puede servir para un señuelo o para cubrir una brecha futura. |
| DECISIÓN 017 | Desplazar las dos plantillas del estudio solo al medir el Patio ampliado. | El patio base sigue usándose en las pruebas antiguas. El desfase de tres filas falseaba la comparación con el plano de campaña. Se conserva el equilibrio. |
| DECISIÓN 018 | La pulsación breve de disparo llega al siguiente paso de entrada. El primer clic de primera persona sigue reservándose para capturar el ratón. | Un clic entre dos pasos podía perderse. Se conservan las cadencias y la autoridad del anfitrión. |
