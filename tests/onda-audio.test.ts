import { describe, expect, it, vi } from 'vitest';
import { mezclaEnCalle, OndaAudio } from '../src/ondaAudio';
import { entry, fresh, type Cue } from '../src/sim/emision';
import { defaults } from '../src/ui/onda/menu';

describe('Onda Brava · escucha en tercera persona',()=>{
  const north={x:0,z:0,yaw:0};
  it('el centro conserva su nivel y los lados dependen del giro del oyente',()=>{
    expect(mezclaEnCalle(north,north)).toEqual({bus:4,distance:0,level:1});
    const right={x:6,z:0};
    expect(mezclaEnCalle(right,north).bus).toBe(8);
    expect(mezclaEnCalle(right,{...north,yaw:Math.PI}).bus).toBe(0);
    expect(mezclaEnCalle(right,{...north,yaw:Math.PI/2}).bus).toBe(4);
    expect(mezclaEnCalle({x:0,z:6},{...north,yaw:Math.PI/2}).bus).toBe(8);
  });
  it('atenúa por distancia de forma simétrica',()=>{
    const a=mezclaEnCalle({x:-10,z:-10},north);
    const b=mezclaEnCalle({x:10,z:-10},north);
    const c=mezclaEnCalle({x:-30,z:-30},north);
    expect(a.level).toBeCloseTo(b.level);
    expect(a.bus+b.bus).toBe(8);
    expect(c.level).toBeLessThan(a.level);
    expect(c.level).toBeGreaterThan(0);
  });
  it('cargar la página o silenciarla no solicita audio y un dispositivo sin salida no bloquea la partida',()=>{
    let calls=0;
    vi.stubGlobal('AudioContext',class {
      constructor(){calls++;throw new Error('Salida no disponible')}
    });
    try {
      const cfg={...defaults,sound:false};
      const sound=new OndaAudio(cfg);
      sound.sync('dia',false,false);
      sound.unlock();
      expect(calls).toBe(0);
      cfg.sound=true;
      sound.sync('noche',false,true);
      sound.unlock();
      expect(calls).toBe(0);
      sound.sync('noche',false,false);
      sound.unlock();
      const effect:Cue={x:0,z:0,kind:'rayo',id:0,amount:1,y:1,tx:0,tz:-2,txt:''};
      sound.send(effect,fresh(),0);
      sound.click();
      sound.dispose();sound.dispose();sound.unlock();
      expect(calls).toBe(1);
    } finally {vi.unstubAllGlobals()}
  });
});

// El doble deja pendiente play() hasta que simulamos que llegan los primeros
// datos. Así se comprueban los fundidos sin depender de un reloj de pared.
function fakeRadio(){
  const cfg={...defaults};
  const clock={time:0};
  const files:Media[]=[],sounds:Node[]=[];
  class Param{
    value=0;
    setValueAtTime(v:number){this.value=v}
    setTargetAtTime(v:number){this.value=v}
    cancelScheduledValues(){}
    exponentialRampToValueAtTime(){}
    linearRampToValueAtTime(){}
  }
  class Media{
    src='';paused=true;readyState=0;starts=0;gain?:Param;
    constructor(){files.push(this)}
    start!:()=>void;
    reject!:(error:{name:string})=>void;
    play(){
      this.paused=false;this.starts++;
      return new Promise<void>((resolve,reject)=>{
        this.start=()=>{this.readyState=3;resolve()};
        this.reject=error=>{this.paused=true;reject(error)};
      });
    }
    pause(){this.paused=true}
    removeAttribute(){this.src=''}
    load(){}
  }
  class Node{
    gain=new Param();frequency=new Param();Q=new Param();
    threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
    stopped=false;at=0;
    onended?:()=>void;
    connect<T>(target:T){return target}
    disconnect(){}
    start(at:number){this.at=at;sounds.push(this)}
    stop(when?:number){if(when===undefined){this.stopped=true;this.onended?.()}}
  }
  vi.stubGlobal('Audio',Media);
  vi.stubGlobal('AudioContext',class {
    state='running';sampleRate=8000;
    get currentTime(){return clock.time}
    createGain(){return new Node()}
    createDynamicsCompressor(){return new Node()}
    createOscillator(){return new Node()}
    createBufferSource(){return new Node()}
    createBiquadFilter(){return new Node()}
    createBuffer(){return {getChannelData:()=>new Float32Array(10)}}
    createMediaElementSource(mediaElement:Media){
      return {
        mediaElement,
        connect(g:Node){mediaElement.gain=g.gain;return g},
        disconnect(){}
      };
    }
    async close(){this.state='closed'}
  });
  const radio=new OndaAudio(cfg);
  return {cfg,clock,radio,files,sounds};
}

describe('Onda Brava · vinilos y avisos de la emisora',()=>{
  it('resuelve la marca en dúo para emisor y receptor, también si el receptor es cero',()=>{
    const s=fresh();
    s.crew=Array.from({length:8},(_,id)=>entry(id));
    const mark:Cue={x:0,z:-28,kind:'marca',id:0,amount:0,y:1,tx:0,tz:-28,txt:''};
    const reply:Cue={...mark,id:7,receiver:0};
    for(const ear of [0,7,2]){
      const {radio,sounds,cfg,clock}=fakeRadio();
      try{
        cfg.music=0;radio.sync('noche',false,false);radio.unlock();
        radio.send(mark,s,ear);radio.send(reply,s,ear);radio.send(reply,s,ear);
        const tones=sounds.map(n=>n.frequency.value);
        expect(tones.slice(0,2)).toEqual([988,740]);
        if(ear===2)expect(tones).toHaveLength(2);
        else{
          expect(tones.slice(2)).toEqual([587.33,739.99,880]);
          expect(sounds[2].at).toBeGreaterThan(sounds[1].at);
          expect(sounds[4].at).toBe(sounds[3].at);
          expect(sounds[4].at).toBeLessThan(.25);
        }
        clock.time+=1;radio.sync('noche',true,false);radio.send(reply,s,ear);
        expect(sounds).toHaveLength(tones.length);
        radio.sync('noche',false,true);radio.send(reply,s,ear);
        expect(sounds.every(n=>n.stopped)).toBe(true);
      }finally{radio.dispose();vi.unstubAllGlobals()}
    }
  });
  it('reserva disparo, acierto y las dos voces del dúo bajo 21 sonidos previos sin superar 26',()=>{
    const {radio,sounds,cfg}=fakeRadio();
    const s=fresh();
    s.crew=Array.from({length:8},(_,id)=>entry(id));
    const cue=(kind:Cue['kind'],id=1,receiver?:number)=>radio.send(
      {x:0,z:-5,kind,id,amount:1,y:1,tx:0,tz:-11,txt:kind==='fase'?'noche':'',receiver},s,7);
    try{
      cfg.music=0;radio.sync('noche',false,false);radio.unlock();
      for(const kind of ['rebote','espuma','alarma','disco','bajo','rayo','torreta'] as const)cue(kind);
      expect(sounds).toHaveLength(14);
      cue('marca',0);cue('fase',-1);
      expect(sounds).toHaveLength(21);
      cue('rayo',7);cue('marca',7,0);
      for(let i=0;i<80;i++){cue('pop',i%8);cue('golpe',i%8);cue('rayo',-1)}
      expect(sounds).toHaveLength(26);
      expect(sounds.slice(-5).map(n=>n.frequency.value)).toEqual([312,912,587.33,739.99,880]);
      radio.sync('noche',false,true);
      expect(sounds.every(n=>n.stopped)).toBe(true);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
  it('un acento por disparo confirmado, ninguno en fallo o salto, y la baja propia sobrevive a otra simultánea',()=>{
    const {radio,sounds,clock,cfg}=fakeRadio(),s=fresh();
    s.crew.push(entry(1));
    const cue=(kind:Cue['kind'],id=0,amount=1)=>radio.send(
      {x:0,z:-5,kind,id,amount,y:1,tx:0,tz:-11,txt:''},s,0);
    const flush=()=>{for(const n of sounds.splice(0))n.onended?.();clock.time++};
    try{
      cfg.music=0;radio.sync('noche',false,false);radio.unlock();
      cue('disco',-1);cue('rayo',-1);cue('golpe');
      expect(sounds).toHaveLength(0);
      for(const weapon of ['disco','bajo','rayo'] as const){
        cue(weapon,0,0);
        expect(sounds.some(n=>n.frequency.value===912)).toBe(false);flush();
        cue(weapon,1);cue(weapon);cue(weapon);
        for(let i=0;i<8;i++){cue('golpe');cue('rayo',-1)}
        expect(sounds.filter(n=>n.frequency.value===912).map(n=>n.at-clock.time)[0]).toBeCloseTo(.026);
        expect(sounds.filter(n=>n.frequency.value===912)).toHaveLength(1);
        flush();
      }
      cue('pop',1);cue('pop');cue('pop');
      expect(sounds).toHaveLength(3);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
  it('carga sólo la elección al desbloquear y conserva la anterior durante la descarga',async()=>{
    const {radio,files,clock,cfg}=fakeRadio();
    try{
      radio.sync('noche',false,false,1);
      expect(files).toHaveLength(0);
      radio.unlock();
      expect(files).toHaveLength(1);
      expect(files[0].src).toMatch(/onda\/escarcha\.ogg$/);
      files[0].start();await Promise.resolve();
      radio.unlock();
      expect(files[0].starts).toBe(1);
      radio.sync('noche',false,false,2);
      expect(files[1].src).toMatch(/onda\/fiesta\.ogg$/);
      clock.time=5;
      radio.sync('noche',false,false,2);
      expect(files.map(m=>m.gain?.value)).toEqual([1,0]);
      files[1].start();await Promise.resolve();
      expect(files.map(m=>m.gain?.value)).toEqual([0,1]);
      expect(files[0].paused).toBe(false);
      clock.time+=.54;
      radio.sync('noche',false,false,2);
      expect(files.map(m=>m.paused)).toEqual([true,false]);
      cfg.music=0;
      radio.sync('dia',false,false,1);
      expect(files.every(m=>m.paused)).toBe(true);
      expect(files).toHaveLength(2);
      cfg.music=.5;
      radio.sync('menu',false,false);
      expect(files[2].src).toMatch(/onda\/vallepino\.ogg$/);
      radio.sync('dia',false,false,1);
      expect(files).toHaveLength(3);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
  it('reutiliza Ritmo turbo, acepta una entrega nocturna y cancela el cambio si se oculta la página',async()=>{
    const {radio,files}=fakeRadio();
    try{
      radio.sync('noche',false,false);
      radio.unlock();
      expect(files[0].src).toMatch(/onda\/desafinados\.ogg$/);
      files[0].start();await Promise.resolve();
      radio.sync('noche',false,false,0);
      expect(files).toHaveLength(1);
      radio.sync('noche',false,false,1);
      files[1].reject({name:'NotSupportedError'});await Promise.resolve();
      for(let i=0;i<30;i++)radio.sync('noche',false,false,1);
      expect(files.map(m=>m.starts)).toEqual([1,1]);
      expect(files[0].paused).toBe(false);
      radio.sync('noche',false,false,2);
      radio.sync('noche',false,true,2);
      files[2].start();await Promise.resolve();
      expect(files.every(m=>m.paused&&m.gain?.value===0)).toBe(true);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
  it('deja oír el vuelo antes de la entrega aunque ambos avisos lleguen en el mismo paso',()=>{
    const {radio,sounds,cfg}=fakeRadio();
    const s=fresh();
    const cue:Cue={kind:'pase',x:0,z:-5,tx:1,tz:-1,id:0,amount:2,y:1,txt:''};
    try{
      cfg.music=0;
      radio.sync('noche',false,false);radio.unlock();
      radio.send(cue,s,0);
      const last=Math.max(...sounds.splice(0).map(n=>n.at));
      radio.send({...cue,kind:'temazo'},s,0);
      const first=Math.min(...sounds.map(n=>n.at));
      expect(last).toBeGreaterThan(0);
      expect(first).toBeGreaterThan(last);
      expect(first).toBeLessThan(.3);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
  it('anuncia la estrella una sola vez y añade armonía si hay pareja en la radio',()=>{
    const {radio,sounds,cfg,clock}=fakeRadio();
    const s=fresh();
    const star:Cue={kind:'estrella',x:-.5,z:-15.1,tx:0,tz:0,id:-1,amount:4,y:1,txt:''};
    try{
      cfg.music=0;radio.sync('noche',false,false);radio.unlock();
      radio.send(star,s,0);radio.send(star,s,0);
      expect(sounds).toHaveLength(3);
      for(const node of sounds.splice(0))node.onended?.();
      const solo:Cue={...star,kind:'bis',id:0,amount:500};
      radio.send(solo,s,0);
      expect(sounds).toHaveLength(5);
      for(const node of sounds.splice(0))node.onended?.();
      clock.time+=2;
      const pair:Cue={...solo,amount:800,tx:3,tz:-2};
      radio.send(pair,s,0);radio.send(pair,s,0);
      expect(sounds).toHaveLength(6);
      expect(sounds[4].at).toBe(sounds[5].at);
      expect(sounds.every(n=>n.at<clock.time+.65)).toBe(true);
      clock.time+=2;radio.sync('noche',true,false);
      radio.send(pair,s,0);radio.send(star,s,0);
      expect(sounds).toHaveLength(6);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
  it('señala el pase y los tres vinilos, corta la alerta del jefe y respeta el volumen de efectos',()=>{
    const {radio,sounds,clock,cfg,files}=fakeRadio();
    const s=fresh();
    const cue=(kind:Cue['kind'],amount=0)=>radio.send({x:0,z:-3,kind,id:0,amount,y:1,tx:5,tz:-6,txt:''},s,0);
    try{
      cfg.music=0;
      radio.sync('noche',false,false,2);radio.unlock();
      for(const kind of ['vinilo','pase','temazo','ritmo'] as const){
        for(let i=0;i<3;i++){
          clock.time+=1;
          cue(kind,i);
          expect(sounds.length).toBeGreaterThan(0);
          for(const node of sounds.splice(0))node.onended?.();
        }
      }
      s.noise=3.55;cue('ruido');
      const charge=sounds.splice(0);
      expect(charge.some(n=>n.at>clock.time+2)).toBe(true);
      cue('corte');
      expect(charge.every(n=>n.stopped)).toBe(true);
      expect(sounds.length).toBeGreaterThan(0);
      const n=sounds.length;
      cfg.effects=0;clock.time++;
      radio.sync('noche',false,false,2);cue('ruido');cue('temazo');
      expect(sounds).toHaveLength(n);
      expect(files).toHaveLength(0);
    }finally{radio.dispose();vi.unstubAllGlobals()}
  });
});
