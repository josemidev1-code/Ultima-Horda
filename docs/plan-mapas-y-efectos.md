# Subestación, efectos y recompensas

## Un mapa que cambia la defensa

**Subestación** es el ensayo de un patio de maniobras con dos accesos al oeste.
La radio está al este: una defensa que cierra una vía no protege automáticamente
la otra. Las señales, la iluminación y el pórtico dan una orientación propia
sin introducir colisiones decorativas. Primero se prueba en solitario, con
oleadas cortas, para entender las rutas. No sustituye a los cuatro mapas de la
campaña ni se abre a las salas, el ranking o la progresión.

Si esa geometría funciona, el contraste que merece probarse después es una
**Estación de bombeo**: un centro más cerrado con caminos en diagonal y
espacio para una defensa interior. Es una idea siguiente, no un mapa entregado.

## Distinguir las armas por lo que se ve

La pistola debe leerse como un tiro preciso; la escopeta, por sus impactos
separados a corta distancia; y el Modelo III, por un pulso propio y su carga
limitada. Los efectos responden al disparo que confirma el juego. No cambian
daño, cadencia, munición, colisión ni reglas. No se hace parpadear la pantalla
y movimiento reducido conserva una señal más discreta.

La forma del equipo debe aguantar la misma prueba: mirar varios segundos
jugando, a la distancia normal y con la interfaz visible. Mejor una pieza
metálica biselada con marcas que se lean que diez adornos sin contraste.

## Que se entienda qué ganó el jugador

En el **Alijo de guardia** de desarrollo, un recibo debe mostrar lo que se aplicó
al estado del puesto, no el máximo de la oferta. Anticipar lo que viene permite
decidir entre munición, radio y defensas. La apariencia del recibo no crea
monedas ni da otra recompensa. La campaña conserva sus reglas mientras se
prueba el sistema.

## Cómo probar el lote

- [Entrar en Subestación](../herramientas/subestacion/README.md): iniciar Vite
  en desarrollo, abrir `/?escenario=subestacion`, cruzar el corte central y
  pulsar **C** para observar los dos carriles. Pulsar **Enter** para adelantar
  la preparación y probar las dos oleadas. No se guarda resultado.
- En Patio, elige el arma con **1**, **2** o **3** y dispara. En FPS, compara
  también el nuevo dial de la pistola con la retícula visible. En ajustes,
  activa movimiento reducido y comprueba la señal más breve o simplificada.
- [Alijo de guardia](../herramientas/laboratorio-recompensas/README.md):
  supera la primera oleada y elige una entrega. A 340/400 de radio, la
  soldadura devuelve 60, no 80. El albarán muestra la cantidad aplicada.
