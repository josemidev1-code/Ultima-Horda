// Escenario local optativo. Nunca registrar en MAPAS ni en transporte.
import { CONFIG, type GameConfig } from '../config';

export function configSubestacion(): GameConfig {
  const cfg = structuredClone(CONFIG);
  cfg.mapa = {
    ...cfg.mapa, id: 'subestacion', nombre: 'Subestación',
    descripcion: 'Dos acometidas al oeste. Cruza por el corte central o defiende la convergencia delante de la radio.',
    ancho: 28, alto: 18, radio: { x: 22, y: 9, ancho: 2, alto: 2 },
    entradas: [{ lado: 'oeste', desde: 3, hasta: 5 }, { lado: 'oeste', desde: 13, hasta: 15 }],
    obstaculos: [
      { x: 3, y: 7, ancho: 6, alto: 4 }, { x: 12, y: 7, ancho: 7, alto: 4 },
      { x: 6, y: 1, ancho: 7, alto: 2 }, { x: 6, y: 15, ancho: 8, alto: 2 },
      { x: 14, y: 11, ancho: 2, alto: 3 },
    ],
    tema: { ...cfg.mapa.tema, cielo: 0x585276, niebla: 0x967f9f, nieblaCerca: 26,
      suelo: '#666c75', muro: 0x424e62, muroTapa: 0xf1ad64,
      farola: 0xffd68c, contenedores: [0x35686a, 0x487477, 0x466573, 0xb67f39] },
  };
  cfg.oleadas.total = 2;
  cfg.oleadas.primeras = [
    { grupos: [{ tipo:'comun', cantidad:5 }], intervalo:0.9 },
    { grupos: [{ tipo:'comun', cantidad:4 }, { tipo:'corredor', cantidad:4 }], intervalo:0.7 },
  ];
  cfg.tiempos.preparacionInicial = 30;
  return cfg;
}
