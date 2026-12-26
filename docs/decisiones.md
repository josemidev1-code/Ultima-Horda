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
| DECISIÓN 014 | La torre, la marquesina, la grúa y el hospital se animan fuera de los límites jugables. La vista táctica despeja el horizonte. | Mover obstáculos habría cambiado la navegación. Los edificios recortados por la niebla parecían flotar sobre el tablero. |
| DECISIÓN 015 | Mantener el esqueleto, los seis clips y una única piel por zombi. Los accesorios se modelan en las dos versiones de distancia. | Añadir objetos separados encarece una horda. Los diez GLB se comparan con los originales para conservar los movimientos. |
| DECISIÓN 016 | Dar consejos de colocación sobre las rutas de los comunes durante la preparación, sin impedir compras. | El orden de paso importa. Una trampa fuera de la ruta también puede servir para un señuelo o para cubrir una brecha futura. |
| DECISIÓN 017 | Desplazar las dos plantillas del estudio solo al medir el Patio ampliado. | El patio base sigue usándose en las pruebas antiguas. El desfase de tres filas falseaba la comparación con el plano de campaña. Se conserva el equilibrio. |
| DECISIÓN 018 | La pulsación breve de disparo llega al siguiente paso de entrada. El primer clic de primera persona sigue reservándose para capturar el ratón. | Un clic entre dos pasos podía perderse. Se conservan las cadencias y la autoridad del anfitrión. |
