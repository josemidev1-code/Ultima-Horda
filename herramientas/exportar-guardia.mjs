import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
const dir=process.argv[2]??'capturas/Modelos';
await mkdir(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:43732,strictPort:true}});
await server.listen();
const browser=await chromium.launch();
try {
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:43732/',{waitUntil:'networkidle'});
  const data=await page.evaluate(async()=>{
    const {crearGuardia}=await import('/src/render/guardia.ts');
    const {PistolaDeCampo}=await import('/src/render/pistolaDeCampo.ts');
    const {GLTFExporter}=await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
    const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
    const {AnimationClip,QuaternionKeyframeTrack,AnimationMixer}=await import('/node_modules/three/build/three.module.js');
    const salida=[];
    for(const id of ['emisora','gasolinera','muelle','hospital','instrumento']){
      const modelo=crearGuardia(id);
      const root=modelo?.root??new PistolaDeCampo();
      root.position.set(0,0,0);root.rotation.set(0,0,0);
      const movil=modelo?root.children[2]:root.getObjectByName('fps-instrumento-indice');
      movil.name='Pivote_'+id;
      const tiempos=[],valores=[];
      const periodo=modelo?Math.PI*2/({emisora:.48,gasolinera:.56,muelle:1.51,hospital:1.45}[id]):1;
      for(let j=0;j<=96;j++){
        const t=periodo*j/96;
        if(modelo)modelo.animar(t);
        else {if(j===12)root.confirmarPulso();root.actualizar(1/96,false);}
        tiempos.push(t);valores.push(...movil.quaternion.toArray());
      }
      const clip=new AnimationClip(modelo?'Guardia':'Pulso',periodo,[new QuaternionKeyframeTrack(movil.name+'.quaternion',tiempos,valores)]);
      root.updateMatrixWorld(true);
      const archivo=await new GLTFExporter().parseAsync(root,{binary:true,animations:[clip],trs:true});
      const copia=await new GLTFLoader().parseAsync(archivo,'');
      const pivote=copia.scene.getObjectByName(movil.name);
      const mixer=new AnimationMixer(copia.scene);
      mixer.clipAction(copia.animations[0]).play();
      mixer.setTime(0);
      const inicial=pivote.quaternion.clone();
      mixer.setTime(periodo*.19);
      if(inicial.angleTo(pivote.quaternion)<.001)throw Error('Animación estática '+id);
      let tris=0;
      copia.scene.traverse(n=>{if(n.isMesh)tris+=(n.geometry.index??n.geometry.attributes.position).count/3});
      const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob([archivo]));});
      salida.push({id,tris,clip:copia.animations[0].name,datos:url.split(',')[1]});
    }
    return salida;
  });
  for(const {id,tris,clip,datos} of data){
    await writeFile(dir+'/'+id+'.glb',Buffer.from(datos,'base64'));
    console.log(id,Math.round(tris),'triángulos · animación verificada',clip);
  }
} finally {await browser.close();await server.close()}