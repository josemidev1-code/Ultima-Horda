import {describe,it,expect} from 'vitest';
import { BroadcastGame, available, dt, fresh, idle, interactable, lastChance, trackFor, updatePresence,
 type Air,type Intent,type Mob,type Order } from '../src/sim/emision';
import { cases, pads, homes, local, onRoad } from '../src/vallepino';
import { gain, equip, rank, targets } from '../src/ui/onda/estudio';

const action=(a:Order['a'],v?:number):Intent=>({...idle(),orders:[{a,v}]});
const mob=(id:number,dist=12,side=0,type=0):Mob=>({
  ...onRoad(0,dist,side),side,id,lane:0,type,hp:195,max:195,yaw:Math.PI,
  flash:0,kick:0,slow:0,stun:0,strike:0,last:0,tag:-1,lure:-1
});
const ticks=(g:BroadcastGame,n:number)=>{for(let k=0;k<n;k++)g.step([])};
const start=(s:Air)=>{
  const g=new BroadcastGame(s);g.step(s.crew.map(()=>action('listo')));
  s.pending=0;return g;
};
function ontoBox(s:Air,i:number,id=0){Object.assign(s.crew[id],local(homes[i],homes[i].yaw,0,.52))}

describe('La distancia de reparación se mide desde la fachada',()=>{
  it('permite reparar en los cuatro lados y cerca de las esquinas',()=>{
    for(const [x,z] of [[4.29,0],[0,-4],[-3.72,3.54],[-4.32,.1],[.5,4.27]]){
      const s=fresh(),g=new BroadcastGame(s);
      Object.assign(s.crew[0],{x,z});s.hp=92;s.spare=7;
      expect(interactable(s,s.crew[0])).toMatchObject({type:'radio',can:true,price:2});
      g.step([action('usar')]);g.step([action('usar')]);
      expect([s.hp,s.spare]).toEqual([100,5]);
    }
  });
  it('orienta a quien se queda a un paso y conserva la prioridad de las trampas',()=>{
    const s=fresh(),g=new BroadcastGame(s);s.hp=80;
    Object.assign(s.crew[0],{x:3.98,z:3.98});
    expect(interactable(s,s.crew[0]).type).toBe('nada');
    g.step([action('usar')]);
    expect(g.fx.some(e=>e.kind==='aviso'&&e.txt.includes('radio'))).toBe(true);
    expect(s.spare).toBe(2);
    Object.assign(s.crew[0],{x:0,z:-5.68});
    expect(interactable(s,s.crew[0]).type).toBe('plataforma');
  });
});
describe('Una canción distinta por noche',()=>{
  it('en cada semilla se consiguen las tres canciones en tres casas distintas',()=>{
    for(let seed=1;seed<=12;seed++){
      const s=fresh(seed),g=new BroadcastGame(s);
      for(let day=0;day<3;day++){
        expect(s.phase).toBe('dia');
        const i=trackFor(s,day);
        expect(s.playlist).not.toContain(i);
        expect(new Set(cases.map((_,k)=>trackFor(s,k)).filter(x=>x>=0)).size).toBe(3-day);
        for(let i=0;i<day;i++){expect(s.boxes[i]).toBe(0);expect(trackFor(s,i)).toBe(-1)}
        ontoBox(s,day);
        g.step([action('usar')]);
        expect(s.crew[0].vinyl).toBe(i);expect(s.track).toBe(-1);
        g.step([action('volver')]);
        expect(s.track).toBe(i);expect(s.playlist.length).toBe(day+1);
        expect(s.crew[0].vinyl).toBe(-1);
        expect(trackFor(s,1)).toBe(-1);
        g.step([action('listo')]);s.pending=0;g.step([]);
        if(day<2){expect(s.phase).toBe('mejora');g.step([action('elegir',day)])}
      }
      expect(s.playlist.slice().sort()).toEqual([0,1,2]);
      expect(s.playedHomes).toEqual([0,1,2]);
      expect(s.phase).toBe('victoria');expect(s.waves).toBe(3);
      expect(s.crew[0].upgrades).toEqual([1,1,0]);
      const end=structuredClone(s);ticks(g,200);expect(s).toEqual(end);
    }
  });
  it('no entrega dos temas si dos locutores vuelven en el mismo paso',()=>{
    const s=fresh(),g=new BroadcastGame(s);updatePresence(s,1,true);
    ontoBox(s,0,0);ontoBox(s,1,1);g.step([action('usar'),action('usar')]);
    expect(s.opened).toBe(2);expect(s.crew[0].vinyl).not.toBe(s.crew[1].vinyl);
    g.step([action('volver'),action('volver')]);
    expect(s.playlist).toEqual([1]);expect(s.crew.every(p=>p.vinyl<0)).toBe(true);
    expect(g.fx.filter(e=>e.kind==='temazo')).toHaveLength(1);
  });
  it('el pase a un compañero en la plaza da puntos y energía compartida',()=>{
    const s=fresh(381),g=new BroadcastGame(s);updatePresence(s,1,true);
    ontoBox(s,1);g.step([action('usar')]);g.step([action('volver')]);
    expect(s.duos).toBe(1);expect(s.score).toBe(700);
    expect(s.crew.map(p=>p.power)).toEqual([36,36]);
    expect(s.crew.map(p=>p.passes)).toEqual([1,1]);
    expect(g.fx.find(e=>e.kind==='pase')?.tx).toBe(s.crew[1].x);
    expect(g.fx.filter(e=>e.kind==='temazo')).toHaveLength(1);
  });
  it('si se marcha quien lleva el último vinilo, aún se puede rescatar uno',()=>{
    const s=fresh(),g=new BroadcastGame(s);updatePresence(s,1,true);
    s.boxes.fill(0);s.boxes[7]=3;ontoBox(s,7,1);
    g.step([idle(),action('usar')]);expect(s.crew[1].vinyl).toBeGreaterThanOrEqual(0);
    updatePresence(s,1,false);expect(s.boxes.some(x=>x>0)).toBe(true);expect(s.crew[1].vinyl).toBe(-1);
  });
  it('la noche sin disco concede 45 s extra y distingue el apagón de la destrucción',()=>{
    const s=fresh(),g=start(s);g.step([]);expect(s.overtime).toBe(lastChance);
    ticks(g,Math.round((lastChance-1)/dt));
    expect(s.phase).toBe('noche');const alt=new BroadcastGame(structuredClone(s));
    ontoBox(s,0);g.step([action('usar')]);g.step([action('volver')]);
    expect(s.phase).toBe('mejora');expect(s.overtime).toBe(0);
    ticks(alt,65);expect(alt.s.phase).toBe('derrota');expect(alt.s.hp).toBe(100);
  });
  it('el pulso automático puede acelerar, congelar o provocar el baile',()=>{
    for(let i=0;i<3;i++){
      const s=fresh(),g=start(s);s.mobs=[mob(1,21)];s.track=i;s.beat=.01;
      g.step([]);expect(g.fx.find(e=>e.kind==='ritmo')?.amount).toBe(i);
      expect(s.playing).toBeGreaterThan(2);g.step([{...idle(),fire:true}]);
      if(i===0)expect(s.crew[0].gun).toBeLessThan(.14);
      if(i===1)expect(s.mobs[0].slow).toBeGreaterThan(4);
      if(i===2)expect(s.mobs[0].stun).toBeGreaterThan(2);
    }
  });
});
describe('Armas de la banda',()=>{
  it('no usa un instrumento aún bloqueado y la primera y tercera cajas son hitos para todos',()=>{
    const s=fresh(),g=new BroadcastGame(s);updatePresence(s,1,true);
    g.step([idle(),{...idle(),weapon:2}]);expect(s.crew[1].weapon).toBe(0);
    for(let i=0;i<3;i++){ontoBox(s,i);g.step([action('usar')]);expect(available(s)).toBe(i===2?3:2)}
    g.step([idle(),{...idle(),weapon:2}]);expect(s.crew[1].weapon).toBe(2);
    expect(g.fx.filter(e=>e.kind==='nueva').map(e=>e.amount)).toEqual([1,2]);
  });
  it('el Bajo empuja a grupos cercanos y deja intactos a los de detrás y de lejos',()=>{
    const s=fresh(),g=start(s);s.opened=1;
    s.mobs=[mob(1,10,1.52),mob(2,10,-1.62),mob(3,17),mob(4,3.01)];
    g.step([{...idle(),fire:true,weapon:1}]);
    expect(g.fx.find(e=>e.kind==='bajo')?.amount).toBe(2);
    expect(s.mobs.slice(0,2).every(m=>m.kick>6&&m.hp<150)).toBe(true);
    expect(s.mobs.slice(2).every(m=>m.hp===195)).toBe(true);
  });
  it('el Chispero no repite objetivos, salta 3 veces, 4 con mejora, y corta el arco si hay un muro',()=>{
    for(const n of [0,1]){
      const s=fresh(),g=start(s);s.opened=3;s.crew[0].upgrades[0]=n;
      s.mobs=[mob(1,12),mob(2,14),mob(3,16),mob(4,18),mob(5,25)];
      g.step([{...idle(),fire:true,weapon:2}]);
      expect(s.mobs.filter(m=>m.hp<195)).toHaveLength(3+n);
      expect(g.fx.filter(e=>e.kind==='rayo')).toHaveLength(3+n);
    }
    const s=fresh(),g=start(s);s.opened=3;
    s.mobs=[mob(1,10),{...mob(2,10),x:3.88}];
    g.step([{...idle(),fire:true,weapon:2}]);
    expect(s.mobs[1].hp).toBe(195);
  });
  it('las trampas gastan recursos, se mejoran y se recuperan sin crear pilas',()=>{
    for(let kind=0;kind<3;kind++){
      const s=fresh(),g=new BroadcastGame(s);s.spare=13;
      Object.assign(s.crew[0],pads[0]);
      const cmd={...action('usar'),tool:kind};
      g.step([cmd]);const spent=kind===2?4:2;
      expect(s.spare).toBe(13-spent);ticks(g,14);g.step([cmd]);
      expect(s.spare).toBe(12-spent*2);expect(s.fields[0].level).toBe(2);
      g.step([action('retirar')]);expect(s.spare).toBe(13);expect(interactable(s,s.crew[0]).can).toBe(true);
    }
  });
  it('la bocina solo atrae a quienes tienen su calle y un camino libre',()=>{
    const s=fresh(),g=start(s);s.mobs=[mob(1,16),{...mob(2,16),...onRoad(2,16),lane:2}];
    g.step([action('bocina')]);expect(s.mobs[0].lure).toBe(0);expect(s.mobs[1].lure).toBe(-1);
    expect(s.horns).toHaveLength(1);g.step([action('bocina')]);expect(s.horns).toHaveLength(1);
  });
  it('pulso de emergencia e interrupción por disparos cancelan el acorde del Rey',()=>{
    const s=fresh();s.round=2;
    const g=start(s);s.mobs=[{...mob(1,20,0,3),max:800,hp:800}];s.nextChorus=.01;
    g.step([]);expect(s.noise).toBeGreaterThan(3);
    const pulse=new BroadcastGame(structuredClone(s)),fail=new BroadcastGame(structuredClone(s));
    pulse.s.crew[0].power=100;pulse.step([action('onda')]);
    expect(pulse.s.breaks).toBe(1);expect(pulse.s.crew[0].power).toBe(0);
    for(let i=0;i<54;i++)g.step([{...idle(),fire:true}]);
    expect(s.breaks).toBe(1);expect(s.noise).toBe(0);expect(s.mobs[0].stun).toBeGreaterThan(0);
    expect(s.hp).toBe(100);ticks(fail,217);expect(fail.s.hp).toBe(92);
    expect(fail.fx.filter(e=>e.kind==='radio')).toHaveLength(1);
  });
  it('los aspectos se desbloquean por experiencia local sin alterar las reglas',()=>{
    const p={xp:0,skin:0};
    equip(p,1);expect(p.skin).toBe(0);
    const s=fresh();s.waves=1;
    const before=structuredClone(s);
    const prize=gain(p,s);expect(prize.earned).toEqual(30);expect(prize.unlocked).toBe('Chicle');
    equip(p,1);expect(p.skin).toBe(1);expect(s).toEqual(before);
    expect(targets.map(rank)).toEqual([0,1,2,3]);
  });
});
