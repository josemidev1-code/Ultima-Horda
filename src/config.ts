// Configuración de juego en un único sitio.
// Cambia aquí velocidades, vidas, daños, costes y oleadas sin tocar la lógica.

export type ZombieKind = 'comun' | 'corredor' | 'bruto' | 'hinchado' | 'lanzador';
export type PieceKind = 'barricada' | 'pinchos' | 'ralentizador' | 'torreta' | 'baliza' | 'mina';
export type WeaponKind = 'pistola' | 'escopeta' | 'bazuca' | 'metralleta' | 'granada';

export type Lado = 'oeste' | 'este' | 'norte' | 'sur';

/** Hueco en el muro por donde entran los zombis: casillas desde..hasta del lado indicado. */
export interface Entrada {
  lado: Lado;
  desde: number;
  hasta: number;
}

/** Colores y ambiente de cada mapa (solo afecta al dibujo). */
export interface Tema {
  cielo: number;
  niebla: number;
  nieblaCerca: number;
  suelo: string; // color base del hormigón (CSS)
  muro: number;
  muroTapa: number;
  farola: number;
  luna: number;
  contenedores: number[];
  particulas: number; // color de la ceniza / nieve
  nieve: boolean;
}

export interface MapDef {
  id: string;
  nombre: string;
  descripcion: string;
  ancho: number; // casillas (incluye muros)
  alto: number;
  entradas: Entrada[];
  /** Casillas desde cada borde con entrada que forman la zona de entrada (no se puede construir). */
  zonaEntrada: number;
  radio: { x: number; y: number; ancho: number; alto: number };
  /** Obstáculos fijos (contenedores, coches...). x, y, ancho, alto en casillas. */
  obstaculos: { x: number; y: number; ancho: number; alto: number }[];
  tema: Tema;
}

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
  /** Solo el hinchado: revienta al llegar a una barricada o a la radio, o al morir. */
  explota?: { radio: number; danoPiezas: number; danoRadio: number; danoZombis: number };
}

export interface PieceStats {
  nombre: string;
  coste: number;
  vida: number; // solo la barricada recibe golpes; las trampas no se rompen
  bloquea: boolean;
  danoPorSegundo: number; // pinchos
  factorVelocidad: number; // ralentizador (1 = sin efecto)
  duracionLento: number; // segundos que dura el efecto al salir de la trampa
  /** Torreta: dispara sola al zombi más cercano. */
  torreta?: { alcance: number; cadencia: number; dano: number };
  /** Mejora que la desbloquea (si no, disponible desde el principio). */
  requiere?: UpgradeId;
}

export type UpgradeId =
  | 'barricadas'
  | 'pinchos'
  | 'ralentizador'
  | 'antena'
  | 'reparacion'
  | 'calibre'
  | 'gatillo'
  | 'botas'
  | 'chatarrero'
  | 'cartuchera'
  | 'torreta'
  | 'torretaPlus'
  | 'racimo'
  | 'escarcha'
  | 'perforante';

export interface UpgradeDef {
  nombre: string;
  descripcion: string;
  max: number;
  requiere?: UpgradeId;
  desdeOleada?: number; // no se ofrece antes de esta oleada (1 = la primera)
}

export interface WaveSpawn {
  tipo: ZombieKind;
  cantidad: number;
}

export interface WaveDef {
  grupos: WaveSpawn[];
  intervalo: number; // segundos entre apariciones
}

/** Exclusivo de Defensa del fuerte. Las posiciones viven en maps.ts. */
export const FUERTE = {
  mag: 36, recarga: 1.32,
  velocidadGranada: 14, vueloMinimo: .36, alcanceMinimo: 1.2,
  armando: .65, retardo: .17, sensor: 1.16, radioMina: 2.45, danoMina: 138,
  congelar: 2.65, racimo: 52, metralla: 0.65,
  costeMina: 20, valorRacha: 6, intervaloRacha: 2.65, premioRacha: 10,
  radioJefe: 3.65, fuerzaJefe: 115, golpeJefe: 52, cargaJefe: 2.25, reposoJefe: 5.2, aturdido: 2,
  vidaJefe: 920, bonoDuo: .65,
  reparacionHospital: 35, bonusGasolinera: .5, bonusMuelle: .75, bonusPatio: .16,
  vida: 500, chatarra: 160, bonus: 48, preparacion: 45, pausa: 23, refuerzo: .06,
  // Comunes, corredores, brutos, hinchados, lanzadores y tiempo entre apariciones.
  oleadas: [
    [18,0,0,0,0,.70], [16,13,0,0,0,.57], [19,12,4,0,0,.58],
    [20,12,4,5,2,.52], [23,15,6,6,2,.50],
  ],
} as const;

export const CONFIG = {
  fuerte: false,
  patio: false, // solo buildConfig activa la vertical de campaña
  mapa: {
    id: 'emisora',
    nombre: 'Patio de la emisora',
    descripcion: 'Un patio cerrado con dos puertas enfrentadas. El sitio para aprender.',
    ancho: 30,
    alto: 22,
    entradas: [
      { lado: 'oeste', desde: 9, hasta: 12 },
      { lado: 'este', desde: 9, hasta: 12 },
    ],
    zonaEntrada: 2,
    radio: { x: 14, y: 10, ancho: 2, alto: 2 },
    obstaculos: [
      { x: 7, y: 4, ancho: 3, alto: 2 },
      { x: 20, y: 15, ancho: 3, alto: 2 },
      { x: 8, y: 16, ancho: 2, alto: 2 },
      { x: 21, y: 4, ancho: 2, alto: 2 },
    ],
    tema: {
      cielo: 0x33396d,
      niebla: 0x465484,
      nieblaCerca: 28,
      suelo: '#616fa1',
      muro: 0x4d527d,
      muroTapa: 0x8185bc,
      farola: 0xffa040,
      luna: 0xbcd0ff,
      contenedores: [0x8a4b2a, 0x2f5f63, 0x6b6f3a, 0x7a2f2f],
      particulas: 0xc9b9a6,
      nieve: false,
    },
  } as MapDef,

  /** Nivel de dificultad (1 tranquilo, 2 normal, 3 pesadilla). Lo ajusta `buildConfig` en maps.ts. */
  nivel: 2,

  jugador: {
    velocidad: 5.2, // casillas por segundo
    radio: 0.32,
  },

  armas: {
    metralleta: {
      nombre:'Metralleta', dano:15, cadencia:.095, alcance:19, perdigones:1,
      dispersion:0, municionInicial:FUERTE.mag, municionPorOleada:0, radioExplosion:0, velocidadProyectil:0,
    },
    granada: {
      nombre:'Granada', dano:185, cadencia:.60, alcance:14, perdigones:1,
      dispersion:0, municionInicial:3, municionPorOleada:2, radioExplosion:3.1, velocidadProyectil:FUERTE.velocidadGranada,
    },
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
    fraccionDesmontaje: 0.5,
    alcanceDesmontaje: 7,
    bonusOleada: 50,
    /** Con dos jugadores salen más zombis (y más seguidos). */
    multiplicadorDosJugadores: 1.4,
  },

  tiempos: {
    preparacionInicial: 75, // tiempo para montar la base antes de la oleada 1
    entreOleadas: 25,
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
    lanzador: { nombre:'Lanzador', velocidad:1.28, vida:115, danoRadio:7, danoBarricada:12,
      cadenciaGolpe:1.1, radio:.30, costeRomper:4, recompensa:9 },
    hinchado: {
      nombre: 'Hinchado',
      velocidad: 1.1,
      vida: 70,
      danoRadio: 0,
      danoBarricada: 0,
      cadenciaGolpe: 1,
      radio: 0.4,
      costeRomper: 8, // va a por las barricadas para reventarlas
      recompensa: 8,
      explota: { radio: 1.8, danoPiezas: 110, danoRadio: 35, danoZombis: 90 },
    },
  } as Record<ZombieKind, ZombieStats>,

  piezas: {
    mina: { nombre:'Mina', coste:FUERTE.costeMina, vida:1, bloquea:false, danoPorSegundo:0,
      factorVelocidad:1, duracionLento:0 },
    baliza: { nombre:'Baliza de desvío', coste:30, vida:1, bloquea:false, danoPorSegundo:0,
      factorVelocidad:1, duracionLento:0 },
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
    torreta: {
      nombre: 'Torreta',
      coste: 100,
      vida: 160,
      bloquea: true,
      danoPorSegundo: 0,
      factorVelocidad: 1,
      duracionLento: 0,
      torreta: { alcance: 6, cadencia: 0.55, dano: 9 },
      requiere: 'torreta',
    },
  } as Record<PieceKind, PieceStats>,

  /** Mejoras de equipo: al superar cada oleada se ofrecen 3 y el equipo elige una. */
  mejoras: {
    racimo: { nombre:'Granada de racimo', descripcion:'Tres pequeñas explosiones alrededor de cada granada.',max:1 },
    escarcha: { nombre:'Minas de hielo', descripcion:'La explosión frena a los zombis durante 2,65 s.',max:1 },
    perforante: { nombre:'Balas perforantes', descripcion:'La metralleta atraviesa un zombi y daña al siguiente.',max:1 },
    barricadas: { nombre: 'Barricadas de chapa', descripcion: '+40 % de vida en barricadas y torretas, y se reparan todas.', max: 3 },
    pinchos: { nombre: 'Pinchos afilados', descripcion: '+35 % de daño de los pinchos.', max: 3 },
    ralentizador: { nombre: 'Bobinas potentes', descripcion: 'El ralentizador frena más y durante más tiempo.', max: 2 },
    antena: { nombre: 'Antena reforzada', descripcion: '+100 de vida máxima de la radio (y se repara esa cantidad).', max: 3 },
    reparacion: { nombre: 'Soldadura de urgencia', descripcion: 'Repara 150 de vida de la radio.', max: 99, desdeOleada: 2 },
    calibre: { nombre: 'Munición pesada', descripcion: '+20 % de daño con todas las armas.', max: 3 },
    gatillo: { nombre: 'Gatillo ligero', descripcion: '+15 % de cadencia de disparo.', max: 3 },
    botas: { nombre: 'Botas de correr', descripcion: '+12 % de velocidad al moverse.', max: 2 },
    chatarrero: { nombre: 'Chatarrero', descripcion: '+25 % de chatarra por cada zombi.', max: 3 },
    cartuchera: { nombre: 'Cartuchera', descripcion: '+8 cartuchos y +2 cohetes ahora, y más recarga por oleada.', max: 3 },
    torreta: { nombre: 'Torreta automática', descripcion: 'Desbloquea la torreta (tecla 7): dispara sola a los zombis cercanos.', max: 1, desdeOleada: 2 },
    torretaPlus: { nombre: 'Torretas mejoradas', descripcion: '+40 % de daño y +1 de alcance de las torretas.', max: 2, requiere: 'torreta' },
  } satisfies Record<UpgradeId, UpgradeDef>,

  oleadas: {
    /** Sobrevive a todas para ganar. */
    total: 30,
    /** Las tres primeras están hechas a mano para presentar a cada zombi. */
    primeras: [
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
    // A partir de la 4 se generan: cada vez más zombis, más duros y más seguidos.
    zombisBase: 28,
    zombisPorOleada: 4.5,
    vidaExtraPorOleada: 0.16, // +16 % de vida por oleada desde la 4
    /** La chatarra por zombi baja un poco cada oleada (hay muchos más), hasta este mínimo. */
    recompensaMinima: 0.4,
    intervaloBase: 0.7,
    intervaloMinimo: 0.15,
    hinchadosDesde: 5, // primera oleada con hinchados
    jefeCada: 5, // cada 5 oleadas, una horda de brutos
  },
};

export type GameConfig = typeof CONFIG;
