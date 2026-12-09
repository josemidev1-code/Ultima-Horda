// Adaptador de sala DEV. El punto de entrada de campaña no importa este módulo.
import type {PhysicsFactory} from '../fisica';
import type {Transport} from '../net/transport';
import {HostSession} from '../net/host';
import {GuestSession} from '../net/guest';
import {type FabricaReto} from '../net/protocol';
import {configRebote,ReboteDirector,type Carril} from './reboteDirector';
const fabrica:FabricaReto={
  modo:'rebote-dev/1',config:configRebote,crear:(g,c)=>new ReboteDirector(g,c),restaurar:ReboteDirector.restaurar,
  vistaValida:(s,f)=>{
    // La foto compacta redondea únicamente el reloj; no puede usarse para restaurar autoridad.
    if(!f || f.v!==1 || !Number.isSafeInteger(f.tick) || f.tick<0 || Math.abs(s.time-f.tick/60)>.005001 ||
      !Number.isSafeInteger(f.cuenta)||f.cuenta<0||f.cuenta>f.tick||!Number.isSafeInteger(f.lanzador))return false;
    if(f.bobina!==null && (!f.bobina || f.bobina.x!==11 || ![8,12].includes(f.bobina.y)))return false;
    const a=s.ensayoRebote?.arco;
    switch(f.resultado){
      case 'preparacion':return s.phase==='preparacion'&&!a&&f.lanzador===-1;
      case 'aproximacion':return s.phase==='oleada'&&!a&&f.lanzador>0;
      case 'aviso':case 'vuelo':case 'retorno':return a?.fase===f.resultado&&a.lanzador===f.lanzador;
      case 'escapado':return a?.fase==='aterrizado';
      case 'interceptado':return a?.fase==='cancelado'&&s.ensayoRebote?.bobina?.cargada===false;
      case 'interrumpido':return a?.fase==='cancelado';
      case 'sinOcasion':return true;
      default:return false;
    }
  },
};
export function crearHostReto(t:Transport,room:string,id:string,carril:Carril,physics?:PhysicsFactory){
  return new HostSession(t,room,id,configRebote(),{lobby:true,physics,reto:{fabrica,carril}});
}
export function unirseReto(t:Transport,room:string,id:string){return GuestSession.join(t,room,id,fabrica);}
