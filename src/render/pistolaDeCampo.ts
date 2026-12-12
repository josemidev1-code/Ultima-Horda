// Utilería original de la emisora: esmalte, una cantonera naranja y un dial de señal.
// Las dos superficies comparten lotes cacheados. No representa ni modifica mecanismos de juego.
import { BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { batch } from './modelBatch';

const inclinacion=.82, radio=.068;
const cy=.084, cz=.016;
function punto(u:number,v:number,h:number):[number,number,number] {
  return [u,cy+h*Math.cos(inclinacion)-v*Math.sin(inclinacion),cz+h*Math.sin(inclinacion)+v*Math.cos(inclinacion)];
}

export class PistolaDeCampo extends Group {
  private pulso=0;
  private aguja;
  constructor(){
    super();this.name='Instrumento de guardia';
    const cuerpo=batch('fps-instrumento-esmalte',s=>{
      const verde=0x377a78, sombra=0x204548, crema=0xf5dfaa, naranja=0xff9951;
      s.oval(sombra,[0,-.071,.024],[.088,.167,.093],[-.22,0,-.05]);
      s.oval(verde,[0,.02,-.105],[.173,.152,.338]);
      s.oval(naranja,[0,.015,-.216],[.157,.112,.104]);
      s.oval(sombra,[0,.02,-.235],[.113,.079,.095]);
      // Guardacantos asimétrico; la silueta se reconoce sin depender del color.
      s.beam(naranja,[-.052,.007,.062],[-.096,.006,.02],.013);
      s.beam(naranja,[-.096,.006,.02],[-.095,.018,-.133],.013);
      s.beam(naranja,[-.095,.018,-.133],[-.056,.025,-.18],.013);
      s.cylinder(sombra,punto(0,0,-.009),radio+.012,radio+.014,.032,14,[inclinacion,0,0]);
      s.cylinder(crema,punto(0,0,.009),radio,radio,.007,14,[inclinacion,0,0]);
      // Aro de latón: el canto pulido aparece sólo en dos arcos, no como
      // un halo luminoso. El arco interior es tinta sobre el esmalte.
      const arco=(a:number,b:number,r:number,h:number,grosor:number,tinta:number,pasos:number)=>{
        const pos:number[]=[], indices:number[]=[];
        for(let i=0;i<=pasos;i++){
          const t=a+(b-a)*i/pasos;
          for(const d of [r-grosor,r+grosor])
            pos.push(...punto(d*Math.sin(t),-d*Math.cos(t),h));
          if(i){const j=2*i;indices.push(j-2,j,j-1,j-1,j,j+1);}
        }
        const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));
        g.setIndex(indices);g.computeVertexNormals();s.shape(g,tinta,[0,0,0],[1,1,1]);
      };
      arco(-Math.PI,Math.PI,.072,.008,.005,0xb88553,16);
      arco(-2.6,-1.2,.073,.011,.003,0xf6d29a,4);
      arco(.3,1.3,.073,.011,.003,0xffe6b2,3);
      arco(-1.22,.49,.050,.014,.004,0x337b7e,7);
      arco(.58,1.14,.050,.014,.004,0xc45c44,3);
      // La marca de taller queda por debajo de la aguja a lo largo de su recorrido.
      s.beam(sombra,punto(-.022,.031,.014),punto(.022,.031,.014),.003,.003,4);
      for(const z of [-.077,-.107,-.137])
        s.beam(0x293f47,[-.068,.044,z],[-.081,.010,z+.010],.006,.008,5);
      for(let i=0;i<5;i++){
        const a=-.98+i*.49,u=Math.sin(a),v=-Math.cos(a);
        s.beam(i===4?0xb14231:sombra,punto(u*.046,v*.046,.015),punto(u*.058,v*.058,.015),.0025,.0025,4);
      }
    });
    this.aguja=batch('fps-instrumento-indice',s=>{
      s.beam(0xb72d20,[0,0,0],[0,0,-.051],.005,.0028,5);
      s.cylinder(0x263336,[0,.002,0],.01,.01,.006,8);
    },undefined,true);
    const esfera=new Group();esfera.position.set(...punto(0,.01,.019));esfera.rotation.x=inclinacion;
    esfera.add(this.aguja);this.add(cuerpo,esfera);
    cuerpo.castShadow=cuerpo.receiveShadow=this.aguja.castShadow=this.aguja.receiveShadow=false;
    this.actualizar(0,false);
  }
  /** Margen cosmético para que la aguja no caiga bajo la ficha derecha y la
   * barra inferior. Solo se calcula al equipar/redimensionar; no mueve la mira. */
  encuadrar(ancho:number,alto:number){
    const estrecho=Math.max(0,Math.min(1,(1.6-ancho/Math.max(1,alto))/.28));
    const compacto=Math.max(0,Math.min(1,(940-ancho)/180));
    const margen=Math.max(estrecho,compacto);
    this.position.set(-.018-.067*margen,.012+.029*margen,0);
  }
  confirmarPulso(){this.pulso=1;}
  actualizar(dt:number,reducido:boolean){
    this.pulso*=Math.exp(-8*Math.max(0,Math.min(dt,.1)));
    this.aguja.rotation.y=.72-this.pulso*(reducido?.33:1.55);
  }
}
