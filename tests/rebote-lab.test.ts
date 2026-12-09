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
  it('cancela antes del vuelo, consume una sola carga y no recicla el estado',()=>{
    const bobinas=[{id:2,x:4,y:4},{id:1,x:4,y:4}];
    const p=pasoRebote(inicio(),campo,true,true,bobinas);
    expect(p.estado.fase).toBe('cancelado'); expect(p.consume).toBe(1);
    expect(pasoRebote(p.estado,campo,true,true,bobinas).consume).toBeNull();
    expect(pasoRebote(inicio(),campo,false,true,[]).estado.fase).toBe('cancelado');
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
