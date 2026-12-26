import { alijoValido } from '../sim/alijoPatio';
// Mensajes de red y codificación compacta de la "foto" de la partida que envía el anfitrión.
import type { GameConfig, PieceKind, WeaponKind, ZombieKind } from '../config';
import type { Checkpoint } from '../sim/checkpoint';
import type { Mandato, MarcaCheckpoint } from './relevo';
import type { BuildBlock, Command, GameEvent, GameState, PlayerInput } from '../sim/types';

import { ensayoValido } from '../sim/validar-rebote';
import type { YardMap } from '../sim/grid';

export const SNAPSHOT_HZ = 15;
export const INPUT_HZ = 20;
export const TIMEOUT_S = 6;
export const PATIO_WIRE = 3; // el Patio sincroniza también la anticipación de golpes

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I/L para leerlo en voz alta
export function newRoomCode(len = 5) {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}
export function normalizeCode(s: string) {
  return s
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5);
}
export function newPeerId() {
  return Math.random().toString(36).slice(2, 10);
}

/** Identidad de reconexión por pestaña y sala; no identifica ni autentica una cuenta de usuario. */
export function roomPeerId(room: string): string {
  const key = 'ultima-senal:peer:' + normalizeCode(room);
  try {
    const saved=sessionStorage.getItem(key);
    if (saved && /^[a-z0-9]{1,32}$/.test(saved)) return saved;
    const fresh=newPeerId(); sessionStorage.setItem(key,fresh); return fresh;
  } catch { return newPeerId(); }
}

// ---------- Mensajes ----------
// Solo tipos: campaña no importa el director ni registra una playlist.
import type { Carril, FotoDirector, ReboteDirector } from '../dev/reboteDirector';
import type { Game } from '../sim/game';
export type ModoReto='rebote-dev/1';
export interface FabricaReto {
  modo:ModoReto;
  config:()=>GameConfig;
  crear:(g:Game,c:Carril)=>ReboteDirector;
  restaurar:(g:Game,f:FotoDirector)=>ReboteDirector;
  vistaValida:(s:GameState,f:FotoDirector)=>boolean;
}
export interface ExtraReto {modo:ModoReto;director:FotoDirector}
export interface MsgHello {
  fuerteWire?:number;
  modo?:ModoReto;
  patioWire?: number;
  from: string;
}
export type Sello = Pick<Mandato, 'partida' | 'epoca' | 'anfitrion'>;
export interface MsgAdios { modo?:ModoReto; reto?:ExtraReto; from: string; to?:string; marca?:MarcaCheckpoint; checkpoint?:Checkpoint; lobby?:boolean }
export interface MsgWelcome {
  fuerte?:boolean;
  modo?:ModoReto; carril?:Carril;
  mandato?: Mandato;
  lobby?: boolean;
  to: string;
  slot: number;
  /** Mapa y nivel que ha elegido el anfitrión. */
  mapa?: string;
  nivel?: number;
  /** Selección de la variante del Patio de la autoridad. */
  patio?: boolean;
}
export interface MsgFull {
  to: string;
}
export interface MsgInput extends PlayerInput { modo?:ModoReto;
  from: string;
}
export interface MsgCmd { modo?:ModoReto;
  from: string;
  req: number;
  cmd: Command;
}
export interface MsgCmdResult {
  to: string;
  req: number;
  ok: boolean;
  reason?: BuildBlock;
}
export interface MsgLobbyReady { modo?:ModoReto; from: string; ready: boolean }

export interface MsgSnap {
  reto?:ExtraReto;
  sello?: Sello;
  /** Presente solo antes de que el anfitrión arranque la partida. */
  lobby?: number[];
  /** Crece durante toda la sesión, incluso al reiniciar una partida. */
  seq?: number;
  s: PackedState;
  e: GameEvent[];
}

// ---------- Foto compacta ----------
const ZK: ZombieKind[] = ['comun', 'corredor', 'bruto', 'hinchado', 'lanzador'];
const PK: PieceKind[] = ['barricada', 'pinchos', 'ralentizador', 'torreta', 'baliza', 'mina'];
const MODES = ['andar', 'barricada', 'radio'] as const;
const WK: WeaponKind[] = ['pistola', 'escopeta', 'bazuca', 'metralleta', 'granada'];
const r2 = (n: number) => Math.round(n * 100) / 100 || 0; // || 0 quita el -0

export interface PackedState {
  fuerte?:GameState['fuerte'];
  equipo?:[number,number,number][];
  minas?:[number,number][];
  alijo?: NonNullable<GameState['alijo']>;
  rebote?: NonNullable<GameState['ensayoRebote']>;
  t: number;
  ph: GameState['phase'];
  pt: number;
  w: number;
  sc: number;
  hp: number;
  k: number;
  gv: number;
  q: number;
  p: [string, number, number, number, number, number, number, number, number][];
  r: [number, number, number, number, number, number, number][];
  z: [number, number, number, number, number, number, number, number, number, number?, [number,number,number]?][];
  c: [number, number, number, number, number, number?][];
  balizas?: [number, 'pulso' | 'agotada'][];
  autores?: string[];
  rm: number;
  up: GameState['upgrades'];
  of: GameState['offer'];
  rd: number[];
}

export function packState(s: GameState): PackedState {
  const autores=[...new Set(Object.values(s.pieces).flatMap(pc=>pc.builderId?[pc.builderId]:[]))];
  const indices=new Map(autores.map((id,i)=>[id,i]));
  const balizas: NonNullable<PackedState['balizas']> = [];
  for (const [i,pc] of Object.entries(s.pieces))
    if (pc.kind==='baliza' && pc.sos && pc.sos.fase!=='lista') balizas.push([Number(i),pc.sos.fase]);
  return {
    ...(s.fuerte?{fuerte:structuredClone(s.fuerte),
      equipo:s.players.map((a):[number,number,number]=>[a.ammo.metralleta,a.ammo.granada,r2(a.recarga??0)]),
      minas:Object.entries(s.pieces).flatMap(([k,a]):[number,number][]=>a.kind==='mina'?[[+k,r2(a.cd??0)]]:[])}:{}),
    ...(balizas.length ? {balizas} : {}),
    ...(s.ensayoRebote ? {rebote:structuredClone(s.ensayoRebote)} : {}),
    ...(s.alijo ? {alijo:structuredClone(s.alijo)} : {}),
    ...(autores.length ? {autores} : {}),
    t: r2(s.time),
    ph: s.phase,
    pt: r2(s.phaseTimer),
    w: s.wave,
    sc: s.scrap,
    hp: r2(s.radioHp),
    k: s.kills,
    gv: s.gridVersion,
    q: s.spawnQueue.length,
    p: s.players.map((p) => [p.id, p.slot, r2(p.x), r2(p.y), r2(p.aim), WK.indexOf(p.weapon), p.ammo.pistola, p.ammo.escopeta, p.ammo.bazuca]),
    r: s.rockets.map((r) => [r.id, r.slot, r2(r.x), r2(r.y), r2(r.dx), r2(r.dy), r2(r.dist)]),
    z: s.zombies.map((z) => {
      const row:PackedState['z'][number] = [z.id,ZK.indexOf(z.kind),r2(z.x),r2(z.y),r2(z.hp),
        MODES.indexOf(z.mode),z.slowTimer>0?1:0,r2(z.heading),z.maxHp,r2(z.attackCd)];
      if(z.windup && z.mode!=='andar') row[10]=[Math.max(.01,r2(z.windup.remaining)),r2(z.windup.duration),z.windup.target];
      return row;
    }),
    c: Object.entries(s.pieces).map(([cell, pc]) => [Number(cell), PK.indexOf(pc.kind), r2(pc.hp), pc.owner, r2(pc.aim ?? 0), indices.get(pc.builderId??'')]),
    rm: s.radioMax,
    up: s.upgrades,
    of: s.offer,
    rd: s.ready,
  };
}

/** Reconstruye un GameState a partir de la foto (lo justo para dibujar y validar en el invitado). */
export function unpackState(p: PackedState,world?:{map:YardMap;cfg:GameConfig}): GameState {
  const pieces: GameState['pieces'] = {};
  for (const [cell,k,hp,owner,aim,author] of p.c) pieces[cell]={kind:PK[k],hp,owner,aim, builderId:typeof author==='number'?p.autores?.[author]:undefined};
  // El invitado solo necesita la fase para dibujar; destinos y ticks son del host.
  if (world?.cfg.patio && Array.isArray(p.balizas))
    for (const item of p.balizas) {
      if (!Array.isArray(item)) continue;
      const [i,fase] = item;
      if (Number.isInteger(i) && pieces[i]?.kind==='baliza' && (fase==='pulso'||fase==='agotada'))
        pieces[i].sos = {x:i%world.map.w,y:Math.floor(i/world.map.w),fase,ticks:0,ids:[]};
    }
  if(p.fuerte&&p.minas)for(const [i,t] of p.minas)if(pieces[i]?.kind==='mina')pieces[i].cd=t;
  const state:GameState={
    ...(p.fuerte&&world?.cfg.fuerte!==false?{fuerte:structuredClone(p.fuerte)}:{}),
    time: p.t,
    phase: p.ph,
    phaseTimer: p.pt,
    wave: p.w,
    scrap: p.sc,
    radioHp: p.hp,
    radioMax: p.rm,
    upgrades: p.up,
    offer: p.of,
    ready: p.rd,
    players: p.p.map(([id, slot, x, y, aim, w, a0, a1, a2],i) => ({
      id,
      slot,
      x,
      y,
      aim,
      cooldown: 0,
      weapon: WK[w],
      ammo: { pistola: a0, escopeta: a1, bazuca: a2, metralleta:p.equipo?.[i]?.[0]??0, granada:p.equipo?.[i]?.[1]??0 },
      ...(p.equipo?{recarga:p.equipo[i]?.[2]??0}:{}),
    })),
    rockets: p.r.map(([id, slot, x, y, dx, dy, dist]) => ({ id, slot, x, y, dx, dy, dist })),
    zombies: p.z.map(([id, k, x, y, hp, m, slow, heading, maxHp, attackCd = 0, carga]) => {
      // La foto se usa para la pose, nunca para aplicar daño. Solo retener un aviso válido.
      let windup:GameState['zombies'][number]['windup'];
      if(world?.cfg.patio && p.ph==='oleada' && ZK[k] && ZK[k]!=='hinchado' && Array.isArray(carga)) {
        const [remaining,duration,target]=carga;
        const toRadio=target===-1 && MODES[m]==='radio';
        const toBarricade=MODES[m]==='barricada' && Number.isInteger(target) && target>=0 &&
          target<world.map.w*world.map.h && pieces[target]?.kind==='barricada';
        if((toRadio||toBarricade) && Number.isFinite(duration) && duration>0 && duration<=1 &&
          Number.isFinite(remaining) && remaining>0 && remaining<=duration)
          windup={remaining,duration,target};
      }
      return {
      id,
      kind: ZK[k],
      x,
      y,
      hp,
      maxHp,
      attackCd,
      mode: MODES[m],
      slowed: slow === 1,
      slowTimer: slow,
      heading,
      ...(windup ? {windup} : {}),
      };
    }),
    pieces,
    spawnQueue: new Array(p.q).fill('comun'),
    spawnTimer: 0,
    nextZombieId: 0,
    rng: 0,
    kills: p.k,
    gridVersion: p.gv,
    events: [],
  };
  if(world?.cfg.patio && alijoValido(p.alijo, p.w, p.ph)) state.alijo = structuredClone(p.alijo);
  if(world && p.rebote && ensayoValido(p.rebote,world,state.phase,state.zombies,.005001)) state.ensayoRebote=structuredClone(p.rebote);
  return state;
}
