# Ensayo optativo de Supabase: qué prueba cada recorrido

**Estado: preparado, no ejecutado contra Supabase.** No forma parte de `npm test` ni de `npm run test:e2e`. Esas pruebas no precisan un proyecto remoto y sus resultados no certifican el servicio. Este ensayo usa dos contextos Chromium independientes: si el invitado ve al anfitrión, no pueden haberse comunicado por el BroadcastChannel local. Siguen siendo un solo equipo y una sola conexión física.

## Antes de autorizar

Usa un **proyecto hospedado de pruebas, no producción**, ya autorizado por su responsable. No se crea infraestructura ni se cambia SQL, políticas, Auth, canales o ajustes. Para Realtime debe existir acceso de difusión tal como requiere el juego. Para el segundo recorrido deben estar ya preparados el acceso anónimo y la función de [clasificación](supabase-ranking.sql). Si faltan, se registra el bloqueo sin cambiar la configuración.

Con dependencias instaladas y Chromium disponible, inyecta **solo para el proceso** `UH_PROYECTO_URL` (origen HTTPS del proyecto) y `UH_CLAVE_PUBLICA` (publishable o anon) mediante tu gestor seguro. No uses claves secret/service_role ni tokens de usuario. No pegues valores en chat, comandos, archivos del repositorio o informes. No uses trazas de Playwright, consola de red ni captura de pantalla. El script no carga archivos .env, no hace build de distribución y sirve el juego en loopback. Puede usarse `PLAYWRIGHT_CHROMIUM_EXECUTABLE` para indicar un Chromium ya instalado.

## 1. Realtime: una sala efímera

Solo si se autorizan los mensajes de prueba en ese proyecto:

```sh
UH_ENSAYO_AUTORIZADO=realtime node tests/browser/supabase-optativo.mjs realtime
```

El anfitrión crea una sala; el invitado introduce su código desde otro perfil. Ambos pasan el vestíbulo, confirman preparación e inician la misma oleada con las dos plazas e identidades coincidentes. No se abre el ranking, no se crean perfiles Auth y no se publica ninguna puntuación por este recorrido. No certifica reconexión bajo pérdida de paquetes, relevo tras un crash ni redes de dos dispositivos diferentes.

## 2. Auth y lectura del ranking: autorización separada

**Efecto persistente:** abrir el ranking desde dos perfiles nuevos da de alta **dos usuarios anónimos** si el servicio lo permite. Cerrar Chromium borra las sesiones locales, no los usuarios remotos. Ejecuta este recorrido solo si el responsable del proyecto acepta esas altas; él gestiona la limpieza de su proyecto efímero.

```sh
UH_ENSAYO_AUTORIZADO=auth-ranking node tests/browser/supabase-optativo.mjs auth-ranking
```

Por cada perfil se comprueban por separado la respuesta correcta de **Auth** al alta anónima, la respuesta correcta de la **RPC** de lectura y la presentación en pantalla de una lista o de una clasificación vacía. No se leen cuerpos/cabeceras en el ensayo ni se exporta el listado. Que Auth funcione no demuestra que la RPC exista. Una clasificación vacía válida pasa; un fallo de configuración o un error HTTP no.

**Escritura de resultados: no se automatiza.** Si además se autorizan explícitamente filas persistentes, en un proyecto de pruebas vacío termina una partida válida, anota las cifras de la pantalla final, pulsa «Publicar mi resultado» una vez y comprueba «Resultado registrado». Desde el otro perfil abre «Ver clasificación» y contrasta alias seudónimo, mapa, dificultad, oleadas y bajas. No publiques partidas inventadas, no fuerces estados desde consola y no atribuyas a esta lectura una verificación de propiedad/RLS. Para la política SQL existe la prueba local dedicada.

## Registro mínimo

Anota commit, fecha, navegador, qué recorrido se autorizó y resultado (`PASS` o etapa `NO VERIFICADO`). Si no se ejecutó, escribe «pendiente de proyecto autorizado». No incluyas URL del proyecto, clave, código de sala, identidades, tokens, alias o datos de ranking. Para la comprobación presencial de dos equipos, repite el paso 1 desde equipos físicos y redes distintas con la misma versión del juego; consígnala aparte.
