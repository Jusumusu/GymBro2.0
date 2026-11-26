import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {browser} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';
import {EXERCISES} from '../src/exercises.js';

const out='artifacts/interactive-3d/distribution',work=path.resolve('work/interactive-3d/distribution'),snapshot=work+'/source',site=work+'/site';
await mkdir(out,{recursive:true});await mkdir(snapshot,{recursive:true});
for(const name of ['src','public','scripts','docs','package.json','index.html'])await cp(name,snapshot+'/'+name,{recursive:true});
const build=spawnSync(process.execPath,['scripts/build.mjs','--preview'],{cwd:snapshot,encoding:'utf8'});assert.equal(build.status,0,build.stderr);await cp(snapshot+'/dist',site+'/preview',{recursive:true});
const b=await browser({root:site,port:5391,debug:9461}),checks=[];
const pass=text=>{checks.push(text);console.log('PASS '+text);};
let base,date;
function fixture(id,custom=[]){
 const state=structuredClone(base),source=state.sessions.at(-1),exercise=source.exercises[0],entry=exercise.entries.at(-1);
 state.sessions=[{...source,id:'distribution-session',date,exercises:[{...exercise,id:'distribution-exercise',exerciseId:id,entries:Array.from({length:3},(_,i)=>({...entry,id:'distribution-'+i,type:'working',kg:60,reps:8,done:true,skipped:false}))}]}];
 state.customExercises=custom;return state;
}
async function seed(state){
 await b.js(`(await import('./src/storage.js')).saveState(${JSON.stringify(state)})`);await b.reload('document.querySelector(".sidebar")');await b.route('progress');await b.until('document.querySelector("[data-muscle-distribution]")');
 await b.js('globalThis.distributionWrites=0;const originalTransaction=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(stores,mode,...rest){if(mode==="readwrite"&&(stores==="state"||Array.from(stores).includes("state")))distributionWrites++;return originalTransaction.call(this,stores,mode,...rest)}');
 return b.data();
}
const rows=()=>b.js('Object.fromEntries([...document.querySelectorAll("[data-muscle-distribution]>div")].map(n=>[n.dataset.muscle,{role:n.dataset.role,value:Number(n.querySelector("progress").getAttribute("value")),label:n.querySelector("strong").textContent,description:n.querySelector("progress").getAttribute("aria-label")}]))');
try{
 await b.cdp('Emulation.setTimezoneOverride',{timezoneId:'Asia/Jerusalem'});await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');date=await b.js('(await import("./src/model.js")).today()');base=refinementFixture(date);base.photos=[];base.draft=makeDraft(base.plans[0],date);base.draft.notes='Keep this synthetic active workout';base.draft.restTimer={version:1,endsAt:Date.now()+600000,durationSeconds:600};

 const squat=fixture('squat'),exercise=squat.sessions[0].exercises[0],entry=exercise.entries[0];
 exercise.entries.push({...entry,id:'warmup',type:'warmup'},{...entry,id:'planned',done:false},{...entry,id:'skipped',done:false,skipped:true});
 const original=await seed(squat),squatRows=await rows();assert.equal(squatRows.Quads.value,3);assert.equal(squatRows.Glutes.value,2.25);assert.equal(squatRows.Glutes.label,'2.3');assert.equal(squatRows.Glutes.role,'secondary');assert.equal(squatRows.Hamstrings.value,0);assert.equal(squatRows.Core.value,.3);assert.equal(squatRows.Core.role,'stabilizer');assert.match(squatRows.Glutes.description,/0 direct sets; 2.3 weighted secondary; 0 weighted stabilizing/);assert.deepEqual(await b.data(),original);
 await b.js('document.querySelector("[data-muscle-distribution]").closest(".panel").scrollIntoView({block:"start",behavior:"instant"})');await b.js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');await b.shot(out+'/squat-distribution.png');pass('Actual isolated squat bars include raw 2.25 glute units, display 2.3, preserve primary/support roles and exclude warmup/planned/skipped work without inventing hamstrings');

 await b.route('muscles');await b.click('[data-action=muscle-side][data-view=back]');await b.click('.muscle-name-selector>summary');await b.click('.muscle-choices [data-muscle=Glutes]');assert.equal(await b.js('document.querySelector(".muscle-totals>div:nth-child(2) dd").textContent'),'2.3');assert.equal(await b.js('document.querySelector("[data-muscle=Glutes][data-region]").dataset.level'),'high');const raw=await b.js('(await import("./src/analytics.js")).muscleSets(await(await import("./src/storage.js")).loadState(),(await import("./src/model.js")).today()).Glutes.indirect');assert.equal(raw,2.25);assert.deepEqual(await b.data(),original);assert.equal(await b.js('distributionWrites'),0);pass('The 2D fallback displays the same rounded secondary amount and trained Glutes while the journal/raw analytics retain 2.25 with zero state writes');

 const benchBefore=await seed(fixture('bench')),bench=await rows();assert.equal(bench.Chest.value,3);assert.equal(bench.Triceps.value,1.5);assert.equal(bench.Shoulders.value,1.5);assert.equal(bench.Triceps.role,'secondary');assert.equal(bench.Glutes.value,0);assert.deepEqual(await b.data(),benchBefore);assert.equal(await b.js('distributionWrites'),0);pass('Actual bench presentation includes triceps and shoulder secondary work while unrelated groups stay neutral');

 const hingeBefore=await seed(fixture('rdl')),hinge=await rows();assert.equal(hinge.Hamstrings.value,3);assert.equal(hinge.Glutes.value,2.25);assert.equal(hinge['Spinal erectors'].value,.45);assert.equal(hinge['Spinal erectors'].label,'0.5');assert.equal(hinge['Spinal erectors'].role,'stabilizer');assert.deepEqual(await b.data(),hingeBefore);assert.equal(await b.js('distributionWrites'),0);pass('The RDL uses actual direct hamstrings, secondary glutes and lower stabilizing involvement with one-decimal display and unchanged full-precision records');

 const source=EXERCISES.find(e=>e.id==='gb-db-shrug'),custom={...source,name:'My original custom movement',muscle:'Quads',secondary:['Glutes']};delete custom.contributions;
 const collisionBefore=await seed(fixture(custom.id,[custom])),collision=await rows();assert.equal(collision.Quads.value,3);assert.equal(collision.Glutes.value,1.5);assert.equal(collision.Back.value,0);assert.deepEqual(await b.data(),collisionBefore);assert.equal(await b.js('distributionWrites'),0);pass('An older custom ID colliding with the shrug catalog retains its own declared quads/glutes mapping and historical identity');

 const edge=await b.js('(async()=>{const {muscleDistribution}=await import("./src/analytics.js"),{contributionSummary,formatContribution}=await import("./src/muscle-contributions.js"),s=await(await import("./src/storage.js")).loadState(),copy=structuredClone(s);copy.sessions[0].exercises[0].exerciseId="deleted-unknown-definition";return{unknown:muscleDistribution(copy,(await import("./src/model.js")).today()).trained.length,tiny:formatContribution(contributionSummary({Core:{direct:0,indirect:0,stabilizing:.025}}).trained[0].weighted,"en-US"),original:JSON.stringify(s)===JSON.stringify(await(await import("./src/storage.js")).loadState())};})()');assert.deepEqual(edge,{unknown:0,tiny:'<0.1',original:true});assert.deepEqual(b.errors,[]);pass('Browser-loaded engine leaves missing metadata unassigned and formats tiny positive estimates as <0.1 without a journal write or runtime error');
 await writeFile(out+'/results.json',JSON.stringify({checks,errors:b.errors,scope:'Actual isolated preview app in Chromium with synthetic saved sessions, existing active workout and timer. No physical iPhone/WebKit or music behavior certification.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();}
