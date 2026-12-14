// Utilería original de la emisora. Solo sustituye la carcasa en primera persona:
// la escopeta conserva su perfil largo, dos marcas y las animaciones del juego.
import { Group } from 'three';
import { batch } from './modelBatch';

export function maletaDeGuardia() {
  const g=new Group();g.name='Escopeta · unidad de guardia II';
  const petroleo=0x284e58, esmalte=0x408188, coral=0xd77b50, junta=0x323d48;
  const cuerpo=batch('fps-maleta-ii-cuerpo',s=>{
    // Morro sin desplazar respecto a la escopeta táctica: mantiene el origen visual del trazo.
    s.oval(petroleo,[0,.025,-.51],[.115,.085,.39]);
    s.oval(esmalte,[0,.002,-.31],[.15,.123,.62]);
    s.oval(coral,[0,-.013,-.092],[.17,.145,.32]);
    s.oval(junta,[0,-.053,.104],[.105,.132,.38],[-.16,0,0]);
    // Asa lateral abierta: permite leer su silueta incluso contra un suelo azul.
    s.beam(coral,[-.041,.018,-.22],[-.117,.043,-.27],.012,.013);
    s.beam(coral,[-.117,.043,-.27],[-.112,.043,-.44],.013,.013);
    s.beam(coral,[-.112,.043,-.44],[-.045,.021,-.51],.013,.012);
    s.box(junta,[0,.062,-.319],[.108,.014,.172]);
    s.box(petroleo,[0,.046,-.091],[.09,.012,.09],[-.12,0,0]);
  });
  const rotulo=batch('fps-maleta-ii-marcas',s=>{
    // Dos bandas transversales anchas como la selección 2 del HUD. Sin texto minúsculo.
    for(const z of [-.283,-.353]) {
      s.box(0xffdf9a,[0,.073,z],[.102,.008,.024]);
      s.box(0xf0af6c,[-.051,.060,z],[.006,.021,.024]);
    }
  },undefined,true);
  cuerpo.castShadow=rotulo.castShadow=false;g.add(cuerpo,rotulo);
  return g;
}
