# Señal de guardia

Banda sonora original sintetizada en Web Audio, sin archivos externos. El motivo
de emisora y el bajo descansado acompañan la preparación. La oleada conserva
el motivo, con un pulso grave más frecuente. Los disparos del jugador, las
explosiones y los avisos de inicio o de daño a la radio atenúan la música;
no se suben ni cambian los efectos existentes. Al terminar solo queda la señal
de desenlace habitual.

Prueba en **Jugar en local**: tras el clic escucharás la preparación. Pulsa
**Enter** para iniciar la oleada, **P** para pausar y **M** para apagar o reactivar
todo el sonido. En **Ajustes y controles** del menú o de la pausa, **Volumen
general** ajusta ambas señales; **Volumen de música** al 0 % corta únicamente
la banda y deja los efectos y las alarmas. Los dos valores se guardan en este
navegador. Ajustes antiguos conservan su general y arrancan con el 100 % del
nivel musical discreto anterior, no lo amplifican. Menú, vestíbulo, pausa, fin
y pestaña oculta no programan música.
Se programa por ventanas cortas en el bucle de presentación, sin temporizador
propio ni datos de red; no se sincroniza entre jugadores.

```sh
npx playwright test -c tests/browser/musica/playwright.config.mjs
```

La primera prueba renderiza la síntesis offline con el mismo volumen de
referencia, lee muestras de audio y contrasta señal con y sin prioridad.
Puede guardar esa muestra mediante `BANDA_WAV=/ruta/muestra.wav`. La segunda
mide la salida del navegador en una partida real. La prueba de ajustes recarga el menú, usa el control táctil en pausa y comprueba que la sirena sigue sonando con la música desactivada. Esto no sustituye una
escucha humana de la mezcla en altavoces o una comprobación en iOS.
