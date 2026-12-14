// npm ci, then node scripts/characters/extract.mjs: read the real original sculptures,
// build weighted Blender armatures, export six reproducible glTF 2.0 models.
import { createServer } from 'vite';
import { Vector3 } from 'three';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'horda-rig-')), out=resolve('public/models');
mkdirSync(out,{recursive:true});
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
  const {makeZombie,makePlayer}=await server.ssrLoadModule('/src/render/models.ts');
  const {zombieProfiles}=await server.ssrLoadModule('/src/render/zombieSculpt.ts');
  const cast=['comun','corredor','bruto','hinchado','operador-0','operador-1'];
  const subset=process.argv.slice(2);
  if(subset.some(n=>!cast.includes(n))) throw new Error('Arquetipo desconocido: '+subset.join(', '));
  for(const name of (subset.length?subset:cast)){
    const player=name.startsWith('operador'), slot=name.endsWith('1')?1:0;
    const r=player?makePlayer(slot):makeZombie(name,0);
    const root=player?r:r.group, chest=player?r.upper:r.torso;
    root.updateMatrixWorld(true);
    const bones=[], parts=[];
    const pt=(o,xyz=[0,0,0])=>new Vector3(...xyz).applyMatrix4(o.matrixWorld).toArray();
    const add=(name,parent,start,end)=>bones.push({name,parent,start,end});
    add('Hips',null,[0,0,0],[0,.16,0]);
    add('Chest','Hips',pt(chest),pt(r.head));
    add('Head','Chest',pt(r.head),pt(r.head,[0,.2,0]));
    const regions=new Map([[chest,['Chest']],[r.head,['Head']]]);
    for(const [suffix,side,leg,arm] of [['L',1,r.legL,r.armL],['R',-1,r.legR,r.armR]]){
      const legLen=leg.position.y, zp=player?null:zombieProfiles[name];
      const knee=[name==='corredor'?.075:.03,-legLen*.52,0], ankle=[.01,-legLen+.04,0];
      const elbow=player?[.15,-.105,-side*.027]:[zp.arm[0]*.48,-zp.arm[1]*(name==='corredor'?1.14:.62),side*zp.arm[1]*.09];
      const hand=player?[.37,-.115,-side*.12]:[zp.arm[0]*.95,elbow[1]*.29,side*zp.arm[1]*.17];
      add('Thigh'+suffix,'Hips',pt(leg),pt(leg,knee)); add('Shin'+suffix,'Thigh'+suffix,pt(leg,knee),pt(leg,ankle));
      add('Arm'+suffix,'Chest',pt(arm),pt(arm,elbow)); add('Forearm'+suffix,'Arm'+suffix,pt(arm,elbow),pt(arm,hand));
      regions.set(leg,['Thigh'+suffix,'Shin'+suffix,leg,ankle,.52]);
      regions.set(arm,['Arm'+suffix,'Forearm'+suffix,arm,hand,player?.40:.5]);
    }
    const p=new Vector3(), n=new Vector3(), q=new Vector3(); const rounded=a=>a.map(v=>+v.toFixed(5));
    root.traverse(o=>{
      if(!o.isMesh||o===r.groundMark)return;
      let ancestor=o;while(ancestor&&!regions.has(ancestor))ancestor=ancestor.parent;
      if(!ancestor)return;
      const [prox,dist,pivot,end,hinge]=regions.get(ancestor), pos=o.geometry.attributes.position, color=o.geometry.attributes.color, normal=o.geometry.attributes.normal;
      const vertices=[],faces=[],seen=new Map(),index=o.geometry.index;
      const endLen=end?end.reduce((s,v)=>s+v*v,0):1;
      for(let j=0;j<(index?.count??pos.count);j++){
        const vi=index?index.getX(j):j;
        p.fromBufferAttribute(pos,vi).applyMatrix4(o.matrixWorld);
        n.fromBufferAttribute(normal,vi).transformDirection(o.matrixWorld);
        let weight=0;
        if(dist){
          pivot.worldToLocal(q.copy(p));
          const u=Math.max(0,Math.min(1,((q.x*end[0]+q.y*end[1]+q.z*end[2])/endLen-hinge+.13)/.26));
          weight=u*u*(3-2*u);
        }
        const data=rounded([...p.toArray(),...n.toArray(),color?.getX(vi)??1,color?.getY(vi)??1,color?.getZ(vi)??1,weight]);
        const key=data.join(','); let id=seen.get(key);
        if(id===undefined){id=vertices.length;seen.set(key,id);vertices.push(data);}
        faces.push(id);
      }
      parts.push({prox,dist,vertices,faces});
    });
    writeFileSync(join(dir,name+'.json'),JSON.stringify({name,bones,parts}));
  }
  execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','--python-exit-code','1','--python',resolve('scripts/characters/rig.py'),'--',dir,out],{stdio:'inherit'});
} finally { await server.close(); rmSync(dir,{recursive:true,force:true}); }
