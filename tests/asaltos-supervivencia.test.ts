import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { buildConfig, MAPAS, NIVELES } from '../src/maps';
import { packState, unpackState } from '../src/net/protocol';
import { Game } from '../src/sim/game';
import { waveBrief, waveDef } from '../src/sim/waves';

describe('previsión de asaltos', () => {
  it('mantiene la presentación inicial y cambia la decisión táctica a partir de la cuarta', () => {
    expect(waveBrief(CONFIG, 0, 1).groups).toEqual(CONFIG.oleadas.primeras[0].grupos);
    expect(waveBrief(CONFIG, 3, 1).groups.some(g => g.tipo === 'hinchado')).toBe(false);
    expect(new Set([3,4,5,6].map(n => waveBrief(CONFIG,n,1).title)).size).toBe(4);
    expect(waveBrief(CONFIG, 3, 1).tip).toContain('ralentiza');
    expect(waveBrief(CONFIG, 4, 1).tip).toContain('segunda línea');
    expect(waveBrief(CONFIG, 5, 1).tip).toContain('distancia');
    expect(waveBrief(CONFIG, 6, 1).tip).toContain('pinchos');
  });
  it('cada perfil cambia enemigos de rol sin sumar cuerpos ni duplicar el refuerzo del asedio', () => {
    // Composiciones individuales de referencia: comunes, corredores, brutos, hinchados.
    const expected = [[16,13,4,0],[16,10,8,3],[17,13,5,7],[24,12,6,4]];
    for (const [i, counts] of expected.entries()) {
      const brief = waveBrief(CONFIG, i + 3, 1);
      expect((['comun','corredor','bruto','hinchado'] as const).map(
        kind => brief.groups.find(g => g.tipo === kind)?.cantidad ?? 0,
      )).toEqual(counts);
    }
    // El multijugador conserva el presupuesto previo al especializar los grupos, no redondea dos veces.
    for (const [i, base] of [[18,11,4,0],[16,10,8,3],[20,13,5,4],[21,15,6,4]].entries()) {
      const sum = base.reduce((s,n) => s + Math.round(n * CONFIG.economia.multiplicadorDosJugadores), 0);
      expect(waveBrief(CONFIG,i+3,2).total).toBe(sum);
    }
  });
  it('el informe de preparación coincide con lo que envía el anfitrión, tanto solo como en pareja', () => {
    for(let n=0;n<30;n++) for(const players of [1,2]) {
      const host = new Game(CONFIG, 17);
      host.state.wave = n;
      for(let slot=0;slot<players;slot++) host.addPlayer(String(slot),slot);
      const guest = new Game(CONFIG, 99);
      guest.setState(unpackState(packState(host.state)));
      const brief = waveBrief(CONFIG, guest.state.wave, guest.state.players.length);
      expect(waveBrief(CONFIG,n,players)).toEqual(brief);
      if(players===1) expect(brief.groups).toEqual(waveDef(CONFIG,n).grupos);
      for(let slot=0;slot<players;slot++) host.apply({t:'listo',slot});
      host.step(1/30,{});
      const actual = [...host.state.spawnQueue,...host.state.zombies.map(z=>z.kind)];
      expect(actual.length).toBe(brief.total);
      guest.setState(unpackState(packState(host.state)));
      expect(guest.state.phase).toBe('oleada');
      expect(guest.state.spawnQueue.length + guest.state.zombies.length).toBe(brief.total);
      for(const group of brief.groups) expect(actual.filter(kind=>kind===group.tipo).length).toBe(group.cantidad);
    }
  });

  it('mantiene el informe de los clientes al reconstruir todos los mapas y niveles tras unirse', () => {
    for (const map of MAPAS) for (const level of NIVELES) {
      // El invitado reconstruye la configuración a partir del mapa y el nivel del anfitrión.
      const hostCfg = buildConfig(map.id, level.n);
      const guestCfg = buildConfig(map.id, level.n);
      const host = new Game(hostCfg, 4);
      host.addPlayer('host', 0);
      host.addPlayer('guest', 1);
      for (const wave of [0, 3, 4, 5, 28, 29]) {
        host.state.wave = wave;
        const guest = unpackState(packState(host.state));
        expect(waveBrief(guestCfg, guest.wave, guest.players.length))
          .toEqual(waveBrief(hostCfg, wave, 2));
      }
    }
  });
});
