# Pasada de modelos 3D · Última Señal

**Dirección:** cartoon propio de la emisora y sus alrededores. Primero una silueta que se lea al jugar; después dos o tres detalles grandes que expliquen quién es el personaje o para qué sirve el objeto. Un elemento demasiado pequeño para distinguirlo a distancia no cuenta como mejora. No se aumenta el recuento de armas, defensas o enemigos por cambiar sus modelos.

**Acabado:** cartoon sin aspecto de plastilina. La ropa tiene paneles, pliegues y costuras legibles; el metal, cantos y desgaste localizado; la goma, un perfil mate diferenciado. En caras, partir de planos del rostro y párpados integrados en vez de superponer bolitas. No añadir piezas por rellenar: comparar desde cámara de juego y quitar cualquier detalle que solo se vea en un acercamiento extremo.

| Familia de campaña | Piezas por revisar | Qué debe poder leerse jugando |
| --- | --- | --- |
| Zombis | Común, corredor, bruto, hinchado | Identidad por postura y silueta, cara expresiva sin depender del color, estados claros al correr, atacar y caer. |
| Operadores | Técnico de radio, rescatista | Distintos desde atrás y de perfil en cooperativo, incluso sin el nombre encima. Utillaje grande integrado en la silueta, no superpuesto al cuerpo animado. |
| Equipo | Pistola, escopeta, bazuca | A primera persona se reconoce la ranura sin tapar la mira; en táctica el modelo más sencillo mantiene su identidad. |
| Construcción | Barricada, pinchos, bobina, torreta | Se distingue lo que bloquea, daña, ralentiza y dispara. Fantasma y pieza instalada se reconocen; el modelo no promete colisión o alcance que no existen. |
| Entorno e interactivos | Radio, Patio, Gasolinera, Muelle y Hospital | Un punto de referencia memorable por mapa y un segundo pase por props muy visibles, límites y obstáculos. No llenar las rutas con decoración que tape zombis o zonas de construcción. |

El Rebotador y el Conmutador se revisan aparte si avanzan hacia campaña. Los modelos de respaldo procedurales conservan proporciones y lectura mínima; no se confunden con los GLB definitivos.

## Cómo se acepta una pieza

1. **Comparativa:** mismo mapa, luz, pose y cámara. Revisar a distancia normal en primera persona y también en táctica cuando corresponda. Un primer plano ayuda a explicar el acabado, no sustituye la lectura real.
2. **Animación y uso:** comprobar el objeto o personaje en juego, no solo en el visor. En personajes, comprobar movimiento, giro, reacción, muerte y cambio de LOD; en defensas, comparar previsión, colocación y uso.
3. **Presupuesto:** comparar bytes, triángulos y llamadas, y repetir el pico de Muelle con 123 zombis y los GLB activos después de integrar. Los umbrales de R6 son 200 llamadas y 300.000 triángulos. Chromium software no acredita FPS físicos.
4. **Entrega:** fuente reproducible y licencia en `CREDITOS.md`; cambios en rama aislada, `npm test`, `npm run build` y revisión independiente antes de publicar en el PR. Arte no cambia reglas, rutas, colisión ni autoridad del anfitrión.
