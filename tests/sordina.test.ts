import {it,expect} from 'vitest';
import {CONFIG} from '../src/config';
import {YardMap} from '../src/sim/grid';
import {nuevaSordina,pasoSordina,SORDINA} from '../src/sim/sordina';
const mapa=new YardMap({...CONFIG,mapa:{...CONFIG.mapa,obstaculos:[]}});
const campo={mapa,bloqueada:()=>false},p={x:7.5,y:8.5};
const disparo={x:12.5,y:8.5,secuencia:1,arma:'escopeta' as const};
it('requiere ruido pesado alcanzable y espacio para el cuerpo; no repite eventos',()=>{
  let s=pasoSordina(nuevaSordina(),campo,p,.3,{...disparo,arma:'pistola'}).estado;
  expect(pasoSordina(s,campo,p,.3,disparo).estado.fase).toBe('escucha');
  expect(pasoSordina(nuevaSordina(),{mapa,bloqueada:x=>x===11},p,.3,disparo).estado.fase).toBe('escucha');
  expect(pasoSordina(nuevaSordina(),{mapa,bloqueada:(x,y)=>x===8&&y===7},{x:7.5,y:8.1},.3,disparo).estado.fase).toBe('escucha');
});
it('avisa, no encadena, recorre como máximo dos celdas y queda vulnerable exactamente 48 ticks',()=>{
  let s=nuevaSordina();const pos={...p};const fases:string[]=[];
  for(let i=0;i<270;i++){
    const r=pasoSordina(JSON.parse(JSON.stringify(s)),campo,pos,.3,{...disparo,secuencia:i<210?i:209});
    s=r.estado;fases.push(r.intencion.fase);
    expect(r.intencion.multiplicadorDano).toBe(r.intencion.fase==='expuesta'?1.35:1);
    if(r.intencion.movimiento==='carrera')pos.x+=Math.min(.2,r.intencion.distanciaMax)*r.intencion.dx;
  }
  expect(fases.filter(v=>v==='aviso')).toHaveLength(SORDINA.aviso);
  expect(fases.filter(v=>v==='expuesta')).toHaveLength(48);
  expect(fases.filter(v=>v==='enfriamiento')).toHaveLength(120);expect(pos.x).toBeCloseTo(p.x+2);
});
it('revalida el corredor al correr y frena en su posición si se coloca una barricada',()=>{
  let s=nuevaSordina();
  for(let i=0;i<SORDINA.aviso;i++)s=pasoSordina(s,campo,p,.3,disparo).estado;
  expect(s.fase).toBe('carrera');
  const r=pasoSordina(s,{mapa,bloqueada:(x)=>x===8},p,.3);
  expect(r.intencion.movimiento).toBe('quieto');expect(r.intencion.fase).toBe('expuesta');expect(p.x).toBe(7.5);
});
