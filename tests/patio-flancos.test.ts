import { expect, it } from 'vitest';
import { loadPhysics } from '../src/fisica';
import { buildConfig } from '../src/maps';
import { buildCmd, FIXED_DT, LocalSession } from '../src/net/session';
import { Game } from '../src/sim/game';

// Recorre el patio enviando movimiento normal a la sesión, sin reposicionar al jugador.
function caminar(s: LocalSession, x: number, y: number) {
  const p = s.game.state.players[0];
  const distancia = () => Math.hypot(x - p.x, y - p.y);
  const eje = (d: number) => Math.abs(d) > 0.04 ? Math.sign(d) : 0;
  const limite = Math.ceil((distancia() + 1) / (s.game.moveSpeed() * FIXED_DT));
  for (let i = 0; i < limite && distancia() > 0.06; i++) {
    s.tick(FIXED_DT, { mx: eje(x - p.x), my: eje(y - p.y), aim: 0, shoot: false });
  }
  expect(distancia(), 'Paso hacia ' + x + ', ' + y).toBeLessThan(0.07);
}

// Norte (mantenimiento) y sur (maniobra), ambos en las franjas nuevas.
it.each([2, 26])('Patio: rodear por la fila %i y regresar a la radio con el centro defendido', async fila => {
  const s = new LocalSession(buildConfig('emisora', 2), await loadPhysics());
  try {
    // Solo chatarra inicial. Los dos parapetos cortan el eje horizontal a la altura de la radio.
    for (const x of [12, 17]) for (const y of [13, 14, 15]) {
      s.send(buildCmd(0, 'barricada', x, y));
      expect(s.game.pieceAt(x, y)?.kind).toBe('barricada');
    }
    s.send(buildCmd(0, 'pinchos', 15, fila));
    expect(s.game.pieceAt(15, fila)?.kind).toBe('pinchos');
    caminar(s, 3.5, 16.5);
    caminar(s, 3.5, 14.5);
    caminar(s, 3.5, fila + 0.5);
    caminar(s, 15.5, fila + 0.5); // La trampa no impide cruzar.
    caminar(s, 26.5, fila + 0.5);
    caminar(s, 26.5, 14.5);
    caminar(s, 26.5, 16.5);
    caminar(s, 13, 16.5);
    expect(s.game.state.wave).toBe(0);
  } finally { s.dispose(); }
});

function primerImpacto(ampliado: boolean, seed: number) {
  // Aislamos geometría: las dos versiones usan la misma anticipación de golpe.
  const g = new Game({ ...buildConfig('emisora', 2, ampliado), patio: true }, seed);
  g.addPlayer('local', 0);
  const hp = g.state.radioHp;
  g.apply({ t: 'listo', slot: 0 });
  for (let tick = 1; tick <= 20 / FIXED_DT; tick++) {
    g.step(FIXED_DT, {});
    if (g.state.radioHp < hp) return { tick, dano: hp - g.state.radioHp };
  }
  throw new Error('La primera horda no llegó a la radio en 20 segundos');
}

it('el espacio lateral no retrasa el primer impacto de la campaña Normal sin defensas', () => {
  for (const seed of [1, 2, 3, 6])
    expect(primerImpacto(true, seed)).toEqual(primerImpacto(false, seed));
});
