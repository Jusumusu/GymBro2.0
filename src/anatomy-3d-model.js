// Licensed, independently addressable 3D anatomy; see public/anatomy-ATTRIBUTION.txt.
// The GLB's geometry and derived model views are CC BY-SA 4.0.
export {CONTRIBUTION_MUSCLES as CANONICAL_MUSCLES} from './muscle-contributions.js';
export const MODEL_SOURCE='Fit Mit With adaptation of Z-Anatomy / BodyParts3D, CC BY-SA 4.0';
export const MODEL_ASSET_URL=new URL('../anatomy-male.glb',import.meta.url);
export const MODEL_ASSET_SHA256='d80bebc4045069b660ca8e7afe599d76d15ccc7d96410b3727c600ef01d24e54';
export const MODEL_ASSET_BYTES=2545068;
// Explicit memberships of existing canonical categories, never per-exercise
// recruitment estimates for the anatomical subdivisions rendered here.
const membership={
 Chest:['pectoralis_major_clavicular','pectoralis_major_sternocostal','pectoralis_major_abdominal'],
 Back:['teres_major','trapezius_upper','trapezius_middle','trapezius_lower','latissimus_dorsi','rhomboid_major','rhomboid_minor'],
 Quads:['rectus_femoris','vastus_lateralis','vastus_medialis','vastus_intermedius'],
 Hamstrings:['biceps_femoris_long','biceps_femoris_short','semitendinosus','semimembranosus'],
 Glutes:['gluteus_maximus','gluteus_medius','gluteus_minimus'],
 Shoulders:['deltoid_anterior','deltoid_lateral','deltoid_posterior'],
 Biceps:['biceps_brachii_long','biceps_brachii_short','brachialis'],
 Triceps:['triceps_long','triceps_lateral','triceps_medial'],
 Calves:['gastrocnemius_lateral','gastrocnemius_medial','soleus'],
 Core:['rectus_abdominis','transversus_abdominis'],
 Adductors:['adductor_magnus','adductor_longus','adductor_brevis','gracilis','pectineus'],
 'Spinal erectors':['iliocostalis_lumborum','iliocostalis_thoracis','longissimus_thoracis','spinalis_thoracis','multifidus_lumborum'],
 Forearms:['brachioradialis_muscle','flexor_carpi_radialis','palmaris_longus_muscle','humeral_head_of_flexor_carpi_ulnaris','ulnar_head_of_flexor_carpi_ulnaris','humero_ulnar_head_of_flexor_digitorum_superficialis','radial_head_of_flexor_digitorum_superficialis','flexor_digitorum_profundus','flexor_pollicis_longus','pronator_quadratus','superficial_head_of_pronator_teres','deep_head_of_pronator_teres','supinator','extensor_digitorum','ulnar_head_of_extensor_carpi_ulnaris','humeral_head_of_extensor_carpi_ulnaris','extensor_carpi_radialis_longus','extensor_carpi_radialis_brevis','extensor_digiti_minimi','abductor_pollicis_longus','extensor_indicis','extensor_pollicis_brevis','extensor_pollicis_longus'],
 Obliques:['external_oblique','internal_oblique']
};
const canonicalByKey=new Map(Object.entries(membership).flatMap(([group,keys])=>keys.map(key=>[key,group])));
export function canonicalMuscle(extra={}){
 return extra.muscleId?canonicalByKey.get(extra.key)||null:null;
}
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const normalize=(x,y,z)=>{const n=Math.hypot(x,y,z);if(n<1e-8)throw Error('Invalid anatomy normal');return [x/n,y/n,z/n];};
function axisUV(positions,extra){
 const uv=new Float32Array(positions.length/3*2),s=extra.side==='left'?1:-1,fan=extra.key?.startsWith('pectoralis_major_');
 for(let i=0;i<positions.length;i+=3){const x=positions[i],y=positions[i+1],z=positions[i+2];let u=x*12+z*5,v=y*4;
  if(fan){u=Math.atan2(y-1.52,x-s*.285)*2;v=Math.hypot(y-1.52,x-s*.285)*8;}
  else if(/latissimus|trapezius|gluteus|oblique/.test(extra.key||'')){u=(x*s*.75+y*.66+z*.2)*9;v=(y*.75-x*s*.66)*4;}
  uv[i/3*2]=u;uv[i/3*2+1]=v;
 }return uv;
}
function modelBounds(meshes){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const mesh of meshes)for(let i=0;i<mesh.positions.length;i++){min[i%3]=Math.min(min[i%3],mesh.positions[i]);max[i%3]=Math.max(max[i%3],mesh.positions[i]);}return {min,max};}
// The source oblique meshes include the anterior aponeurotic sheet. An
// illustrative sheath dissection exposes the actual rectus mesh beneath it.
// Derive the opening from that mesh's frontal footprint; never move or invent
// rectus geometry, and keep the pinned source and decoded arrays untouched.
function rectusFootprint(mesh){
 const {min,max}=modelBounds([mesh]),steps=96,widths=[];
 for(let sample=0;sample<=steps;sample++){
  const y=min[1]+(max[1]-min[1])*sample/steps;let width=0;
  for(let i=0;i<mesh.indices.length;i+=3)for(let edge=0;edge<3;edge++){
   const a=mesh.indices[i+edge]*3,b=mesh.indices[i+(edge+1)%3]*3,ya=mesh.positions[a+1],yb=mesh.positions[b+1];
   if((y>=ya&&y<=yb)||(y>=yb&&y<=ya)){
    const t=yb===ya?0:(y-ya)/(yb-ya);
    width=Math.max(width,Math.abs(mesh.positions[a]+(mesh.positions[b]-mesh.positions[a])*t));
   }
  }
  widths.push(Math.max(0,width-.0015));
 }
 return y=>{if(y<=min[1]||y>=max[1])return 0;const at=(y-min[1])/(max[1]-min[1])*steps,i=Math.floor(at);return widths[i]+(widths[i+1]-widths[i])*(at-i);};
}
function exposeRectus(mesh,widthAt){
 const positions=[],normals=[],indices=[],p=mesh.positions,n=mesh.normals;
 const distance=v=>Math.max(Math.abs(v.p[0])-widthAt(v.p[1]),-v.p[2]);
 const mix=(a,b,t)=>({p:a.p.map((v,i)=>v+(b.p[i]-v)*t),n:a.n.map((v,i)=>v+(b.n[i]-v)*t)});
 for(let i=0;i<mesh.indices.length;i+=3){
  const triangle=Array.from(mesh.indices.subarray(i,i+3),index=>({p:Array.from(p.subarray(index*3,index*3+3)),n:Array.from(n.subarray(index*3,index*3+3))})),polygon=[];
  for(let edge=0;edge<3;edge++){
   const a=triangle[edge],b=triangle[(edge+1)%3],da=distance(a),db=distance(b);
   if(da>=0)polygon.push(a);
   if((da>=0)!==(db>=0)){
    let lo=0,hi=1;for(let k=0;k<28;k++){const mid=(lo+hi)/2;if((distance(mix(a,b,mid))>=0)===(da>=0))lo=mid;else hi=mid;}
    polygon.push(mix(a,b,(lo+hi)/2));
   }
  }
  for(let k=1;k<polygon.length-1;k++)for(const v of [polygon[0],polygon[k],polygon[k+1]]){
   indices.push(positions.length/3);positions.push(...v.p);normals.push(...normalize(...v.n));
  }
 }
 const adapted={...mesh,positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint16Array(indices),presentationDissection:'Anterior aponeurotic sheath omitted over the actual rectus footprint'};
 adapted.uvs=axisUV(adapted.positions,{key:mesh.anatomicalKey,side:mesh.side});return adapted;
}
function dissectAnteriorSheath(meshes){
 const footprints=new Map(meshes.filter(m=>m.anatomicalKey==='rectus_abdominis').map(m=>[m.side,rectusFootprint(m)]));
 return meshes.map(mesh=>['external_oblique','internal_oblique','transversus_abdominis'].includes(mesh.anatomicalKey)?exposeRectus(mesh,footprints.get(mesh.side)):mesh);
}
// Strict decoder for this pinned, texture-free, uncompressed glTF 2.0 asset.
// No third-party model code or runtime framework is required.
export function decodeAnatomyGLB(input){
 if(!(input instanceof ArrayBuffer)&&!ArrayBuffer.isView(input))throw Error('Invalid anatomy input');
 const bytes=input instanceof ArrayBuffer?new Uint8Array(input):new Uint8Array(input.buffer,input.byteOffset,input.byteLength),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length)throw Error('Invalid anatomy GLB header');
 const jsonLength=view.getUint32(12,true);if(jsonLength%4||view.getUint32(16,true)!==0x4e4f534a||20+jsonLength+8>bytes.length)throw Error('Invalid anatomy JSON chunk');
 let gltf;try{gltf=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,20+jsonLength)));}catch{throw Error('Invalid anatomy JSON');}
 const binHeader=20+jsonLength,binStart=binHeader+8,binLength=view.getUint32(binHeader,true);
 if(binLength%4||view.getUint32(binHeader+4,true)!==0x004e4942||binStart+binLength!==bytes.length||gltf.extensionsRequired?.length||gltf.extensionsUsed?.length)throw Error('Unsupported anatomy GLB encoding');
 if(gltf.asset?.version!=='2.0'||gltf.buffers?.length!==1||gltf.buffers[0].uri!==undefined||!integer(gltf.buffers[0].byteLength)||gltf.buffers[0].byteLength>binLength||binLength-gltf.buffers[0].byteLength>3||gltf.images?.length||gltf.textures?.length||gltf.skins?.length||gltf.animations?.length)throw Error('Unsupported anatomy asset resources');
 if(!Array.isArray(gltf.accessors)||!Array.isArray(gltf.bufferViews)||!Array.isArray(gltf.meshes)||!Array.isArray(gltf.nodes)||gltf.nodes.length!==221||gltf.meshes.length!==221||gltf.scenes?.length!==1||gltf.scene!==0||gltf.scenes[0].nodes?.length!==221||new Set(gltf.scenes[0].nodes).size!==221||gltf.scenes[0].nodes.some(n=>!integer(n)||n>=221))throw Error('Unexpected anatomy asset structure');
 function accessor(id,expectedType){
  const a=gltf.accessors[id],b=gltf.bufferViews[a?.bufferView],size={SCALAR:1,VEC3:3}[a?.type],component={5123:2,5125:4,5126:4}[a?.componentType];
  if(!integer(id)||!a||!b||!size||!component||a.sparse||a.normalized||a.extensions||a.type!==expectedType||b.buffer!==0||b.extensions||!integer(a.bufferView)||!integer(a.count)||a.count<1||a.count>1000000||!integer(b.byteLength)||!integer(b.byteOffset??0)||!integer(a.byteOffset??0))throw Error('Unsupported anatomy accessor');
  if(expectedType==='VEC3'?a.componentType!==5126:![5123,5125].includes(a.componentType))throw Error('Invalid anatomy accessor component');
  const stride=b.byteStride??size*component,offset=a.byteOffset??0,bufferOffset=b.byteOffset??0,end=offset+(a.count-1)*stride+size*component;
  if(!integer(stride)||stride<size*component||stride%component||(b.byteStride!==undefined&&(stride<4||stride>252))||offset%component||bufferOffset%component||end>b.byteLength||bufferOffset+b.byteLength>gltf.buffers[0].byteLength)throw Error('Invalid anatomy accessor range');
  const at=binStart+bufferOffset+offset,Type=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:Uint32Array,out=new Type(a.count*size);
  for(let i=0;i<a.count;i++)for(let k=0;k<size;k++){const pos=at+i*stride+k*component;out[i*size+k]=a.componentType===5126?view.getFloat32(pos,true):a.componentType===5123?view.getUint16(pos,true):view.getUint32(pos,true);}
  return out;
 }
 const meshes=[],ids=new Set(),meshIds=new Set();
 for(const node of gltf.nodes){
  if(!integer(node.mesh)||node.mesh>=gltf.meshes.length||meshIds.has(node.mesh)||node.matrix||node.translation||node.rotation||node.scale||node.children||node.skin!==undefined||node.extensions)throw Error('Unexpected transformed anatomy node');
  meshIds.add(node.mesh);
  const extra=node.extras||{},id=extra.muscleId||extra.boneId||extra.supportId,primitives=gltf.meshes[node.mesh].primitives;
  if(extra.assetLicense!=='CC-BY-SA-4.0')throw Error('Unlicensed anatomy node');
  if(typeof id!=='string'||!id||ids.has(id)||!Array.isArray(primitives)||primitives.length!==1)throw Error('Invalid anatomy mesh identity');
  if(extra.muscleId&&(extra.muscleId!==`${extra.key}_${extra.side}`||!['left','right'].includes(extra.side)||!['deep','superficial'].includes(extra.layer)))throw Error('Invalid anatomy muscle metadata');
  ids.add(id);
  const primitive=primitives[0];
  if((primitive.mode!==undefined&&primitive.mode!==4)||primitive.extensions||primitive.targets||!primitive.attributes||Object.keys(primitive.attributes).some(key=>!['POSITION','NORMAL'].includes(key)))throw Error('Unsupported anatomy primitive');
  const positions=accessor(primitive.attributes.POSITION,'VEC3'),normals=accessor(primitive.attributes.NORMAL,'VEC3'),indices=accessor(primitive.indices,'SCALAR');
  if(positions.length!==normals.length||!positions.every(Number.isFinite)||!normals.every(Number.isFinite)||indices.length%3||indices.some(i=>i>=positions.length/3))throw Error('Invalid anatomy geometry');
  for(let i=0;i<normals.length;i+=3)normals.set(normalize(normals[i],normals[i+1],normals[i+2]),i);
  meshes.push({id,label:extra.label||node.name,muscle:canonicalMuscle(extra),kind:extra.contextType==='bone'?'bone':extra.contextType==='connective'?'tendon':'muscle',sourceName:extra.sourceName||node.name,layer:extra.layer||'context',anatomicalKey:extra.key||null,side:extra.side||null,license:extra.assetLicense,positions,normals,indices,uvs:null});
 }
 const sourceBounds=modelBounds(meshes),height=sourceBounds.max[1]-sourceBounds.min[1],scale=1.907/height;
 if(!(height>1&&height<2.5)||meshes.length!==221)throw Error('Unexpected anatomy asset structure');
 for(const m of meshes){for(let i=0;i<m.positions.length;i+=3){m.positions[i]*=scale;m.positions[i+1]=.039+(m.positions[i+1]-sourceBounds.min[1])*scale;m.positions[i+2]*=scale;}m.uvs=axisUV(m.positions,{key:m.anatomicalKey,side:m.side});}
 const canonicalGroups=new Set(meshes.map(m=>m.muscle).filter(Boolean)).size;
 if(canonicalGroups!==14)throw Error('Incomplete anatomy training groups');
 return {meshes,bounds:modelBounds(meshes),stats:{meshes:meshes.length,muscleMeshes:meshes.filter(m=>m.muscle).length,vertices:meshes.reduce((n,m)=>n+m.positions.length/3,0),triangles:meshes.reduce((n,m)=>n+m.indices.length/3,0),source:MODEL_SOURCE,assetBytes:bytes.length,license:'CC-BY-SA-4.0',canonicalGroups}};
}
const sources=new Map(),presentations=new Map();
async function loadSource(assetURL){
 let sourcePromise=sources.get(String(assetURL));
 if(!sourcePromise)sourcePromise=(async()=>{let bytes;if(assetURL.protocol==='file:'){const fs=await import('node:fs/promises');bytes=await fs.readFile(assetURL);}else{const response=await fetch(assetURL,{cache:'force-cache'});if(!response.ok)throw Error('Anatomy model could not be loaded');bytes=new Uint8Array(await response.arrayBuffer());}if(bytes.length!==MODEL_ASSET_BYTES)throw Error('Anatomy asset size verification failed');if(!globalThis.crypto?.subtle)throw Error('Anatomy verification requires a secure browser context');const digest=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes));if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==MODEL_ASSET_SHA256)throw Error('Anatomy asset verification failed');return decodeAnatomyGLB(bytes);})().catch(error=>{sources.delete(String(assetURL));throw error;});sources.set(String(assetURL),sourcePromise);return sourcePromise;
}
export async function buildAnatomyModel({concept='b',assetURL=MODEL_ASSET_URL.protocol==='file:'?new URL('../public/anatomy-male.glb',import.meta.url):MODEL_ASSET_URL}={}){
 if(!['a','b','c'].includes(concept))throw Error('Unknown anatomy concept');
 let presentationPromise=presentations.get(String(assetURL));
 if(!presentationPromise){presentationPromise=loadSource(assetURL).then(source=>({...source,meshes:dissectAnteriorSheath(source.meshes)})).catch(error=>{presentations.delete(String(assetURL));throw error;});presentations.set(String(assetURL),presentationPromise);}
 const source=await presentationPromise;
 // A retains every anatomical layer. B omits unsupported deep context. C
 // retains superficial surfaces plus erectors: all fourteen groups remain.
 const meshes=source.meshes.filter(m=>concept==='a'||m.layer!=='deep'||(concept==='b'?m.muscle:m.muscle==='Spinal erectors'));
 return {...source,concept,meshes,stats:{...source.stats,meshes:meshes.length,muscleMeshes:meshes.filter(m=>m.muscle).length,vertices:meshes.reduce((n,m)=>n+m.positions.length/3,0),triangles:meshes.reduce((n,m)=>n+m.indices.length/3,0),presentation:concept==='a'?'All named anatomical layers with illustrative fiber material':concept==='b'?'Supported muscle layers and refined satin boundaries':'Superficial muscle surfaces, retained erectors and restrained shading'}};
}
export const createAnatomyModel=buildAnatomyModel;
