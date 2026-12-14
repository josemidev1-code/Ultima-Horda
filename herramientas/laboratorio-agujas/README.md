# Banco del Guardaagujas

Con `npm run dev`, abre **/herramientas/laboratorio-agujas/**. Mesa táctica local y accesible por teclado o toque; no es una oleada FPS, un zombi animado de campaña ni una sala multijugador. El puesto enemigo fijo anuncia una orden de cambio durante tres segundos. Cada convoy nuevo repite la señal tras dos segundos de enfriamiento; el último segundo admite una interrupción gratuita (Espacio o botón). La baliza instalada durante un aviso (B o botón) cuesta 15 y mantiene la vía larga durante el turno restante: no hace daño ni detiene la llegada. El objetivo es que un relé se cargue durante 11 s antes del primer contacto de cada convoy.

Cada tanda arranca de una copia independiente del mismo trazado, con exactamente dos comunes. Un adaptador de `Game.nextCell` señala celdas del ramal, no modifica velocidades o posiciones después de la aparición. Movimiento, separación, contacto y golpes son de Game. A diferencia del Conmutador no hay un lanzamiento ni se escoge dónde cae un pasajero; a diferencia de la baliza SOS no se atrae a individuos por radio, se contrarresta una orden de ruta antes de que salga cada convoy.

Prueba: `npm test -- tests/guardaagujas.test.ts`. A 60 Hz en este trazado, la vía directa tarda 538 ticks (8,97 s) y la larga 753 (12,55 s): 3,58 s adicionales hasta el primer contacto. Cortar ambos avisos conserva los 15 de chatarra; la compra temprana obtiene el mismo tiempo sin temporizar el segundo corte. El saldo sobrante no otorga premios en este banco. Los tiempos no son medidas de dificultad humana ni balance de campaña.

Dibujo SVG, interfaz y señalero originales, sin imágenes ni audio externos.

**Maqueta 3D opcional.** El botón situado sobre el esquema alterna la vista sin reiniciar la tanda. El brazo y la palanca distinguen aviso y corte; la baliza se ve al pie de la señal. Ambos comunes muestran las posiciones de Game. Si WebGL no está disponible o se pierde, el turno sigue en el esquema 2D con los mismos botones. El cambio no afecta las dos rutas, su coste ni sus tiempos.

Comprobación de navegador con Chromium instalado: `node tests/browser/maqueta/smoke.mjs` desde la raíz, sin servidor previo. Acepta `PLAYWRIGHT_CHROMIUM_EXECUTABLE` y la carpeta opcional `MAQUETA_CAPTURAS`; abre un servidor local en 4234 solo durante la prueba.
