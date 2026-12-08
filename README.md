# Última Señal

Juego 3D de navegador (Vite + TypeScript + Three.js). Dos supervivientes defienden una estación
de radio durante 30 oleadas de zombis construyendo barricadas, trampas y torretas, y eligiendo
una mejora tras cada oleada.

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
2. Elige mapa y nivel y pulsa **Jugar en local**.
3. Empiezas con una **cámara táctica elevada** que encuadra todas las entradas. Muévete con WASD respecto a la pantalla y apunta con el cursor.
4. `1` `2` `3` cambian entre pistola, escopeta y bazuca. `4`-`7` eligen pieza: señala una casilla cercana y haz clic para colocarla.
5. `C` o el botón de vista alterna entre táctica y primera persona. En primera persona haz clic para capturar el ratón; el siguiente clic dispara. `Enter` = listo para la oleada.
6. Al superar una oleada, `8` `9` `0` eligen una de las tres mejoras.

## Cooperativo online (salas por código)

El anfitrión ejecuta toda la partida (oleadas, zombis, daño y colocaciones) y envía una "foto"
del estado 15 veces por segundo. El invitado solo manda sus controles y sus órdenes de construir.
Como todas las órdenes pasan por el anfitrión en orden, si los dos construyen en la misma casilla
solo se acepta una y solo se cobra una vez.

### Sin configurar nada (prueba en un solo ordenador)

Si no hay credenciales de Supabase, las salas funcionan entre **pestañas o ventanas del mismo
navegador** (usando `BroadcastChannel`). Sirve para comprobar el cooperativo:

1. `npm run dev` y abre http://localhost:5173 en dos ventanas, una al lado de la otra.
2. En la primera, **Crear sala**. Aparece un código de 5 letras arriba a la derecha.
3. En la segunda, escribe el código y pulsa **Unirse**.

La ventana del anfitrión debe quedarse visible: si el navegador la pone en segundo plano, la
partida se pausa.

### Online de verdad con Supabase Realtime

1. Crea un proyecto gratuito en https://supabase.com. No hace falta crear tablas: se usa el canal
   *broadcast* de Realtime.
2. En *Project Settings → API* copia la **Project URL** y la clave **anon / publishable**.
3. Copia `.env.example` como `.env.local` y pega esos dos valores.
4. Reinicia `npm run dev`. En el menú aparecerá "Conexión online mediante Supabase Realtime".
5. Comprobación en dos ventanas (o dos ordenadores con la versión publicada): una crea la sala,
   la otra se une con el código. Los dos deben ver los mismos zombis, la misma chatarra y el mismo
   resultado final.

Si en *Realtime → Settings* está desactivado el acceso público a canales, actívalo o la conexión
fallará con `CHANNEL_ERROR`. `.env.local` no se sube a git.
