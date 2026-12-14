# Rebotador: propuesta aislada

Escultura procedural propia: operador encogido, rodillas altas, brazos largos y arnés cobre con mochila de radio. La vertical Patio reutiliza esta escultura como lanzador; las copias de campaña se sirven desde public/models/lanzador.glb y public/models/lod/lanzador.glb.

Regenerar desde la raíz con Blender 4.3: `python scripts/characters/rebotador.py`. Tras regenerar, ejecuta `python3 scripts/characters/vestir-lanzador.py`: añade la visera de chapa y el arnés del Patio (2.652/1.176 triángulos) sin modificar las animaciones. La variante cercana usa 2.340 triángulos; la lejana 936. Cada una tiene una sola primitiva, colores de vértice, un material, 11 huesos, y los seis clips del reparto. El clip Attack dura un segundo; la anticipación llega al 60 % y ambas manos salen entre el 64 y el 80 %. El evento lógico de lanzamiento debe seguir bajo control de la simulación.

`hoja.png` muestra los GLB reales cargados en Three.js: frontal, paso a elevación táctica de 53°, anticipación y extensión. La fila inferior repite la cámara y las fases con la geometría lejana.
