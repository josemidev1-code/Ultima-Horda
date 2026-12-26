// Adorno del jefe sobre los once huesos de la escultura original. Cada pieza se integra en la malla.
import * as T from 'three';
const oro=0xffac20,ambar=0xffdb53,resalto=0xffef99,cobre=0xc35e19,oscuro=0x1d172e,
   hierro=0x34304c, acero=0x65657c, carmin=0xc31a3a, rojo=0xf0372a, granate=0x781138;
export function farero({far,box,bar,disc,add,hueso}){
  const c=(x,y,z,r,h,col,top=r,n=12)=>bar([x,y,z],[x,y+h,z],r,col,top,n);
  const elipse=(x,y,z,a,b,d,tint,detalle=1,rot=[0,0,0])=>{
    const mesh=new T.IcosahedronGeometry(1,far?0:detalle);mesh.scale(a,b,d);
    add(mesh,[x,y,z],tint,new T.Quaternion().setFromEuler(new T.Euler(...rot)));
  };
  const circulo=(x,y,z,r,d,col,rot=[0,Math.PI/2,0])=>{
    add(new T.TorusGeometry(r,d,far?3:5,far?8:16),[x,y,z],col,new T.Quaternion().setFromEuler(new T.Euler(...rot)));
  };
  // Corona, almenas de oro, cristales, bridas y remate. El faro gira con la mirada.
  hueso(2);
  const X=.52;
  c(X,1.492,0,.275,.093,oscuro,.264);
  c(X,1.524,0,.279,.043,cobre,.296);
  c(X,1.562,0,.296,.019,ambar,.302);
  c(X,1.57,0,.254,.082,hierro,.225);
  c(X,1.623,0,.232,.029,oro,.223);
  c(X,1.643,0,.177,.244,ambar,.159);
  c(X,1.674,0,.179,.146,resalto,.17);
  c(X,1.862,0,.205,.034,oscuro,.21);
  c(X,1.891,0,.221,.031,oro,.216);
  c(X,1.917,0,.206,.083,hierro,.046);
  c(X,1.982,0,.081,.034,oro,.078);
  c(X,2.008,0,.045,.066,carmin,.064,6);
  c(X,2.07,0,.068,.071,rojo,.004,6);
  if(!far)bar([X+.062,2.072,.013],[X+.028,2.113,.022],.008,0xffbf94,.003,4);
  for(let i=0;i<10;i++){
    const a=2*Math.PI*i/10,cs=Math.cos(a),sn=Math.sin(a);
    const v=(r,y)=>[X+cs*r,y,sn*r];
    bar(v(.266,1.563),v(.319,1.68),.044,oro,.002,5);
    if(!far)bar(v(.286,1.546),v(.304,1.546),.016,ambar,.012,6);
  }
  for(let i=0;i<6;i++){
    const a=2*Math.PI*(i+.5)/6,cs=Math.cos(a),sn=Math.sin(a),cos2=Math.cos(a+Math.PI/3),sin2=Math.sin(a+Math.PI/3);
    bar([X+.177*cs,1.64,.177*sn],[X+.162*cs,1.875,.162*sn],.021,cobre,.017,5);
    if(far)continue;
    for(const dir of [1,-1]){
      bar([X+.202*cs,1.764+dir*.095,.202*sn],[X+.202*cos2,1.764-dir*.095,.202*sin2],.009,oro,.008,4);
    }
    bar([X+.174*cs,1.91,.174*sn],[X+.195*cs,1.97,.195*sn],.031,ambar,.002,5);
  }
  if(!far){
    circulo(X,1.709,0,.219,.009,oro,[Math.PI/2,0,0]);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;bar([X+.214*Math.cos(a),1.652,.214*Math.sin(a)],[X+.219*Math.cos(a),1.709,.219*Math.sin(a)],.007,oro,.007,4);
    }
  }
  // Lente de buzo y reflejos para reconocer la cabeza incluso a plena luz.
  disc(.959,1.324,.118,.165,.052,0xb8611f);
  disc(.99,1.324,.118,.154,.034,ambar);
  disc(1.018,1.324,.118,.132,.022,0x123947);
  disc(1.036,1.324,.118,.112,.014,0x12a6ba);
  elipse(1.045,1.324,.118,.038,.1,.1,0x32f6ee);
  if(!far){
    elipse(1.079,1.376,.151,.012,.021,.028,0xeaffff);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;disc(1.021,1.324+.146*Math.cos(a),.118+.146*Math.sin(a),.012,.013,cobre);
    }
  }
  // El borde inferior del pañuelo, cinturón y ancla son solidarios con el pecho.
  hueso(1);
  elipse(.074,.573,0,.409,.079,.45,0x4c2633);
  elipse(.081,.56,0,.405,.06,.461,0x843622);
  box([.472,.515,.0],[.056,.092,.146],oro);box([.51,.515,0],[.022,.058,.099],oscuro);
  box([.516,.514,.041],[.027,.018,.052],ambar);
  for(let i=0;i<3;i++){
    const v=i*.056;
    elipse(.243+v,.89+v,.0,.308+.015*i,.115,.459-.016*i,[granate,carmin,rojo][i],1,[0,0,-.29]);
  }
  for(const d of [-1,1]){
    bar([.438,1.084,d*.349],[.591,.835,0],.075,carmin,.07,7);
    if(!far)bar([.491,1.067,d*.34],[.65,.84,0],.022,rojo,.026,6);
  }
  elipse(.575,.729,0,.086,.165,.183,granate);
  elipse(.627,.726,0,.061,.17,.184,0x471129);
  const a=.718;
  circulo(a,.865,0,.041,.018,oro);
  bar([a,.845,0],[a,.61,0],.023,oro,.027,6);
  bar([a,.788,-.073],[a,.788,.073],.021,ambar,.022,6);
  for(const d of [-1,1]){
    bar([a,.626,0],[a,.664,d*.104],.027,oro,.022,6);
    bar([a,.661,d*.10],[a,.73,d*.12],.02,oro,.013,6);
    bar([a,.69,d*.105],[a,.756,d*.124],.044,ambar,.003,4);
    if(!far)bar([a+.019,.629,0],[a+.019,.666,d*.095],.006,ambar,.005,4);
  }
  if(!far){
    // Maroma trenzada a un costado y cabo posterior.
    let prev;
    for(let i=0;i<=18;i++){
      const t=i/18,v=[.343+.187*Math.sin(t*Math.PI)+.028*t,.982-.427*t,.408-.732*t];
      if(prev)bar(prev,v,.04,i%2?cobre:oro,.039,6);
      prev=v;
    }
  }
  // Faldones de la capa. Costuras y forro recogen el rojo de la bufanda.
  for(let i=-2;i<=2;i++){
    const r=i*.13,x=-.32+.015*Math.abs(i);
    const y=.831+Math.abs(i)*.055;
    const ang=.2+i*.038;
    box([x,y,r],[.09,1.05-.135*Math.abs(i),.145],i%2?carmin:granate,[0,0,-ang]);
    bar([x-.135,y-.495+.059*Math.abs(i),r-.071],[x-.135,y-.495+.059*Math.abs(i),r+.071],.017,oro,.016,5);
    if(!far)bar([x-.075,y-.192,r-.065],[x-.095,y-.369+.05*Math.abs(i),r-.064],.011,rojo,.004,4);
  }
  if(!far){
    circulo(-.421,.92,0,.079,.018,oro);
    bar([-.438,.928,0],[-.444,.61,0],.024,oro,.028,5);
    for(const d of [-1,1]){
      bar([-.44,.634,0],[-.46,.695,.142*d],.024,oro,.017,6);
      bar([-.46,.69,.14*d],[-.453,.753,.15*d],.034,ambar,.002,5);
    }
    for(let i=0;i<8;i++){
      const t=i/8;
      bar([-.33,1.24-.51*t,.371-.745*t],[-.36,1.24-.51*(t+.125),.371-.745*(t+.125)],.03,i%2?cobre:oro,.028,5);
    }
  }
  // Hombrera corta en el lado opuesto, con un único remache cónico.
  elipse(.145,1.194,-.447,.263,.20,.245,cobre);
  elipse(.145,1.215,-.453,.266,.204,.243,oro);
  bar([.187,1.35,-.502],[.216,1.393,-.527],.107,oscuro,.098,7);
  bar([.199,1.384,-.516],[.289,1.525,-.609],.093,acero,.004,6);
  if(!far)for(const d of [-1,1])for(let i=0;i<3;i++)disc(.379,1.146+.042*i,d*(.408+i*.054),.028,.036,ambar);
  for(const d of [-1,1]){
    hueso(d>0?3:5);
    elipse(.153,.953,d*.474,.2,.24,.199,0xbe3696);
    hueso(d>0?4:6);
    c(.153,.47,d*.478,.197,.173,oscuro,.184);
    c(.153,.487,d*.478,.2,.088,oro,.194);
    c(.153,.565,d*.478,.202,.016,ambar);
    c(.153,.687,d*.478,.185,.022,acero);
    if(!far)for(let i=0;i<8;i++){
      const co=Math.cos(i*Math.PI/4),si=Math.sin(i*Math.PI/4);
      bar([.153+.192*co,.535,d*.478+.192*si],[.153+.217*co,.535,d*.478+.217*si],.019,cobre,.018,6);
    }
    hueso(d>0?8:10);
    elipse(.084,.099,d*.205,.283,.138,.18,0x422535);
    elipse(.079,.045,d*.205,.272,.05,.181,oscuro);
    if(!far){
      elipse(.084,.183,d*.205,.178,.044,.159,0x643a37);
      disc(.24,.194,d*.205,.021,.033,oro);
    }
  }
}
