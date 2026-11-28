import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {buildAnatomyModel,buildOriginalAnatomyModel,decodeAnatomyGLB,canonicalMuscle,CANONICAL_MUSCLES,MODEL_ASSET_URL,MODEL_ASSET_BYTES,MODEL_ASSET_SHA256} from '../docs/interactive-3d/model.js';

const bytes=await readFile(MODEL_ASSET_URL);
const source=decodeAnatomyGLB(bytes);
const models=await Promise.all(['a','b','c'].map(concept=>buildAnatomyModel({concept})));
const find=(model,key,side='left')=>model.meshes.find(m=>m.anatomicalKey===key&&m.side===side);
function bounds(mesh){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];mesh.positions.forEach((n,i)=>{min[i%3]=Math.min(min[i%3],n);max[i%3]=Math.max(max[i%3],n);});return {min,max};}
function volume(mesh){const p=mesh.positions;let v=0;for(let i=0;i<mesh.indices.length;i+=3){const a=mesh.indices[i]*3,b=mesh.indices[i+1]*3,c=mesh.indices[i+2]*3;v+=(p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]))/6;}return v;}
function modifyGLB(edit){
 const length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length).toString()),bin=bytes.subarray(28+length);
 edit(json);const text=Buffer.from(JSON.stringify(json)),padded=Buffer.alloc(Math.ceil(text.length/4)*4,0x20);text.copy(padded);
 const out=Buffer.alloc(28+padded.length+bin.length);out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(padded.length,12);out.writeUInt32LE(0x4e4f534a,16);padded.copy(out,20);out.writeUInt32LE(bin.length,20+padded.length);out.writeUInt32LE(0x004e4942,24+padded.length);bin.copy(out,28+padded.length);return out;
}
function frontalHits(mesh,x,y){
 const hits=[],p=mesh.positions;
 for(let i=0;i<mesh.indices.length;i+=3){const a=mesh.indices[i]*3,b=mesh.indices[i+1]*3,c=mesh.indices[i+2]*3,det=(p[b+1]-p[c+1])*(p[a]-p[c])+(p[c]-p[b])*(p[a+1]-p[c+1]);if(Math.abs(det)<1e-12)continue;const u=((p[b+1]-p[c+1])*(x-p[c])+(p[c]-p[b])*(y-p[c+1]))/det,v=((p[c+1]-p[a+1])*(x-p[c])+(p[a]-p[c])*(y-p[c+1]))/det,w=1-u-v;if(Math.min(u,v,w)>=-1e-7)hits.push(u*p[a+2]+v*p[b+2]+w*p[c+2]);}
 return hits;
}

test('local licensed model is the pinned unmodified 221-mesh upstream export',()=>{
 assert.equal(bytes.length,MODEL_ASSET_BYTES);assert.equal(createHash('sha256').update(bytes).digest('hex'),MODEL_ASSET_SHA256);
 assert.equal(source.stats.meshes,221);assert.equal(source.stats.triangles,128917);assert.equal(source.stats.vertices,64819);
 assert.equal(source.stats.license,'CC-BY-SA-4.0');assert.equal(source.meshes.filter(m=>m.anatomicalKey).length,218);
 for(const m of source.meshes)assert.equal(m.license,'CC-BY-SA-4.0');
});

test('all concepts are finite indexed triangle models with unit normals and fourteen canonical categories',()=>{
 for(const model of models){const ids=new Set();assert.deepEqual(new Set(model.meshes.map(m=>m.muscle).filter(Boolean)),new Set(CANONICAL_MUSCLES));
  for(const m of model.meshes){assert(!ids.has(m.id),m.id);ids.add(m.id);assert.equal(m.positions.length,m.normals.length);assert.equal(m.uvs.length,m.positions.length/3*2);assert(m.positions.every(Number.isFinite),m.id);assert(m.normals.every(Number.isFinite),m.id);assert(m.uvs.every(Number.isFinite),m.id);assert.equal(m.indices.length%3,0);assert(m.indices.every(i=>i<m.positions.length/3));for(let i=0;i<m.normals.length;i+=3)assert(Math.abs(Math.hypot(...m.normals.slice(i,i+3))-1)<1e-5,m.id);}
 }
});

test('original selectable anatomy has positive three-dimensional volume, and presentation retains real thickness',()=>{
 for(const m of source.meshes.filter(m=>m.muscle))assert(volume(m)>1e-7,m.id);
 for(const model of models)for(const m of model.meshes.filter(m=>m.muscle)){const b=bounds(m);assert(b.max.every((n,i)=>n-b.min[i]>.002),m.id);}
});

test('front, posterior and paired muscles retain their actual anatomical coordinate compartments',()=>{
 for(const model of models)for(const side of ['left','right']){
  assert(bounds(find(model,'pectoralis_major_sternocostal',side)).max[2]>.1);
  assert(bounds(find(model,'gluteus_maximus',side)).max[2]<0);
  assert(bounds(find(model,'rectus_abdominis',side)).min[2]>0);
  assert(bounds(find(model,'biceps_femoris_long',side)).max[2]<0);
  assert(bounds(find(model,'gastrocnemius_medial',side)).max[2]<0);
  assert(bounds(find(model,'biceps_brachii_long',side)).max[2]>bounds(find(model,'triceps_long',side)).max[2]);
  const b=bounds(find(model,'rectus_femoris',side));assert(side==='left'?b.min[0]>0:b.max[0]<0);
 }
});

test('anatomical memberships preserve supported semantics without invented context-muscle training',()=>{
 for(const model of models){for(const part of ['upper','middle','lower'])assert.equal(find(model,`trapezius_${part}`).muscle,'Back');assert.equal(find(model,'brachialis').muscle,'Biceps');assert.equal(find(model,'gluteus_medius').muscle,'Glutes');assert.equal(find(model,'soleus').muscle,'Calves');assert.equal(find(model,'tibialis_anterior').muscle,null);assert.equal(find(model,'pectoralis_minor')?.muscle??null,null);}
 for(const key of ['infraspinatus','supraspinatus','teres_minor','plantaris','levator_scapulae','anconeus_muscle','tensor_fasciae_latae'])assert.equal(find(source,key).muscle,null,key);
 assert.equal(canonicalMuscle({muscleId:'fictional',key:'fictional',group:'Deltoids'}),null);
 assert.equal(canonicalMuscle({key:'deltoid_anterior',group:'Deltoids'}),null);
});

test('the human silhouette includes real merged head, hand and foot context at adult proportions',()=>{
 for(const model of models){const height=model.bounds.max[1]-model.bounds.min[1];assert(Math.abs(height-1.907)<1e-6);assert(model.bounds.max[0]-model.bounds.min[0]>.7);assert(model.bounds.max[2]-model.bounds.min[2]>.25);
  const skeleton=model.meshes.find(m=>m.id==='skeleton'),context=model.meshes.find(m=>m.id==='head_hands_feet');assert(skeleton&&context);
  assert(bounds(context).max[1]>1.85);assert(bounds(context).min[1]<.1);
  const headTop=Array.from(skeleton.positions).filter((_,i)=>i%3===1&&skeleton.positions[i]>1.70);assert(headTop.length>100);assert(height/(Math.max(...headTop)-1.70)>7);assert(height/(Math.max(...headTop)-1.70)<8.5);
 }
});

test('three concepts differ in actual visible anatomical layers while retaining every canonical category',()=>{
 assert(models[0].stats.triangles>models[1].stats.triangles);assert(models[1].stats.triangles>models[2].stats.triangles);
 assert(find(models[0],'infraspinatus'));assert(!find(models[1],'infraspinatus'));
 assert(find(models[1],'vastus_intermedius'));assert(!find(models[2],'vastus_intermedius'));
 for(const model of models)assert(find(model,'longissimus_thoracis'));
 assert.equal(buildOriginalAnatomyModel({concept:'b'}).stats.source,'Original Gym Bro procedural anatomy study, 2026');
});

test('illustrative sheath omission exposes original rectus and preserves source and lateral oblique geometry',()=>{
 for(const side of ['left','right']){
  const raw=find(source,'external_oblique',side),adapted=find(models[0],'external_oblique',side),sign=side==='left'?1:-1;
  assert(adapted.presentationDissection);assert(adapted.indices.length<raw.indices.length);
  assert.deepEqual(find(models[0],'rectus_abdominis',side).positions,find(source,'rectus_abdominis',side).positions);
  assert.equal(Math.max(...adapted.positions.filter((_,i)=>i%3===0).map(Math.abs)),Math.max(...raw.positions.filter((_,i)=>i%3===0).map(Math.abs)));
  assert.equal(bounds(adapted).min[2],bounds(raw).min[2]);
  const retained=new Set();for(let i=0;i<adapted.positions.length;i+=3)retained.add(Array.from(adapted.positions.subarray(i,i+3)).join(','));
  for(let i=0;i<raw.positions.length;i+=3)if(Math.abs(raw.positions[i])>.11)assert(retained.has(Array.from(raw.positions.subarray(i,i+3)).join(',')));
  for(const y of [1.08,1.18,1.28,1.38]){assert(frontalHits(find(source,'rectus_abdominis',side),sign*.035,y).some(z=>z>0));assert(frontalHits(raw,sign*.035,y).some(z=>z>0));assert(!frontalHits(adapted,sign*.035,y).some(z=>z>0));}
 }
 assert.equal(createHash('sha256').update(bytes).digest('hex'),MODEL_ASSET_SHA256);
 assert.deepEqual(decodeAnatomyGLB(bytes).meshes[0].positions,source.meshes[0].positions);
});

test('decoder handles a nonzero input byteOffset without reading outside the supplied view',()=>{
 const storage=new Uint8Array(bytes.length+97);storage.set(bytes,37);const offset=storage.subarray(37,37+bytes.length),decoded=decodeAnatomyGLB(offset);
 assert.deepEqual(decoded.bounds,source.bounds);assert.deepEqual(decoded.meshes[90].positions,source.meshes[90].positions);
 assert.deepEqual(decodeAnatomyGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).stats,source.stats);
});

test('decoder rejects corrupt, externally referenced, transformed and malformed geometry',async()=>{
 assert.throws(()=>decodeAnatomyGLB(null),/Invalid anatomy input/);
 assert.throws(()=>decodeAnatomyGLB(bytes.subarray(0,40)),/header/);
 const badMagic=Buffer.from(bytes);badMagic.writeUInt32LE(0,0);assert.throws(()=>decodeAnatomyGLB(badMagic),/header/);
 const trailing=Buffer.concat([bytes,Buffer.alloc(4)]);trailing.writeUInt32LE(trailing.length,8);assert.throws(()=>decodeAnatomyGLB(trailing),/encoding/);
 for(const edit of [j=>j.buffers[0].uri='https://invalid.example/model.bin',j=>j.extensionsRequired=['KHR_draco_mesh_compression'],j=>j.nodes[0].translation=[0,0,0],j=>j.nodes[0].extras.assetLicense='proprietary',j=>j.accessors[0].count=-1,j=>j.accessors[0].componentType=5123,j=>j.accessors[0].byteOffset=2,j=>j.bufferViews[0].byteLength=4,j=>j.bufferViews[0].byteStride=1,j=>j.meshes[0].primitives[0].mode=1,j=>j.nodes[1].mesh=j.nodes[0].mesh,j=>j.nodes[1].extras.muscleId=j.nodes[0].extras.muscleId])assert.throws(()=>decodeAnatomyGLB(modifyGLB(edit)));
 await assert.rejects(buildAnatomyModel({concept:'unknown'}),/Unknown anatomy concept/);
});
