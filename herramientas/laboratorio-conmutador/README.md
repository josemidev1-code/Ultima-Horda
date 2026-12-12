# Conmutador: cerrar un destino antes del lanzamiento

Ensayo de decisión, no una quinta especie de campaña. El Rebotador ya transporta a otro zombi: aquí se reutiliza su arco sin copiarlo. La diferencia es que el portador anticipa dos destinos y **respeta la defensa que montes antes de comprometerse con uno**.

Al inicio hay dos parapetos y un ralentizador en el ramal sur. Durante los primeros 90 ticks (1,5 s) quedan 15 de chatarra para cerrar una caída por el comando de construcción normal. El portador prefiere este y anuncia el destino final durante la carga ordinaria. Un impacto real en ese intervalo interrumpe el lanzamiento. Solo aparecen dos cuerpos, el portador (bruto suplente) y el corredor que ya cuenta contra el presupuesto. La selección exige suelo construible y delega huellas, reserva, bloqueo de radio y trayectoria en el simulador normal.

Para repetir: `npm test -- tests/conmutador-lab.test.ts`. Un tick es 1/60 s; la llegada es el primer tick con el corredor en modo `radio` desde el inicio del ensayo. La prueba no observa el primer evento de daño ni predice la ruta.

| Decisión inicial | Destino | Llegada al alcance | Chatarra restante |
| --- | --- | ---: | ---: |
| Guardar chatarra, no disparar | Este | tick 268 | 15 |
| Cerrar el este | Sur, a través del ralentizador | tick 385 | 0 |
| Cerrar el sur | Este | tick 268 | 0 |
| Guardar y acertar en el tick 101 | Se cancela, el corredor vuelve a andar | tick 227 | 15 |

Cerrar el este compra **117 ticks (1,95 s)** para atender otro frente sin tener que acertar el disparo. No elimina al corredor ni evita por sí solo daño a la radio. Cerrar el sur malgasta la inversión en este escenario. Son dos ramales y una configuración fija, no una estimación de balance. En este plano despejado, acertar interrumpe el salto pero libera al corredor antes: llega 41 ticks antes que si esperas. Por eso «salto interrumpido» no equivale a «radio mejor defendida». Un disparo al vacío no corta la carga.

**Decisión:** conservar el ensayo, no añadir la especie a la campaña. Falta que jugadores reales distingan ambas caídas sin leer coordenadas y que el gasto siga siendo una buena opción en mapas diferentes. No se implementaron modelo, efectos, interfaz de selección ni cooperativo específico.
