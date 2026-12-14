import type { SupabaseClient } from '@supabase/supabase-js';
import type { GameConfig } from '../config';
import type { GameState } from '../sim/types';

const MAPS = new Set(['emisora', 'gasolinera', 'muelle', 'hospital']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
export interface RankingResult {
  readonly partida_id: string; readonly mapa: string; readonly nivel: number;
  readonly oleadas: number; readonly abatidos: number; readonly victoria: boolean;
}
export interface RankingRow {
  puesto: number; alias: string; mapa: string; nivel: number; oleadas: number; abatidos: number;
}

function validResult(r: RankingResult) {
  return UUID.test(r.partida_id) && MAPS.has(r.mapa) && whole(r.nivel, 1, 3) &&
    whole(r.oleadas, 0, 30) && whole(r.abatidos, 0, 100000) && r.victoria === (r.oleadas === 30);
}

/** Capturar una sola vez al llegar el estado terminal de la simulación local/anfitrión.
 * myId identifica participación en esa sesión, no es (ni se envía como) identidad de Supabase. */
export function finalRankingResult(runId: string, cfg: GameConfig, s: GameState, myId: string): RankingResult | null {
  if (!s.players.some(p => p.id === myId) || !whole(s.wave, 0, 29) || cfg.oleadas.total !== 30 ||
      !Number.isFinite(s.radioHp) || !Number.isFinite(s.radioMax) || s.radioMax <= 0 || s.radioHp > s.radioMax) return null;
  if (s.phase !== 'victoria' && s.phase !== 'derrota') return null;
  const won = s.phase === 'victoria';
  if (won ? (s.wave !== 29 || s.radioHp <= 0) : s.radioHp !== 0) return null;
  const result = { partida_id: runId, mapa: cfg.mapa.id, nivel: cfg.nivel,
    oleadas: won ? 30 : s.wave, abatidos: s.kills, victoria: won };
  return validResult(result) ? Object.freeze(result) : null;
}

export function parseLeaderboard(data: unknown): RankingRow[] {
  if (!Array.isArray(data) || data.length > 20) throw new Error('Respuesta de ranking no válida.');
  return data.map((row, i) => {
    if (!row || row.puesto !== i + 1 || typeof row.alias !== 'string' || !/^Operador-[0-9A-F]{12}$/.test(row.alias) ||
        !MAPS.has(row.mapa) || !whole(row.nivel, 1, 3) || !whole(row.oleadas, 0, 30) || !whole(row.abatidos, 0, 100000))
      throw new Error('Respuesta de ranking no válida.');
    const { puesto, alias, mapa, nivel, oleadas, abatidos } = row;
    return { puesto, alias, mapa, nivel, oleadas, abatidos };
  });
}

/** Verificación local de configuración, no de autenticidad: la autorización real pertenece a Supabase. */
export function publicClientKey(key: string) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  try {
    const parts = key.split('.');
    return parts.length === 3 && JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon';
  } catch { return false; }
}
const url = import.meta.env.VITE_SUPABASE_URL ?? '';
const key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
export function rankingConfigured() {
  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === 'https:' || (protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(hostname))) &&
      publicClientKey(key);
  } catch { return false; }
}

let client: Promise<SupabaseClient> | undefined;
let authPending: Promise<SupabaseClient> | undefined;
async function signedClient(): Promise<SupabaseClient> {
  if (!rankingConfigured()) throw new Error('Ranking de Supabase no configurado.');
  if (authPending) return authPending;
  authPending = (async () => {
    client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false,
        storageKey: 'ultima-senal-ranking-' + new URL(url).host },
    })).catch(e => { client = undefined; throw e; });
    const api = await client;
    const { data, error } = await api.auth.getSession();
    if (error) throw new Error('No se pudo recuperar el perfil de ranking.');
    if (!data.session) {
      const login = await api.auth.signInAnonymously();
      if (login.error || !login.data.session) throw new Error('No se pudo iniciar el perfil. Comprueba la red y que Auth anónimo esté habilitado.');
    }
    return api;
  })();
  try { return await authPending; } finally { authPending = undefined; }
}

export async function fetchRanking(): Promise<RankingRow[]> {
  const api = await signedClient();
  const { data, error } = await api.rpc('ultima_ranking');
  if (error) throw new Error('No se pudo leer el ranking. Comprueba la red y la instalación de la clasificación.');
  return parseLeaderboard(data);
}
export async function submitRanking(result: RankingResult): Promise<'guardado' | 'ya-guardado'> {
  if (!validResult(result)) throw new Error('Esta partida no tiene un resultado final válido.');
  const api = await signedClient();
  // Lista blanca: el dueño viene exclusivamente de auth.uid() en PostgreSQL.
  const { partida_id, mapa, nivel, oleadas, abatidos, victoria } = result;
  const { error } = await api.from('ultima_partidas').insert({ partida_id, mapa, nivel, oleadas, abatidos, victoria });
  if (error?.code === '23505') return 'ya-guardado'; // clave primaria por usuario y partida
  if (error) throw new Error('No se guardó el resultado. Comprueba la red y los permisos del ranking.');
  return 'guardado';
}
