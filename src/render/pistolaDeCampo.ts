// Utilería original de la emisora: esmalte, una cantonera naranja y un dial de señal.
// Las dos superficies comparten lotes cacheados. No representa ni modifica mecanismos de juego.
import { BufferGeometry, Float32BufferAttribute, Group, MeshStandardMaterial, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three';
import { batch } from './modelBatch';

const esmalte=new MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.48,flatShading:true});
// El esmalte conserva volumen en sombra. Los aros llevan su propia luz en el mismo lote.
esmalte.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float bobina=step(.51,vColor.g)*step(.48,vColor.b)*(1.-step(.32,vColor.r));
    totalEmissiveRadiance+=vColor.rgb*(.25+bobina*1.14);
  `);
};
const inclinacion=.82, radio=.068;
// Subir el dial por encima de la envolvente evita que corte la esfera al apuntar.
const cy=.108, cz=.039;
function punto(u:number,v:number,h:number):[number,number,number] {
  return [u,cy+h*Math.cos(inclinacion)-v*Math.sin(inclinacion),cz+h*Math.sin(inclinacion)+v*Math.cos(inclinacion)];
}

export class PistolaDeCampo extends Group {
  private pulso=0;
  private aguja;
  constructor(){
    super();this.name='Instrumento de guardia';
    const cuerpo=batch('fps-instrumento-esmalte',s=>{
      const verde=0x218e88, sombra=0x10333d, crema=0xffe6ae, naranja=0xff8217,
        tinta=0x141829,acero=0x80969e,laton=0xffb03f;
      const eje=(c:number,z:number,r:number,h:number,y=.043,n=16)=>
        s.cylinder(c,[0,y,z],r,r,h,n,[Math.PI/2,0,0]);
      // Cuerpo de esmalte y empuñadura de caucho.
      eje(sombra,-.089,.094,.156,.023,10);
      eje(verde,-.085,.095,.158,.025,10);
      eje(sombra,-.018,.091,.028,.023,10);
      s.box(verde,[0,-.015,.026],[.144,.083,.144]);
      s.box(tinta,[0,-.14,.043],[.096,.227,.098],[-.26,0,0]);
      for(let j=0;j<5;j++)s.box(0x39404a,[0,-.076-j*.037,.026+j*.01],[.102,.031,.106],[-.26,0,0]);
      s.box(naranja,[0,-.25,.072],[.112,.033,.116],[-.26,0,0]);
      s.beam(sombra,[0,-.149,.028],[0,-.123,-.118],.011,.011,6);
      s.beam(sombra,[0,-.123,-.118],[0,-.036,-.147],.011,.011,6);
      s.beam(laton,[0,-.049,-.065],[0,-.102,-.043],.009,.008,6);
      // Tres bobinas de cerámica turquesa, chapa ranurada y miras dobles.
      eje(tinta,-.327,.062,.354);
      for(const z of [-.196,-.278,-.36,-.442]){
        eje(acero,z,.071,.05);
        for(let i=0;i<14;i++){
          const a=i*Math.PI/7;
          s.box(tinta,[Math.sin(a)*.071,.043+Math.cos(a)*.071,z],[.011,.003,.032],[0,0,-a]);
        }
      }
      for(const z of [-.237,-.319,-.401]){
        eje(sombra,z,.089,.031);
        eje(0x00d3c8,z,.093,.021);
        eje(0x82fff0,z+.003,.094,.009);
      }
      for(const z of [-.164,-.468]){
        eje(tinta,z,.099,.034,.043,12);
        eje(naranja,z,.101,.027,.043,12);
        eje(laton,z+.01,.102,.005,.043,12);
        s.box(tinta,[0,.149,z],[.069,.023,.043]);
        s.box(crema,[0,.159,z],[.023,.008,.032]);
        for(const lado of [-1,1])s.box(acero,[.024*lado,.168,z],[.011,.034,.036],[0,0,-lado*.13]);
      }
      eje(acero,-.498,.075,.031);eje(tinta,-.517,.056,.012);eje(0x44f8dd,-.525,.038,.006);
      for(const lado of [-1,1]){
        s.box(naranja,[lado*.085,.011,-.232],[.032,.044,.18]);
        s.box(tinta,[lado*.101,.005,-.238],[.007,.056,.138]);
        s.box(acero,[lado*.106,.005,-.238],[.008,.051,.131]);
        for(let i=0;i<4;i++)s.box(tinta,[lado*.111,.004,-.196-i*.027],[.004,.034,.013],[.12,0,0]);
        s.box(naranja,[lado*.085,.011,.029],[.032,.038,.126]);
        s.beam(naranja,[lado*.085,.012,.09],[lado*.06,-.02,.101],.018,.013);
        s.beam(tinta,[lado*.082,.042,-.074],[lado*.11,.042,-.074],.025,.021,10);
        s.beam(laton,[lado*.107,.042,-.074],[lado*.124,.042,-.074],.019,.016,8);
        const spline=new CatmullRomCurve3([new Vector3(lado*.12,.042,-.074),new Vector3(lado*.147,.021,-.077),
          new Vector3(lado*.142,-.024,-.081),new Vector3(lado*.096,-.042,-.084),new Vector3(lado*.065,-.028,-.085)]);
        s.shape(new TubeGeometry(spline,14,.009,7,false),naranja,[0,0,0],[1,1,1]);
      }
      s.cylinder(tinta,punto(0,0,-.014),radio+.016,radio+.019,.044,28,[inclinacion,0,0]);
      s.cylinder(laton,punto(0,0,.007),radio+.012,radio+.015,.014,32,[inclinacion,0,0]);
      s.cylinder(sombra,punto(0,0,.011),radio+.003,radio+.004,.007,32,[inclinacion,0,0]);
      s.cylinder(crema,punto(0,0,.013),radio,radio,.005,32,[inclinacion,0,0]);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,u=Math.sin(a)*.075,v=-Math.cos(a)*.075;
        s.cylinder(tinta,punto(u,v,.015),.0058,.0066,.004,9,[inclinacion,0,0]);
        s.cylinder(acero,punto(u,v,.018),.0042,.0042,.003,8,[inclinacion,0,0]);
        s.beam(tinta,punto(u-.0024,v+.0024,.0198),punto(u+.0024,v-.0024,.0198),.0008);
      }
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
      arco(-1.22,.49,.050,.0158,.004,0x337b7e,7);
      arco(.58,1.14,.050,.0158,.004,0xc45c44,3);
      // La marca de taller queda por debajo de la aguja a lo largo de su recorrido.
      s.beam(sombra,punto(-.022,.031,.014),punto(.022,.031,.014),.003,.003,4);
      for(const z of [-.077,-.107,-.137])
        s.beam(0x293f47,[-.068,.044,z],[-.081,.010,z+.010],.006,.008,5);
      for(let i=0;i<5;i++){
        const a=-.98+i*.49,u=Math.sin(a),v=-Math.cos(a);
        s.beam(i===4?0xb14231:sombra,punto(u*.046,v*.046,.0165),punto(u*.058,v*.058,.0165),.0025,.0025,4);
      }
    },esmalte);
    this.rotation.set(.078,.156,0);
    this.aguja=batch('fps-instrumento-indice',s=>{
      s.beam(0xb72d20,[0,0,0],[0,0,-.051],.005,.0028,5);
      s.cylinder(0x263336,[0,.002,0],.01,.01,.006,8);
    },undefined,true);
    const esfera=new Group();esfera.position.set(...punto(0,.01,.024));esfera.rotation.x=inclinacion;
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
    this.position.set(-.011-.067*margen,.020+.017*margen,-.031);
  }
  confirmarPulso(){this.pulso=1;}
  actualizar(dt:number,reducido:boolean){
    this.pulso*=Math.exp(-8*Math.max(0,Math.min(dt,.1)));
    this.aguja.rotation.y=.72-this.pulso*(reducido?.33:1.55);
  }
}
