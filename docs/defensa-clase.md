# Última Señal: defensa de clase en 3 minutos y medio

**Prepara la mesa antes de hablar.** Desde la raíz, ejecuta `npm ci`, `npm run build` y `npm run preview`. Para esta demo usa una compilación **sin credenciales de Supabase**. Abre la misma URL en dos ventanas del mismo navegador y perfil, una junto a otra. Deja ambas en el menú. Si vas justo de tiempo, prepara el vestíbulo de antemano y enseña el código ya visible.

| Tiempo | Qué enseñar y qué contar |
|---|---|
| **0:00–0:35 · La decisión** | «No se trata solo de sobrevivir: si cae la radio, perdemos. En primera persona tengo que mirar hacia el peligro; desde arriba puedo ver por dónde entrará». Enseña el Patio y sus dos puertas. Explica con tus palabras por qué pediste un aspecto cartoon y qué te aporta cada cámara. |
| **0:35–1:20 · Dos personas, una partida** | En la primera ventana pulsa **Crear sala con este mapa**. Copia el código de cinco caracteres en la segunda y pulsa **Unirse**. En el vestíbulo, pulsa **Marcarme listo** primero en una ventana: señala quién falta. Hazlo después en la otra. «El invitado pide acciones. El anfitrión decide si son válidas y comparte el resultado». |
| **1:20–2:10 · Una decisión que cambia la defensa** | Mueve a un jugador cerca de una entrada. Pulsa **C** para ver el terreno, **4** para elegir una barricada y haz clic en una casilla libre cercana. Señala la misma pieza y el saldo en ambas ventanas. **Q** devuelve el arma. Explica la alternativa: poner ralentizador antes de pinchos sirve porque el daño extra depende de que el zombi aún lleve pegamento; no basta con comprar las dos piezas. Para iniciar la oleada, **Enter en las dos ventanas**. |
| **2:10–2:55 · Dibujar sin cambiar las reglas** | Muestra una silueta original: el corredor parece un mensajero; el bruto se reconoce por la hombrera y el faro. No son puntos débiles. Cuenta un fallo medido: un pico táctico antiguo llegó a **222 llamadas y 390.560 triángulos**, por encima del presupuesto de 200 y 300.000. El equipo simplificó modelos lejanos y agrupó decorado. En el ensayo actual de Muelle con 123 zombis, la vista táctica registró **192 y 143.506**. Son revisiones y cargas distintas, no una comparación de velocidad. [Auditoría y método](auditoria-render.md). |
| **2:55–3:30 · Qué hubo que corregir** | «En móvil, separar los botones de los iconos arregló un solape, pero la pista de colocación seguía tapando la ficha. En vertical baja se compactó la ficha; en horizontal corta la pista pasó entre el joystick y los botones. Luego hubo que comprobar que Vista y Desmontar recibían el toque». Cierra indicando qué has mostrado: coop local, no dos equipos por Internet. |

### Tres preguntas para ensayar

- **¿Qué cambiaría si el invitado pudiera descontar chatarra por su cuenta?** Piensa en dos jugadores que gastan el último recurso a la vez. Explica quién confirma y qué ven los dos.
- **¿Por qué no se dibuja todo con el máximo detalle?** Distingue silueta, triángulos y colisión. ¿Qué debe seguir siendo igual al alejar la cámara?
- **¿De qué decisión puedes hablar en primera persona?** Escoge una que realmente tomaste o pediste. Para los cambios del estudio di «el proyecto usa…» o «la prueba registró…». Si repetiste la demostración, cuenta qué observaste tú.

**Qué no presentar como resuelto.** Siguen pendientes verificar Supabase con dos equipos autorizados, recuperar la partida tras un corte abrupto del anfitrión (en local se comprobó el retorno con aviso, no la herencia), el mando y el tacto físicos, y el rendimiento en un portátil real. El ranking no necesita demostrarse con datos inventados. La [tabla de verificación](verificacion.md) separa las pruebas locales de lo pendiente; el [plan de estudio](plan-estudio.md) explica las prioridades.

### Alternativa en solitario: una ventana, del Patio al reinicio

Arranca la misma compilación indicada arriba, pero abre **una sola ventana**. Elige **Patio de la emisora → Tranquilo → Jugar en local**. No crees una sala ni introduzcas un código.

| Paso | Qué hacer | Qué observar |
|---|---|---|
| 1. Pared | Pulsa **C** y acércate con **WASD** a una pared sólida, lejos del hueco de la puerta. Sigue empujando hacia ella y luego muévete de lado. | La cápsula se detiene contra el muro y puede desplazarse en paralelo. Mirar un muro de cerca, sin intentar cruzarlo, no demuestra la colisión. |
| 2. Barricada | Sigue en vista táctica durante la preparación. Pulsa **4** y haz clic en una casilla libre cerca del personaje, sin cerrar todas las entradas. | La vista previa se convierte en una pieza; baja la chatarra y aparece la confirmación. **Q** devuelve el arma. |
| 3. Zombi | Pulsa **Enter** para iniciar la oleada. Sigue a un mismo zombi unos instantes sin disparar. | Distingue el desplazamiento del cuerpo de la animación: las piernas alternan al caminar. Una sola captura de su posición no muestra el movimiento. |
| 4. Final y vuelta | Deja de defender la radio hasta que llegue a cero. En la pantalla de derrota, pulsa **Reiniciar partida**. | Debe volver a preparación, con la radio restaurada y sin la barricada anterior. No basta con volver al menú. |

**Comprobado en Chromium local:** en la revisión `ae8c60b`, la cápsula quedó detenida ante el muro con Rapier activo. La barricada redujo la chatarra de 150 a 135, se observó el movimiento de los huesos del mismo zombi y la radio cayó a 0 tras el avance diagnóstico R7. **Reiniciar partida** devolvió la radio a 400, la chatarra a 150 y la fase de preparación.

**Si acortas la espera:** solo en partida local, abre la consola y ejecuta `window.ultimaSenal.adelantar(2)`. Lee `segundosAvanzados` antes de repetir: un límite de tiempo puede acortar el bloque. Anótalo como «ataque simulado con avance R7», no como minutos de juego manual. No fija la vida de la radio ni fuerza una derrota. Para enseñar la animación, deja correr el juego **sin** adelantar.

**Qué no demuestra esta ruta:** en [la prueba «se gana al superar la oleada 30»](../tests/partida.test.ts) se prepara un estado cerca del final y se comprueba la transición a victoria. No es una persona jugando las treinta oleadas. La demo de arriba muestra otra cosa: una derrota y el retorno a una partida jugable.
