import {describe,expect,it} from 'vitest';
import {BroadcastGame, fresh, idle, updatePresence, type Mob} from '../src/sim/emision';
import {validBroadcast} from '../src/net/ondaDatos';
import {bearing} from '../src/vallepino';

function situacion(){
  const s=fresh(113);updatePresence(s,1,true);
  s.phase='noche';s.gap=8;s.pending=6;
  const g=new BroadcastGame(s);
  const m:Mob={id:1,x:0,z:-14,type:0,lane:0,hp:52,max:52,side:0,yaw:Math.PI,
    flash:0,kick:0,slow:0,stun:0,strike:0,last:0,tag:-1,lure:-1};
  s.mobs.push(m);
  const tiro=(i:number)=>({...idle(bearing(s.crew[i],m)),fire:true});
  return {s,g,m,tiro};
}

describe('Onda Brava · aportación a la banda',()=>{
  it('el primer impacto prepara el remate de un compañero, sin duplicar la expulsión ni los puntos',()=>{
    const {s,g,tiro}=situacion();
    g.step([tiro(0),tiro(1)]);
    expect(s.kills).toBe(1);expect(s.duos).toBe(1);expect(s.score).toBe(180);
    expect(s.crew.map(p=>[p.kills,p.helps])).toEqual([[0,1],[1,0]]);
    expect(g.fx.find(e=>e.kind==='duo')).toMatchObject({id:1,receiver:0,amount:80});
    expect(validBroadcast(s)).toBe(true);
  });
  it('no concede apoyo al mismo tirador ni por un golpe antiguo',()=>{
    for(const same of [true,false]){
      const {s,g,m,tiro}=situacion();
      m.hp=10;m.tag=same?1:0;m.last=same?.6:0;
      g.step([idle(),tiro(1)]);
      expect(s.crew.map(p=>p.helps)).toEqual([0,0]);expect(s.score).toBe(100);
    }
  });
  it('una bocina de otra persona en un combo se reconoce solo si no había asistencia por golpe',()=>{
    for(const prior of [true,false]){
      const {s,g,m,tiro}=situacion();
      updatePresence(s,2,true);
      m.lure=0;m.hp=17;m.slow=1.2;m.tag=2;m.last=prior?.7:0;
      g.step([idle(),tiro(1)]);
      expect(s.crew.map(p=>p.helps)).toEqual(prior?[0,0,1]:[1,0,0]);
      expect(s.kills).toBe(1);expect(s.score).toBe(180);
    }
  });
  it('solo una reparación efectiva suma un apoyo, incluso si se pulsa dos veces',()=>{
    const {s,g}=situacion();s.hp=87;s.spare=6;
    Object.assign(s.crew[0],{x:0,z:-3.6});
    const use={...idle(),orders:[{a:'usar' as const}]};
    g.step([use]);g.step([use]);
    expect(s.hp).toBe(100);expect(s.spare).toBe(4);
    expect(s.crew[0].helps).toBe(1);expect(s.score).toBe(0);
  });
});
