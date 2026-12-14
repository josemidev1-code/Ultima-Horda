# Última Señal: guía del repositorio

## Stack y fronteras
- Vite, TypeScript estricto y Three.js, sin motor ni framework. Supabase Realtime solo para el transporte online.
- `src/sim/`: reglas, oleadas, mapa lógico y pasos fijos de 1/60 s. No importa Three.js, DOM, red ni físicas visuales.
- `src/config.ts` y `src/maps.ts`: ajustes, datos y mapas. Mide con el bot antes y después de tocar el balance.
- `src/render/`, `src/ui/`, `src/audio.ts`: presentación, interfaz y sonido; no son autoridad de juego.
- `src/input.ts`, `src/main.ts`: traducen y coordinan entradas, presentación y sesiones.
- `src/net/`: protocolo y transporte. El anfitrión decide, el invitado envía intenciones. Mantén el transporte local sin credenciales.
- `tests/`: pruebas Vitest. `e2e/`: pruebas de navegador. `herramientas/`: captura y utilidades para desarrollo. `docs/`: alcance y decisiones.

## Órdenes
- Instalar: `npm ci`. Desarrollo: `npm run dev`.
- Verificar: `npm test`, `npm run build` y, cuando estén instalados los navegadores, `npm run test:e2e`.
- Capturar: `npx playwright install chromium`, luego `npm run captura` (escribe `capturas/captura.png`).
- Desplegar: compila con `npm run build`; sirve el contenido de `dist/` bajo la ruta de destino. `npm run preview` es una comprobación local, no un servidor de producción.

## Límites
- Trabaja en ramas de rol y pide revisión de cada lote antes de integrar en `mejoras-estudio`. No hagas push directo a `main`, force push ni fusiones con trabajos a medias.
- No subas `node_modules/`, `dist/`, capturas de depuración ni `.env*` con credenciales. `.env.example` solo lleva nombres de variables.
- No adelantes funcionalidades del bloque «Fuera (no se hace)». No marques requisitos compuestos como cumplidos hasta comprobar todos sus apartados.
- No cambies reglas para resolver un problema visual o de transporte. Registra decisiones en `docs/decisiones.md` y origen/licencia en `CREDITOS.md`.
