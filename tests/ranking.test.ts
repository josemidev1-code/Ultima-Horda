import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import { Game } from '../src/sim/game';
import { finalRankingResult, parseLeaderboard, publicClientKey } from '../src/net/ranking';

const id = '56541ac0-faa1-4717-90a0-964796fbfa7e';
const game = () => { const g = new Game(CONFIG); g.addPlayer('me', 0); return g; };
describe('ranking: solo finales coherentes del jugador local', () => {
  it('no acepta preparación, participantes ajenos ni ID de partida inventado al mostrarla', () => {
    const g = game();
    expect(finalRankingResult(id,g.cfg,g.state,'me')).toBeNull();
    Object.assign(g.state,{phase:'derrota',radioHp:0,wave:2,kills:36});
    expect(finalRankingResult(id,g.cfg,g.state,'otro')).toBeNull();
    expect(finalRankingResult('BAD',g.cfg,g.state,'me')).toBeNull();
    expect(finalRankingResult(id,g.cfg,g.state,'me')).toEqual({partida_id:id,mapa:g.cfg.mapa.id,nivel:g.cfg.nivel,oleadas:2,abatidos:36,victoria:false});
  });
  it('rechaza finales contradictorios e índices fuera de la campaña', () => {
    const g=game(); Object.assign(g.state,{phase:'victoria',wave:28,radioHp:1,kills:23});
    expect(finalRankingResult(id,g.cfg,g.state,'me')).toBeNull();
    g.state.wave=29;
    expect(finalRankingResult(id,g.cfg,g.state,'me')?.oleadas).toBe(30);
    g.state.phase='derrota'; expect(finalRankingResult(id,g.cfg,g.state,'me')).toBeNull();
    g.state.radioHp=0; g.state.kills=NaN; expect(finalRankingResult(id,g.cfg,g.state,'me')).toBeNull();
  });
  it('solo admite claves publicables, nunca claves secretas ni JWT con rol privilegiado', () => {
    const jwt=(role:string)=>'e30.'+btoa(JSON.stringify({role})).replace(/=/g,'')+'.x';
    expect(publicClientKey(jwt('anon'))).toBe(true);
    expect(publicClientKey('sb_publishable_abcd1234')).toBe(true);
    expect(publicClientKey('sb_secret_abcd1234')).toBe(false);
    expect(publicClientKey(jwt('service_role'))).toBe(false);
  });
  it('solo renderiza campos públicos esperados y rechaza pseudónimos no válidos', () => {
    const entry={puesto:1,alias:'Operador-2DEF324A6D99',mapa:'muelle',nivel:2,oleadas:5,abatidos:42};
    expect(parseLeaderboard([{...entry,jugador_id:id}])).toEqual([entry]);
    expect(()=>parseLeaderboard([{...entry,alias:'<b>Jose</b>'}])).toThrow();
    expect(()=>parseLeaderboard([{...entry,nivel:9}])).toThrow();
  });
});
