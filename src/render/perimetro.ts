// Señalización ficticia de la red de emisoras: la base sigue exactamente las celdas del mapa.
import * as T from 'three';
import type {Lado, MapDef} from '../config';
import {Cell, type YardMap} from '../sim/grid';
import {batch, type Sculpture} from './modelBatch';

type V = [number,number,number];
const lados:Lado[]=['norte','sur','este','oeste'];
const interior=(l:Lado):[number,number] => l==='norte'?[0,1]:l==='sur'?[0,-1]:l==='oeste'?[1,0]:[-1,0];

/** Un lote iluminado para toda la estructura y otro autoiluminado para accesos. */
export function crearPerimetro(grid:YardMap,mapa:MapDef) {
  function draw(s:Sculpture, luminoso:boolean) {
    for(const lado of lados) {
      const horiz=lado==='norte'||lado==='sur';
      const n=horiz?grid.w:grid.h;
      const [nx,nz]=interior(lado);
      const point=(t:number,y:number,d=0):V=>[
        (horiz?t:lado==='oeste'?.5:grid.w-.5)+d*nx,y,
        (horiz?lado==='norte'?.5:grid.h-.5:t)+d*nz];
      const box=(c:number,t:number,y:number,d:number,a:number,h:number,b:number) => {
        s.box(c,point(t,y,d),horiz?[a,h,b]:[b,h,a]);
      };
      const isWall=(i:number)=>{
        if(i<0||i>=n||(!horiz&&(i===0||i===n-1)))return false;
        const [x,,z]=point(i+.5,0);
        return grid.cells[grid.idx(Math.floor(x),Math.floor(z))]===Cell.Muro;
      };
      const picket=(t:number,sgn:number)=>{
        // Punta luminosa inclinada hacia el carril, lejos de la zona de paso.
        if(luminoso){
          box(0xffc273,t,2.52,.053,.29,.12,.30);
          for(const y of [1.73,2.02]){
            s.beam(0xffce81,point(t-sgn*.14,y+.12,.238),point(t+sgn*.11,y,.238),.050,.050,4);
            s.beam(0xffce81,point(t+sgn*.11,y,.238),point(t-sgn*.14,y-.12,.238),.050,.050,4);
          }
          return;
        }
        box(0x485561,t,1.58,0,.24,1.75,.27);
        box(0x303c47,t,1.89,.12,.43,.88,.18);
        for(const y of [1.48,2.32])box(0xa6afa6,t,y,.12,.45,.065,.21);
        box(0x443d35,t,2.45,.055,.38,.12,.33);
      };
      if(!luminoso) {
        for(let i=0;i<n;){
          if(!isWall(i)){i++;continue;}
          const a=i; while(i<n && i-a<3 && isWall(i))i++;
          const len=i-a-.065,t=(a+i)*.5;
          const variation=(a*7+n)%5;
          const h=1.04+.037*variation;
          // La sección se estrecha al subir para crear un bisel continuo, no cubos.
          const prism=new T.BoxGeometry(); const p=prism.getAttribute('position');
          for(let j=0;j<p.count;j++)if(p.getY(j)>0) {
            if(horiz)p.setZ(j,p.getZ(j)*.63);else p.setX(j,p.getX(j)*.63);
          }
          prism.computeVertexNormals();
          s.shape(prism,mapa.tema.muro,point(t,h*.5),horiz?[len,h,.95]:[.95,h,len]);
          box(mapa.tema.muroTapa,t,h+.045,0,len-.035,.095,.64);
          // Paños, juntas y desconchones inertes, visibles al recorrer el perímetro.
          box(0x536069,t,h*.57,.39,len*.89,.21,.07);
          box(variation%2?0xa78a60:0xb4a68a,t-.08,h*.61,.429,len*.53,.047,.015);
          box(0x515352,t+.16*len,h*.61,.438,len*.045,.055,.008);
          box(0x3f4a51,a+.17,h*.48,.402,.14,h*.78,.10);
        }
      }
      for(const gate of mapa.entradas) if(gate.lado===lado){
        if(isWall(gate.desde-1))picket(gate.desde-.5,1);
        if(isWall(gate.hasta+1))picket(gate.hasta+1.5,-1);
      }
    }
  }
  const group=new T.Group();
  group.name='perimetro-'+mapa.id;
  // Menú, campaña y laboratorio pueden compartir id, pero no plano.
  const entradas = mapa.entradas.map(e=>`${e.lado}:${e.desde}-${e.hasta}`).join('/');
  const key = `${group.name}:${grid.w}x${grid.h}:${entradas}`;
  group.add(batch(key+'-estructura',s=>draw(s,false)),batch(key+'-balizas',s=>draw(s,true),undefined,true));
  return group;
}
