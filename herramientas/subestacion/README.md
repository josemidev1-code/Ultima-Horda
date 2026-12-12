# Subestación · escenario DEV local

Con `npm run dev`, abre `/?escenario=subestacion` y pulsa **Defender la radio**. No está en el selector de campaña. Dos puertas occidentales alimentan carriles distintos: el ramal sur rodea una derivación, el corte central permite cambiar de lado y las dos líneas convergen junto a la radio oriental. Usa los controles normales: WASD, apuntar/disparar, construir en preparación, Enter para adelantar, C para vista táctica. P permite volver al menú normal. Para repetir desde el menú vuelve a abrir la URL.

Turno corto: cinco comunes; luego cuatro comunes y cuatro corredores. Entre ambos funciona la mejora ordinaria de la partida. No ofrece el Alijo de guardia ni guarda estrellas, récord o ranking. Sin red, ni mapas nuevos en producción. La prueba `npm test -- tests/subestacion.test.ts` comprueba entradas, cruce, aislamiento del catálogo y victoria de un bot con las reglas reales; no mide dificultad humana.
