# Estación de bombeo · ensayo local

Ejecuta `npm run dev` y añade `/?escenario=bombeo` a la dirección local de Vite.
Pulsa **Defender la radio**. Es una partida individual de dos oleadas sin
progreso, clasificación ni sala en red. No figura en los cuatro mapas de
campaña ni se incluye en el paquete de producción.

- Pulsa **C** para situarte: la torre del agua señala el norte. La entrada
  oeste está abajo y la este arriba. El paso oeste cruza el banco de bombas
  por las filas 11–13 y el este por las filas 6–8 (contando desde cero).
- Levanta una defensa en cada abertura y vuelve al patio interior. **Enter**
  inicia la oleada. Seis comunes abren el turno; después vienen cuatro comunes
  y cuatro corredores. No pierdas de vista el lado opuesto al que apuntas.
- Para comparar, abre `/?escenario=subestacion` en desarrollo: las dos
  acometidas de ese ensayo vienen del mismo lado.

La prueba `npm test -- --run tests/bombeo.test.ts` recorre una ruta óptima
por cada punto de entrada, comprueba los dos cuellos construibles, juega las
dos oleadas con el bot y comprueba que la torre no ocupa el patio. Una victoria
automática no certifica el equilibrio para todos los jugadores.
