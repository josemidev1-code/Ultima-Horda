// Configuración de juego en un único sitio.
// Cambia aquí velocidades, vidas, daños, costes y oleadas sin tocar la lógica.

export type ZombieKind = 'comun' | 'corredor' | 'bruto';
export type PieceKind = 'barricada' | 'pinchos' | 'ralentizador';
export type WeaponKind = 'pistola' | 'escopeta' | 'bazuca';

export interface WeaponStats {
  nombre: string;
  dano: number; // por bala / perdigón; en la bazuca, daño en el centro de la explosión
  cadencia: number; // segundos entre disparos
  alcance: number; // casillas
  perdigones: number;
  dispersion: number; // radianes de apertura total
  municionInicial: number; // -1 = infinita
  municionPorOleada: number; // se recarga al superar una oleada
  radioExplosion: number; // 0 = sin explosión
  velocidadProyectil: number; // 0 = disparo instantáneo
}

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
  duracionLento: number; // segundos que dura el efecto al salir de la trampa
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
  },

  armas: {
    pistola: {
      nombre: 'Pistola',
      dano: 12,
      cadencia: 0.18,
      alcance: 15,
      perdigones: 1,
      dispersion: 0,
      municionInicial: -1,
      municionPorOleada: 0,
      radioExplosion: 0,
      velocidadProyectil: 0,
    },
    escopeta: {
      nombre: 'Escopeta',
      dano: 10,
      cadencia: 0.8,
      alcance: 8,
      perdigones: 7,
      dispersion: 0.4,
      municionInicial: 16,
      municionPorOleada: 10,
      radioExplosion: 0,
      velocidadProyectil: 0,
    },
    bazuca: {
      nombre: 'Bazuca',
      dano: 130,
      cadencia: 1.5,
      alcance: 22,
      perdigones: 1,
      dispersion: 0,
      municionInicial: 4,
      municionPorOleada: 3,
      radioExplosion: 2.3,
      velocidadProyectil: 13,
    },
  } satisfies Record<WeaponKind, WeaponStats>,

  radio: {
    vida: 400,
  },

  economia: {
    chatarraInicial: 120,
    bonusOleada: 50,
    /** Con dos jugadores salen más zombis (y más seguidos). */
    multiplicadorDosJugadores: 1.8,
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
      danoRadio: 6,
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
      vida: 320,
      danoRadio: 18,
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
      duracionLento: 0,
    },
    pinchos: {
      nombre: 'Pinchos',
      coste: 25,
      vida: 1,
      bloquea: false,
      danoPorSegundo: 35,
      factorVelocidad: 1,
      duracionLento: 0,
    },
    ralentizador: {
      nombre: 'Trampa de ralentización',
      coste: 20,
      vida: 1,
      bloquea: false,
      danoPorSegundo: 0,
      factorVelocidad: 0.38,
      duracionLento: 1.5,
    },
  } satisfies Record<PieceKind, PieceStats>,

  oleadas: [
    { grupos: [{ tipo: 'comun', cantidad: 16 }], intervalo: 0.8 },
    {
      grupos: [
        { tipo: 'comun', cantidad: 14 },
        { tipo: 'corredor', cantidad: 16 },
      ],
      intervalo: 0.5,
    },
    {
      grupos: [
        { tipo: 'comun', cantidad: 12 },
        { tipo: 'corredor', cantidad: 10 },
        { tipo: 'bruto', cantidad: 4 },
      ],
      intervalo: 0.8,
    },
  ] as WaveDef[],
};

export type GameConfig = typeof CONFIG;
