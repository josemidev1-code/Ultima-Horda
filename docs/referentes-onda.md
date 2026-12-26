# Onda Brava · De dónde salen las decisiones de diseño

**Una regla para recordar.** Cada día recupera un disco distinto y cada noche evita que la horda silencie la radio. Si nadie tiene que explicar un control en voz alta, el primer minuto ya funciona mejor.

## Seis referentes y qué nos llevamos al aula

### Un barrio que escucha la misma emisora

El equipo de Splatoon habla de coordinar los efectos, el sonido y el aspecto de sus personajes alrededor de una actividad común. [Entrevista de Nintendo a los creadores](https://iwataasks.nintendo.com/interviews/wiiu/splatoon/0/3/).

En Vallepino tomamos la radio como punto de partida. El mismo disco que recoges suena en la partida, se ve en tu mochila y da un poder. El estudio es una funda de vinilo y la guía de bolsillo tiene dibujos del cofre, el muelle y la radio. En el pueblo hay una matrícula con la frecuencia y un cartel de Púa. Se puede reconocer el barrio aunque se oculte el título.

**Prueba.** Enseña una foto del menú y otra del pueblo sin el logotipo. Pregunta qué tienen en común. Comprueba también si alguien distingue el disco y la estrella sin sonido.

### Salir a buscar algo para defender mejor la plaza

Salvar el mundo combina exploración, construcción y defensa ante oleadas. [Presentación de Epic Games](https://www.fortnite.com/save-the-world).

En Onda Brava las casas son accesibles desde el principio. En el mapa aparecen los discos disponibles de cada casa. El primero que se entrega cambia la noche para todos. Entre un muelle, la espuma y un altavoz se puede preparar una calle con dos teclas y sin un editor de construcción.

**Prueba.** Observa si alguien menos hábil con el ratón descubre que puede reparar la radio o distraer a la horda con una bocina.

### Un segundo para recuperar el aliento

Michael Booth describe cómo regular los picos de presión durante una partida cooperativa. [Valve, The AI Systems of Left 4 Dead, diapositivas 78 a 85](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf#page=78).

Aquí se puede explicar el ajuste mirando la calle. Desde el segundo nueve, si ya no quedan zombis y la radio conserva al menos el 75 %, el tiempo pendiente hasta el siguiente trío puede correr al doble. Si quedan tres o más y la radio está por debajo del 75 %, ese contador avanza al 60 %. Se protege el tiempo de la estrella y el tramo final del rey. Las demás reglas y la velocidad de los personajes conservan el paso de 60 Hz.

**Prueba.** Repite las noches con una pareja experta y con dos personas nuevas. Mide cuánto tiempo se quedan sin objetivo y si tienen margen para reparar. Las simulaciones de `tests/onda-ritmo.test.ts` cubren 72 combinaciones de tamaño de grupo, dificultad y noche.

### Poder responder sin micro

El equipo de Deep Rock Galactic explica por qué una llamada necesita también una forma de responder. [Mikkel Martin Pedersen, A Song of Rock and Stone](https://steamcommunity.com/games/DeepRockGalactic/announcements/detail/2855799982653771561).

En Onda Brava, V o el botón central del ratón piden ayuda en un punto. Otra persona responde con la misma tecla. Se conserva el lugar, aparece quién lo cubre y suenan dos notas de respuesta. Nadie gana puntos por machacar la tecla. Recibir un disco en la plaza también cuenta como participación en el pase. En los resultados puedes pedir otra partida con el mismo grupo.

**Prueba.** Una pareja juega sin hablar. Observa si se entiende qué han pedido y cuál de los dos va a ayudar. Prueba que quien responde salga de la partida antes de que caduque la señal.

### Cada mejora cambia la manera de disparar

Supergiant describe la combinación de mejoras de armas y poderes en Hades. [Notas de The Beefy Update](https://www.supergiantgames.com/blog/get-pumped-for-the-beefy-update/).

Aquí cada jugador escoge uno de tres sencillos al superar una noche. Doble pista añade rebotes, amplitud o saltos eléctricos según el arma. Potencia da más fuerza a los impactos y Frecuencia acelera el disparo. La experiencia entre partidas desbloquea trajes. Un alumno nuevo dispone de las mismas opciones de combate que alguien con todos los trajes.

**Prueba.** En la segunda partida cambia de arma y de mejora. Pregunta qué cambió al disparar y cuándo volverías a elegirla.

### Diversión individual y en equipo

Los responsables de Super Mario 3D World cuentan cómo cuidaron la experiencia individual y tuvieron en cuenta a varios jugadores al pensar en la cámara. [Entrevista de Nintendo](https://iwataasks.nintendo.com/interviews/wiiu/super-mario-3d-world/0/2/).

El encuadre sobre el hombro es individual en cada PC. Se puede pasar el juego en solitario. En grupo cualquiera puede explorar, marcar, pasar un disco, reparar o defender. Pisar la estrella da 500 puntos y si alguien cubre la plaza da 800. Nadie tiene que esperar porque otro haya elegido su personaje.

**Prueba.** Deja elegir dónde jugar en la segunda ronda. Si piden otra espontáneamente, anota si han intercambiado tareas y qué querían volver a hacer.

## Lo que importa comprobar con la clase

1. Empieza con dos personas que no hayan visto jugar a nadie. Solo diles que mantengan la radio encendida.
2. Apunta cuánto tardan en abrir la primera caja, volver, colocar la primera trampa y compartir un disco. Anota cualquier momento de bloqueo y qué pensaban que ocurriría.
3. Al volver al marcador espera unos segundos. Anota si el grupo decide repetir sin que se lo pidas.
4. Pregunta por un momento que contarían a alguien y por el que menos les gustó. Repite con otro grupo después de cambiar un solo problema.
5. Registra únicamente recuentos anónimos. Los resultados de jugadores automáticos sirven para comprobar reglas y comparar tiempos. Solo las partidas con personas permiten saber si apetece repetir.

Los personajes, escenarios, ilustraciones, nombres de equipo y acciones de la emisora son originales de este proyecto. Los enlaces documentan ideas de diseño y no se usan como bibliotecas de recursos.
