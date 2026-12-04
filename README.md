# Última Señal

Juego 3D de navegador (Vite + TypeScript + Three.js). Dos supervivientes defienden una estación
de radio de tres oleadas de zombis construyendo barricadas y trampas.

Diseño, controles y reglas: [docs/diseno.md](docs/diseno.md).

## Requisitos

- Node.js 20 o superior

## Comandos

```bash
npm install        # instalar dependencias (solo la primera vez)
npm run dev        # arrancar en modo desarrollo → http://localhost:5173
npm run build      # comprobar tipos y compilar a dist/
npm run preview    # servir la versión compilada
npm test           # pruebas de las reglas (Vitest)
```

## Cómo jugar en local

1. `npm run dev` y abre http://localhost:5173.
2. Pulsa **Jugar en local**.
3. Durante la preparación, elige una pieza con `1`, `2` o `3` y haz clic en el patio para colocarla.
4. Pulsa `Enter` para empezar la oleada o espera la cuenta atrás.
