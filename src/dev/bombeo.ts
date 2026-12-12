import { CONFIG, type GameConfig } from '../config';

/** Solo ensayo local DEV: dos dársenas opuestas; no se registra en la campaña. */
export function configBombeo(): GameConfig {
  const cfg = structuredClone(CONFIG);
  cfg.mapa = {
    ...cfg.mapa, id:'bombeo', nombre:'Estación de bombeo',
    descripcion:'Dos pasarelas en diagonal. Vigila el paso bajo al oeste y el alto al este desde la radio.',
    ancho:26, alto:20, radio:{x:12,y:9,ancho:2,alto:2},
    entradas:[{lado:'oeste',desde:14,hasta:16},{lado:'este',desde:3,hasta:5}],
    obstaculos:[
      // Las bocas de tres celdas quedan desplazadas: y=11–13 y y=6–8.
      {x:6,y:3,ancho:3,alto:4}, {x:6,y:7,ancho:3,alto:4},
      {x:6,y:14,ancho:3,alto:3}, {x:17,y:3,ancho:3,alto:3},
      {x:17,y:9,ancho:3,alto:4}, {x:17,y:13,ancho:3,alto:4},
      // Pasos largos por el borde y una plaza interior para girar entre flancos.
      {x:2,y:7,ancho:3,alto:3}, {x:21,y:10,ancho:3,alto:3},
      {x:10,y:4,ancho:3,alto:2}, {x:13,y:14,ancho:3,alto:2},
    ],
    tema:{
      ...cfg.mapa.tema, cielo:0x35778a, niebla:0x78acac, nieblaCerca:24,
      suelo:'#587779', muro:0x185969, muroTapa:0xffe6a2, farola:0xffdb94,
      contenedores:[0x276d85,0xc45d37,0x68a6ab,0xe39c49], particulas:0xacfffc,
    },
  };
  cfg.oleadas.total=2;
  cfg.oleadas.primeras=[
    {grupos:[{tipo:'comun',cantidad:6}],intervalo:.86},
    {grupos:[{tipo:'comun',cantidad:4},{tipo:'corredor',cantidad:4}],intervalo:.74},
  ];
  cfg.tiempos.preparacionInicial=30;
  return cfg;
}
