# Clavadora de eco · propuesta visual

Receptor de señales de mano con carcasa reparada, rueda lateral, asa de transporte y antena de cobre en herradura. Los indicadores del panel son distintos por forma además de color: **aro abierto** para la marca y **cerrado** para el eco confirmado. No contiene lógica, proyectiles ni animaciones; la simulación decide cuándo activar cada señal.

| Activo | Presupuesto |
| --- | --- |
| GLB 2.0 | 89.100 bytes, 1.192 triángulos, sin texturas |
| Receptor | 1.024 triángulos, 1 primitiva |
| TestigoMarca / TestigoEco | 72 / 96 triángulos, 1 primitiva independiente por testigo |

**Montaje en Three.js:** metros; origen en el agarre, +Y arriba, −Z hacia delante y +X a la derecha. Se carga como un único grupo a escala 1. La hoja muestra una cámara de 72° con el modelo en (0.13, −0.166, −0.25), giro Y +0.12 radianes en coordenadas de cámara. El centro permanece libre. Los hijos nombrados `TestigoMarca` y `TestigoEco` tienen materiales emisivos independientes: el cliente puede variar la intensidad sin recolorear la carcasa. Si necesita estados por instancia, debe clonar ambos materiales.

**Fuente:** `blender -b --python-exit-code 1 --python scripts/characters/clavadora_eco.py` desde la raíz. Dos exportaciones con Blender 4.3.2 produjeron el mismo SHA-256: `0883863f131e7e532decb32503daf4cb342c39cb4f5451e962187e7a559b0221`.

**Procedencia:** geometría original creada para Última Señal, sin texturas ni modelos de terceros. Como indica CREDITOS.md, el titular no ha declarado licencia de redistribución para el arte propio. Blender es herramienta de autoría y no se distribuye. Esta carpeta no se sirve como activo de campaña.

![Modelo real desde el agarre FPS y la mesa de trabajo](hoja.png)
