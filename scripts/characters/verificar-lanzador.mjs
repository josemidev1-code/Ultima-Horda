import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
test('las dos pieles públicas del lanzador conservan índices de hueso y seis clips',()=>{
 const glb=(ruta)=>{const b=readFileSync(ruta);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());};
 const a=glb('public/models/lanzador.glb'),b=glb('public/models/lod/lanzador.glb');
 for(const skin of [a,b]){
  assert.equal(skin.meshes.length,1);assert.equal(skin.meshes[0].primitives.length,1);
  assert.deepEqual(skin.animations.map(x=>x.name).sort(),['Attack','Die','Hit','Idle','Run','Walk']);
 }
 assert.deepEqual(a.skins[0].joints.map(i=>a.nodes[i].name),b.skins[0].joints.map(i=>b.nodes[i].name));
 assert.equal(a.accessors[a.meshes[0].primitives[0].indices].count/3,2652);
 assert.equal(b.accessors[b.meshes[0].primitives[0].indices].count/3,1176);
});
test('el vestuario no altera huesos, bind ni muestras de los clips del Rebotador',()=>{
 const leer=ruta=>{const b=readFileSync(ruta),n=b.readUInt32LE(12);return [JSON.parse(b.subarray(20,20+n)),b.subarray(28+n)];};
 for(const lod of ['','lod/']){
  const [a,ab]=leer('scripts/characters/propuestas/rebotador/'+lod+'rebotador.glb');
  const [b,bb]=leer('public/models/'+lod+'lanzador.glb');
  for(const key of ['nodes','skins','animations'])assert.deepEqual(a[key],b[key]);
  const ids=new Set([a.skins[0].inverseBindMatrices,...a.animations.flatMap(c=>c.samplers.flatMap(s=>[s.input,s.output]))]);
  for(const i of ids){const va=a.bufferViews[a.accessors[i].bufferView],vb=b.bufferViews[b.accessors[i].bufferView];
   assert.deepEqual(ab.subarray(va.byteOffset,va.byteOffset+va.byteLength),bb.subarray(vb.byteOffset,vb.byteOffset+vb.byteLength));}
 }
});
