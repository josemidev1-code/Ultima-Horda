// Escultura procedural original del proyecto, sin texturas ni modelos externos.
// +Z es el frente. La simulación suministra estado y tiempo; aquí no se decide nada.
import { Group, LatheGeometry, Vector2, Vector3 } from 'three';
import { batch, type Sculpture } from '../../src/render/modelBatch';

type Estado = 'espera'|'aviso'|'corte'|'marcha';
const lona=0x456367, sombra=0x293f4c, cuero=0x805740, cobre=0xbc7951,
  ocre=0xeaa24f, banda=0xf4d899, hierro=0x586776, piel=0xc98766;
function torno(m:Sculpture,color:number,filas:number[][],pos:[number,number,number],escala:[number,number,number]){
  m.shape(new LatheGeometry(filas.map(([y,r])=>new Vector2(r,y)),10),color,pos,escala);
}

export function crearSenalero() {
  const objeto=new Group(), hombro=new Group(), palanca=new Group(), antebrazo=new Group();
  objeto.name='Guardaagujas · señalero';hombro.position.set(.235,1.245,.02);
  palanca.position.set(-.347,.41,.235);
  objeto.add(batch('guardavia-uniforme-v1',s=>{
    // Botas de puntera gastada y pantalones anchos sobre polainas.
    for(const l of [-1,1]){
      const x=l*.123,z=l*.053;
      s.beam(sombra,[x,.16,z],[x,.79,0],.099,.123,7);
      s.box(0x302f3c,[x,.046,z+.041],[.189,.085,.293]);
      s.oval(cuero,[x,.126,z+.04],[.196,.177,.291]);
      s.beam(0x675446,[x,.12,z],[x,.32,z*.70],.096,.088,7);
      s.beam(0xb78d64,[x,.23,z],[x,.269,z*.87],.097,.095,7);
    }
    torno(s,lona,[[0,.03],[.025,.20],[.16,.192],[.36,.222],[.475,.248],[.51,.151]], [0,.785,0],[1,.99,.75]);
    torno(s,cuero,[[0,.194],[.051,.20]], [0,.872,0],[1,1,.77]);
    for(const l of [-1,1]){
      s.beam(ocre,[l*.197,1.24,.037],[l*.101,.952,.142],.073,.052,5);
      s.beam(banda,[l*.147,1.10,.131],[l*.121,1.02,.148],.060,.054,5);
    }
    s.box(0x7d5842,[.164,.851,.065],[.138,.141,.129],[0,.24,.13]);
    s.box(cobre,[.164,.884,.133],[.139,.05,.024],[0,.24,.13]);
    // Pañuelo anudado, mejillas, bigote y visera de chapa.
    s.oval(0x995146,[0,1.293,.015],[.28,.116,.242]);
    torno(s,piel,[[0,.055],[.04,.101],[.12,.141],[.228,.134],[.253,.09]], [0,1.302,.02],[1,1,.90]);
    s.oval(0xb47658,[0,1.43,.152],[.068,.076,.061]);
    s.oval(0x583f3b,[-.010,1.397,.144],[.112,.040,.026]);
    for(const x of [-.057,.057]){
      s.box(0x312f39,[x,1.471,.134],[.043,.021,.022],[0,x,0]);
      s.beam(0x56434a,[x-.025,1.495,.129],[x+.022,1.502,.127],.012,.013);
    }
    torno(s,ocre,[[0,.165],[.027,.158],[.108,.116],[.143,.047],[.145,0]], [0,1.526,.004],[1,1,.94]);
    s.oval(0xd38c48,[0,1.536,.047],[.384,.049,.374]);
    s.beam(banda,[0,1.664,-.049],[0,1.667,.062],.029,.025,5);
    // Manga con puño ancho: el antebrazo gira después hacia la empuñadura.
    s.beam(lona,[-.207,1.232,0],[-.293,1.027,.052],.092,.075,7);
    s.beam(hierro,[-.423,.38,.237],[-.265,.38,.237],.084,.084,8);
  }),hombro,palanca,antebrazo);
  antebrazo.position.set(-.293,1.027,.052);
  antebrazo.add(batch('guardavia-manga-v1',s=>{
    s.beam(lona,[0,0,0],[0,.170,0],.075,.060,7);
    s.beam(ocre,[0,.15,0],[0,.179,0],.064,.065,7);
  }));
  const eje=new Vector3(0,1,0), llegada=new Vector3();
  hombro.add(batch('guardavia-farol-v1',s=>{
    s.beam(lona,[0,0,0],[.104,-.172,.043],.087,.071,7);
    s.beam(lona,[.104,-.172,.043],[.192,-.209,.146],.071,.058,7);
    s.beam(ocre,[.155,-.197,.103],[.181,-.205,.133],.067,.064,7);
    s.oval(cuero,[.211,-.201,.164],[.118,.117,.127]);
    // Farol de maniobras con lente ámbar fija y dos estribos de acero.
    for(const x of [.164,.276])s.beam(hierro,[.22,-.207,.182],[x,-.274,.183],.014,.016,5);
    s.cylinder(sombra,[.22,-.288,.183],.095,.079,.049,8);
    s.cylinder(0xffc97a,[.22,-.365,.183],.074,.065,.115,8);
    for(const x of [.145,.295])s.beam(hierro,[x,-.288,.183],[x,-.422,.183],.013,.013,5);
    s.cylinder(cobre,[.22,-.435,.183],.080,.087,.042,8);
  }));
  palanca.add(batch('guardavia-manivela-v1',s=>{
    s.beam(hierro,[0,0,0],[0,.512,0],.04,.020,6);
    s.beam(cuero,[-.061,.547,0],[.064,.547,0],.031,.031,7);
    s.oval(cuero,[.016,.547,0],[.125,.103,.119]);
  }));
  const posar=(estado:Estado,tiempo:number)=>{
    const t=Number.isFinite(tiempo)?tiempo:0;
    hombro.rotation.z=estado==='aviso'?1.53:estado==='corte'?.52:estado==='marcha'?.28:0;
    hombro.rotation.x=estado==='aviso'?-.24:estado==='corte'?-.12:0;
    palanca.rotation.x=estado==='corte'||estado==='marcha'?.29:estado==='aviso'?-.15:0;
    llegada.set(.016,.547,0).applyEuler(palanca.rotation).add(palanca.position).sub(antebrazo.position);
    antebrazo.scale.y=llegada.length()/.205;
    antebrazo.quaternion.setFromUnitVectors(eje,llegada.normalize());
    hombro.rotation.z+=.015*Math.sin(t*2.5);
  };
  posar('espera',0);
  return {objeto,posar,dispose:()=>objeto.removeFromParent()};
}
