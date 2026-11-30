import * as anatomyModels from './anatomy-3d-model.js';
import {CONTRIBUTION_MUSCLES} from './muscle-contributions.js';
import {anatomyGroupLabel as muscleLabel} from './anatomy-3d-groups.js';

// A real indexed-triangle WebGL scene. No DOM/image rotations,
// third-party asset requests, persistent state or continuously running render loop.
export const MUSCLE_NAMES=Object.freeze([...CONTRIBUTION_MUSCLES]);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize=a=>scale(a,1/(Math.hypot(...a)||1));
const mix=(a,b,n)=>a.map((v,i)=>v+(b[i]-v)*n);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function multiply(a,b){
 const out=new Float32Array(16);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];
 return out;
}
function perspective(fov,aspect,near,far){
 const f=1/Math.tan(fov/2),out=new Float32Array(16);
 out[0]=f/aspect;out[5]=f;out[10]=(far+near)/(near-far);out[11]=-1;out[14]=2*far*near/(near-far);return out;
}
function lookAt(eye,target){
 const z=normalize(sub(eye,target)),x=normalize(cross([0,1,0],z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function inverse(matrix){
 const rows=Array.from({length:4},(_,r)=>[...Array.from({length:4},(_,c)=>matrix[c*4+r]),...Array.from({length:4},(_,c)=>Number(c===r))]);
 for(let c=0;c<4;c++){
  let pivot=c;for(let r=c+1;r<4;r++)if(Math.abs(rows[r][c])>Math.abs(rows[pivot][c]))pivot=r;
  if(Math.abs(rows[pivot][c])<1e-10)return identity();
  [rows[c],rows[pivot]]=[rows[pivot],rows[c]];const n=rows[c][c];rows[c]=rows[c].map(v=>v/n);
  for(let r=0;r<4;r++)if(r!==c){const n=rows[r][c];rows[r]=rows[r].map((v,k)=>v-n*rows[c][k]);}
 }
 return new Float32Array(Array.from({length:16},(_,i)=>rows[i%4][4+Math.floor(i/4)]));
}
function transform(matrix,point){
 const p=[...point,1],out=Array.from({length:4},(_,r)=>p.reduce((n,v,c)=>n+v*matrix[c*4+r],0));
 return out.slice(0,3).map(v=>v/out[3]);
}
export function rayTriangle(origin,direction,a,b,c){
 const e1=sub(b,a),e2=sub(c,a),p=cross(direction,e2),det=dot(e1,p);if(Math.abs(det)<1e-9)return null;
 const t=sub(origin,a),u=dot(t,p)/det;if(u<0||u>1)return null;
 const q=cross(t,e1),v=dot(direction,q)/det;if(v<0||u+v>1)return null;
 const distance=dot(e2,q)/det;return distance>0.00001?distance:null;
}
function rayBox(origin,direction,bounds){
 let lo=-Infinity,hi=Infinity;
 for(let i=0;i<3;i++){
  if(Math.abs(direction[i])<1e-8){if(origin[i]<bounds.min[i]||origin[i]>bounds.max[i])return false;continue;}
  const a=(bounds.min[i]-origin[i])/direction[i],b=(bounds.max[i]-origin[i])/direction[i];lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
 }
 return hi>=Math.max(0,lo);
}
function boundsOf(positions){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<positions.length;i++) {const k=i%3;min[k]=Math.min(min[k],positions[i]);max[k]=Math.max(max[k],positions[i]);}
 return {min,max};
}

const VERTEX=`
 attribute vec3 aPosition;
 attribute vec3 aNormal;
 attribute vec2 aUV;
 uniform mat4 uViewProjection;
 uniform mediump float uOutline;
 uniform float uOutlineWidth;
 uniform vec2 uViewport;
 varying vec3 vPosition;
 varying vec3 vNormal;
 varying vec2 vUV;
 void main(){
  vPosition=aPosition;vNormal=aNormal;vUV=aUV;
  vec4 p=uViewProjection*vec4(aPosition,1.0);
  vec2 normalScreen=(uViewProjection*vec4(aNormal,0.0)).xy;
  p.xy+=normalize(normalScreen+vec2(0.00001))*(2.0*uOutlineWidth/uViewport)*p.w*uOutline;
  p.z+=0.00015*p.w*uOutline;gl_Position=p;
 }
`;
const FRAGMENT=`
 precision mediump float;
 varying vec3 vPosition;
 varying vec3 vNormal;
 varying vec2 vUV;
 uniform vec3 uColor;
 uniform vec3 uEye;
 uniform vec3 uRim;
 uniform vec3 uSelection;
 uniform float uFiber;
 uniform float uSelected;
 uniform float uGloss;
 uniform float uTheme;
 uniform mediump float uOutline;
 uniform vec3 uBorder;
 void main(){
  if(uOutline>0.5){gl_FragColor=vec4(uBorder,1.0);return;}
  vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
  vec3 view=normalize(uEye-vPosition);
  vec3 key=normalize(vec3(-0.65,1.1,1.3));
  vec3 fill=normalize(vec3(0.95,0.3,-0.8));
  float diffuse=max(dot(n,key),0.0);
  float back=max(dot(n,fill),0.0);
  float rim=pow(1.0-max(dot(n,view),0.0),2.8);
  vec3 halfDirection=normalize(key+view);
  float spec=pow(max(dot(n,halfDirection),0.0),uGloss);
  float grain=sin(vUV.x*160.0+sin(vUV.y*19.0)*1.6)*0.035+sin(vUV.x*56.0)*0.023;
  float fiber=1.0+grain*uFiber;
  vec3 color=uColor*fiber*(0.53+diffuse*0.52+back*0.13);
  color+=vec3(0.75,0.84,0.92)*spec*0.055;
  color+=uRim*rim*(0.09+uTheme*0.06);
  color=mix(color,uBorder,rim*0.46);
  // Selection covers the whole group visibly, independently of training work.
  // Preserve the surface lighting and individual seams instead of a flat mask.
  vec3 selectionColor=uSelection*fiber*(0.67+diffuse*0.32+back*0.10);
  color=mix(color,selectionColor,0.78*uSelected);
  color=mix(color,mix(uSelection,vec3(0.8,1.0,0.95),0.45),rim*0.40*uSelected);
  gl_FragColor=vec4(color,1.0);
 }
`;
const palettes={
 a:{light:[0.68,0.73,0.75],dark:[0.57,0.64,0.68],bone:[0.84,0.86,0.85],fiber:.7,gloss:24},
 b:{light:[0.79,0.82,0.82],dark:[0.66,0.72,0.75],bone:[0.85,0.88,0.89],fiber:.1,gloss:36},
 c:{light:[0.72,0.77,0.80],dark:[0.51,0.59,0.65],bone:[0.78,0.82,0.84],fiber:0,gloss:12}
};
const colors={primary:[0.12,0.48,0.92],secondary:[0.31,0.64,0.78],stabilizer:[0.50,0.64,0.69],selected:[0.16,0.57,1],selection:[0.12,0.76,0.69]};
export function contributionStyle(count){
 if(!count)return {role:'none',weight:0};
 if(typeof count==='number')return {role:count>0?'primary':'none',weight:count};
 if(count.direct>0)return {role:'primary',weight:count.direct};
 if(count.indirect>0)return {role:'secondary',weight:count.indirect};
 if(count.stabilizing>0)return {role:'stabilizer',weight:count.stabilizing};
 if(count.role)return {role:count.role,weight:count.weight??count.weighted??0};
 return {role:'none',weight:0};
}

export function createAnatomyViewer(container,options={}){
 if(!container||!container.ownerDocument)throw new TypeError('An anatomy viewer needs a DOM container.');
 const doc=container.ownerDocument,win=doc.defaultView,abort=new AbortController(),listeners={signal:abort.signal};
 const reducedMotion=win.matchMedia('(prefers-reduced-motion: reduce)');
 let concept=String(options.concept||'a').toLowerCase(),theme=options.theme==='dark'?'dark':'light';
 if(!palettes[concept])concept='a';
 let counts=options.contributions||(typeof options.scenario==='object'?options.scenario:options.resolveScenario?.(options.scenario))||{},filter='all',selected=null;
 let exampleScenario=!options.contributions&&typeof options.scenario==='string'?options.scenario:null;
 let regionFilter=typeof options.regionFilter==='function'?options.regionFilter:exampleScenario?options.resolveRegionFilter?.(exampleScenario):null;
 const maximumContribution=()=>Math.max(1,...Object.values(counts).map(c=>typeof c==='number'?c:(c.direct||0)+(c.indirect||0)+(c.stabilizing||0)));
 let contributionMaximum=maximumContribution();
 let yaw=0,pitch=0,distance=3.8,target=[0,1.02,0],eye=[0,1.02,3.8],viewProjection=identity(),inverseProjection=identity();
 let frame=0,destroyed=false,visible=doc.visibilityState!=='hidden',intersecting=true,hasSize=true,contextLost=false,program=null,gl=null,meshes=[],model=null,modelFallback=false,modelLoadMs=0,loading=true,loadError=null,loadGeneration=0;
 let velocity=[0,0],lastFrame=0,drag=null,pinch=null,tapSerial=0,draws=0,totalFrames=0,renderMs=0,lastDraw=0,lastFrameDrawCalls=0;
 const pointers=new Map(),buffers=new Set(),shaders=new Set(),performanceSamples=[],started=performance.now();
 const originalChildren=[...container.childNodes],canvas=doc.createElement('canvas'),status=doc.createElement('p');
 canvas.className='anatomy-3d-canvas';canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-roledescription','interactive 3D anatomy');
 canvas.setAttribute('aria-label','Three-dimensional anatomy. Drag to rotate, pinch to zoom. Arrow keys rotate; plus and minus keys zoom; Home resets. Choose a muscle group by name to select without gestures.');
 Object.assign(canvas.style,{display:'block',width:'100%',height:options.showHint===false?'100%':'calc(100% - 34px)',touchAction:'none',outlineOffset:'-4px'});
 status.className='anatomy-3d-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 Object.assign(status.style,{position:'absolute',left:'16px',right:'16px',bottom:'8px',margin:'0',pointerEvents:'none',fontSize:'11px',lineHeight:'1.4',textAlign:'center',color:'inherit',opacity:'.7'});
 if(options.showHint===false)status.style.display='none';
 if(win.getComputedStyle(container).position==='static')container.style.position='relative';
 container.replaceChildren(canvas,status);container.dataset.renderer='initializing';container.setAttribute('aria-busy','true');
 function announce(text){status.textContent=(modelFallback?'Anatomical asset unavailable; showing the original geometry study. ':'')+text;}
 function selection(){
  return selected?{id:selected,label:muscleLabel(selected),muscle:selected,contribution:counts[selected]||{direct:0,indirect:0,stabilizing:0},role:contributionStyle(counts[selected]).role}:null;
 }
 function updateSelection(muscle,notify=true){
  selected=MUSCLE_NAMES.includes(muscle)?muscle:null;
  const s=selection();announce(s?`${s.label} · both sides selected${s.role==='none'?' · no recorded group contribution':' · '+s.role+' group contribution'}`:'Drag to rotate · Pinch to zoom · Tap a muscle group');
  if(notify)options.onSelect?.(s);requestDraw();return s;
 }
 function fallback(reason){
  container.querySelector('.anatomy-3d-fallback')?.remove();
  container.dataset.renderer='fallback';canvas.hidden=true;canvas.style.display='none';announce(reason||'3D is unavailable on this device. Muscle training information remains available below.');
  status.style.display='block';status.style.position='static';status.style.padding='24px 16px';status.style.fontSize='14px';status.style.opacity='1';
  const fallback=doc.createElement('div');fallback.className='anatomy-3d-fallback';
  Object.assign(fallback.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'8px',padding:'0 16px 24px'});
  fallback.innerHTML=MUSCLE_NAMES.map(m=>`<button type="button" data-fallback-muscle="${escape(m)}" style="min-height:44px;border:1px solid currentColor;border-radius:10px;background:transparent;color:inherit;padding:8px;font:inherit">${escape(muscleLabel(m))}</button>`).join('');
  fallback.addEventListener('click',event=>{const b=event.target.closest('[data-fallback-muscle]');if(b)updateSelection(b.dataset.fallbackMuscle);},listeners);container.append(fallback);
 }
 function compile(type,source){
  const shader=gl.createShader(type);shaders.add(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Shader compilation failed.');return shader;
 }
 function upload(data,target){const buffer=gl.createBuffer();buffers.add(buffer);gl.bindBuffer(target,buffer);gl.bufferData(target,data,gl.STATIC_DRAW);return buffer;}
 function releaseGPU(){
  if(gl&&!contextLost){for(const buffer of buffers)gl.deleteBuffer(buffer);for(const shader of shaders)gl.deleteShader(shader);if(program)gl.deleteProgram(program);}
  buffers.clear();shaders.clear();program=null;meshes=[];
 }
 let attributes,uniforms;
 async function initialize(){
  if(destroyed)return api;const generation=++loadGeneration;contextLost=false;loading=true;loadError=null;modelFallback=false;container.setAttribute('aria-busy','true');
  try{
   gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
   if(!gl){loadError=Error('WebGL is unavailable on this device.');fallback();options.onError?.(loadError);return api;}
   container.dataset.renderer='loading';status.style.display='block';announce('Loading the local anatomical model…');const loadStart=performance.now();
   let loaded;
   try{loaded=await (options.loadModel||anatomyModels.buildAnatomyModel)({concept});}
   catch(error){
    if(destroyed||generation!==loadGeneration||contextLost)return api;
    loadError=error;
    if(options.proceduralFallback===false||!options.buildFallbackModel)throw error;
    loaded=options.buildFallbackModel({concept});modelFallback=true;options.onModelFallback?.(error);
   }
   if(destroyed||generation!==loadGeneration||contextLost)return api;
   model=loaded;modelLoadMs=performance.now()-loadStart;
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,VERTEX));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,FRAGMENT));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Shader linking failed.');
   attributes=Object.fromEntries(['Position','Normal','UV'].map(name=>[name,gl.getAttribLocation(program,'a'+name)]));
   uniforms=Object.fromEntries(['ViewProjection','Color','Eye','Rim','Selection','Fiber','Selected','Gloss','Theme','Outline','OutlineWidth','Viewport','Border'].map(name=>[name,gl.getUniformLocation(program,'u'+name)]));
   meshes=model.meshes.map(source=>{
    const positions=source.positions instanceof Float32Array?source.positions:new Float32Array(source.positions),normals=source.normals instanceof Float32Array?source.normals:new Float32Array(source.normals);
    const uvs=source.uvs||new Float32Array(positions.length/3*2),indices=source.indices instanceof Uint16Array?source.indices:new Uint16Array(source.indices);
    if(positions.length/3>65535)throw Error('Review mesh exceeds the WebGL1 index budget.');
    return {source:{...source,positions,normals,indices},bounds:boundsOf(positions),position:upload(positions,gl.ARRAY_BUFFER),normal:upload(normals,gl.ARRAY_BUFFER),uv:upload(uvs,gl.ARRAY_BUFFER),index:upload(indices,gl.ELEMENT_ARRAY_BUFFER),count:indices.length};
   });
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
   canvas.hidden=false;canvas.style.display='block';container.dataset.renderer=modelFallback?'webgl-fallback':'webgl';if(options.showHint===false&&!modelFallback)status.style.display='none';if(selected)updateSelection(selected,false);else announce('Drag to rotate · Pinch to zoom · Tap a muscle group');resize();
   loading=false;container.setAttribute('aria-busy','false');options.onReady?.(api);
  }catch(error){if(destroyed||generation!==loadGeneration)return api;loadError=error;releaseGPU();fallback('The 3D view could not start. Muscle training information remains available below.');options.onError?.(error);}
  finally{if(generation===loadGeneration&&!destroyed){loading=false;container.setAttribute('aria-busy','false');}}
  return api;
 }
 function camera(){
  const horizontal=Math.cos(pitch)*distance;eye=[target[0]+Math.sin(yaw)*horizontal,target[1]+Math.sin(pitch)*distance,target[2]+Math.cos(yaw)*horizontal];
  viewProjection=multiply(perspective(.53,canvas.width/Math.max(1,canvas.height),.05,12),lookAt(eye,target));inverseProjection=inverse(viewProjection);
 }
 function material(mesh){
  const p=palettes[concept],muscle=mesh.source.muscle,role=contributionStyle(counts[muscle]);let color=p[theme];
  if(mesh.source.kind!=='muscle'&&!muscle)color=p.bone;
  if(mesh.source.tint==='deep')color=p[theme].map(v=>v*.72);
  if(mesh.source.tint==='eye')color=[.17,.20,.23];
  if(mesh.source.tint==='lip')color=p[theme].map(v=>v*.75);
  const colored=!!muscle&&role.role!=='none'&&(filter!=='primary'||role.role==='primary')&&(!regionFilter||regionFilter(mesh.source));
  if(colored){
   const relative=Math.sqrt(clamp(role.weight/contributionMaximum,0,1));
   const strength=role.role==='primary'?1:role.role==='secondary'?.35+.5*relative:.12+.18*relative;color=mix(color,colors[role.role]||colors.secondary,strength);
  }
  return {color,role:colored?role.role:'none',canonicalRole:role.role,fiber:mesh.source.kind==='muscle'?p.fiber:0,selected:Number(!!muscle&&muscle===selected),gloss:p.gloss};
 }
 function render(now=performance.now()){
  frame=0;if(destroyed||!gl||!program||contextLost||!visible||!intersecting||!hasSize)return;
  const start=performance.now(),dt=lastFrame?Math.min(32,now-lastFrame):16;lastFrame=now;
  if(!pointers.size&&!reducedMotion.matches&&Math.hypot(...velocity)>.0001){yaw+=velocity[0]*dt;pitch=clamp(pitch+velocity[1]*dt,-.62,.62);const damping=Math.pow(.82,dt/16);velocity=velocity.map(v=>v*damping);}
  camera();gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  gl.uniformMatrix4fv(uniforms.ViewProjection,false,viewProjection);gl.uniform3fv(uniforms.Eye,eye);gl.uniform3fv(uniforms.Rim,colors.selected);gl.uniform3fv(uniforms.Selection,colors.selection);gl.uniform1f(uniforms.Theme,theme==='dark'?1:0);
  const borderColor=theme==='dark'?[.12,.18,.22]:[.23,.30,.34];
  const dpr=Math.min(1.65,win.devicePixelRatio||1),selectionBorder=theme==='dark'?[.42,1,.88]:[.01,.35,.32];
  gl.uniform2f(uniforms.Viewport,canvas.width,canvas.height);
  let frameDraws=0;
  function drawMesh(mesh){
   for(const [name,buffer,size]of [['Position',mesh.position,3],['Normal',mesh.normal,3],['UV',mesh.uv,2]]){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(attributes[name]);gl.vertexAttribPointer(attributes[name],size,gl.FLOAT,false,0,0);}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.index);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);frameDraws++;
  }
  // Expand each actual muscle's back faces by a bounded screen-space amount.
  // The normal surface pass covers their interiors, retaining individual seams.
  gl.uniform1f(uniforms.Outline,1);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);
  for(const mesh of meshes)if(mesh.source.kind==='muscle'){const active=material(mesh).selected;gl.uniform1f(uniforms.OutlineWidth,(active?2:.9)*dpr);gl.uniform3fv(uniforms.Border,active?selectionBorder:borderColor);drawMesh(mesh);}
  gl.disable(gl.CULL_FACE);gl.uniform1f(uniforms.Outline,0);gl.uniform3fv(uniforms.Border,borderColor);
  for(const mesh of meshes){
   const mat=material(mesh);gl.uniform3fv(uniforms.Color,mat.color);gl.uniform1f(uniforms.Fiber,mat.fiber);gl.uniform1f(uniforms.Selected,mat.selected);gl.uniform1f(uniforms.Gloss,mat.gloss);drawMesh(mesh);
  }
  totalFrames++;draws+=frameDraws;lastFrameDrawCalls=frameDraws;renderMs=performance.now()-start;lastDraw=now;
  performanceSamples.push({at:now,cpuMs:renderMs,dragging:pointers.size>0});if(performanceSamples.length>180)performanceSamples.shift();
  if(!pointers.size&&Math.hypot(...velocity)>.0001&&!reducedMotion.matches)requestDraw();else velocity=[0,0];
 }
 function requestDraw(){if(!frame&&!destroyed&&visible&&intersecting&&hasSize&&!contextLost)frame=win.requestAnimationFrame(render);}
 function resize(){
  if(destroyed)return;const rect=canvas.getBoundingClientRect(),dpr=Math.min(1.65,win.devicePixelRatio||1),width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));hasSize=rect.width>0&&rect.height>0;
  if(!hasSize){velocity=[0,0];if(frame)win.cancelAnimationFrame(frame);frame=0;return;}
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  requestDraw();
 }
 function pick(clientX,clientY){
  if(!gl||!program||contextLost||destroyed)return null;camera();const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return null;const x=(clientX-r.left)/r.width*2-1,y=1-(clientY-r.top)/r.height*2,near=transform(inverseProjection,[x,y,-1]),far=transform(inverseProjection,[x,y,1]),direction=normalize(sub(far,near));
  let nearest=Infinity,winner=null;
  for(const mesh of meshes){
   if(!rayBox(near,direction,mesh.bounds))continue;
   const {positions:p,indices:indices}=mesh.source;
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,d=rayTriangle(near,direction,[p[a],p[a+1],p[a+2]],[p[b],p[b+1],p[b+2]],[p[c],p[c+1],p[c+2]]);
    if(d!==null&&d<nearest){nearest=d;winner=mesh.source;}
   }
  }
  return winner?.muscle?winner:null;
 }
 function project(point){camera();const r=canvas.getBoundingClientRect(),p=transform(viewProjection,point);return {x:r.left+(p[0]+1)*.5*r.width,y:r.top+(1-p[1])*.5*r.height,z:p[2]};}
 function projectRegion(id,{visible:requireVisible=true}={}){
  const matches=meshes.filter(m=>m.source.id===id||m.source.muscle===id);
  for(const mesh of matches){const {positions:p,indices}=mesh.source,step=Math.max(3,Math.floor(indices.length/180/3)*3);
   for(let i=0;i<indices.length;i+=step){if(i+2>=indices.length)break;const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,point=[(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3],at=project(point);
    if(at.z>1||at.z<-1)continue;if(!requireVisible||pick(at.x,at.y)?.id===mesh.source.id)return {...at,id:mesh.source.id,muscle:mesh.source.muscle};
   }
  }
  return null;
 }
 function pointerPosition(e){return {x:e.clientX,y:e.clientY};}
 function distanceBetween(){const a=[...pointers.values()];return a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0;}
 canvas.addEventListener('pointerdown',event=>{
  if(event.button>0||destroyed)return;velocity=[0,0];pointers.set(event.pointerId,pointerPosition(event));
  try{canvas.setPointerCapture(event.pointerId);}catch{}
  if(pointers.size===1)drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,lastAt:event.timeStamp,moved:false,serial:++tapSerial};
  if(pointers.size===2){if(drag)drag.moved=true;pinch={distance:distanceBetween(),camera:distance};}
  if(event.pointerType==='mouse')canvas.focus({preventScroll:true});
 },listeners);
 canvas.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId))return;pointers.set(event.pointerId,pointerPosition(event));
  if(pointers.size>1&&pinch){distance=clamp(pinch.camera*pinch.distance/Math.max(15,distanceBetween()),1.35,5.2);requestDraw();return;}
  if(!drag||drag.id!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<7)return;drag.moved=true;
  const mx=event.clientX-drag.lastX,my=event.clientY-drag.lastY,dt=Math.max(8,event.timeStamp-drag.lastAt);yaw-=mx*.009;pitch=clamp(pitch+my*.006,-.62,.62);velocity=[clamp(-mx*.009/dt,-.0035,.0035),clamp(my*.006/dt,-.0018,.0018)];
  drag.lastX=event.clientX;drag.lastY=event.clientY;drag.lastAt=event.timeStamp;requestDraw();
 },listeners);
 function endPointer(event){
  if(!pointers.has(event.pointerId))return;const old=drag;pointers.delete(event.pointerId);
  if(event.type==='pointerup'&&old?.id===event.pointerId&&!old.moved&&pointers.size===0){const mesh=pick(event.clientX,event.clientY);updateSelection(mesh?.muscle||null);}
  if(event.type!=='pointerup')velocity=[0,0];
  try{if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);}catch{}
  if(pointers.size===1){const [id,p]=[...pointers][0];drag={id,x:p.x,y:p.y,lastX:p.x,lastY:p.y,lastAt:event.timeStamp,moved:true,serial:++tapSerial};}else drag=null;
  pinch=null;requestDraw();
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endPointer,listeners);
 canvas.addEventListener('wheel',event=>{event.preventDefault();distance=clamp(distance*Math.exp(clamp(event.deltaY,-100,100)*.0017),1.35,5.2);velocity=[0,0];requestDraw();},{...listeners,passive:false});
 canvas.addEventListener('keydown',event=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','Home','Escape'].includes(event.key))event.preventDefault();else return;
  velocity=[0,0];if(event.key==='ArrowLeft')yaw-=.16;if(event.key==='ArrowRight')yaw+=.16;if(event.key==='ArrowUp')pitch=clamp(pitch+.10,-.62,.62);if(event.key==='ArrowDown')pitch=clamp(pitch-.10,-.62,.62);
  if(event.key==='+'||event.key==='=')distance=clamp(distance*.88,1.35,5.2);if(event.key==='-'||event.key==='_')distance=clamp(distance/ .88,1.35,5.2);if(event.key==='Home')reset();if(event.key==='Escape')updateSelection(null);requestDraw();
 },listeners);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;loadGeneration++;loading=false;container.setAttribute('aria-busy','false');velocity=[0,0];if(frame)win.cancelAnimationFrame(frame);frame=0;status.style.display='block';announce('The 3D view is paused while graphics recover. Muscle information remains available.');container.dataset.renderer='recovering';},listeners);
 canvas.addEventListener('webglcontextrestored',()=>{releaseGPU();api.ready=initialize();},listeners);
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
 win.addEventListener('resize',resize,listeners);
 const intersectionObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{intersecting=entries[0].isIntersecting;if(!intersecting){velocity=[0,0];if(frame)win.cancelAnimationFrame(frame);frame=0;}else requestDraw();},{rootMargin:'40px'}):null;
 intersectionObserver?.observe(container);
 doc.addEventListener('visibilitychange',()=>{visible=doc.visibilityState!=='hidden';velocity=[0,0];if(!visible){for(const id of pointers.keys())try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}pointers.clear();drag=null;pinch=null;}if(!visible&&frame){win.cancelAnimationFrame(frame);frame=0;}if(visible)requestDraw();},listeners);
 function reset(){yaw=0;pitch=0;distance=3.8;target=[0,1.02,0];velocity=[0,0];requestDraw();}
 const api={canvas,
  get loading(){return loading;},get loadError(){return loadError;},get destroyed(){return destroyed;},
  setTheme(value){theme=value==='dark'?'dark':'light';requestDraw();},
  setScenario(value){exampleScenario=typeof value==='string'?value:null;regionFilter=exampleScenario?options.resolveRegionFilter?.(exampleScenario):null;counts=exampleScenario?options.resolveScenario?.(value)||{}:value||{};contributionMaximum=maximumContribution();if(selected)updateSelection(selected,false);requestDraw();},
  setContributions(value){this.setScenario(value);},
  setRegionFilter(value){regionFilter=typeof value==='function'?value:null;requestDraw();},
  setFilter(value){filter=value==='primary'?'primary':'all';requestDraw();},
  setView(view){yaw=({front:0,back:Math.PI,side:Math.PI/2,left:-Math.PI/2,right:Math.PI/2,'three-quarter':Math.PI/4}[view]??Number(view))||0;pitch=0;velocity=[0,0];requestDraw();},
  zoomBy(factor){distance=clamp(distance*factor,1.35,5.2);velocity=[0,0];requestDraw();},
  rotateBy(horizontal,vertical=0){yaw+=Number(horizontal)||0;pitch=clamp(pitch+(Number(vertical)||0),-.62,.62);velocity=[0,0];requestDraw();},
  selectMuscle(muscle,{notify=true}={}){return updateSelection(muscle,notify);},
  reset,projectRegion,pick,
  getRegionStyle(id){const mesh=meshes.find(m=>m.source.id===id);if(!mesh)return null;const style=material(mesh);return {id,muscle:mesh.source.muscle,role:style.role,canonicalRole:style.canonicalRole,color:[...style.color],selected:!!style.selected};},
  getDiagnostics(){return {renderer:container.dataset.renderer,concept,theme,camera:{yaw,pitch,distance,target:[...target]},selected:selection(),selectionOutlineIds:meshes.filter(m=>material(m).selected).map(m=>m.source.id),exampleScenario,filter,counts:structuredClone(counts),modelStats:model?.stats,modelFallback,modelLoadMs,loading,loadError:loadError?.message||null,meshCount:meshes.length,triangles:meshes.reduce((n,m)=>n+m.count/3,0),vertices:meshes.reduce((n,m)=>n+m.source.positions.length/3,0),frames:totalFrames,drawCalls:draws,drawCallsPerFrame:lastFrameDrawCalls,lastFrameMs:renderMs,lastDraw,framePending:!!frame,gpuBuffers:buffers.size,visible,intersecting,destroyed,contextLost,pointers:pointers.size,performanceSamples:performanceSamples.map(s=>({...s})),elapsedMs:performance.now()-started};},
  destroy(){if(destroyed)return;destroyed=true;loadGeneration++;loading=false;container.setAttribute('aria-busy','false');abort.abort();resizeObserver.disconnect();intersectionObserver?.disconnect();if(frame)win.cancelAnimationFrame(frame);frame=0;pointers.clear();drag=null;pinch=null;velocity=[0,0];releaseGPU();model=null;try{gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch{}gl=null;container.dataset.renderer='destroyed';if(options.restoreContent)container.replaceChildren(...originalChildren);}
 };
 api.ready=initialize();return api;
}
