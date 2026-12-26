# Onda Brava

Defiende la radio de Vallepino durante tres noches. Explora diez casas de día y trae un disco distinto cada vez. Al anochecer, usa la música, las trampas y tres armas para frenar al Rey del Ruido. Se puede jugar en solitario, en pareja o en grupo de 2 a 8.

## Jugar

En Windows, con la copia instalada, abre el acceso directo **Onda Brava**. Para preparar el proyecto desde el código fuente se necesita Node.js 22.12 o posterior y un navegador compatible con WebGL 2.

```sh
npm ci
npm run build
npm run jugar
```

El lanzador intenta abrir Chrome en [la dirección local del juego](http://127.0.0.1:43743/onda-brava/). Si ese puerto está en uso, consulta la dirección impresa. Para servir solo en este PC sin abrir pestañas usa `npm run jugar -- --sin-abrir`. El servidor de aula es independiente y utiliza el puerto 43741 por defecto. Para jugar desde otros equipos del centro sigue la [guía de red local](docs/aula-local.md). Una web estática sin configurar el transporte compartido solo conecta ventanas del mismo origen y perfil.

**Primer minuto.** Ve a una casa con WASD. Pulsa E junto a la caja y R para volver. Coloca una defensa con E en un círculo y pulsa Intro. Apunta con el ratón y mantén el clic. Abre H para consultar los controles y F3 para ver el rendimiento.

## Documentación de la entrega

- [Diseño de una página](docs/diseno-onda-brava.md) y [guion de defensa](docs/defensa-onda-brava.md).
- [Pruebas reproducibles](docs/pruebas-onda.md) y [autoevaluación](docs/autoevaluacion-onda.md).
- [Decisiones](docs/decisiones.md), [trabajo con IA](docs/ia-onda-brava.md) y [créditos](CREDITOS.md).
- [Referentes de diseño y preguntas para una prueba en clase](docs/referentes-onda.md).

**Jugad en equipo.** El clic derecho activa la bocina y el botón central pide ayuda o responde a un compañero. La rueda cambia de arma. Cada noche una estrella aparece durante diez segundos. Si alguien sale a por ella y otro cubre la plaza, todos ganan 800 puntos y los zombis salen volando. Al terminar, los invitados pueden pedir otra partida. El anfitrión decide si se repite.

## Preparar una copia para clase

Después de compilar, con Python 3, `python3 herramientas/entrega.py ../Entrega` prepara tres archivos ZIP en una carpeta nueva. En Windows se puede usar `py -3` en lugar de `python3`. Revisa la configuración local antes de generar la copia destinada a terceros.

- **Aula** incluye el servidor y las bibliotecas necesarias para trabajar sin descargar nada durante la clase. Sigue el LEEME del paquete.
- **Web** contiene los archivos estáticos para alojar en una subcarpeta. Para varias máquinas se requiere el transporte de red compartido.
- **Fuentes** contiene el código y la documentación para volver a compilar. El historial de Git se mantiene en el repositorio de trabajo.

## Última Señal · Modo clásico

La documentación que sigue corresponde a la versión anterior. Selecciona **Ajustes → Modo clásico** en la portada o abre la aplicación con `#clasico`. La variante del fuerte sigue disponible en `#fuerte`.

Juego 3D de navegador (Vite + TypeScript + Three.js). Dos supervivientes defienden una estación
de radio durante 30 oleadas de zombis construyendo barricadas, trampas y torretas, y eligiendo
una mejora tras cada oleada.

Diseño, controles y reglas: [docs/diseno.md](docs/diseno.md).

## Requisitos

- Node.js 22.12 o superior (recomendado Node.js 24 LTS).

## Comandos

```bash
npm ci             # instalar las versiones fijadas
npm run dev        # arrancar en modo desarrollo → http://localhost:5173
npm run build      # comprobar tipos y compilar a dist/
npm run preview    # servir la versión compilada
npm test           # pruebas de las reglas (Vitest)
```

## Cómo jugar en local

1. `npm run dev` y abre http://localhost:5173.
2. Elige mapa y nivel y pulsa **Jugar en local**.
3. Empiezas en **primera persona**, mirando hacia una entrada del mapa. Haz clic una vez para activar el ratón y suelta; ese gesto no dispara ni coloca nada. WASD mueve, el ratón orienta la mira.
4. `1` `2` `3` cambian entre pistola, escopeta y bazuca. `4`-`7` eligen pieza: mira al suelo, a un máximo de 7 casillas. La silueta y el texto indican si puedes colocarla y cuánto cuesta. Un clic solicita la colocación; el aviso la confirma.
5. `C` o el botón de vista abre la **cámara táctica elevada** para estudiar rutas y posiciones; vuelve con C. La previsión en preparación indica cuántos zombis llegarán y sugiere cómo defenderse; cambia si entra tu compañero. Cuando termines de construir, pulsa `Enter` para marcarte listo. En la oleada, protege la radio con tu compañero.
6. Al superar una oleada, elige una mejora con clic, toque o `8` `9` `0`.
7. Durante la preparación, pulsa `X` o **Desmontar**, apunta a una defensa propia a no más de 7 casillas y confirma con clic o **Usar**. Recuperarás hasta la mitad de su coste, según su estado.

## Cooperativo online (salas por código)

El anfitrión ejecuta toda la partida (oleadas, zombis, daño, colocaciones y desmontajes) y envía una "foto"
del estado 15 veces por segundo. El invitado solo manda sus controles y sus órdenes. El anfitrión valida de quién es la pieza antes del reembolso.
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


## Despliegue en una subcarpeta

Ejecuta `npm ci` y `npm run build`, y copia el contenido de `dist/` al directorio
del servidor, por ejemplo `/juegos/ultima-senal/`. Entra con la barra final. La
configuración `base: './'` hace relativas las rutas de archivos del juego. Comprueba
el arranque del menú, una partida local y, si se configura Supabase, el cooperativo
entre dos perfiles o dispositivos. Publica el artefacto con el mecanismo del centro
y no subas `.env.local` ni claves privadas.

## Clasificación opcional

Para publicar resultados en un proyecto Supabase autorizado, habilita **Anonymous Sign-Ins**
en Auth, aplica [el esquema y las políticas RLS](docs/supabase-ranking.sql) en ese proyecto
y configura solo la URL y la clave pública. El botón de clasificación no envía datos al abrir el
menú. Al acabar, cada participante decide si publica su propio resultado. La clasificación
muestra un alias seudónimo, mapa, dificultad, oleadas y bajas; no muestra identificadores de Auth.
La RLS valida el propietario, no sustituye un servidor antitrampas.


## Demo para clase

Prepara la [defensa de tres minutos y medio](docs/defensa-clase.md) para
mostrar una partida local por código y explicar las decisiones del
proyecto. Usa el [checklist de verificación](docs/verificacion.md) para
separar lo probado en local de la entrega y las pruebas pendientes.
