# Controles de mando y pantalla táctil

Elige **Jugar en local** o entra en una sala desde el menú. El teclado y el ratón siguen disponibles. En FPS, los mandos y el táctil no necesitan capturar el puntero.

| Acción | Mando con mapeo estándar del navegador | Táctil |
|---|---|---|
| Mover / mirar | Stick izquierdo / derecho | Joystick **Mover** / arrastra sobre el escenario |
| Disparar o colocar | Gatillo derecho (RT/R2) | Mantén **Usar**; para construir, apunta al suelo |
| Cambiar equipo | LB/RB o L1/R1 | ◀ / ▶ |
| Marcar listo | A / cruz | **Listo** |
| Alternar FPS y táctica | Y / triángulo | Botón **Vista** del HUD |
| Elegir mejora | Cruceta izquierda, arriba, derecha | Toca una carta |
| Apuntar en vista táctica | Stick derecho mueve el cursor | Toca o arrastra sobre la casilla; luego **Usar** |

En Ajustes del menú se cambian la sensibilidad, el campo de visión FPS y el movimiento reducido. La sensibilidad se aplica también al giro con mando y táctil. Si el mando no responde, pulsa un botón y comprueba que el navegador reconoce el mando como estándar. El ajuste de campo de visión no cambia la cámara táctica ni las reglas cooperativas.

## Verificación opcional de navegador

Con la build de producción creada y Python Playwright disponible, ejecuta `python tests/browser/r9_controls.py`. Puedes definir `CHROMIUM_BIN` con un navegador dedicado a pruebas; de lo contrario Playwright usa su Chromium instalado. Se sirve la build sólo en localhost con un perfil temporal. La prueba emula el mapeo estándar y tres contactos táctiles simultáneos; no sustituye una prueba con hardware físico.
