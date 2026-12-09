# Doble marca

Ejecuta `npm run dev` y abre `/herramientas/laboratorio-eco/`. Este banco de desarrollo no añade un arma a la campaña ni guarda puntuación. Utiliza el disparo confirmado del simulador para distinguir impactos y fallos; el prototipo no aplica daño adicional ni simula una partida online.

- **Concentrar:** inicia y elige el mismo blanco dos veces, después de la breve cadencia y antes de dos segundos de simulación. Aro abierto para el primero y cerrado al confirmar la descarga.
- **Repartir:** un disparo a cada blanco no descarga nada. Disparar al hueco gasta un cartucho sin marcar a nadie.
- **Esperar:** deja que caduque la marca. Otro impacto empieza una nueva marca, no confirma la anterior.
- Usa clic, toque o teclas 1–3. Puedes bajar el ritmo para distinguir el aviso. **Repetir** reinicia las marcas, armas y cronómetro.

Repite la comprobación en Chromium con `npx playwright test -c tests/browser/eco/playwright.config.mjs`. Esta configuración levanta Vite en desarrollo y no entra en la suite e2e normal.
