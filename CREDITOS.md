# Créditos y licencias

## Onda Brava · Vallepino

La idea de saquear casas de día y defender la emisora de noche, la vista al hombro y el objetivo de poder jugar en clase proceden de las indicaciones del alumno. La nueva versión se desarrolló con ayuda de Codex y agentes especializados. El [registro de trabajo](docs/ia-onda-brava.md) recoge decisiones, encargos y correcciones.

| Recurso | Origen y elaboración | Uso y avisos |
|---|---|---|
| Vallepino, sus diez interiores, la plaza y los vehículos | Geometría propia descrita en TypeScript en `src/vallepino.ts` y `src/render/onda/{valle,postales,garaje,taller,pintadas}.ts`. La luz, la paleta, las máscaras de cielo y sombras se generan al cargar. | Producción del proyecto con asistencia de IA. Sin modelos externos de videojuegos. |
| Personajes y animación | `src/render/onda/reparto.ts` construye los vértices, huesos y poses del equipo y de los cuatro Desafinados. Los niveles de detalle comparten esqueleto. `instrumentos.ts`, `objetos.ts`, `vinilos.ts`, `chispas.ts`, `estrella.ts` y `fiesta.ts` añaden armas, objetos y efectos. | Arte generado con código propio. La referencia de estilo se limita al tratamiento de formas y color. |
| Marca, radio, iconos y vestuario | SVG y colores propios en `public/onda/onda-brava.svg`, `src/ui/onda/{grafica,iconos,equipo,laminas,plano,estudio}.ts`. El icono de Windows adapta el mismo SVG en ocho tamaños. | Diseño original del proyecto asistido por IA. |
| Música instrumental | Cuatro piezas generadas para este proyecto con AudioGen de OpenAI. `vallepino.ogg` acompaña el día. `desafinados.ogg`, `escarcha.ogg` y `fiesta.ogg` acompañan las noches. Se seleccionaron las tomas, se ajustaron nivel y extremos del bucle y se convirtieron a Ogg Vorbis. | Uso sujeto a las condiciones de la cuenta que generó las piezas. No se asigna una licencia musical ajena. |
| Efectos y mezcla | Síntesis, ruido, avisos musicales, panorama y mezcla dinámica mediante Web Audio en `src/ondaAudio.ts`. | Generados por el juego, sin librería externa de muestras. |
| [Lilita One](https://fonts.google.com/specimen/Lilita+One) y [Nunito](https://fonts.google.com/specimen/Nunito) | Juan Montoreano y Nunito Project Authors. Fuentes latinas WOFF2 servidas desde la propia aplicación. | SIL Open Font License 1.1. Se distribuyen [licencia de Lilita](public/onda/lilitaone-OFL.txt) y [licencia de Nunito](public/onda/nunito-OFL.txt). |
| [ws 8.23.4](https://github.com/websockets/ws/blob/8.23.4/LICENSE) | Einar Otto Stangvik, Arnout Kazemier, Luigi Pinca y colaboradores. WebSocket del servidor local opcional. | MIT. El paquete conserva su aviso en `LICENSE`. |

El vídeo de presentación se montó con capturas directas de las partidas en Chrome, la propia música y la salida de efectos de Web Audio. El cartel final se animó a partir de las letras y la mascota del juego. El montaje utiliza FFmpeg. La versión para el aula conserva los avisos de las bibliotecas en `dist/LICENCIAS.txt`.

El motor utiliza Three.js y Rapier. La conexión con Supabase es opcional. Las dependencias compartidas y los recursos de la versión anterior se detallan a continuación.

## Bibliotecas compartidas y modo clásico

| Recurso | Procedencia | Licencia o distribución |
|---|---|---|
| Three.js | Proyecto Three.js, dependencia declarada y fijada en el lockfile. | MIT, conserva el aviso incluido con el paquete. |
| Supabase JS y Realtime | SDK de Supabase para el transporte y servicio opcional del mismo proveedor. | SDK MIT; el servicio se rige por los términos de Supabase. |
| Vite y Vitest | Herramientas de desarrollo y pruebas. | MIT. |
| Rapier 3D | @dimforge/rapier3d-compat, física de cápsula y escena para la autoridad de partida. | Apache-2.0. |
| Avatares GLB y clips | Modelos originales de `public/models/`, generados en Blender con `scripts/characters/extract.mjs` y `scripts/characters/rig.py`. Ver `docs/personajes-glb.md`. | Activos propios, sin modelos o texturas externas. Blender se usa como herramienta y no se distribuye con el juego. |
| Técnico de la emisora (operador 0) | Diadema, cara y carrete originales de `src/render/operators.ts`; exportados a GLB con Blender. | Arte propio del proyecto, sin texturas ni modelos externos. |
| Playwright | Pruebas y captura Chromium en herramientas de desarrollo. | Apache-2.0. |
| TypeScript | Microsoft y colaboradores. | Apache-2.0. |
| Modelos, iconos, escenarios, partículas y texturas | Geometría Three.js, SVG y lienzos procedurales creados para Última Señal. Favicon SVG en `index.html`. Carcasa de la torreta de taller en `src/render/models.ts` y modelo de escopeta en primera persona en `src/render/maletaDeGuardia.ts`. | Arte original del repositorio, no incluye modelos, marcas ni imágenes de otros juegos. No se asigna una licencia de redistribución sin decisión del titular. |
| Sonidos | Síntesis procedural con Web Audio en `src/audio.ts`. | No se incluyen grabaciones, música ni muestras de terceros. |
| Tipografía | Familias del sistema del dispositivo definidas en `src/style.css`, con alternativas genéricas. | No se empaquetan ni redistribuyen archivos de fuente. |

El uso de una referencia de diseño no concede ni requiere por sí solo incorporar sus assets. Si se añade un GLB u otro recurso externo, registrar ruta, autor, origen y licencia antes de integrarlo.

Estación de bombeo (ensayo DEV): torre facetada, bajante y gota de elaboración propia en `src/render/depositoBombeo.ts`. Sin recursos de terceros.

Subestación (ensayo DEV): pórtico, aisladores, transformadores y señal propios de `src/render/subestacion.ts`, generados sin recursos de terceros.

Camillas de San Telmo: bastidor, ruedas y textiles originales generados en `src/render/camillaSanTelmo.ts`, sin recursos externos.

Las cuatro geometrías lejanas de zombis se derivan de los mismos modelos originales en Blender mediante `scripts/characters/lod.py`. No incorporan modelos ni texturas externas.

Operario común: rostro, tupé, peto de taller, hebillas, bolsa de cuero, puño reflectante, rodilleras y botas originales de `src/render/zombieSculpt.ts`. Detalles en geometría y color por vértice, sin imágenes ni materiales de terceros; dos niveles de detalle exportados con Blender.

Rebotador experimental: escultura, máscara y arnés originales generados en Blender con `scripts/characters/rebotador.py`, sin recursos externos. Los GLB y la hoja de poses están fuera de la compilación.

Magnetófono III del tercer hueco: carcasa y carrete decorativo originales en `makeWeapon` de `src/render/models.ts` para primera persona y táctica. Geometría procedural sin archivos externos.

Cupé de la nacional: carrocería de secciones biseladas y piezas procedurales originales en `src/render/cupeRuta.ts`, sin recursos externos.

Pistola de campo en primera persona: geometría original y dial en `src/render/pistolaDeCampo.ts`, sin imágenes ni modelos de terceros. Solo cambia la representación, no la simulación.

Faro del espigón sur del Muelle: diseño y geometría procedurales originales en `src/render/faroDeHielo.ts`, sin recursos de terceros.

Bobina ralentizadora: volumen de carrete original generado por Three.js en `src/render/models.ts`; conserva los lotes y el fantasma de colocación. Sin texturas ni mallas de terceros.

- Plato esmaltado de la antena de la estación: geometría procedural y colores originales del proyecto en `makeRadio`; sin texturas, marcas ni modelos de terceros.

Mochila con eslinga de la operadora de rescate: escultura original en `src/render/operators.ts`, exportada con el mismo guion de Blender y sin texturas ajenas.

Señal de guardia: motivo, acompañamiento y síntesis Web Audio originales en `src/musica.ts`, sin grabaciones ni muestras externas.

Postales vectoriales de los cuatro mapas: ilustración original del proyecto, trazados SVG en `src/ui/postalMapa.ts`, sin recursos externos. El Guardaagujas de la maqueta DEV se compone de geometría procedural original en el laboratorio de agujas.

Lona y madera de barricada: geometría original del proyecto, con pliegues, costura y remaches procedurales. Sin recursos externos.

Chapa, desgaste y facetas de los pinchos: geometría original del proyecto en `makePiece`, sin imágenes ni mallas externas.

- **Patio, lanzador y baliza:** el arnés del lanzador y sus seis animaciones proceden del modelo Rebotador original generado con `scripts/characters/rebotador.py` y `rig.py`; La Llamona se modela en `src/render/balizaPatio.ts` a partir del concepto propio. Sin activos o texturas de terceros.

## Copia de trabajo · Guardia nocturna

- Ilustraciones originales de escenarios, cielo y reparto creadas para este proyecto con ImageGen de OpenAI a partir de la dirección visual del propio juego. Archivos locales `public/guardia.png`, `public/cielos.png` y `public/horda.png`. El último sirve de referencia para el plan de diseño. Se conservan los conceptos en la carpeta Conceptos de la copia local. Uso sujeto a las condiciones de la cuenta que los generó. No se asigna una licencia de terceros.
- Personajes de la emisora. Las mallas de partida, el esqueleto y las animaciones son los del proyecto en f2fc4b8. El script propio `scripts/characters/guardia.mjs` incorpora a la misma piel los accesorios de común, corredor, bruto, hinchado y lanzador en las dos distancias. No se han importado modelos de Tripo ni material de otros juegos.
- Emisora, gasolinera, muelle, hospital, pistola y acabados. Geometría y materiales del proyecto generados en los módulos de `src/render` con Three.js. Las copias GLB de las cuatro instalaciones y del instrumento se exportan con `herramientas/exportar-guardia.mjs`.
