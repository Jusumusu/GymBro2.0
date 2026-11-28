// SPDX-License-Identifier: CC0-1.0
// Original, deterministic anatomy study. +Y is up; +Z is anterior.
// The independently addressable surfaces are closed triangle meshes, never images.
export const MODEL_SOURCE = 'Original Gym Bro procedural anatomy study, 2026';
export const CANONICAL_MUSCLES = Object.freeze(['Chest','Back','Quads','Hamstrings','Glutes','Shoulders','Biceps','Triceps','Calves','Core','Adductors','Spinal erectors','Forearms','Obliques']);
const TAU=Math.PI*2;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,n)=>a.map(v=>v*n);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length=a=>Math.hypot(...a),unit=a=>scale(a,1/(length(a)||1)),lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function finish(id,label,muscle,kind,positions,indices,uvs,extra={}){
 const normals=new Float32Array(positions.length);
 for(let i=0;i<indices.length;i+=3){const ia=indices[i]*3,ib=indices[i+1]*3,ic=indices[i+2]*3,a=positions.slice(ia,ia+3),b=positions.slice(ib,ib+3),c=positions.slice(ic,ic+3),n=cross(sub(b,a),sub(c,a));for(const at of [ia,ib,ic])for(let k=0;k<3;k++)normals[at+k]+=n[k];}
 const welded=new Map();for(let i=0;i<positions.length;i+=3){const key=positions.slice(i,i+3).map(n=>Math.round(n*1e6)).join(','),n=welded.get(key)||[0,0,0];for(let k=0;k<3;k++)n[k]+=normals[i+k];welded.set(key,n);}for(let i=0;i<positions.length;i+=3){const key=positions.slice(i,i+3).map(n=>Math.round(n*1e6)).join(',');normals.set(welded.get(key),i);}
 const center=[0,0,0];for(let i=0;i<positions.length;i++)center[i%3]+=positions[i]/(positions.length/3);
 for(let i=0;i<normals.length;i+=3){let n=Array.from(normals.slice(i,i+3));if(length(n)<1e-12)n=sub(positions.slice(i,i+3),center);if(length(n)<1e-12)n=[0,0,1];normals.set(unit(n),i);}
 return {id,label,muscle,kind,positions:new Float32Array(positions),normals,indices:new Uint16Array(indices),uvs:new Float32Array(uvs),...extra};
}
function gridFaces(rows,columns){const out=[];for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){const a=y*(columns+1)+x,b=a+1,c=a+columns+1,d=c+1;out.push(a,b,c,b,d,c);}return out;}
function ellipsoid(id,label,center,radii,{muscle=null,kind='bone',segments=24,rings=14,deform=null,...extra}={}){
 const p=[],uv=[];for(let j=0;j<=rings;j++){const v=j/rings,phi=v*Math.PI;for(let i=0;i<=segments;i++){const u=i/segments,theta=u*TAU;let point=[radii[0]*Math.sin(phi)*Math.cos(theta),radii[1]*Math.cos(phi),radii[2]*Math.sin(phi)*Math.sin(theta)];if(deform)point=deform(point);p.push(...add(center,point));uv.push(u,v);}}
 return finish(id,label,muscle,kind,p,gridFaces(rings,segments),uv,extra);
}
// A curved elliptical muscle belly with independently tapering origin/insertion.
function sweep(id,label,muscle,path,width,depth,{kind='muscle',segments=20,rings=18,belly=.5,taper=.55,relief=0,normal=[0,0,1],...extra}={}){
 const p=[],uv=[];const center=t=>{const q=lerp(path[0],path.at(-1),t);if(path.length>2){const bend=scale(sub(path[1],lerp(path[0],path.at(-1),.5)),Math.sin(t*Math.PI));return add(q,bend);}return q;};
 for(let j=0;j<=rings;j++){const t=j/rings,c=center(t),tangent=unit(sub(center(Math.min(1,t+.002)),center(Math.max(0,t-.002))));let horizontal=unit(cross(tangent,normal));if(length(horizontal)<.1)horizontal=[1,0,0];const front=unit(cross(horizontal,tangent));const envelope=t===0||t===1?.04:Math.pow(Math.sin(Math.PI*Math.pow(t,Math.log(.5)/Math.log(belly))),taper);
  for(let i=0;i<=segments;i++){const a=i/segments*TAU,ripple=1+relief*Math.cos(a*10),offset=add(scale(horizontal,Math.cos(a)*width*envelope*ripple),scale(front,Math.sin(a)*depth*envelope*ripple));p.push(...add(c,offset));uv.push(i/segments,t);}}
 const indices=gridFaces(rings,segments);const first=p.length/3;p.push(...center(0),...center(1));uv.push(.5,0,.5,1);for(let i=0;i<segments;i++){indices.push(first,i+1,i);const last=rings*(segments+1)+i;indices.push(first+1,last,last+1);}
 for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
 return finish(id,label,muscle,kind,p,indices,uv,extra);
}
const BODY_PROFILE=[
 [.905,.065,.065],[.95,.135,.085],[1.0,.158,.105],[1.075,.164,.101],[1.15,.142,.093],
 [1.24,.151,.103],[1.33,.181,.116],[1.42,.210,.126],[1.50,.225,.114],[1.545,.181,.086],[1.585,.067,.060]
];
function profile(y){for(let i=1;i<BODY_PROFILE.length;i++)if(y<=BODY_PROFILE[i][0]){const a=BODY_PROFILE[i-1],b=BODY_PROFILE[i],t=Math.max(0,(y-a[0])/(b[0]-a[0]));return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}return BODY_PROFILE.at(-1).slice(1);}
function torsoSurface(x,y,side){const [rx,rz]=profile(y);return side*rz*Math.sqrt(Math.max(.025,1-(x/rx)**2));}
function torso(rows=36,columns=32){const p=[],uv=[];for(let j=0;j<=rows;j++){const y=1.585-j/rows*.68,[rx,rz]=profile(y);for(let i=0;i<=columns;i++){const a=i/columns*TAU;p.push(rx*Math.cos(a),y,rz*Math.sin(a));uv.push(i/columns,j/rows);}}return finish('connective-torso','Thoracic and pelvic connective scaffold',null,'muscle',p,gridFaces(rows,columns),uv,{tint:'deep'});}
function resampleOutline(points,segments){for(let pass=0;pass<2;pass++){const smooth=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];smooth.push(lerp(a,b,.20),lerp(a,b,.80));}points=smooth;}const distances=[0];for(let i=0;i<points.length;i++)distances.push(distances.at(-1)+Math.hypot(...sub(points[(i+1)%points.length],points[i])));const total=distances.at(-1),out=[];for(let k=0;k<segments;k++){const at=total*k/segments;let i=0;while(distances[i+1]<at)i++;out.push(lerp(points[i],points[(i+1)%points.length],(at-distances[i])/(distances[i+1]-distances[i])));}return out;}
// Closed, curved fan-shaped muscle sheet. It follows the actual trunk surface.
function patch(id,label,muscle,outline,side,thickness,{segments=40,rings=10,fiber=[1,.2],relief=0,kind='muscle',surface=torsoSurface,...extra}={}){
 const rim=resampleOutline(outline,segments),center=outline.reduce((a,b)=>add(a,scale(b,1/outline.length)),[0,0]),p=[],uv=[],indices=[];
 const count=(rings+1)*(segments+1);
 for(let face=0;face<2;face++)for(let j=0;j<=rings;j++){const r=j/rings;for(let i=0;i<=segments;i++){const xy=lerp(center,rim[i%segments],r),dome=Math.sqrt(Math.max(0,1-r*r)),groove=relief*Math.cos((xy[0]*fiber[0]+xy[1]*fiber[1])*900)*dome;const z=surface(xy[0],xy[1],side)+side*(face===0?thickness*dome+groove:-.003*dome);p.push(xy[0],xy[1],z);uv.push((xy[0]*fiber[0]+xy[1]*fiber[1])*8,xy[1]*4);}}
 const area=outline.reduce((sum,a,i)=>{const b=outline[(i+1)%outline.length];return sum+a[0]*b[1]-b[0]*a[1];},0);const topReverse=area*side>0;
 for(let face=0;face<2;face++)for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const a=face*count+j*(segments+1)+i,b=a+1,c=a+segments+1,d=c+1,reverse=face===0?topReverse:!topReverse;indices.push(...(reverse?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
 return finish(id,label,muscle,kind,p,indices,uv,extra);
}
export function buildOriginalAnatomyModel({concept='b',quality='mobile'}={}){
 if(!['a','b','c'].includes(concept))throw Error('Unknown anatomy concept');
 const detailed=concept==='a',minimal=concept==='c',high=quality==='high',segments=high?24:detailed?18:minimal?10:14,rings=high?20:detailed?13:minimal?8:11,meshes=[],push=m=>meshes.push(m);
 const muscleOptions={segments,rings,relief:detailed?.013:0};
 const ell=(id,label,c,r,o={})=>push(ellipsoid(id,label,c,r,{segments:high?24:detailed?16:minimal?12:14,rings:high?16:detailed?11:minimal?8:10,...o}));
 const tube=(id,label,m,path,w,d,o={})=>push(sweep(id,label,m,path,w,d,{...muscleOptions,...o,segments:high?(o.segments||segments):Math.min(o.segments||segments,segments),rings:high?(o.rings||rings):Math.min(o.rings||rings,rings)}));
 const sheet=(id,label,m,outline,side,thick,o={})=>push(patch(id,label,m,outline,side,thick,{segments:high?48:detailed?24:minimal?16:22,rings:high?12:detailed?8:minimal?5:6,relief:detailed?.00065:0,...o, ...(high?{}:{segments:Math.min(o.segments||48,detailed?24:minimal?16:22),rings:Math.min(o.rings||12,detailed?8:minimal?5:6)})}));
 push(torso(detailed?36:minimal?24:30,detailed?32:minimal?24:28));
 ell('head','Head and facial scaffold',[0,1.825,.002],[.087,.121,.088],{kind:detailed?'muscle':'skin',deform:p=>{const t=p[1]/.121;if(t<-.25)p[0]*=1-(Math.abs(t)-.25)*.29;if(p[2]>.035&&t<.15)p[2]+=.009*(1-Math.abs(t));return p;}});
 ell('jaw','Mandibular contour',[0,1.748,.024],[.060,.037,.055],{kind:'skin'});
 tube('neck','Neck connective scaffold',null,[[0,1.733,-.005],[0,1.575,0]],.052,.050,{kind:'skin',belly:.65});
 ell('nose','Nasal bridge',[0,1.813,.091],[.015,.030,.019],{kind:'skin'});
 ell('nose-tip','Nasal tip',[0,1.796,.108],[.016,.010,.014],{kind:'skin'});
 ell('mouth','Mouth contour',[0,1.769,.085],[.026,.004,.008],{kind:'skin',tint:'lip'});
 ell('chin','Chin',[0,1.741,.069],[.029,.016,.020],{kind:'skin'});
 for(const s of [-1,1]){
  const side=s===-1?'right':'left',S=(p)=>[p[0]*s,p[1],p[2]],P=outline=>outline.map(([x,y])=>[x*s,y]);
  ell(`${side}-ear`,`${side} external ear`,S([.086,1.821,.002]),[.015,.028,.013],{kind:'skin'});
  ell(`${side}-eye`,`${side} eye recess`,S([.034,1.832,.082]),[.020,.011,.008],{kind:'skin',tint:'eye'});
  tube(`${side}-brow`,`${side} supraorbital contour`,null,[S([.014,1.85,.076]),S([.055,1.848,.070])],.009,.011,{kind:'skin'});
  if(detailed){
   sheet(`${side}-temporalis`,`${side} temporalis (illustrative, not training-mapped)`,null,P([[.052,1.884],[.079,1.858],[.075,1.809],[.057,1.828]]),1,.004,{surface:(x,y)=>.052,segments:24,rings:6});
   tube(`${side}-masseter`,`${side} masseter (illustrative, not training-mapped)`,null,[S([.062,1.805,.053]),S([.048,1.754,.055])],.014,.008,{segments:14,rings:12});
  }
  tube(`${side}-sternocleidomastoid`,`${side} sternocleidomastoid (illustrative)`,null,[S([.043,1.724,.012]),S([.018,1.579,.049])],.012,.010,{segments:14,rings:14});
  tube(`${side}-clavicle`,`${side} clavicle`,null,[S([.014,1.551,.083]),S([.125,1.558,.073]),S([.238,1.535,.026])],.008,.009,{kind:'bone',segments:14,rings:14});
  // Pectoralis follows the rib cage; the insertion converges toward the humerus.
  const pec=[[.012,1.535],[.126,1.545],[.224,1.518],[.263,1.470],[.225,1.413],[.115,1.385],[.015,1.409]];
  sheet(`${side}-pectoralis-major`,`${side} pectoralis major`,'Chest',P(pec),1,minimal?.026:.035,{fiber:[.65*s,.74]});
  if(detailed)sheet(`${side}-pectoralis-clavicular`,`${side} pectoralis major · clavicular fibers`,'Chest',P([[.017,1.544],[.132,1.555],[.234,1.522],[.235,1.498],[.116,1.513],[.015,1.515]]),1,.012,{fiber:[.35*s,.94]});
  // The three deltoid heads occupy different sides of the shoulder cap.
  ell(`${side}-shoulder-scaffold`,`${side} shoulder joint`,S([.265,1.510,-.002]),[.055,.059,.052],{kind:'muscle',tint:'deep'});
  tube(`${side}-deltoid-anterior`,`${side} anterior deltoid`,'Shoulders',[S([.246,1.535,.047]),S([.294,1.472,.049]),S([.317,1.386,.018])],.034,.029,{belly:.38});
  tube(`${side}-deltoid-lateral`,`${side} lateral deltoid`,'Shoulders',[S([.279,1.546,.002]),S([.321,1.487,.001]),S([.326,1.376,0])],.030,.039,{belly:.36,normal:[s,0,0]});
  tube(`${side}-deltoid-posterior`,`${side} posterior deltoid`,'Shoulders',[S([.246,1.532,-.044]),S([.295,1.465,-.049]),S([.319,1.386,-.019])],.033,.029,{belly:.38});
  tube(`${side}-humerus`,`${side} humeral connective scaffold`,null,[S([.288,1.445,0]),S([.379,1.192,0])],.032,.031,{kind:'muscle',tint:'deep'});
  tube(`${side}-biceps-long`,`${side} biceps brachii${detailed?' · long head':''}`,'Biceps',[S([.309,1.433,.043]),S([.345,1.318,.061]),S([.374,1.203,.026])],detailed?.026:.035,.035,{belly:.48});
  if(detailed)tube(`${side}-biceps-short`,`${side} biceps brachii · short head`,'Biceps',[S([.286,1.425,.033]),S([.323,1.317,.064]),S([.367,1.208,.027])],.018,.028,{belly:.48});
  tube(`${side}-brachialis`,`${side} brachialis`,'Biceps',[S([.342,1.335,.006]),S([.383,1.218,.012])],.027,.024,{belly:.62});
  tube(`${side}-triceps-long`,`${side} triceps brachii · long head`,'Triceps',[S([.283,1.443,-.043]),S([.333,1.321,-.057]),S([.378,1.197,-.027])],.029,.033,{belly:.48});
  tube(`${side}-triceps-lateral`,`${side} triceps brachii · lateral head`,'Triceps',[S([.324,1.414,-.024]),S([.366,1.300,-.035]),S([.382,1.201,-.023])],.022,.026,{belly:.40});
  ell(`${side}-elbow`,`${side} elbow`,S([.383,1.190,-.002]),[.031,.029,.030],{kind:'muscle',tint:'deep'});
  tube(`${side}-forearm-scaffold`,`${side} radial and ulnar scaffold`,null,[S([.385,1.176,0]),S([.440,.955,.002])],.024,.025,{kind:'muscle',tint:'deep'});
  tube(`${side}-brachioradialis`,`${side} brachioradialis`,'Forearms',[S([.405,1.201,.008]),S([.428,1.113,.023]),S([.455,.966,.012])],.023,.022,{belly:.27});
  tube(`${side}-forearm-flexors`,`${side} superficial forearm flexors`,'Forearms',[S([.373,1.160,.022]),S([.402,1.085,.041]),S([.436,.957,.020])],.024,.024,{belly:.30});
  tube(`${side}-forearm-extensors`,`${side} superficial forearm extensors`,'Forearms',[S([.390,1.173,-.025]),S([.422,1.092,-.032]),S([.443,.956,-.014])],.027,.021,{belly:.32});
  if(detailed){
   tube(`${side}-pronator`,`${side} pronator teres`,'Forearms',[S([.371,1.171,.029]),S([.420,1.086,.036])],.011,.009,{belly:.44});
   tube(`${side}-forearm-tendon`,`${side} flexor tendons`,null,[S([.421,1.035,.031]),S([.446,.923,.018])],.008,.005,{kind:'tendon',segments:12,rings:12});
  }
  ell(`${side}-palm`,`${side} palm`,S([.452,.889,.006]),[.034,.063,.019],{kind:'skin'});
  for(let finger=0;finger<4;finger++){const x=.429+finger*.016,start=.853-Math.abs(1.5-finger)*.003,end=.743+Math.abs(1.2-finger)*.013; tube(`${side}-finger-${finger}`,`${side} finger ${finger+1}`,null,[S([x,start,.007]),S([x+.006,(start+end)/2,.015]),S([x+.006,end,.009])],finger===3?.007:.008,.008,{kind:'skin',segments:10,rings:12,taper:.10});}
  tube(`${side}-thumb`,`${side} thumb`,null,[S([.429,.903,.011]),S([.408,.867,.021]),S([.405,.829,.019])],.010,.010,{kind:'skin',segments:12,rings:12,taper:.12});
  // Rectus is divided at tendinous intersections, not into new analytics groups.
  const abCount=minimal?3:4;for(let i=0;i<abCount;i++){const top=1.367-i*.066,bottom=top-.058;sheet(`${side}-rectus-${i+1}`,`${side} rectus abdominis · segment ${i+1}`,'Core',P([[.010,top],[.069,top-.005],[.078,bottom+.011],[.065,bottom],[.011,bottom]]),1,minimal?.012:.018,{fiber:[s,0],segments:minimal?24:32,rings:7});}
  sheet(`${side}-rectus-inferior`,`${side} rectus abdominis · inferior portion`,'Core',P([[.011,1.115],[.073,1.111],[.065,1.049],[.029,1.006],[.012,1.010]]),1,.012,{fiber:[s,0],segments:24,rings:7});
  sheet(`${side}-inguinal-oblique`,`${side} external oblique · inguinal portion`,'Obliques',P([[.084,1.140],[.151,1.126],[.162,1.085],[.101,1.039],[.039,1.008],[.065,1.081]]),1,.013,{fiber:[.7*s,.7],segments:26,rings:7});
  sheet(`${side}-external-oblique`,`${side} external oblique`,'Obliques',P([[.092,1.360],[.174,1.359],[.194,1.310],[.165,1.178],[.142,1.104],[.087,1.116],[.086,1.220]]),1,.019,{fiber:[.72*s,.69]});
  if(detailed)for(let i=0;i<3;i++)sheet(`${side}-oblique-slip-${i}`,`${side} external oblique · costal slip ${i+1}`,'Obliques',P([[.152+i*.006,1.396-i*.027],[.196+i*.006,1.391-i*.027],[.195+i*.003,1.365-i*.027],[.158,1.365-i*.027]]),1,.011,{fiber:[.6*s,.8],segments:22,rings:6});
  // Back surfaces wrap continuously over posterior and lateral thoracic volume.
  sheet(`${side}-trapezius-upper`,`${side} upper trapezius`,'Back',P([[.019,1.641],[.060,1.624],[.146,1.570],[.252,1.533],[.198,1.487],[.104,1.515],[.022,1.548]]),-1,.020,{fiber:[.6*s,-.8]});
  sheet(`${side}-trapezius-middle`,`${side} middle trapezius`,'Back',P([[.015,1.533],[.110,1.510],[.213,1.474],[.176,1.423],[.068,1.428],[.014,1.464]]),-1,.020,{fiber:[0,1]});
  sheet(`${side}-trapezius-lower`,`${side} lower trapezius`,'Back',P([[.016,1.464],[.104,1.428],[.151,1.397],[.073,1.303],[.017,1.240]]),-1,.016,{fiber:[.65*s,.76]});
  sheet(`${side}-infraspinatus`,`${side} infraspinatus (illustrative, not training-mapped)`,null,P([[.141,1.482],[.225,1.471],[.253,1.429],[.198,1.398],[.142,1.422]]),-1,.019,{fiber:[.4*s,.9]});
  sheet(`${side}-latissimus`,`${side} latissimus dorsi`,'Back',P([[.196,1.414],[.232,1.409],[.203,1.319],[.159,1.159],[.097,1.106],[.038,1.182],[.052,1.309],[.125,1.375]]),-1,.022,{fiber:[.8*s,-.6]});
  tube(`${side}-erector-spinae`,`${side} erector spinae`,'Spinal erectors',[S([.037,1.355,-.110]),S([.048,1.208,-.116]),S([.047,1.059,-.092])],minimal?.019:.023,.021,{belly:.55});
  // Posterior pelvic sheets have substantial volume and a medial cleft.
  sheet(`${side}-gluteus-maximus`,`${side} gluteus maximus`,'Glutes',P([[.020,1.104],[.113,1.132],[.175,1.098],[.191,1.030],[.158,.963],[.078,.946],[.020,.982]]),-1,minimal?.041:.052,{fiber:[.65*s,-.76]});
  tube(`${side}-gluteus-medius`,`${side} gluteus medius`,'Glutes',[S([.148,1.130,-.015]),S([.184,1.089,-.016]),S([.180,1.013,-.021])],.030,.036,{belly:.32,normal:[s,0,0]});
  // Femoral scaffold and anatomically separated anterior/posterior compartments.
  tube(`${side}-femur`,`${side} femoral connective scaffold`,null,[S([.116,1.001,0]),S([.125,.554,0])],.060,.060,{kind:'muscle',tint:'deep'});
  tube(`${side}-rectus-femoris`,`${side} rectus femoris`,'Quads',[S([.124,1.000,.071]),S([.128,.789,.083]),S([.124,.587,.042])],minimal?.034:.037,.026,{belly:.43});
  tube(`${side}-vastus-lateralis`,`${side} vastus lateralis`,'Quads',[S([.165,.982,.025]),S([.169,.793,.025]),S([.154,.590,.027])],.040,.036,{belly:.43});
  tube(`${side}-vastus-medialis`,`${side} vastus medialis`,'Quads',[S([.093,.901,.051]),S([.077,.722,.073]),S([.102,.570,.046])],.030,.027,{belly:.69});
  tube(`${side}-adductor-longus`,`${side} adductor longus`,'Adductors',[S([.055,.995,.014]),S([.064,.865,.033]),S([.087,.722,.012])],.032,.032,{belly:.32});
  if(detailed)tube(`${side}-adductor-magnus`,`${side} adductor magnus`,'Adductors',[S([.054,.975,-.029]),S([.067,.811,-.043]),S([.097,.648,-.020])],.027,.030,{belly:.46});
  tube(`${side}-biceps-femoris`,`${side} biceps femoris`,'Hamstrings',[S([.157,.989,-.077]),S([.170,.798,-.086]),S([.151,.566,-.035])],.034,.028,{belly:.45});
  tube(`${side}-semitendinosus`,`${side} semitendinosus`,'Hamstrings',[S([.082,.973,-.079]),S([.092,.780,-.100]),S([.103,.559,-.042])],.028,.025,{belly:.43});
  if(detailed)tube(`${side}-semimembranosus`,`${side} semimembranosus`,'Hamstrings',[S([.063,.941,-.049]),S([.078,.760,-.067]),S([.100,.575,-.034])],.019,.026,{belly:.42});
  ell(`${side}-knee`,`${side} knee connective scaffold`,S([.125,.548,.001]),[.040,.036,.040],{kind:'muscle',tint:'deep'});
  ell(`${side}-patella`,`${side} patella`,S([.125,.550,.047]),[.023,.027,.010],{kind:'tendon'});
  tube(`${side}-patellar-tendon`,`${side} patellar tendon`,null,[S([.125,.530,.046]),S([.126,.484,.031])],.013,.005,{kind:'tendon',segments:12,rings:10});
  tube(`${side}-shin`,`${side} tibial connective scaffold`,null,[S([.126,.506,.004]),S([.137,.131,.004])],.031,.031,{kind:'muscle',tint:'deep'});
  tube(`${side}-tibialis-anterior`,`${side} tibialis anterior (illustrative, not training-mapped)`,null,[S([.144,.496,.031]),S([.153,.339,.045]),S([.147,.151,.025])],.020,.019,{belly:.30});
  tube(`${side}-gastrocnemius-medial`,`${side} gastrocnemius · medial head`,'Calves',[S([.109,.509,-.034]),S([.100,.400,-.073]),S([.130,.228,-.032])],.029,.034,{belly:.31});
  tube(`${side}-gastrocnemius-lateral`,`${side} gastrocnemius · lateral head`,'Calves',[S([.150,.505,-.030]),S([.169,.405,-.063]),S([.141,.239,-.031])],.026,.030,{belly:.31});
  tube(`${side}-soleus`,`${side} soleus`,'Calves',[S([.134,.425,-.020]),S([.141,.307,-.050]),S([.139,.150,-.029])],.029,.026,{belly:.43});
  tube(`${side}-achilles`,`${side} Achilles tendon`,null,[S([.137,.263,-.041]),S([.140,.110,-.031])],.009,.010,{kind:'tendon',segments:12,rings:12});
  ell(`${side}-ankle`,`${side} ankle`,S([.139,.116,.004]),[.025,.031,.029],{kind:'muscle',tint:'deep'});
  ell(`${side}-foot`,`${side} foot`,S([.139,.067,.041]),[.045,.035,.102],{kind:'skin',deform:p=>[p[0]*(p[2]>.02?1.05:1),Math.max(p[1],-.028),p[2]]});
  for(let toe=0;toe<5;toe++){const x=.113+toe*.013;ell(`${side}-toe-${toe}`,`${side} toe ${toe+1}`,S([x,.053,.121-(toe*.005)]),[toe===0?.011:.008,.014,toe===0?.025:.019],{kind:'skin',segments:12,rings:8});}
  if(detailed){
   tube(`${side}-quadriceps-tendon`,`${side} quadriceps tendon`,null,[S([.124,.620,.053]),S([.125,.578,.053])],.019,.006,{kind:'tendon',segments:12,rings:10});
   tube(`${side}-iliotibial`,`${side} iliotibial tract`,null,[S([.197,.991,.005]),S([.205,.790,.009]),S([.163,.568,.015])],.005,.006,{kind:'tendon',segments:10,rings:20});
  }
 }
 tube('sternum','Sternum and linea alba',null,[[0,1.538,.116],[0,1.320,.128],[0,1.103,.103]],.005,.003,{kind:'tendon',segments:10,rings:30,taper:0});
 // A broader head and short neck preserve a natural full-body silhouette.
 for(const mesh of meshes){const cranial=/^(head|jaw|nose|nose-tip|mouth|chin)$/.test(mesh.id)||/-(ear|eye|brow|temporalis|masseter)$/.test(mesh.id);if(cranial)for(let i=0;i<mesh.positions.length;i+=3){mesh.positions[i]*=1.10;mesh.positions[i+1]=1.825+(mesh.positions[i+1]-1.825)*1.06-.025;}else if(mesh.id==='neck'||mesh.id.endsWith('-sternocleidomastoid'))for(let i=1;i<mesh.positions.length;i+=3)mesh.positions[i]=1.575+(mesh.positions[i]-1.575)*.80;}
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let vertices=0,triangles=0;for(const mesh of meshes){vertices+=mesh.positions.length/3;triangles+=mesh.indices.length/3;for(let i=0;i<mesh.positions.length;i++) {const k=i%3;min[k]=Math.min(min[k],mesh.positions[i]);max[k]=Math.max(max[k],mesh.positions[i]);}}
 return {concept,meshes,bounds:{min,max},stats:{meshes:meshes.length,muscleMeshes:meshes.filter(m=>m.muscle).length,vertices,triangles,source:MODEL_SOURCE}};
}
export const createAnatomyModel=buildOriginalAnatomyModel;
export const buildAnatomyModel=buildOriginalAnatomyModel;
