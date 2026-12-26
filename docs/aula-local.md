# Onda Brava en la red del aula

Basta un ordenador con Node.js y acceso a la red local para servir el juego y las salas. Los jugadores abren la misma dirección en su navegador. Este modo es opcional, funciona sin cuentas y usa la compilación de `dist/`.

## Si ya tienes el ZIP de aula

Descomprime **Onda-Brava-Aula.zip** y entra en `Onda-Brava`. En el equipo servidor, con Node.js 22.12 o posterior, ejecuta `node herramientas/aula.mjs` para probarlo localmente. Para jugar en clase, usa `node herramientas/aula.mjs --host 192.168.1.23` sustituyendo la dirección por la IPv4 privada real del equipo. No hay que descargar paquetes. El juego incluye los modelos, la música, las fuentes y la biblioteca del servidor.

**Onda-Brava-Web.zip** tiene `index.html` en la raíz y sirve para alojamiento estático. Sin un servicio común, ese ZIP solo admite partidas individuales y pruebas de sala entre ventanas del mismo perfil y origen. Para que dos ordenadores se vean, usa el servidor de aula o prepara el transporte de Supabase que admita el centro.

## Preparar desde el código fuente

En la carpeta `Juego`, con las dependencias de desarrollo instaladas, compila y arranca el servidor.

```sh
npm ci
npm run build
npm run aula
```

Por defecto solo se puede entrar desde ese equipo en [Onda Brava local](http://127.0.0.1:43741/onda-brava/). Prueba dos ventanas o dos perfiles independientes. Al abrir **Cooperativo** debe aparecer **Red del aula**.

Para jugar desde otros ordenadores, detén el proceso con Ctrl+C. Sustituye la IP de ejemplo por la **IPv4 privada del equipo servidor** en la red que el centro permita utilizar.

```sh
npm run aula -- --host 192.168.1.23
```

En este ejemplo todos los participantes, incluido el anfitrión si juega en el equipo servidor, abren `http://192.168.1.23:43741/onda-brava/`. Si el puerto está ocupado, añade `--port 43742` al comando y usa la dirección que aparece en la consola.

El proceso mantiene una copia en memoria de los archivos públicos al arrancar. Después de una nueva compilación, reinícialo y vuelve a cargar la página. El código se comprime una vez para toda la clase. Chrome puede reutilizar la música durante diez minutos. Si has sustituido una canción y quieres escuchar el cambio antes, haz una recarga completa con Ctrl+Mayús+R.

## Organizar una partida

1. Una persona pulsa **Cooperativo** y elige **Crear dúo** para dos puestos o **Crear grupo** para hasta ocho.
2. El resto introduce el código de cinco caracteres de esa sala y pulsa **Entrar**.
3. Quien creó la sala inicia la partida. Si alguien sale, otra persona puede entrar con el mismo código mientras la partida siga abierta.
4. Si el anfitrión del juego sale, otro jugador conectado toma su lugar. El **servidor del aula** debe permanecer encendido hasta que termine el grupo.
5. Pulsa Ctrl+C en la terminal para detener el servidor y cerrar sus conexiones.

## Comprobar y resolver problemas

- **No se abre la página desde otro PC.** Comprueba la IP, la ruta, el puerto y si el centro permite conexión directa entre esos equipos. La dirección 127.0.0.1 siempre apunta al propio PC.
- **Aparece “Prueba local” o “En línea”.** Entra por la dirección indicada por `npm run aula`. Este proceso activa WebSocket al servir el HTML. Una copia estática mantiene el sistema de conexión de la aplicación.
- **La sala no responde.** Verifica que ambas personas usan el mismo servidor y código. En el navegador del anfitrión deja visible la partida. Las redes que aíslan los equipos o bloquean WebSocket necesitan una configuración acordada con el centro.

Para repetir la comprobación automática tras compilar, ejecuta el siguiente comando. Se abre un puerto temporal de loopback y se cierra al finalizar.

```sh
node herramientas/probar-aula.mjs
```

La prueba recorre el transporte y el cliente de red del juego con ocho participantes, rechazo del noveno, dos salas aisladas, cambio a la noche, relevo del anfitrión y reincorporación. Queda probar la red física del instituto y medir los fotogramas por segundo con el navegador y la GPU del aula.

## Alcance técnico

El servidor entrega archivos bajo `/onda-brava/` y recibe WebSockets del mismo origen en `/onda-brava/sala/ABCDE`. El cliente anfitrión resuelve las reglas y transmite el estado. Las entradas de los demás jugadores van dirigidas al anfitrión. El proceso descarta cada sala cuando se cierra su última conexión.

Este modo está pensado para una red local de confianza. Utiliza HTTP y WS en claro, sin autenticación de jugadores ni almacenamiento de resultados en el servidor. El código de sala sirve para elegir una partida. Evita publicar el puerto en Internet.

La dependencia de servidor [ws](https://github.com/websockets/ws) está fijada en el archivo de bloqueo. Su [licencia MIT](https://github.com/websockets/ws/blob/master/LICENSE) también se encuentra en `node_modules/ws/LICENSE`. El navegador usa su propia implementación de WebSocket.
