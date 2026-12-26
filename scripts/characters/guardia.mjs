// Ampliación no destructiva de los cinco personajes Blender originales.
// La fuente es la revisión inicial del proyecto o la carpeta de respaldo indicada.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {farero} from './farero.mjs';
const night=0x202136, steel=0x4e5870, edge=0x97a4b7, gold=0xffac20, amber=0xffcd38, orange=0xf87917,
  warm=0xffef94, jade=0x3bf6ef, white=0xfff9d5, plum=0x522854, leather=0x5b3832, lime=0xd7ff21;
const up=new T.Vector3(0,1,0);
function equip(k,far,jefe=false){
  const file=(far?'lod/':'')+k+'.glb';
  const data=process.argv[2]?readFileSync(process.argv[2]+'/'+file):execFileSync('git',['show','f2fc4b8:public/models/'+file]);
  const end=20+data.readUInt32LE(12);
  const doc=JSON.parse(data.subarray(20,end));
  const binary=data.subarray(end+8);
  const prim=doc.meshes[0].primitives[0];
  const chunks=doc.bufferViews.map(v=>binary.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));
  const ids={...prim.attributes,indices:prim.indices};
  const arrays={};
  const types={5126:Float32Array,5121:Uint8Array,5123:Uint16Array};
  for(const [key,i] of Object.entries(ids)){
    const a=doc.accessors[i],b=chunks[a.bufferView];
    if(a.byteOffset||doc.bufferViews[a.bufferView].byteStride)throw Error('Datos intercalados');
    arrays[key]=Array.from(new types[a.componentType](b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)));
  }
  const {POSITION:p,NORMAL:n,COLOR_0:c,JOINTS_0:j,WEIGHTS_0:w,indices}=arrays;
  if(doc.nodes[doc.skins[0].joints[2]].name!=='Head'||p.length!==c.length)throw Error(file);
  // Contraste local entre tela y piel. Sin texturas externas ni segundo material.
  const paleta={'90d253':0x97dc48,'ffefb5':0xffcb42,'ffedb5':0xffc937,'d3a44e':0xedac32,
    'd89043':0xff9918,'bd4f9d':0xc04398,'ff8a66':0xf65c48,'87314b':0xbc263f,'77a99a':0x65bca9,
    'ffde86':0xffcb43,'327c75':0x167a81,'20515b':0x13485f,'d57339':0xfa6b19,'293d4d':0x263855};
  for(let i=0;i<c.length;i+=3){
    const init=new T.Color().fromArray(c,i);
    const nuevo=paleta[init.getHexString()];
    if(nuevo)init.setHex(nuevo);
    init.multiplyScalar(.79+.21*Math.min(1,p[i+1]*1.3)).toArray(c,i);
  }
  let bone=1;
  function add(g,pos,tint,q=new T.Quaternion()){
    g.applyQuaternion(q).translate(...pos);
    const vs=g.attributes.position,ns=g.attributes.normal,start=p.length/3;
    const col=new T.Color(tint);
    for(let i=0;i<vs.count;i++){
      p.push(vs.getX(i),vs.getY(i),vs.getZ(i));n.push(ns.getX(i),ns.getY(i),ns.getZ(i));
      c.push(col.r,col.g,col.b);j.push(bone,0,0,0);w.push(1,0,0,0);
    }
    for(let i=0;i<(g.index?.count??vs.count);i++)indices.push(start+(g.index?g.index.getX(i):i));
    g.dispose();
  }
  function box(pos,dims,color,rot=[0,0,0]){
    add(new T.BoxGeometry(...dims),pos,color,new T.Quaternion().setFromEuler(new T.Euler(...rot)));
  }
  function bar(a,b,r,color,r2=r,sides=8){
    const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va);
    add(new T.CylinderGeometry(r2,r,dir.length(),far?4:sides),va.lerp(vb,.5).toArray(),color,
      new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  const disc=(x,y,z,r,h,color)=>bar([x,y,z],[x+h,y,z],r,color);
  if(k==='comun'){
    bone=2;
    for(const d of [-1,1]){
      bar([.13,1.103,.14*d],[.13,1.103,.243*d],.111,orange);
      if(far)continue;
      bar([.13,1.103,.13*d],[.13,1.103,.188*d],.125,night);
      bar([.13,1.103,.243*d],[.13,1.103,.258*d],.077,gold);
      bar([.13,1.103,.258*d],[.13,1.103,.268*d],.049,leather);
      bar([.123,1.19,.196*d],[.12,1.353,.15*d],.024,steel);
      bar([.12,1.353,.15*d],[.12,1.395,0],.024,orange);
    }
    bar([.124,1.146,.23],[.052,1.488,.26],.015,night,.009);
    bar([.052,1.476,.26],[.052,1.515,.26],.027,amber);
    if(!far){
      bar([.17,1.08,-.228],[.414,.982,-.184],.012,night);
      bar([.414,.982,-.184],[.45,.976,-.144],.012,steel);
      bar([.45,.976,-.144],[.46,.976,-.094],.024,orange);
      bone=1;
      for(const d of [-1,1])box([.205,.54,.088*d],[.036,.05,.04],gold);
      box([.246,.527,0],[.041,.097,.124],gold);
      box([.269,.527,0],[.015,.057,.085],leather);
      for(const d of [-1,1]){
        box([.251,.79,d*.122],[.051,.063,.071],gold);
        box([.279,.792,d*.122],[.01,.028,.046],night);
        bone=d>0?8:10;
        box([.193,.061,.113*d],[.193,.069,.178],night);
        box([.173,.116,.113*d],[.05,.036,.158],gold);
        bone=1;
      }
    }
  }
  if(k==='corredor'){
    bone=2;
    box([.403,1.09,0],[.313,.057,.292],orange,[0,0,-.076]);
    box([.583,1.084,0],[.154,.021,.31],gold,[0,0,-.065]);
    if(!far){
      box([.522,1.103,0],[.103,.064,.305],gold);
      for(const d of [-1,1])box([.576,1.104,d*.054],[.01,.054,.021],white,[.34,0,0]);
      for(let i=0;i<3;i++)box([.621,.881,.03*(i-1)],[.016,.016,.018],white);
    }
    bone=1;
    bar([.246,.84,0],[.232,.936,0],.152,orange,.163);
    if(!far)bar([.251,.852,0],[.251,.89,0],.161,amber,.167);
    for(const d of [-1,1]){
      const z=d*.132;
      bar([.19,.9,z],[-.152,1+d*.062,z*1.22],.053,amber,.041,4);
      bar([-.152,1+d*.062,z*1.22],[-.382,1+d*.132,z*1.55],.041,gold,.061,4);
      bar([-.382,1+d*.132,z*1.55],[-.594,1.05+d*.138,z*1.71],.061,amber,.009,4);
      if(!far){
        bone=d>0?8:10;
        box([.178,.046,d*.094],[.15,.044,.138],white);
        for(const x of [.106,.159])box([x,.083,d*.094],[.026,.061,.136],warm,[0,0,.36]);
        bone=1;
      }
    }
    if(!far){
      box([.014,.936,.211],[.148,.104,.041],white,[0,0,.32]);
      box([.035,.922,.234],[.138,.102,.018],0xfed091,[0,0,-.12]);
      box([.03,.808,.269],[.07,.049,.015],gold);
    }
  }
  if(k==='bruto'){
    for(const [x,y,z,dx,dy,dz] of [[.139,1.446,.486,.058,.222,.08],[.25,1.313,.604,.102,.155,.171],[.357,1.303,.363,.173,.166,.029]]){
      const a=[x,y,z],b=[x+dx,y+dy,z+dz];
      bar(a,b,.105,steel,.005,6);
      if(!far)bar(a,[x+dx*.22,y+dy*.22,z+dz*.22],.125,night,.107,8);
    }
    if(!jefe){
      bone=2;
      bar([.524,1.548,0],[.524,1.623,0],.157,night,.133);
      bar([.524,1.615,0],[.524,1.795,0],.109,amber,.103);
      bar([.524,1.789,0],[.524,1.871,0],.15,leather,.022);
      if(!far){
        for(const d of [-1,1])for(const e of [-1,1]){
          bar([.524+.075*e,1.616,.075*d],[.524+.075*e,1.79,.075*d],.014,night,.014,4);
        }
        bar([.524,1.843,0],[.524,1.883,0],.043,gold);
        bone=1;
        for(const d of [-1,1])bar([.189,1.18,d*.31],[.438,.688,.013],.038,orange,.027,6);
        bar([.438,.495,0],[.438,.55,0],.121,night);
        bar([.438,.55,0],[.438,.697,0],.089,warm);
        bar([.438,.694,0],[.438,.756,0],.113,leather,.021);
      }
    }
    for(const d of [-1,1]){
      bone=d>0?4:6;
      bar([.154,.548,d*.478],[.147,.737,d*.478],.168,night,.183);
      bar([.154,.508,d*.478],[.154,.577,d*.478],.175,orange);
      if(far)continue;
      for(let i=-1;i<=1;i++){
        box([.302,.44,d*.478+i*.078],[.09,.106,.066],steel,[0,0,-.15]);
        box([.353,.453,d*.478+i*.078],[.017,.063,.045],edge);
        disc(.32,.54,d*.478+i*.073,.018,.019,amber);
      }
    }
  }
  if(k==='hinchado'){
    bone=2;
    disc(.299,1.016,0,.101,.103,night);
    if(!far){disc(.391,1.016,0,.058,.033,steel);disc(.413,1.016,0,.029,.017,gold);}
    for(const d of [-1,1]){
      disc(.272,.999,.122*d,.081,.132,plum);
      if(far)continue;
      disc(.401,.999,.122*d,.058,.012,night);
      for(let i=-1;i<=1;i++)box([.416,.999+i*.023,d*.122],[.009,.008,.077],0x8c4c76);
      bar([.127,1.111,.182*d],[.312,1.031,.147*d],.017,leather);
    }
    bone=1;
    for(const d of [-1,1]){
      const z=.153*d;
      bar([-.348,.476,z],[-.348,1.089,z],.135,0xbce42a,.119);
      if(!far){
        for(const h of [.516,.828,1.019])bar([-.348,h,z],[-.348,h+.044,z],.138,steel);
        bar([-.348,1.087,z],[-.348,1.141,z],.112,lime,.051);
        bar([.09,.942,.217*d],[.415,.763,.234*d],.038,night,.035,5);
        bar([.415,.763,.234*d],[.523,.614,.216*d],.035,leather,.035,5);
        box([.392,.803,d*.225],[.069,.05,.095],gold,[0,0,-.41]);
      }
    }
    bar([.526,.611,-.217],[.526,.611,.217],.11,lime);
    for(const d of [-1,1])bar([.526,.611,.19*d],[.526,.611,.25*d],.127,night);
    if(!far){
      for(let i=-1;i<=1;i++)box([.636,.606,i*.085],[.012,.108,.043],night,[.54,0,0]);
      box([.632,.656,0],[.012,.012,.33],white);
      disc(-.359,1.177,.151,.078,.074,steel);
      disc(-.283,1.177,.151,.057,.008,white);
      box([-.271,1.187,.15],[.01,.077,.01],leather,[.52,0,0]);
    }
  }
  if(k==='lanzador'){
    bone=2;
    disc(.313,.958,0,.079,.076,night);
    disc(.385,.958,0,.059,.022,amber);
    if(!far){
      disc(.405,.958,0,.041,.009,white);
      for(const d of [-1,1]){
        box([.348,.846,d*.066],[.04,.082,.117],gold,[0,d*.22,0]);
        box([.37,.846,d*.066],[.02,.051,.092],0x814522,[0,d*.22,0]);
        box([.385,.861,d*.066],[.011,.012,.067],warm,[0,d*.22,0]);
      }
      for(const z of [-.025,.014,.049])box([.368,.79,z],[.013,.018,.021],white);
    }
    bone=1;
    box([-.26,.648,0],[.202,.367,.411],orange);
    bar([-.233,.798,.132],[-.317,1.126,.163],.019,night,.012);
    bar([-.317,1.105,.163],[-.317,1.149,.163],.037,gold);
    for(const d of [-1,1]){
      if(!far){
        box([-.362,.682,d*.089],[.021,.18,.13],night);
        for(const y of [.637,.686,.735])box([-.376,y,d*.089],[.023,.018,.083],jade);
      }
      bone=d>0?4:6;
      const z=d*.362;
      bar([.216,.256,z],[.27,.241,z],.135,night,.127);
      disc(.259,.249,z,.084,.079,jade);
      if(!far){
        disc(.337,.249,z,.061,.018,steel);
        disc(.351,.249,z,.041,.01,jade);
        bar([.136,.354,z],[.152,.305,z],.123,orange,.127);
        for(let i=-1;i<=1;i++)box([.287,.155,z+.061*i],[.091,.058,.047],edge,[0,0,-.21]);
      }
      bone=1;
    }
  }
  if(jefe){
    farero({far,box,bar,disc,add,hueso:n=>bone=n});
    doc.meshes[0].name='El_Farero';
    doc.asset.generator='La Ultima Horda · El Farero';
  }
  if(p.length/3>65535)throw Error('Demasiados vértices');
  for(const [key,i] of Object.entries(ids)){
    const a=doc.accessors[i],arr=new types[a.componentType](arrays[key]);
    a.count=arr.length/({VEC4:4,VEC3:3,SCALAR:1}[a.type]);
    chunks[a.bufferView]=Buffer.from(arr.buffer);
    for(const prop of ['min','max'])if(a[prop]){
      const len=a[prop].length;
      a[prop]=a[prop].map((_,v)=>Math[prop](...arr.filter((_,i)=>i%len===v)));
    }
  }
  const parts=[];let len=0;
  for(const [i,chunk] of chunks.entries()){
    const pad=Buffer.alloc((4-len%4)%4);len+=pad.length;
    Object.assign(doc.bufferViews[i],{byteOffset:len,byteLength:chunk.length});
    parts.push(pad,chunk);len+=chunk.length;
  }
  doc.buffers[0].byteLength=len;
  parts.push(Buffer.alloc((4-len%4)%4));
  const bin=Buffer.concat(parts);
  const raw=Buffer.from(JSON.stringify(doc));
  const json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
  const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
  const out=Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+json.length+bin.length),u32(json.length),Buffer.from('JSON'),json,u32(bin.length),Buffer.from('BIN\0'),bin]);
  const destino=jefe?file.replace('bruto','farero'):file;
  writeFileSync('public/models/'+destino,out);
  console.log(destino,indices.length/3,out.length);
}
if(!process.env.SOLO_FARERO)for(const k of ['comun','corredor','bruto','hinchado','lanzador'])for(const far of [false,true])equip(k,far);
for(const far of [false,true])equip('bruto',far,true);