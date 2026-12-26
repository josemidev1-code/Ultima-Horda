import { describe, expect, it } from 'vitest';
import { Color, InstancedMesh, Matrix4, Mesh, Scene } from 'three';
import { Sparks } from '../src/render/onda/chispas';
import { entry, fresh, type Cue } from '../src/sim/emision';

function street(){
  const s=fresh();
  s.crew=Array.from({length:8},(_,id)=>({...entry(id),x:id-7,z:-6,yaw:0}));
  const scene=new Scene(),fx=new Sparks(scene),me=7;
  const chips=scene.children[0] as InstancedMesh;
  const waves=scene.children[4] as Mesh;
  const cue=(kind:Cue['kind'],id=me,opts:Partial<Cue>={})=>{
    fx.send({kind,id,x:0,z:-6,y:1.04,amount:1,tx:0,tz:-12,txt:'',...opts},s,me);
  };
  const frame=(dt=.01,calm=false)=>{
    s.time+=dt;
    fx.update(s,{x:0,z:-3},dt,s.time,calm);
    return chips.count;
  };
  return {s,scene,fx,chips,waves,cue,frame};
}

describe('Onda Brava · respuesta de armas en una calle compartida',()=>{
  it('reserva las cuñas al acierto principal del jugador, incluso en el puesto ocho',()=>{
    const {cue,frame,chips,fx}=street();
    cue('rayo',0);cue('rayo',-1);cue('disco',7,{amount:0});cue('golpe');cue('torreta');
    expect(frame(.01,true)).toBe(0);
    cue('rayo');cue('rayo',-1,{x:0,z:-12,tx:3,tz:-14});
    expect(frame(.01,true)).toBe(8);
    const mat=new Matrix4();
    chips.getMatrixAt(0,mat);expect(Math.abs(mat.elements[12])).toBeLessThan(.5);
    const first=chips.instanceMatrix.array.slice(0,8*16);
    frame(.08,true);
    expect(chips.instanceMatrix.array.slice(0,8*16)).toEqual(first);
    fx.clear();expect(frame(.01,true)).toBe(0);
  });

  it('elige un impacto real del cono aunque el último paquete llegue en otro fotograma',()=>{
    const {cue,frame,chips}=street();
    cue('golpe',7,{x:.1,z:-11});cue('golpe',7,{x:3,z:-12});
    frame(.085,true);
    cue('bajo',7,{amount:2,tz:-15.3});
    expect(frame(.01,true)).toBe(8);
    const m=new Matrix4();chips.getMatrixAt(0,m);
    expect(m.elements[14]).toBeCloseTo(-10.31,1);
    frame(.23,true);cue('bajo');
    expect(frame(.01,true)).toBe(0);
  });

  it('retira antes el ambiente con tres compañeros y no lo repone hasta bajar a uno',()=>{
    const {cue,frame,fx}=street();
    const ambient=frame();
    const load=(...slots:number[])=>{
      for(const id of slots){cue('rayo',id);cue('rayo',-1);cue('rayo',-1)}
      return frame(.1);
    };
    expect(ambient).toBeGreaterThan(0);
    expect([load(0,1),load(2),load(1,2),load(1,2),load(1),load(1),load(1)])
      .toEqual([ambient,0,0,0,0,0,ambient]);
    load(2,3);fx.clear();expect(frame()).toBe(ambient);
  });

  it('no supera tres acentos por segundo móvil ni recupera ráfagas al salir de pausa',()=>{
    const {cue,frame,chips}=street(),color=new Color(),edges:number[]=[];
    let before=false;
    for(let i=0;i<470;i++){
      if(i%25===0){cue('disco');cue('disco')}
      frame();
      chips.getColorAt(1,color);
      const flash=color.getHex()===0xfff6d5;
      if(flash&&!before)edges.push(i);
      before=flash;
    }
    expect(edges.length).toBeGreaterThan(2);
    for(const i of edges)expect(edges.filter(j=>j>=i&&j<i+100).length).toBeLessThanOrEqual(3);
    const snapshot=chips.instanceMatrix.array.slice();
    for(let i=0;i<60;i++)frame(0);
    expect(chips.instanceMatrix.array).toEqual(snapshot);
    frame(.2);expect(frame(.01,true)).toBe(0);
  });

  it('respeta las cinco mallas y sus reservas bajo ráfagas simultáneas',()=>{
    const {cue,frame,scene,waves}=street();
    for(let i=0;i<8;i++){
      cue('rayo',i);
      for(let j=0;j<4;j++)cue('rayo',-1,{x:0,z:-12,tx:0,tz:-12});
    }
    frame();
    expect(waves.geometry.drawRange.count/6).toBeLessThan(256);
    for(let i=0;i<105;i++){
      cue('disco',i%8);cue('bajo',i%8);cue('pulso',i%8);
    }
    frame();
    expect(scene.children).toHaveLength(5);
    for(const m of scene.children)if(m instanceof InstancedMesh){
      expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count);
      expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    }
    expect(waves.geometry.drawRange.count/6).toBeLessThanOrEqual(2048);
    expect(waves.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
  });
});
