# Reparto con esqueleto · Última Señal

Los dos operadores y las cuatro especies conservan las esculturas y los colores originales del juego. No se descargan modelos, texturas ni animaciones de terceros. Los GLB se generan en Blender a partir de las piezas de `src/render/operators.ts`, `models.ts` y `zombieSculpt.ts`. Esta generación no cambia la licencia del arte existente.

## Reproducir los archivos

1. Desde la raíz, ejecuta `npm ci`. Instala **Blender 4.3** (probado con 4.3.2).
2. Ejecuta `node scripts/characters/extract.mjs`. Si Blender no está en el PATH, define `BLENDER=/ruta/al/binario`. Vite lee las esculturas sin abrir una ventana. El guion de Blender `scripts/characters/rig.py` construye armaduras, asigna pesos interpolados y exporta `public/models/*.glb`; no necesita complementos ni acceso a una galería externa.
   Para regenerar solo los tres rediseños: `node scripts/characters/extract.mjs comun bruto hinchado`.
3. Ejecuta `npm test -- tests/skeletal-actors.test.mjs` y `npm run build`.
4. Con `npm run dev`, abre `/scripts/characters/preview.html` para alternar clips y ver el reparto completo. Es un banco de prueba del repositorio, no una pantalla del juego.

| GLB | Triángulos | Tamaño (bytes) |
| --- | ---: | ---: |
| comun.glb | 2 536 | 148 492 |
| corredor.glb | 2 660 | 149 576 |
| bruto.glb | 3 206 | 165 796 |
| hinchado.glb | 2 764 | 156 324 |
| operador-0.glb | 5 448 | 258 036 |
| operador-1.glb | 5 680 | 266 196 |

Cada fichero contiene una primitiva visible, colores por vértice, un esqueleto de once huesos y seis clips originales: **Idle, Walk, Run, Attack, Hit, Die**. El peso de los vértices se reparte entre los huesos proximales y distales en codos y rodillas. No hay texturas externas, desplazamiento de la raíz en los clips ni colisiones dependientes del modelo. El paso de 6–7 mallas corporales a una sola no equivale por sí mismo a un FPS garantizado: proyectar sombras, barras, accesorios y geometría del mundo tiene costes adicionales.

`GLTFLoader` carga cada arquetipo una vez por sesión. `SkeletonUtils.clone` comparte geometría y conserva huesos independientes, con un `AnimationMixer` por actor, fundido entre acciones y limpieza al retirarlo de escena. Se conserva el modelo procedural de respaldo mientras llega la piel o si falla su descarga. El salto de un compañero, el contacto, el daño y la muerte no se predicen a partir de una animación: las poses responden al estado confirmado. Los operadores actuales no tienen salud/muerte individuales en la simulación; sus clips Hit/Die pueden ensayarse en la galería, pero no se inventan eventos de vida nuevos en cooperativo.

## Prueba en partida

- Empieza una oleada y contrasta la carrera del corredor con el andar del común y la preparación del bruto ante una barricada. Al impactar, el esqueleto pasa brevemente a Hit; si el enemigo muere, Die queda en su pose final antes de hundirse. Para el hinchado se conserva la explosión del juego en vez de dejar un cadáver.
- En cooperativo, comprueba la marcha y la reacción al disparo del otro operador; la propia malla se oculta en primera persona. Reducir movimiento atenúa los clips vivos sin ocultar el estado de combate.
- En la pestaña Red del navegador hay como máximo una petición GLB por tipo usado. En la galería se piden seis; la partida carga sólo los que hacen falta.

## Geometría lejana

Las cuatro variantes de `public/models/lod/` se generan con `scripts/characters/lod.py`
a partir de los diseños originales. Son cuatro mallas ligeras adicionales, no
reemplazos del GLB cercano. Sus triángulos son 844 (común), 890 (corredor), 1.066
(bruto) y 918 (hinchado). Mantienen una primitiva, pesos y articulaciones compatibles
con el modelo cercano. Three.js usa el mismo esqueleto y mezclador al alternar
geometrías; no vuelve a empezar el clip. En primera persona se conserva el modelo
original cerca de la cámara; si algo no carga, hay respaldo al modelo original.
