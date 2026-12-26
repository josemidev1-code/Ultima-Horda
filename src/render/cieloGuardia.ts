import * as T from 'three';

// Una sola textura local para las cuatro bóvedas, también al cambiar de mapa.
// La proyección angular gira con la mirada y evita paralaje en las montañas lejanas.
let cielos: T.Texture | undefined;
const atlas:Record<string,[number,number,number,number,number,number]> = {
  emisora: [0,1,-3.36,.213,0xffdb94,0x081744],
  gasolinera:[1,1,-3.26,.17,0xffe6a3,0x7d385c],
  muelle:[0,0,1.055,.165,0xcbfafa,0x081939],
  hospital:[1,0,1.002,.215,0xfff1b3,0x022c36],
};
export function cieloGuardia(id:string){
  const [col,fila,a,b,color,fondo]=atlas[id]??atlas.emisora;
  if(!cielos){
    cielos=new T.TextureLoader().load(import.meta.env.BASE_URL+'cielos.png');
    cielos.colorSpace=T.SRGBColorSpace;
    cielos.generateMipmaps=false;
    cielos.minFilter=T.LinearFilter;
  }
  const material = new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{
      atlas:{value:cielos},origen:{value:new T.Vector2(col,fila)},
      astro:{value:new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b))},
      luz:{value:new T.Color(color)},cenit:{value:new T.Color(fondo)},
      radio:{value:id==='gasolinera'?.091:id==='muelle'?.053:.071}
    },
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*dir,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 dir;
      uniform sampler2D atlas;
      uniform vec2 origen;
      uniform vec3 astro,luz,cenit;
      uniform float radio;
      void main(){
        vec3 n=normalize(dir);
        float x=abs(fract(atan(n.z,n.x)/3.14159265+.25)*2.-1.);
        float y=asin(clamp(n.y,-1.,1.)) * 1.47+.075;
        vec2 uv=clamp(vec2(x,y),.012,.988);
        vec3 c=texture2D(atlas,(origen+uv)*.5).rgb;
        c=mix(c,cenit,smoothstep(.86,1.30,y));
        float r=distance(n,astro)/radio;
        float manchas=sin(n.z*107.+2.*sin(n.y*65.))+sin(n.y*96.+sin(n.z*180.)*1.1);
        float mancha=sin(n.z*210.+n.y*50.)*.18+manchas*.43;
        c+=luz*.35*exp(-r*r*.38);
        c=mix(c,luz*(1.1+.085*floor(mancha*1.45)),1.-smoothstep(.98,1.02,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky=new T.Mesh(new T.SphereGeometry(1,40,22),material);
  sky.frustumCulled=false;
  sky.renderOrder=10;
  sky.name='Cielo · '+id;
  sky.geometry.addEventListener('dispose',()=>material.dispose());
  return sky;
}