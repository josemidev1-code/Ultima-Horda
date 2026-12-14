// Mapas y niveles de dificultad. Cada combinación genera su propia configuración de juego,
// así las reglas (src/sim) no saben nada de mapas: solo leen cfg.mapa y los números ya ajustados.
import { CONFIG, type GameConfig, type MapDef } from './config';

const patioBase = CONFIG.mapa;
export const PATIO_CORRIMIENTO = 3;
const PATIO: MapDef = {
  ...patioBase,
  // Ensancha los flancos del carril de combate oeste–este: la radio y las puertas
  // se desplazan juntas. Quedan tres filas nuevas al norte y cinco al sur.
  alto: 30,
  descripcion: 'Dos puertas enfrentadas y espacio para retroceder por ambos flancos. El sitio para aprender.',
  entradas: patioBase.entradas.map(e=>({...e,desde:e.desde+PATIO_CORRIMIENTO,hasta:e.hasta+PATIO_CORRIMIENTO})),
  radio: {...patioBase.radio,y:patioBase.radio.y+PATIO_CORRIMIENTO},
  obstaculos: patioBase.obstaculos.map(o=>({...o,y:o.y+PATIO_CORRIMIENTO})),
};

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
    cielo: 0x623052,
    niebla: 0x814563,
    nieblaCerca: 26,
    suelo: '#946d62',
    muro: 0x7c4346,
    muroTapa: 0xbe795d,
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
  descripcion: 'Dos calles de carga entre contenedores: cubre sus bocas con trampas o defiende los giros hacia el centro.',
  ancho: 34,
  alto: 24,
  entradas: [
    { lado: 'norte', desde: 5, hasta: 8 },
    { lado: 'sur', desde: 25, hasta: 28 },
  ],
  zonaEntrada: 2,
  radio: { x: 16, y: 11, ancho: 2, alto: 2 },
  obstaculos: [
    { x: 4, y: 3, ancho: 2, alto: 9 },  // calle de descarga norte
    { x: 10, y: 3, ancho: 2, alto: 9 },
    { x: 22, y: 12, ancho: 2, alto: 9 }, // calle de descarga sur
    { x: 28, y: 12, ancho: 2, alto: 9 },
    { x: 12, y: 3, ancho: 6, alto: 2 }, // tuberías que cierran el desvío inmediato
    { x: 16, y: 19, ancho: 6, alto: 2 },
    { x: 3, y: 14, ancho: 2, alto: 2 },
    { x: 29, y: 8, ancho: 2, alto: 2 },
  ],
  tema: {
    cielo: 0x3b6386,
    niebla: 0x588bab,
    nieblaCerca: 18,
    suelo: '#87a7be',
    muro: 0x447196,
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
  descripcion: 'Dos alas encauzan urgencias al oeste. Coloca trampas en ese pasillo y vigila las otras tres puertas desde la radio.',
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
    { x: 6, y: 7, ancho: 5, alto: 6 }, // ala norte de urgencias
    { x: 21, y: 5, ancho: 4, alto: 3 },
    { x: 6, y: 17, ancho: 5, alto: 6 }, // ala sur: deja un pasillo de cuatro celdas
    { x: 21, y: 22, ancho: 4, alto: 3 },
    { x: 11, y: 9, ancho: 1, alto: 1 }, // camilla junto al ala, sin solapar su volumen
    { x: 18, y: 20, ancho: 2, alto: 1 },
  ],
  tema: {
    cielo: 0x215467,
    niebla: 0x3a7884,
    nieblaCerca: 22,
    suelo: '#679997',
    muro: 0x41827d,
    muroTapa: 0xc0e1cc,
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
export function buildConfig(mapId: string, nivel: number, activarPatio = true): GameConfig {
  const cfg: GameConfig = structuredClone(CONFIG);
  const lv = NIVELES.find((l) => l.n === nivel) ?? NIVELES[1];
  const mapa = findMap(mapId);
  cfg.patio = activarPatio && mapa.id === PATIO.id;
  cfg.mapa = structuredClone(mapa.id === PATIO.id && !cfg.patio ? patioBase : mapa);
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
