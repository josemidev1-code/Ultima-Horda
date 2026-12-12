# Reparto con esqueleto · Última Señal

Los dos operadores y las cuatro especies usan esculturas originales del juego. No se descargan modelos, texturas ni animaciones de terceros. Los GLB se generan en Blender a partir de las piezas de `src/render/operators.ts`, `models.ts` y `zombieSculpt.ts`. Esta generación no cambia la licencia del arte existente.

## Reproducir los archivos

1. Desde la raíz, ejecuta `npm ci`. Instala **Blender 4.3** (probado con 4.3.2).
2. Ejecuta `node scripts/characters/extract.mjs`. Si Blender no está en el PATH, define `BLENDER=/ruta/al/binario`. Vite lee las esculturas sin abrir una ventana. El guion de Blender `scripts/characters/rig.py` construye armaduras, asigna pesos interpolados y exporta `public/models/*.glb`; no necesita complementos ni acceso a una galería externa.
   Para regenerar solo los tres rediseños: `node scripts/characters/extract.mjs comun bruto hinchado`.
3. Ejecuta `npm test -- tests/skeletal-actors.test.mjs` y `npm run build`.
4. Con `npm run dev`, abre `/scripts/characters/preview.html` para alternar clips y ver el reparto completo. Es un banco de prueba del repositorio, no una pantalla del juego.

| GLB | Triángulos | Tamaño (bytes) |
| --- | ---: | ---: |
| comun.glb | 2 048 | 148 976 |
| corredor.glb | 2 032 | 140 212 |
| bruto.glb | 2 690 | 162 028 |
| hinchado.glb | 2 382 | 144 792 |
| operador-0.glb | 3 830 | 256 916 |
| operador-1.glb | 3 688 | 219 652 |

Cada fichero contiene una primitiva visible, colores por vértice, un esqueleto de once huesos y seis clips originales: **Idle, Walk, Run, Attack, Hit, Die**. El peso de los vértices se reparte entre los huesos proximales y distales en codos y rodillas. No hay texturas externas, desplazamiento de la raíz en los clips ni colisiones dependientes del modelo. El paso de 6–7 mallas corporales a una sola no equivale por sí mismo a un FPS garantizado: proyectar sombras, barras, accesorios y geometría del mundo tiene costes adicionales.

`GLTFLoader` carga cada arquetipo una vez por sesión. `SkeletonUtils.clone` comparte geometría y conserva huesos independientes, con un `AnimationMixer` por actor, fundido entre acciones y limpieza al retirarlo de escena. Se conserva el modelo procedural de respaldo mientras llega la piel o si falla su descarga. El salto de un compañero, el contacto, el daño y la muerte no se predicen a partir de una animación: las poses responden al estado confirmado. Los operadores actuales no tienen salud/muerte individuales en la simulación; sus clips Hit/Die pueden ensayarse en la galería, pero no se inventan eventos de vida nuevos en cooperativo.

## Prueba en partida

- Empieza una oleada y contrasta la carrera del corredor con el andar del común y la preparación del bruto ante una barricada. Al impactar, el esqueleto pasa brevemente a Hit; si el enemigo muere, Die queda en su pose final antes de hundirse. Para el hinchado se conserva la explosión del juego en vez de dejar un cadáver.
- En cooperativo, comprueba la marcha y la reacción al disparo del otro operador; la propia malla se oculta en primera persona. Reducir movimiento atenúa los clips vivos sin ocultar el estado de combate.
- En la pestaña Red del navegador hay como máximo una petición GLB por tipo usado. En la galería se piden seis; la partida carga sólo los que hacen falta.

## Geometría lejana

Las cuatro variantes de `public/models/lod/` se generan con `scripts/characters/lod.py`
a partir de los diseños originales. Son cuatro mallas ligeras adicionales, no
reemplazos del GLB cercano. Sus triángulos son 685 (común), 660 (corredor), 886 (bruto) y 782
(hinchado). Mantienen una primitiva, pesos y articulaciones compatibles
con el modelo cercano. Three.js usa el mismo esqueleto y mezclador al alternar
geometrías; no vuelve a empezar el clip. En primera persona se conserva el modelo
original cerca de la cámara; si algo no carga, hay respaldo al modelo original.

### Bruto farero: lectura en combate

El bruto lleva una lente turquesa salida del casco, con el pómulo contrario descubierto. La hombrera ámbar y el bastidor roto se distinguen desde arriba; la nariz, el pulgar y los nudillos separados se leen de cerca. **La lente identifica al enemigo, no aumenta el daño.** Escultura procedural original, sin recursos de terceros ni licencia de redistribución adicional (véase `CREDITOS.md`).

| GLB | Triángulos antes → después | Bytes antes → después |
| --- | ---: | ---: |
| Cerca | 3.206 → 2.690 | 165.796 → 162.028 |
| Lejos | 1.066 → 886 | 84.436 → 84.700 |

Cada nivel conserva una malla y una primitiva. Las matrices de enlace y los datos de las seis animaciones son idénticos a los de `4320031`. Regenerar desde la raíz con `node scripts/characters/extract.mjs bruto` y `blender -b --python-exit-code 1 --python scripts/characters/lod.py`.

**Control visual:** desde «Jugar en local» en Muelle, una escena de prueba coloca un bruto en (12,5; 11,5), rumbo 0,27 rad, y fija Idle al 30 %. Misma cámara, pose, FOV 72° e iluminación del mapa antes y después. Desde (14,68; 12,17), el cuadro FPS mantuvo 30 llamadas y pasó de 18.232 a 17.200 triángulos; la vista táctica estándar empleó el LOD lejano y mantuvo 37 llamadas (16.304 → 15.944 triángulos). Esto comprueba esa vista de un solo enemigo, no la tasa de FPS de un portátil ni el pico de la oleada 30.


### Común operario: contraste con el farero

El común muestra el rostro y el pelo: no repite el casco ni la luz del bruto.
Un mono con un tirante caído, una manga de trabajo y otra rota, las manos
abiertas y botas de suela plana le dan una silueta más humana. Son elementos
de identificación, sin estadísticas, colisiones ni animaciones nuevas.

Las cejas asimétricas y las cuencas oscuras contrastan con los planos de
la nariz y el corte en la mejilla. El peto tiene bolsillo, ribetes y hebilla;
la manga reflectante, la cartuchera y las punteras contrastan con la tela.
Estos detalles son geometría y color de vértice, sin materiales ni texturas
nuevos. El simplificador deja intactas las islas de hasta tres caras.

Respecto al original de 32bd54e, el GLB cercano pasa de 1.968 a 2.048
triángulos y de 133.992 a 148.976 bytes; el lejano, de 644 a 685 triángulos
y de 74.500 a 81.300 bytes. Ambos conservan una primitiva, las matrices de
enlace y los datos de los seis clips. Regenerar con
`node scripts/characters/extract.mjs comun` y
`blender -b --python-exit-code 1 --python scripts/characters/lod.py`.

**Control visual:** en una partida local de Muelle, con el común en (12,5;
11,5), rumbo −0,20 rad, Idle al 30 % y FOV 72°, observa desde (16,73; 9,46).
A 4,70 casillas se mantuvieron 35 llamadas (19.124 → 19.284 triángulos
del cuadro). En táctica se usó la malla lejana, 43 llamadas (23.496 →
23.578). Son tomas de prueba con un solo enemigo, no una prueba de FPS.


### Corredor mensajero: perfil en carrera

Bandolera, bolsa con sobre, pelo barrido, dedos largos y calzado desigual
forman un perfil delgado y adelantado, distinto del común y del farero.
El aspecto no modifica el alcance, la velocidad ni los ataques.

El tronco inclinado escondía la cara al correr. Se corrigió la inclinación
de la escultura sobre el pivote, no el esqueleto: las pupilas oscuras sobre
ámbar, la sonrisa ladeada y el mechón barrido acompañan el avance.

El GLB cercano baja de 2.152 a 2.032 triángulos y de 149.220 a 140.212
bytes; el lejano, de 700 a 660 triángulos y de 81.340 a 77.628 bytes.
Se mantienen una primitiva, once huesos e idénticas matrices y animaciones.
Regenerar con `node scripts/characters/extract.mjs corredor` y
`blender -b --python-exit-code 1 --python scripts/characters/lod.py`.

**Control visual:** en el Muelle, (12,5; 11,5), rumbo −0,20 rad y Run al
30 %, se compararon las dos mallas sobre el mismo esqueleto. En primera
persona a 4,70 casillas, FOV 72°, 34 llamadas (19.412 → 19.172 triángulos);
en táctica, 43 llamadas (23.608 → 23.528 triángulos). Es una toma con un solo
zombi; no mide una partida completa.


### Hinchado evacuado: volumen y señal desde arriba

El chaleco de flotación tiene dos cámaras asimétricas y deja visible el
rostro. El vientre, las correas tensas y las botas de agua se reconocen de
cerca; desde la cámara táctica destacan el perfil ancho y el color del
collar. La explosión, el alcance y las reglas no cambian.

La cabeza contrasta con el cuerpo: mejillas infladas de distinto tamaño,
ojos que miran hacia arriba, cejas arqueadas y labios fruncidos en forma de
O. El mechón húmedo sobresale sin ocultar el cráneo.

El GLB cercano baja de 2.516 a 2.382 triángulos y de 150.580 a 144.792
bytes; el lejano, de 828 a 782 triángulos y de 79.944 a 77.764 bytes.
Se mantienen una primitiva, once huesos e idénticas matrices y animaciones.
Regenerar con `node scripts/characters/extract.mjs hinchado` y
`blender -b --python-exit-code 1 --python scripts/characters/lod.py`.

**Control visual:** en el Muelle, (12,5; 11,5), rumbo −0,20 rad y Idle al
30 %, se compararon las dos mallas sobre el mismo esqueleto. En primera
persona a 4,70 casillas, FOV 72°, 35 llamadas (20.220 → 19.952 triángulos);
en táctica, 43 llamadas (23.864 → 23.772 triángulos). Es una toma con un solo
zombi; no mide una partida completa.


### Operador 0: técnico de la emisora

La diadema azul con auriculares desiguales, el tupé, el bigote y el micrófono
distinguen al técnico de frente. Por detrás se ven el carrete de cable naranja
con discos azules y el asa clara. Una cincha plana con ribetes y hebillas
acompaña la chaqueta. Estos detalles no dan ventajas de juego.

El GLB tiene 3.830 triángulos y 256.916 bytes (antes: 3.366 y 203.956).
Se conservan la primitiva única, once huesos y seis clips con el mismo
enlace, claves y tiempos. Para regenerarlo:
`node scripts/characters/extract.mjs operador-0`.

**Control visual cooperativo:** el invitado 1 entra por código a la sala
local y ve al anfitrión 0. La comparación fija el encuadre y la posición
del aliado, con cámara en primera persona a 4,70 casillas y vista táctica.
Se aprecia el carrete de perfil y la chaqueta desde arriba. La prueba
local no certifica el proveedor remoto ni FPS en hardware físico.


### Operadora 1: exploradora de rescate

La parka bicolor, la capucha abatida, la trenza y la mochila con una manta
enrollada forman un perfil propio. Dos bucles de cuerda amarilla sobre la
solapa turquesa, una cincha de lona con dobladillo y una hebilla de
aluminio identifican la mochila desde atrás, sin indicador de estado
ni piezas que simulen un cambio jugable. El color mate y el pañuelo no son
emblemas reales ni cambian salud, controles o habilidades. La mochila
solo modifica la apariencia de la rescatista.

El GLB con cuerda tiene 3.688 triángulos y 219.652 bytes (antes de añadir
la cuerda: 3.294 y 196.848; diseño inicial: 5.680 y 266.196).
Se conservan una primitiva, once articulaciones y seis clips con las
mismas matrices de enlace, claves y tiempos. Para regenerarlo:
`node scripts/characters/extract.mjs operador-1`.

**Control visual cooperativo:** en sala local por código, el anfitrión 0
observa el modelo de la invitada 1 en primera persona y táctica. La manta
se lee de perfil y la parka desde ambos ángulos. La prueba no equivale a
medir FPS en hardware físico ni a validar un servidor remoto.
