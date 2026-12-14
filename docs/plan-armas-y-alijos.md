# Armas y alijos: dar un motivo para jugar otra oleada

## El problema

Hoy ganar una oleada ya da chatarra, munición y una mejora del equipo. No interesa
añadir otro número automático. La pregunta que debe cambiar de una partida a
otra es «¿qué nos falta para aguantar la siguiente?».

## Primera prueba: Alijo de guardia

En un entorno de desarrollo y en solitario, tras superar la oleada, se cambia
la entrega automática de chatarra por una elección entre **abastecer armas**,
**reparar la radio** o **recoger chatarra para construir**. Se indica qué se
gana antes de elegir. Se entrega una sola opción, no se puede cobrar dos veces
y perder no da premio. Los valores del ensayo no son balance de campaña.

[Abrir el laboratorio local y ver cómo probarlo](../herramientas/laboratorio-recompensas/README.md).
Es un puesto de tres oleadas abreviadas que usa `Game`, no la campaña.

Una vez probado que las tres opciones resultan útiles en situaciones distintas,
se evaluará un premio especial al superar un asedio. No se premiará repetir
oleadas ni se añadirán cajas aleatorias, compras o monedas permanentes.

## Armas con identidad de emisora

La campaña conserva sus tres armas. Su identidad se debe reconocer en la
silueta, el sonido y el efecto jugable, no solo en el color:

| Papel | Lo que debe entenderse antes de disparar |
| --- | --- |
| Pistola de campo | Fiable y siempre disponible; permite reservar suministros para una amenaza mayor. |
| Escopeta de guardia | Control de un paso estrecho y combate cercano; no es la opción para el otro extremo del mapa. |
| Modelo III | Respuesta contra un grupo; la munición escasa hace que importe cuándo usarla. |
| Clavadora Eco, concepto en laboratorio | Una herramienta ficticia de control de un carril. El disparo inicial y su efecto posterior deben leerse por separado. |

**Modelo III:** pulsa **3** en primera persona. La ventanilla indica **III** con reserva, **!** con la última carga y **×** al agotarse. El HUD sigue mostrando la cantidad exacta. No cambia el daño, las reservas ni la vista táctica.

Primero, comprobar que los distintos efectos son legibles en una oleada real.
Después, si Eco aporta una decisión que no existe ya, medir el efecto en el
balance antes de plantear un desbloqueo por objetivos. No se cambia el número
de armas de campaña por documentar un prototipo.

## Antes de llevarlo a campaña

- Probar la elección y el uso de cada recompensa en una siguiente oleada.
- Comparar el coste de oportunidad frente a la campaña actual, incluyendo una
  estrategia defensiva y otra de disparo, en distintos mapas y dificultades.
- En cooperativo, el anfitrión confirma una sola elección del equipo, ambos
  clientes ven el resultado y reconectar no entrega una segunda recompensa.
- Mantener la partida sin credenciales y la progresión actual hasta que estas
  pruebas y la revisión independiente justifiquen el cambio.
