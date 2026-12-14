# Señal fantasma

Con `npm run dev`, abre `/herramientas/laboratorio-baliza/`. Es un banco de desarrollo, no una trampa equipable en la campaña. Usa un común y un bruto del simulador, una carga y dos emplazamientos. La radio, las colisiones y los ataques siguen siendo los de `Game.step`. El adaptador solo actúa en el común único y no es una integración válida para una horda completa.

- **Desvío:** inicia y emite cuando el común esté cerca, alrededor de 3 s. En el ensayo fijo al tick 180, el común pasa del tick 448 al 608, gana **2,67 s** de retraso. El bruto ya está a tres pasos de la baliza cuando emite, pero llega al tick 484 en ambos casos.
- **Cruce:** al mismo tick sí atrae al común, pero no le cambia el tiempo de llegada porque la baliza queda en plena ruta.
- **Mal momento:** emitir al inicio o cuando el común ya ha pasado gasta la única carga sin atraer. **Repetir** recupera carga y cronómetro.

El reloj muestra la llegada a distancia de ataque de la radio y el tiempo del mismo mapa sin pulso, no una victoria ni daño de la baliza. La partida no guarda progreso ni crea una sala. La [propuesta visual](../../scripts/characters/propuestas/baliza-pirata/README.md) distingue con banderolas los tres estados sin depender del color.

Prueba en Chromium: `npx playwright test -c tests/browser/baliza/playwright.config.mjs`.
