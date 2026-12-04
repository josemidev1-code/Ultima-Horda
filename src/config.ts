// Configuración de juego en un único sitio.
// Cambia aquí velocidades, vidas, daños, costes y oleadas sin tocar la lógica.

export type ZombieKind = 'comun' | 'corredor' | 'bruto';
export type PieceKind = 'barricada' | 'pinchos' | 'ralentizador';

export interface ZombieStats {
  nombre: string;
  velocidad: number; // casillas por segundo
  vida: number;
  danoRadio: number; // daño por golpe a la radio
  danoBarricada: number; // daño por golpe a una barricada
  cadenciaGolpe: number; // segundos entre golpes
  radio: number; // radio de colisión en casillas
  /** Coste extra que el zombi "acepta" para atravesar una barricada en vez de rodearla.
   *  Si el rodeo es más largo que esto (en casillas), prefiere romperla. */
  costeRomper: number;
  recompensa: number; // chatarra al morir
}

export interface PieceStats {
  nombre: string;
  coste: number;
  vida: number; // solo la barricada recibe golpes; las trampas no se rompen
  bloquea: boolean;
  danoPorSegundo: number; // pinchos
  factorVelocidad: number; // ralentizador (1 = sin efecto)
}

export interface WaveSpawn {
  tipo: ZombieKind;
  cantidad: number;
}

export interface WaveDef {
  grupos: WaveSpawn[];
  intervalo: number; // segundos entre apariciones
}

export const CONFIG = {
  mapa: {
    ancho: 30, // casillas (incluye muros)
    alto: 22,
    /** Filas de las puertas oeste y este (huecos en el muro). */
    puertas: [9, 10, 11, 12],
    /** Columnas desde el borde que forman la zona de entrada (no se puede construir). */
    zonaEntrada: 2,
    radio: { x: 14, y: 10, ancho: 2, alto: 2 },
    /** Obstáculos fijos (cajas, coche abandonado...). x, y, ancho, alto en casillas. */
    obstaculos: [
      { x: 7, y: 4, ancho: 3, alto: 2 },
      { x: 20, y: 15, ancho: 3, alto: 2 },
      { x: 8, y: 16, ancho: 2, alto: 2 },
      { x: 21, y: 4, ancho: 2, alto: 2 },
    ],
  },

  jugador: {
    velocidad: 5.2, // casillas por segundo
    radio: 0.32,
    cadencia: 0.16, // segundos entre disparos
    dano: 12,
    alcance: 16,
  },

  radio: {
    vida: 400,
  },

  economia: {
    chatarraInicial: 90,
    bonusOleada: 50,
  },

  tiempos: {
    preparacionInicial: 25, // segundos antes de la oleada 1
    entreOleadas: 15,
  },

  zombis: {
    comun: {
      nombre: 'Común',
      velocidad: 1.35,
      vida: 60,
      danoRadio: 8,
      danoBarricada: 10,
      cadenciaGolpe: 1.0,
      radio: 0.33,
      costeRomper: 18,
      recompensa: 5,
    },
    corredor: {
      nombre: 'Corredor',
      velocidad: 3.1,
      vida: 28,
      danoRadio: 5,
      danoBarricada: 4,
      cadenciaGolpe: 0.6,
      radio: 0.26,
      costeRomper: 40, // casi nunca rompe: busca huecos
      recompensa: 4,
    },
    bruto: {
      nombre: 'Bruto',
      velocidad: 0.8,
      vida: 260,
      danoRadio: 25,
      danoBarricada: 45,
      cadenciaGolpe: 1.4,
      radio: 0.42,
      costeRomper: 6, // prefiere ir recto y destrozar
      recompensa: 20,
    },
  } satisfies Record<ZombieKind, ZombieStats>,

  piezas: {
    barricada: {
      nombre: 'Barricada',
      coste: 15,
      vida: 120,
      bloquea: true,
      danoPorSegundo: 0,
      factorVelocidad: 1,
    },
    pinchos: {
      nombre: 'Pinchos',
      coste: 25,
      vida: 1,
      bloquea: false,
      danoPorSegundo: 22,
      factorVelocidad: 1,
    },
    ralentizador: {
      nombre: 'Trampa de ralentización',
      coste: 20,
      vida: 1,
      bloquea: false,
      danoPorSegundo: 0,
      factorVelocidad: 0.38,
    },
  } satisfies Record<PieceKind, PieceStats>,

  oleadas: [
    { grupos: [{ tipo: 'comun', cantidad: 12 }], intervalo: 1.3 },
    {
      grupos: [
        { tipo: 'comun', cantidad: 12 },
        { tipo: 'corredor', cantidad: 10 },
      ],
      intervalo: 0.9,
    },
    {
      grupos: [
        { tipo: 'comun', cantidad: 14 },
        { tipo: 'corredor', cantidad: 10 },
        { tipo: 'bruto', cantidad: 5 },
      ],
      intervalo: 0.8,
    },
  ] as WaveDef[],
};

export type GameConfig = typeof CONFIG;
