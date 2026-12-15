# Registro de decisiones de Última Señal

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

### Parte de oleada en el HUD
En preparación se muestra el número real por clase, no solo el total y el nombre del asalto. Usa los mismos grupos deterministas que llena la cola de la simulación, con la escala solo/coop y el Lanzador exclusivo de Patio cuando corresponde. Los pictogramas SVG son originales y se acompañan de texto; el parte desaparece al comenzar el combate. No altera oleadas, economía ni protocolo.

### HUD de emisora
El arte conceptual sirve como referencia visual, no como textura. Placas de equipo oscuro, acento ámbar para la selección y turquesa reservado a la señal de radio y al compañero. Integramos en HTML y CSS, con medidor segmentado accesible, cifras de radio encima del resto, y fichas de equipo que conservan cantidades, déficit y candados. Se conservan el parte de preparación, los controles de sesión y los ajustes de movimiento reducido. No se modifican reglas ni red.

### HUD táctil compacto por defecto
En móvil, partidas completas con la mira despejada: radio, chatarra y oleada en una tira; equipo activo y controles en los extremos inferiores. «Más» recupera el parte, la barra completa, controles de sesión y datos de sala. Al cambiar de fase vuelve la vista despejada. El indicador dirige a «Alijo» cuando hay recompensa pendiente y las cartas de mejora mantienen su pantalla. No se toca el HUD de escritorio ni las reglas.
