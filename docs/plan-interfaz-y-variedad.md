# Interfaz y variedad: primera pasada

Lo que ve y decide el jugador cambia junto: una interfaz de consola de radio,
siluetas claras del equipo y situaciones que obliguen a variar la defensa.
La revisión de diseño y el visto bueno técnico son tareas separadas.

## Un lenguaje para todas las pantallas

- **Menú, ajustes y vestíbulo:** acción principal clara, información de
  dificultad, controles y estado de cada jugador. Mantener el flujo por código.
- **Partida, construcción y mejoras:** separar radio y oleada de munición y
  equipo. Mostrar qué está listo, bloqueado o fuera de presupuesto sin
  depender del color.
- **Pausa, victoria y derrota:** jerarquía clara para seguir, reiniciar o salir.
  Mantener enfoque de teclado y evitar que los botones táctiles oculten datos.
- **Catálogo:** tres glifos de armas con siluetas distintas y cuatro de defensa
  reconocibles también a escala pequeña. Usar símbolos originales sin
  imágenes externas; los nombres siguen acompañando al icono.

## Dar variedad sin inflar la campaña

- **Binomio experimental:** Guardaagujas que avisa antes de desviar a un grupo y
  Baliza que disputa el cambio de carril. El jugador debe poder responder sin
  comprar la trampa, por ejemplo interrumpiendo al enemigo en el momento justo.
  No se da por hecho que el prototipo ya esté equilibrado.
- **Estación de bombeo:** contrastar los accesos del mismo lado de Subestación
  con entradas opuestas y una defensa interior. Probar ambas cámaras, las
  rutas desde el arranque y el regreso al menú. Sin ranking ni progreso.

Para promover alguna novedad a campaña, medir rutas, coste de oportunidad,
equilibrio y estado compartido por código. No confundir un ensayo local con
Supabase entre equipos. Mantener R6 (200 llamadas / 300.000 triángulos),
probar el HUD estrecho con teclado/toque e integrar solo con QA independiente.

## Cómo probar el primer lote

1. Abre menú, vestíbulo, HUD, mejora, pausa y final. Los niveles bloqueados
   explican su requisito con texto; en construcción, compara las siete
   siluetas de la barra y el aviso de saldo.
2. En [Estación de bombeo](estacion-bombeo.md), alterna ambas cámaras y defiende
   la radio central mirando a los dos accesos enfrentados.
3. En el [banco de Guardaagujas](../herramientas/laboratorio-agujas/README.md)
   compara no intervenir, cortar ambas señales gratis y comprar la Baliza
   por 15 una sola vez. La demora medida es la llegada inicial, no una
   victoria ni un efecto de daño. El señalero es un personaje fijo del banco.

## Segunda pasada: postales y maqueta

En el menú, las cuatro postales son ilustraciones de orientación, no el mapa
jugable. Seleccionar una tarjeta muestra el plano real y el resumen
de mapa/nivel junto a **Jugar en local** y **Crear sala**. En el vestíbulo se
puede copiar el código sin cambiar de pantalla; anfitrión e invitado conservan
los mismos controles.

En el banco DEV de [Guardaagujas](../herramientas/laboratorio-agujas/README.md)
se puede alternar entre **Esquema 2D** y **Maqueta 3D**. Ambos observan el mismo
turno: la luz y la palanca comunican el aviso, y las figuras siguen la ruta
que ya mueve el simulador. La maqueta no crea enemigos, no cambia el coste de
la Baliza ni reinicia el reloj. Si no hay WebGL, permanece disponible el esquema.
