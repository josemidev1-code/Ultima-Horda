import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { YardMap } from '../src/sim/grid';
import { prepararRebote, pasoRebote, poseRebote, REBOTE } from '../src/sim/rebote';
const mapa = new YardMap({...CONFIG, mapa:{...CONFIG.mapa, obstaculos:[]}});
const campo = {mapa, barricada:(x:number,y:number)=>x===5 && y===4, ocupado:()=>false};
const z = {id:3, kind:'corredor' as const, hp:5, x:4.3,y:4.6};
const l = {...z,id:7};
const inicio = () => prepararRebote(campo,l,[z],1,0,new Set())!;
describe('laboratorio de rebote (fuera de campaña)',()=>{
  it('elige un pasajero por id; respeta reservas y dirección cardinal',()=>{
    expect(prepararRebote(campo,l,[z,{...z,id:2}],1,0,new Set())?.pasajero).toBe(2);
    expect(prepararRebote(campo,l,[z],1,0,new Set([3]))).toBeNull();
    expect(prepararRebote(campo,l,[z],1,1,new Set())).toBeNull();
    expect(prepararRebote(campo,l,[{...z,kind:'bruto'}],1,0,new Set())).toBeNull();
  });
  it('no cruza un edificio ni aterriza en una defensa',()=>{
    const m = new YardMap({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[{x:5,y:4,ancho:1,alto:1}]}});
    expect(prepararRebote({...campo,mapa:m},l,[z],1,0,new Set())).toBeNull();
    expect(prepararRebote({...campo,ocupado:()=>true},l,[z],1,0,new Set())).toBeNull();
  });
  it('el disparo interrumpe el aviso sin gastar bobina',()=>{
    const bobinas=[{id:1,x:4,y:4}];
    const p=pasoRebote(inicio(),campo,true,true,bobinas,true);
    expect(p.estado.fase).toBe('cancelado'); expect(p.consume).toBeNull();
    expect(pasoRebote(inicio(),campo,false,true,[]).estado.fase).toBe('cancelado');
  });
  it('intercepta solo durante el cruce y devuelve al origen sin saltos',()=>{
    const bobinas=[{id:2,x:7.5,y:4.5},{id:1,x:7.5,y:4.5}];
    let r=inicio();
    for(let i=0;i<REBOTE.aviso;i++){
      const p=pasoRebote(r,campo,true,true,bobinas); expect(p.consume).toBeNull(); r=p.estado;
    }
    let consumo=0;
    for(let i=0;i<2*REBOTE.vuelo && r.fase!=='cancelado';i++){
      const anterior=poseRebote(r);
      const p=pasoRebote(r,campo,true,true,bobinas);
      if (p.consume!==null) {
        expect(r.fase).toBe('vuelo'); expect(p.consume).toBe(1); expect(p.estado.tick).toBeGreaterThan(10); consumo++;
      }
      r=JSON.parse(JSON.stringify(p.estado)); const pos=poseRebote(r);
      expect(Math.hypot(pos.x-anterior.x,pos.y-anterior.y)).toBeLessThan(.08);
      expect(Math.abs(pos.altura-anterior.altura)).toBeLessThan(.2);
    }
    expect(consumo).toBe(1); expect(r.fase).toBe('cancelado'); expect(poseRebote(r)).toEqual({x:z.x,y:z.y,altura:0});
  });
  it('si se ocupa el destino en el último instante, retorna sin aterrizar dentro',()=>{
    let r=inicio();
    for(let i=0;i<REBOTE.aviso+REBOTE.vuelo-1;i++) r=pasoRebote(r,campo,true,true,[]).estado;
    const anterior=poseRebote(r);
    r=pasoRebote(r,{...campo,ocupado:()=>true},true,true,[]).estado;
    expect(r.fase).toBe('retorno'); expect(poseRebote(r)).toEqual(anterior);
    while(r.fase==='retorno') r=pasoRebote(r,campo,true,true,[]).estado;
    expect(poseRebote(r)).toEqual({x:z.x,y:z.y,altura:0});
  });
  it('avisa 1.2 s, cruza en 0.6 s y conserva trayectoria tras serialización',()=>{
    let r=inicio();
    for(let i=0;i<REBOTE.aviso;i++) r=pasoRebote(r,campo,true,true,[]).estado;
    expect(r.fase).toBe('vuelo'); expect(poseRebote(r)).toEqual({x:z.x,y:z.y,altura:0});
    for(let i=0;i<REBOTE.vuelo/2;i++) r=pasoRebote(r,campo,false,true,[]).estado;
    expect(poseRebote(JSON.parse(JSON.stringify(r))).altura).toBeCloseTo(REBOTE.altura);
    for(let i=0;i<REBOTE.vuelo/2;i++) r=pasoRebote(r,campo,false,true,[]).estado;
    expect(r.fase).toBe('aterrizado'); expect(poseRebote(r)).toEqual({x:6.5,y:4.5,altura:0});
  });
});
