import * as T from 'three';

// Los shaders de Vallepino ya pintan en el espacio de la pantalla. Three,
// en cambio, deja los efectos de MeshBasicMaterial en lineal al dibujar en
// una textura. Conserva su salida sRGB antes de mezclar las transparencias.
const colorPantalla:T.Material['onBeforeCompile']=shader=>{
  if(shader.outputColorSpace!==T.LinearSRGBColorSpace)return;
  shader.fragmentShader=shader.fragmentShader.replace(
    '#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);'
  );
};

export function materialPlano(options:T.MeshBasicMaterialParameters){
  const material=new T.MeshBasicMaterial(options);
  material.onBeforeCompile=colorPantalla;
  return material;
}

class Pantalla {
  private target=new T.WebGLRenderTarget(1,1,{
    samples:0,depthBuffer:true,stencilBuffer:false,generateMipmaps:false,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  });
  private camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  private screen=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:{frame:{value:this.target.texture}},depthWrite:false,depthTest:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D frame;void main(){gl_FragColor=texelFetch(frame,ivec2(gl_FragCoord.xy),0);}'
  }));
  constructor(){
    this.screen.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3));
    this.screen.frustumCulled=false;
  }
  render(r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
    const {width,height}=r.domElement;
    this.target.setSize(width,height);
    const clear=r.autoClear,reset=r.info.autoReset;
    try{
      r.setRenderTarget(this.target);
      r.render(scene,camera);
      r.setRenderTarget(null);
      // El triángulo cubre la pantalla. Sumar su coste al de la escena.
      r.autoClear=false;r.info.autoReset=false;
      r.render(this.screen,this.camera);
    }finally{
      r.autoClear=clear;r.info.autoReset=reset;
      if(r.getRenderTarget()===this.target)r.setRenderTarget(null);
    }
  }
  dispose(){
    this.target.dispose();
    this.screen.material.dispose();
    this.screen.geometry.dispose();
  }
}

/** Evita el multisampling del contexto solo en el nivel de menor resolución. */
export class Ahorro {
  private screen?:Pantalla;
  private aa?:boolean;
  render(r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,enabled:boolean){
    if(enabled&&(this.aa??=!!r.getContextAttributes()?.antialias)){
      this.screen??=new Pantalla();
      this.screen.render(r,scene,camera);
    }else{
      if(this.screen)this.dispose();
      r.render(scene,camera);
    }
  }
  dispose(){
    this.screen?.dispose();this.screen=undefined;this.aa=undefined;
  }
}
