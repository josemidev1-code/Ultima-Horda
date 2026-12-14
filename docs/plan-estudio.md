# Última Señal · plan de pulido del estudio

Objetivo: que los enemigos, el escenario y las trampas se entiendan de un vistazo y que construir cambie cómo se defiende la radio. La prioridad es dar un salto en modelos 3D originales, no aumentar el número de piezas o triángulos por sí mismo. Primera persona es la vista de referencia para jugar; la táctica sigue disponible para planificar.

## Primera entrega

| Frente | Primera pieza jugable | Evidencia para aceptarla |
| --- | --- | --- |
| Personajes | Bruto operario de señal: casco agrietado, cara asimétrica y hombros reconocibles. Modelo ligero y clips compatibles. | Comparativa con igual pose, luz y distancia en partida, tanto FPS como táctica. Debe leerse por silueta y postura, no solo por color. |
| Animación | Caminata/carrera ligada al avance real para que los pies no resbalen ni marchen contra obstáculos. | Prueba del paso al frenarse, recibir un golpe, cambiar de nivel de detalle y activar movimiento reducido. Ataques y muertes conservan sus señales. |
| Interfaz e iconos | Dibujos originales de barrera, pinchos, ralentizador y torreta, integrados en la selección y construcción habituales. | Distinguir las cuatro piezas sin depender del color, con foco visible y texto de función. Probar teclado y vista estrecha. |
| Mapas y arte | Marquesina original de la Gasolinera, con un perfil reconocible desde lejos y detalles de cerca. | Comparativa dentro del juego y presupuesto gráfico cumplido; mismas rutas y colisiones. |
| Mecánicas | El ralentizador deja pegamento y los pinchos infligen más daño mientras sigue activo. | Probar orden normal e inverso, caducidad, economía y continuidad desde una instantánea del anfitrión. Explicarlo en construcción. |
| Validación independiente | Revisar cambios, jugar las rutas afectadas y emitir un sí/no técnico por lote. | Compilación, pruebas, dos ventanas livianas para el coop local y auditoría visual reproducible. Una revisión local no equivale a aprobar el PR como propietario. |

## Criterios de integración

- Cambios visuales no cambian alcance, colisiones ni reglas. El anfitrión resuelve las mecánicas; el cliente replica.
- Si un modelo no mejora en la partida, se itera antes de sustituirlo. Mantener fuente procedural reproducible, licencia documentada y respaldo si falla la carga.
- Medir con la misma instantánea exigente, cámaras y ajustes. Referencia: no más de 200 llamadas de dibujo y 300.000 triángulos en ninguna de las dos vistas. No afirmar FPS de hardware que no se ha probado.
- Trabajar en ramas aisladas. Integrar solo lo validado en `mejoras-estudio` para el PR existente, no en `main`.

## Siguientes pasos tras la primera entrega

1. Extender lo que funcione del bruto al común, al corredor, al hinchado y a los operadores. Después, revisar armas y defensas desde su distancia de uso.
2. Pulir objetivos y puntos de referencia de los cuatro mapas sin perjudicar rutas ni contraste. Extender el lenguaje de iconos a inventario, recursos y mejoras.
3. Medir qué decisiones tácticas aporta cada combinación. No llevar los prototipos a campaña hasta validar su equilibrio y sincronización.
4. Mantener separados los pendientes de entrega: Supabase con dos equipos, pérdida abrupta del anfitrión, mando/pantalla táctil y rendimiento en hardware físico. No marcar 1.0 solo porque compila.

## Cómo probarlo

Tras desbloquear la torreta, colócala cerca de un giro y observa en primera persona cómo el receptor con asa sigue al objetivo. El dial es parte de la carcasa, no un indicador de alcance; no cambia lo que hace la torreta.

En móvil horizontal, coloca una defensa y luego repite una compra sin saldo: el aviso breve no queda debajo de la ficha y la ficha vuelve con el mismo equipo. En primera persona, compara una barricada intacta con otra dañada: el tablón de aviso se inclina con el desgaste; el hueco visual no cambia el paso ni el alcance.

En preparación, coloca pinchos junto a la bobina: la placa baja tiene dientes facetados en abanico; a vista de mapa completa el detalle sigue siendo discreto. Gasta chatarra hasta que no alcance para otra defensa: la barra dice «Faltan N» sin depender del color. Al recuperar chatarra suficiente, vuelve a mostrar el precio.

1. Ejecuta `npm ci` y `npm run dev`. En partida local, elige Gasolinera. Mira la marquesina de frente y de lado, y pulsa **C** para cambiar de vista. Recorre los mismos carriles: el decorado no cambia las colisiones.
2. Durante la preparación, selecciona las defensas con **4–7**. Comprueba que cada símbolo coincide en la barra y el equipo activo, que la carta explica lo que hace y que **7** equipa la torreta al desbloquearla. En móvil, toca directamente las casillas: moverse, usar y marcar listo no deben invadir la barra.
3. Al seleccionar **ralentizador** o **pinchos** durante la preparación, la previsión muestra el orden recomendado. En una ruta de entrada, coloca primero la bobina y luego los pinchos hacia la radio. Compáralo con otra ruta con las piezas en orden inverso: el daño adicional exige que el enemigo siga pegajoso cuando pisa los pinchos. En coop puede colocar una pieza cada jugador.
4. En una oleada con brutos, compara grupos en primera persona y táctica. El faro y la hombrera identifican al operario, no son puntos débiles. Las piernas deben dejar de avanzar si un zombi no se desplaza, y el ataque debe seguir anunciándose de forma visible.
5. Para la verificación automatizada, usa `npm test`, `npm run build`, `npm run test:e2e` y la [auditoría WebGL](auditoria-render.md). El mando y el toque emulados y las dos ventanas en el mismo ordenador no sustituyen pruebas en hardware físico ni en dos equipos sobre Supabase.

En el Patio, mira el mástil de la radio desde un lateral del recinto y cambia de vista con **C**. El plato de antena con borde esmaltado y costillas reemplaza el rastrillo pequeño para que el objetivo se pueda localizar de un vistazo. El cambio no afecta rutas, colisión ni la vida de la radio.

## Dirección de la tanda de Subestación

- **Orquestación:** define hitos, da un encargo concreto a cada autor y revisa arte, mezcla y riesgos al integrar. No sustituye a la revisión técnica.
- **Dirección musical:** [Señal de guardia](musica.md), un motivo original que añade pulso en oleada y cede ante disparos y avisos. Prueba señal, mezcla, volumen, pausa y vuelta al menú.
- **Programación, arte y UI:** [Subestación, efectos y recompensas](plan-mapas-y-efectos.md), con rutas y partida separadas de la campaña, modelos y señales a distancia de juego y albaranes de lo que se recibió.
- **QA independiente:** comprueba el SHA candidato, Web Audio tras un gesto, flujo de sala y build. El trabajo no se aprueba en nombre del propietario.

En Hospital, coloca tres barricadas y compáralas de cerca y a distancia normal:
los sacos tienen costura y el tablón distingue herrajes de madera. Con **C**
se mantiene la silueta; el acabado no agranda la colisión ni cambia costes.
En **Ajustes**, pon la música en cero y el general por encima de cero: la banda
se apaga y la sirena sigue sonando. El ajuste se conserva al recargar.

En Hospital, equipa **5**, coloca los pinchos y míralos de cerca y a distancia
normal: se distingue la chapa desgastada de los dientes facetados. La
previsualización verde/roja y la huella de construcción siguen funcionando
igual; **C** conserva la silueta desde arriba.
