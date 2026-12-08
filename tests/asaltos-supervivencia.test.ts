import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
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
  it('el informe de preparación coincide con lo que envía el anfitrión, tanto solo como en pareja', () => {
    for(let n=0;n<30;n++) for(const players of [1,2]) {
      const host = new Game(CONFIG, 17);
      host.state.wave = n;
      for(let slot=0;slot<players;slot++) host.addPlayer(String(slot),slot);
      const guest = new Game(CONFIG, 99);
      guest.setState(structuredClone(host.state));
      const brief = waveBrief(CONFIG, guest.state.wave, guest.state.players.length);
      expect(waveBrief(CONFIG,n,players)).toEqual(brief);
      if(players===1) expect(brief.groups).toEqual(waveDef(CONFIG,n).grupos);
      for(let slot=0;slot<players;slot++) host.apply({t:'listo',slot});
      host.step(1/30,{});
      const actual = [...host.state.spawnQueue,...host.state.zombies.map(z=>z.kind)];
      expect(actual.length).toBe(brief.total);
      for(const group of brief.groups) expect(actual.filter(kind=>kind===group.tipo).length).toBe(group.cantidad);
    }
  });
});
