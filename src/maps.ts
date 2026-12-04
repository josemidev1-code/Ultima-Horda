// Mapas y niveles de dificultad. Cada combinación genera su propia configuración de juego,
// así las reglas (src/sim) no saben nada de mapas: solo leen cfg.mapa y los números ya ajustados.
import { CONFIG, type GameConfig, type MapDef } from './config';

const PATIO = CONFIG.mapa;

const GASOLINERA: MapDef = {
  id: 'gasolinera',
  nombre: 'Gasolinera de la nacional',
  descripcion: 'Tres entradas: oeste, este y la carretera del norte. Hay que repartir la defensa.',
  ancho: 32,
  alto: 24,
  entradas: [
    { lado: 'oeste', desde: 11, hasta: 14 },
    { lado: 'este', desde: 11, hasta: 14 },
    { lado: 'norte', desde: 14, hasta: 17 },
  ],
  zonaEntrada: 2,
  radio: { x: 15, y: 14, ancho: 2, alto: 2 },
  obstaculos: [
    { x: 9, y: 7, ancho: 2, alto: 1 }, // surtidores
    { x: 21, y: 7, ancho: 2, alto: 1 },
    { x: 11, y: 19, ancho: 6, alto: 2 }, // tienda
    { x: 22, y: 18, ancho: 3, alto: 2 }, // coche
    { x: 4, y: 4, ancho: 2, alto: 2 }, // contenedor de basura
    { x: 25, y: 4, ancho: 2, alto: 2 },
  ],
  tema: {
    cielo: 0x1d1420,
    niebla: 0x2a1a22,
    nieblaCerca: 26,
    suelo: '#4a443c',
    muro: 0x4a3f3a,
    muroTapa: 0x6a5a50,
    farola: 0xffb050,
    luna: 0xffc8a0,
    contenedores: [0xc0392b, 0xd8a23a, 0x3a6f8a, 0x5a5a5a],
    particulas: 0xd9a070,
    nieve: false,
  },
};

const MUELLE: MapDef = {
  id: 'muelle',
  nombre: 'Muelle helado',
  descripcion: 'Entran por el norte y por el sur entre filas de contenedores. Pasillos largos para trampas.',
  ancho: 34,
  alto: 24,
  entradas: [
    { lado: 'norte', desde: 5, hasta: 8 },
    { lado: 'sur', desde: 25, hasta: 28 },
  ],
  zonaEntrada: 2,
  radio: { x: 16, y: 11, ancho: 2, alto: 2 },
  obstaculos: [
    { x: 8, y: 6, ancho: 6, alto: 2 },
    { x: 20, y: 6, ancho: 6, alto: 2 },
    { x: 8, y: 16, ancho: 6, alto: 2 },
    { x: 20, y: 16, ancho: 6, alto: 2 },
    { x: 15, y: 3, ancho: 4, alto: 2 },
    { x: 15, y: 19, ancho: 4, alto: 2 },
    { x: 3, y: 11, ancho: 2, alto: 2 },
    { x: 29, y: 11, ancho: 2, alto: 2 },
  ],
  tema: {
    cielo: 0x1a2230,
    niebla: 0x2a3444,
    nieblaCerca: 18,
    suelo: '#5a6570',
    muro: 0x4a5866,
    muroTapa: 0xdfe8f0,
    farola: 0xcfe4ff,
    luna: 0xdfeaff,
    contenedores: [0x2a5a8a, 0x8a2a2a, 0x2a7a5a, 0xb07a2a],
    particulas: 0xffffff,
    nieve: true,
  },
};

const HOSPITAL: MapDef = {
  id: 'hospital',
  nombre: 'Hospital San Telmo',
  descripcion: 'Cuatro puertas, una por lado. La radio está en el centro y no hay espalda segura.',
  ancho: 30,
  alto: 30,
  entradas: [
    { lado: 'oeste', desde: 13, hasta: 16 },
    { lado: 'este', desde: 13, hasta: 16 },
    { lado: 'norte', desde: 13, hasta: 16 },
    { lado: 'sur', desde: 13, hasta: 16 },
  ],
  zonaEntrada: 2,
  radio: { x: 14, y: 14, ancho: 2, alto: 2 },
  obstaculos: [
    { x: 5, y: 5, ancho: 4, alto: 3 },
    { x: 21, y: 5, ancho: 4, alto: 3 },
    { x: 5, y: 22, ancho: 4, alto: 3 },
    { x: 21, y: 22, ancho: 4, alto: 3 },
    { x: 10, y: 9, ancho: 2, alto: 1 }, // camillas
    { x: 18, y: 20, ancho: 2, alto: 1 },
  ],
  tema: {
    cielo: 0x0e1a16,
    niebla: 0x142a22,
    nieblaCerca: 22,
    suelo: '#3c4a44',
    muro: 0x5a6a64,
    muroTapa: 0xb8c8c0,
    farola: 0x9aff9a,
    luna: 0xc0ffe0,
    contenedores: [0xe8e8e0, 0xd04040, 0x6a8a80, 0x8a8a70],
    particulas: 0xa8d8b8,
    nieve: false,
  },
};

export const MAPAS: MapDef[] = [PATIO, GASOLINERA, MUELLE, HOSPITAL];

export interface Nivel {
  n: number;
  nombre: string;
  descripcion: string;
  vida: number; // multiplicador de vida de los zombis
  cantidad: number; // multiplicador de zombis por oleada
  chatarra: number; // multiplicador de chatarra inicial y por oleada
  entreOleadas: number; // segundos de preparación entre oleadas
}

export const NIVELES: Nivel[] = [
  { n: 1, nombre: 'Tranquilo', descripcion: 'Menos zombis y más chatarra.', vida: 0.85, cantidad: 0.85, chatarra: 1.25, entreOleadas: 30 },
  { n: 2, nombre: 'Normal', descripcion: 'El reto pensado para dos.', vida: 1, cantidad: 1, chatarra: 1, entreOleadas: 25 },
  { n: 3, nombre: 'Pesadilla', descripcion: 'Más zombis, más duros y menos tiempo.', vida: 1.3, cantidad: 1.2, chatarra: 0.85, entreOleadas: 18 },
];

export function findMap(id: string) {
  return MAPAS.find((m) => m.id === id) ?? PATIO;
}

/** Configuración de juego para un mapa y nivel concretos. */
export function buildConfig(mapId: string, nivel: number): GameConfig {
  const cfg: GameConfig = structuredClone(CONFIG);
  const lv = NIVELES.find((l) => l.n === nivel) ?? NIVELES[1];
  cfg.mapa = structuredClone(findMap(mapId));
  cfg.nivel = lv.n;
  for (const z of Object.values(cfg.zombis)) z.vida = Math.round(z.vida * lv.vida);
  cfg.oleadas.zombisBase *= lv.cantidad;
  cfg.oleadas.zombisPorOleada *= lv.cantidad;
  for (const w of cfg.oleadas.primeras) for (const g of w.grupos) g.cantidad = Math.max(1, Math.round(g.cantidad * lv.cantidad));
  cfg.economia.chatarraInicial = Math.round(cfg.economia.chatarraInicial * lv.chatarra);
  cfg.economia.bonusOleada = Math.round(cfg.economia.bonusOleada * lv.chatarra);
  cfg.tiempos.entreOleadas = lv.entreOleadas;
  return cfg;
}
