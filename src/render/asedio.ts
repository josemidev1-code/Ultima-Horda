import * as T from 'three';
import { FUERTE, type GameConfig, type Lado } from '../config';
import type { YardMap } from '../sim/grid';
import type { GameState, PlayerState } from '../sim/types';
import { frente, objetivoGranada, radioMina, trayectoria } from '../sim/fuerte';
import {waveBrief} from '../sim/waves';
import {armaFuerte} from './arsenal';
import {batch} from './modelBatch';

function anillo(color:number,grosor=.042,opacity=.82){
  const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false,toneMapped:false});
  const o=new T.Mesh(new T.RingGeometry(1-grosor,1,48),mat);
  o.rotation.x=-Math.PI/2;
  return o;
}
function flecha(){
  const o=batch('fort:flecha',s=>{
    for(const d of [-1,1]){
      s.box(0xff5634,[d*.33,0,0],[.92,.26,.18],[0,0,d*.66]);
      s.box(0xffcd48,[d*.33,.39,0],[.92,.16,.17],[0,0,d*.66]);
    }
  },undefined,true);return o;
}
/** Las ayudas usan la misma distancia y vuelo que la simulación. Nunca causan daño. */
export class Asedio {
  readonly root=new T.Group();
  private guia=new T.Group();
  private zona=anillo(0xffd966);
  private interior=anillo(0xfff0a8,.2);
  private mina=new T.Group();
  private centro=anillo(0x55ffbb,.084);
  private radio=anillo(0xffac20,.034,.68);
  private arco=new T.InstancedMesh(new T.IcosahedronGeometry(.056),new T.MeshBasicMaterial({color:0xffe464,toneMapped:false}),24);
  private trazo=new T.Matrix4();
  private granadas=new Map<number,T.Group>();
  private aviso=new T.Group();
  private fuego=anillo(0xff4924,.043,.94);
  private temporizador=anillo(0xffc034,.079);
  private fondo=anillo(0xff5533,1,.2);
  private faro=anillo(0xffb534,.076);
  private estrella=new T.Group();
  private marca=flecha();
  private indicador=new T.Group();
  private rumbo?:Lado;
  constructor(private cfg:GameConfig,private map:YardMap) {
    this.guia.add(this.zona,this.interior,this.arco);
    this.interior.scale.setScalar(.27);
    this.mina.add(this.centro,this.radio);
    this.centro.scale.setScalar(FUERTE.sensor);this.radio.scale.setScalar(radioMina(cfg));
    this.centro.position.y=.044;this.radio.position.y=.051;
    this.aviso.add(this.fuego,this.fondo,this.temporizador);
    this.fuego.scale.setScalar(FUERTE.radioJefe);this.fondo.scale.setScalar(FUERTE.radioJefe);
    this.aviso.visible=this.mina.visible=this.guia.visible=false;
    this.arco.frustumCulled=false;
    this.faro.scale.setScalar(.94);
    this.indicador.add(this.marca);
    this.estrella.add(batch('fort:aturdido',s=>{
      for(let j=0;j<4;j++){
        const a=Math.PI*j/2,x=Math.cos(a)*.64,z=Math.sin(a)*.64;
        for(let i=0;i<3;i++)s.box(0xffe44b,[x,0,z],[.34,.1,.1],[0,0,i*Math.PI/3]);
      }
    },undefined,true));
    this.root.add(this.aviso,this.mina,this.guia,this.faro,this.estrella,this.indicador);
  }
  predecir(p:PlayerState|undefined,aim:number,dist:number|null,cx?:number,cy?:number){
    this.guia.visible=!!p&&dist!==null;
    this.mina.visible=cx!==undefined&&cy!==undefined;
    if(cx!==undefined&&cy!==undefined)this.mina.position.set(cx+.5,0,cy+.5);
    if(!p||dist===null)return;
    const d=objetivoGranada(this.map,p,aim,dist,this.cfg.armas.granada.alcance);
    const g={id:0,x:p.x,y:p.y,...d,restante:d.vuelo};
    this.zona.scale.setScalar(this.cfg.armas.granada.radioExplosion);
    this.zona.position.set(d.tx,.049,d.ty);
    this.interior.position.copy(this.zona.position);
    for(let i=0;i<24;i++){
      const a=trayectoria(g,(i+1)/24);
      const r=.4+.65*i/24;
      this.trazo.makeScale(r,r,r).setPosition(a.x,a.altura,a.y);
      this.arco.setMatrixAt(i,this.trazo);
    }
    this.arco.instanceMatrix.needsUpdate=true;
  }
  paso(s:GameState,t:number,tactica:boolean){
    const f=s.fuerte;if(!f){this.root.visible=false;return}
    this.root.visible=true;
    const b=s.zombies.find(z=>z.id===f.jefe);
    this.faro.visible=!!b;this.estrella.visible=!!b&&f.aturdido>0;
    this.aviso.visible=!!b&&f.carga>0;
    if(b){
      this.faro.position.set(b.x,.055,b.y);
      this.estrella.position.set(b.x,3.89,b.y);
      this.estrella.rotation.y=t*3;
      this.aviso.position.set(b.x,.076,b.y);
      this.temporizador.scale.setScalar(FUERTE.radioJefe*(1-f.carga/FUERTE.cargaJefe));
      this.fondo.material.opacity=.13+.055*(1+Math.sin(t*12));
    }
    for(const g of f.granadas){
      let obj=this.granadas.get(g.id);
      if(!obj){
        obj=armaFuerte('granada');
        this.granadas.set(g.id,obj);this.root.add(obj);
        const indicador=anillo(0xffcd44,.16);
        indicador.name='sombra';this.root.add(indicador);obj.userData.sombra=indicador;
      }
      const avance=1-g.restante/g.vuelo,p=trayectoria(g,avance);
      obj.position.set(p.x,p.altura,p.y);
      obj.rotation.x=avance*Math.PI*3;
      obj.userData.sombra.position.set(p.x,.048,p.y);obj.userData.sombra.scale.setScalar(.21+.025*p.altura);
    }
    for(const [id,obj] of this.granadas)if(!f.granadas.some(g=>g.id===id)){
      this.root.remove(obj,obj.userData.sombra);
      obj.userData.sombra.geometry.dispose();obj.userData.sombra.material.dispose();this.granadas.delete(id);
    }
    this.indicador.visible=s.phase==='preparacion'||(s.phase==='oleada'&&s.spawnQueue.length>0);
    if(this.indicador.visible){
      const total=waveBrief(this.cfg,s.wave,s.players.length).total;
      const lado=frente(this.cfg.mapa,s.wave,s.phase==='preparacion'?0:Math.max(0,total-s.spawnQueue.length),total);
      if(this.rumbo!==lado){
        const puerta=this.map.gates.find(g=>g.lado===lado)!;
        const x=puerta.x+(lado==='oeste'?1:0),y=puerta.y+(lado==='norte'?1:0);
        const centro=this.map.radioCenter;
        this.indicador.position.set(x,0,y);this.indicador.rotation.y=Math.atan2(centro.x-x,centro.y-y);
        this.rumbo=lado;
      }
      this.marca.position.y=2.5+.13*Math.sin(t*4);
      this.marca.rotation.x=tactica?-.87:0;
    }
  }
  liberar(){
    for(const o of this.granadas.values())o.userData.sombra.material.dispose();
    for(const a of [this.arco,this.zona,this.interior,this.centro,this.radio,this.fuego,this.temporizador,this.fondo,this.faro])a.material.dispose();
    this.arco.dispose();
  }
}
