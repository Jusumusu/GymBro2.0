import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {addDays} from '../src/calendar.js';
import {createBlock} from '../src/advanced-data.js';
import {EXERCISES} from '../src/exercises.js';
import {validateState} from '../src/model.js';

// Actual application integration, using only fresh synthetic browser storage.
const out='artifacts/smart-progression/applied',root=await mkdtemp('/tmp/gymbro-smart-applied-');
await mkdir(out,{recursive:true});await mkdir(root+'/preview');
await cp('src',root+'/preview/src',{recursive:true});await cp('public',root+'/preview',{recursive:true});await cp('index.html',root+'/preview/index.html');
const hashes=async base=>{const entries=['index.html',...(await readdir(base+'/src')).map(n=>'src/'+n)];return Object.fromEntries(await Promise.all(entries.map(async name=>[name,createHash('sha256').update(await readFile(base+'/'+name)).digest('hex')])));};
const inputs=await hashes(root+'/preview');
const b=await browser({root,port:5797,debug:9867}),checks=[],layouts=[],captures=[];
const pass=label=>{checks.push(label);console.log('PASS '+label);};
const data=()=>b.data();
const settle=async()=>{await b.js('document.fonts.ready');await sleep(220);};
const dims=(width,height=844)=>b.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
const seed=async state=>{validateState(state);await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);await b.reload('document.querySelector("#main")');await settle();};
const point=async selector=>{
 await b.js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`);await sleep(60);
 const p=await b.js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height,reachable:e===hit||e.contains(hit)}})()`);
 assert.ok(p.reachable,'Covered control '+selector+' '+JSON.stringify(p));assert.ok(p.height>=43.9,'Small target '+selector+' '+JSON.stringify(p));return p;
};
const tap=async selector=>{const p=await point(selector);await b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});await b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(160);};
const close=async()=>{await tap('dialog[open] .dialog-head [data-action=close]');await b.until('!document.querySelector("dialog[open]")');};
const shot=async name=>{await b.shot(out+'/'+name);captures.push(name);};
function fixture(on){
 const s=refinementFixture(on);s.photos=[];s.draft=null;s.upgrade.theme='light';s.profile.timer=true;s.profile.name='Synthetic approved UI QA';
 s.sessions=s.sessions.filter(w=>w.date<on);
 s.customExercises=[{...structuredClone(EXERCISES.find(e=>e.id==='db-bench')),id:'qa-personal-press',name:'My personal press'}];
 s.plans=[
  {id:'qa-push',name:'Push A',exercises:[{exerciseId:'pushup',sets:3,min:8,max:12,restSeconds:120,group:'A'},{exerciseId:'db-row',sets:2,min:8,max:12,group:'A'}]},
  {id:'qa-lower',name:'Lower B',exercises:[{exerciseId:'squat',sets:3,min:6,max:10,restSeconds:90},{exerciseId:'calf',sets:3,min:8,max:12}]},
  {id:'qa-custom',name:'Personal program',exercises:[{exerciseId:'qa-personal-press',sets:2,min:8,max:12}]}
 ];
 const history=(id,exerciseId,date)=>({id,name:'Separate '+exerciseId,planId:'qa-push',date,startedAt:Date.parse(date+'T10:00:00Z'),finishedAt:Date.parse(date+'T10:30:00Z'),notes:'Synthetic separate identity',readiness:4,exercises:[{id:id+'-exercise',exerciseId,sets:3,min:8,max:12,notes:'Saved history unchanged',entries:Array.from({length:3},(_,i)=>({id:id+'-set-'+i,kg:0,reps:12,rir:3,type:'working',done:true}))}]});
 for(let i=1;i<=3;i++)s.sessions.push(history('push-evidence-'+i,'pushup',addDays(on,-i*3)));
 s.sessions.push(history('separate-decline','gb-decline-pushup',addDays(on,-2)));
 s.upgrade.schedule=[{id:'qa-today',date:on,planId:'qa-lower',planName:'Lower B',status:'planned',time:'18:00'}];s.upgrade.recurring=[];s.upgrade.scheduleExceptions=[];
 const block=createBlock({id:'qa-block',name:'Existing block targets',goal:'hypertrophy',startDate:addDays(on,-1),duration:4,planIds:['qa-lower']});Object.assign(block.weeks[0],{min:7,max:9,setFactor:.66});s.upgrade.advanced.blocks=[block];
 return validateState(s);
}
try{
 await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
 const on=await b.js('(await import("./src/model.js")).today()'),state=fixture(on);await seed(state);await b.until('document.querySelector("[data-daily-workout]")');
 assert.equal(await b.js('document.querySelector("[data-daily-workout]").dataset.source'),'schedule');assert.equal(await b.js('document.querySelector(".daily-workout-card h2").textContent'),'Lower B');assert.ok(await b.js('document.querySelector(".daily-workout-metadata").textContent.includes("4 working sets")'));
 assert.ok(await b.js('document.querySelector(".next-session-list").textContent.includes("Barbell squat")'));
 assert.deepEqual((await data()).sessions,state.sessions);assert.deepEqual((await data()).plans,state.plans);assert.equal((await data()).upgrade.variationProgression.enabled,false);
 pass('Actual Today B prioritizes a scheduled second plan, keeps its matching movement preview, and leaves plans/history unchanged with variation suggestions off');
 await tap('[data-action=daily-why]');assert.ok(await b.js('document.querySelector("dialog").textContent.includes("Scheduled")'));assert.ok(await b.js('document.querySelector("dialog").textContent.includes("'+on+'")'));await close();
 await tap('[data-action=daily-choose]');await tap('dialog [data-action=daily-select][data-plan=qa-push]');assert.equal(await b.js('document.querySelector(".daily-workout-card h2").textContent'),'Push A');assert.equal((await data()).draft,null);
 await tap('[data-action=daily-pin]');assert.deepEqual((await data()).upgrade.dailyWorkout.selection,{date:on,planId:'qa-push'});await b.reload('document.querySelector("[data-daily-workout]")');await settle();assert.equal(await b.js('document.querySelector(".daily-workout-card h2").textContent'),'Push A');
 await tap('[data-action=daily-clear]');assert.equal((await data()).upgrade.dailyWorkout.selection,null);assert.equal(await b.js('document.querySelector(".daily-workout-card h2").textContent'),'Lower B');
 await tap('[data-action=daily-decline]');assert.equal(await b.js('document.querySelector("[data-daily-workout]").dataset.status'),'declined');assert.equal(await b.js('Boolean(document.querySelector("[data-action=daily-start]"))'),false);await tap('[data-action=daily-restore]');
 assert.deepEqual((await data()).sessions,state.sessions);assert.deepEqual((await data()).plans,state.plans);pass('Why/choose/pin/reload/clear/decline controls operate against actual journal preferences, with no implicit workout start');
 for(const theme of ['light','dark']){
  await b.route('settings');await b.fill('#appearance-form [name=theme]',theme);await b.route('workout');await settle();
  for(const width of [320,360,375,390,414,430,768]){
   await dims(width);await settle();const layout=await b.js(`(()=>{const e=document.querySelector('[data-daily-workout]'),r=e.getBoundingClientRect();return{width:innerWidth,page:document.documentElement.scrollWidth,card:{x:r.x,right:r.right,width:r.width},clipped:[...e.querySelectorAll('button')].map(b=>{const q=b.getBoundingClientRect();return{label:b.textContent,x:q.x,right:q.right,height:q.height}}).filter(q=>q.x<r.x-1||q.right>r.right+1||q.height<43.9)}})()`);
   assert.ok(layout.page<=width+1,JSON.stringify(layout));assert.deepEqual(layout.clipped,[]);await point('[data-action=daily-start]');layouts.push({area:'daily',theme,width,...layout});
   if(width===390){await b.js('scrollTo({top:0,behavior:"instant"})');await shot(theme+'-today-b.png');}
  }
 }
 pass('Today B retains unclipped 44px controls in both themes at all seven required phone/tablet widths');
 await dims(390);await b.route('settings');await b.fill('#appearance-form [name=theme]','light');await b.route('workout');await settle();
 for(const reduced of [false,true]){
  await b.cdp('Emulation.setEmulatedMedia',{features:reduced?[{name:'prefers-reduced-motion',value:'reduce'}]:[]});const p=await point('[data-action=daily-why]');await b.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});await b.cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await sleep(160);
  assert.equal(await b.js('getComputedStyle(document.querySelector("[data-action=daily-why]")).scale'),reduced?'none':'0.985');await b.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});await b.until('document.querySelector("dialog[open]")');await close();
 }
 await b.cdp('Emulation.setEmulatedMedia',{features:[]});
 const busy=await b.js(`(()=>{const button=document.querySelector('[data-action=daily-start]');button.click();const observed={disabled:button.disabled,busy:button.getAttribute('aria-busy')};button.click();button.dispatchEvent(new MouseEvent('click',{bubbles:true}));return observed})()`);assert.deepEqual(busy,{disabled:true,busy:'true'});await b.until('document.querySelector(".workout-list")');
 let current=await data();assert.equal(current.draft.planId,'qa-lower');assert.equal(current.draft.scheduledOccurrenceId,'one:qa-today');assert.equal(current.draft.blockContext.blockId,'qa-block');assert.equal(current.draft.exercises[0].sets,2);assert.deepEqual([current.draft.exercises[0].min,current.draft.exercises[0].max],[7,9]);assert.deepEqual(current.sessions,state.sessions);assert.deepEqual(current.plans,state.plans);
 pass('Minimal A has real restrained press feedback and a reduced-motion fallback; rapid start is guarded and atomically retains schedule linkage plus existing block targets');
 await tap('[data-action=focus-enter]');await b.until('document.querySelector("[data-focus-design=B]")');assert.ok(await b.js('Boolean(document.querySelector(".performance-surface .focus-previous"))'));await b.fill('.focus-inputs [data-field=kg]','63.75');await b.fill('.focus-inputs [data-field=reps]','9');await b.fill('.focus-inputs [data-field=rir]','');await sleep(350);
 current=await data();assert.equal(current.draft.exercises[0].entries[0].kg,63.75);assert.equal(current.draft.exercises[0].entries[0].rir,null);await tap('.focus-training-panel [data-action=toggle-set]');assert.ok((await data()).draft.exercises[0].entries[0].done);assert.ok((await data()).draft.restTimer);assert.equal(await b.js('Boolean(document.querySelector(".workout-motion-focus-plane"))'),false,'Focus B keeps set labels visible through completion');await shot('light-focus-b-integrated.png');
 await tap('[data-workout-menu-toggle]');await tap('[data-workout-menu-item][data-action=focus-exit]');await b.until('document.querySelector(".workout-list")');assert.equal((await data()).draft.exercises[0].entries[0].kg,63.75);pass('Actual Focus B shares precise logging, optional RIR, completion and rest with the normal workout view');
 await b.route('programs');await settle();const beforeMap=await data();await tap('[data-action=variation-plan][data-plan=qa-push]');await tap('dialog [data-action=variation-open][data-exercise=pushup]');await b.until('document.querySelector("[data-variation-map]")');
 assert.equal(await b.js('document.querySelector(".variation-master-toggle").getAttribute("aria-pressed")'),'false');assert.equal(await b.js('document.querySelectorAll(".variation-tree .variation-node").length'),4);
 await tap('.variation-node[data-exercise=gb-decline-pushup]');assert.ok(await b.js('document.querySelector(".variation-own-history").textContent.includes("1 separately saved session")'));assert.deepEqual((await data()).plans,beforeMap.plans);
 for(const theme of ['light','dark'])for(const width of [320,360,375,390,414,430,768]){
  await dims(width);await b.js(`window.GymBroAppearance.apply(${JSON.stringify(theme)})`);await settle();const layout=await b.js(`(()=>{const d=document.querySelector('dialog'),r=d.getBoundingClientRect();return{page:document.documentElement.scrollWidth,width:innerWidth,dialog:{left:r.left,right:r.right,scroll:d.scrollWidth,client:d.clientWidth},clipped:[...d.querySelectorAll('.variation-node')].map(b=>{const q=b.getBoundingClientRect();return{label:b.textContent,x:q.x,right:q.right,height:q.height}}).filter(q=>q.x<r.left-1||q.right>r.right+1||q.height<43.9)}})()`);
  assert.ok(layout.page<=width+1);assert.ok(layout.dialog.left>=-1&&layout.dialog.right<=width+1,JSON.stringify(layout));assert.ok(layout.dialog.scroll<=layout.dialog.client+1);assert.deepEqual(layout.clipped,[]);await point('.variation-node[data-exercise=gb-decline-pushup]');layouts.push({area:'tree',theme,width,...layout});if(width===390){await b.js('document.querySelector("dialog").scrollTop=0');await shot(theme+'-tree-a.png');}
 }
 pass('Tree A presents actual separate variation records while off and fits both themes across all seven required widths');
 await dims(390);await tap('dialog .variation-master-toggle');assert.equal((await data()).upgrade.variationProgression.enabled,true);await tap('[data-action=variation-review]');await b.until('document.querySelector("#variation-review-form")');assert.equal(await b.js('document.querySelector("[data-variation-prepare]").disabled'),true);
 for(const [name,value]of [['sets',2],['min',7],['max',11]])await b.fill('#variation-review-form [name='+name+']',value);
 for(const name of ['comfort','control','range','comparable','setup','target'])await tap('#variation-review-form label:has(input[name='+name+'])');assert.equal(await b.js('document.querySelector("[data-variation-prepare]").disabled'),false);
 await b.fill('#variation-review-form [name=max]',6);assert.equal(await b.js('document.querySelector("[data-variation-prepare]").disabled'),true);await b.fill('#variation-review-form [name=max]',11);assert.equal(await b.js('document.querySelector("[data-variation-prepare]").disabled'),false);
 await tap('[data-variation-prepare]');await b.until('document.querySelector(".variation-confirm")');assert.deepEqual((await data()).plans,beforeMap.plans);await tap('[data-action=variation-back]');assert.deepEqual((await data()).plans,beforeMap.plans);await tap('[data-action=variation-review]');await tap('[data-variation-prepare]');await b.until('document.querySelector(".variation-confirm")');await shot('tree-a-confirmation.png');
 await b.js(`(()=>{const button=document.querySelector('[data-action=variation-confirm]');button.click();button.click();button.dispatchEvent(new MouseEvent('click',{bubbles:true}));})()`);await b.until('document.querySelector(".variation-applied")');
 current=await data();assert.deepEqual(current.sessions,beforeMap.sessions);assert.deepEqual(current.draft,beforeMap.draft);assert.deepEqual(current.customExercises,beforeMap.customExercises);const changed=current.plans.find(p=>p.id==='qa-push').exercises[0];assert.deepEqual([changed.exerciseId,changed.sets,changed.min,changed.max,changed.restSeconds,changed.group],['gb-decline-pushup',2,7,11,120,'A']);assert.deepEqual(current.plans.find(p=>p.id==='qa-push').exercises[1],beforeMap.plans.find(p=>p.id==='qa-push').exercises[1]);assert.deepEqual(current.plans.filter(p=>p.id!=='qa-push'),beforeMap.plans.filter(p=>p.id!=='qa-push'));
 pass('Six explicit reviews and valid own targets are required; cancel preserves plans and only one confirmed exact-row replacement changes the future program, leaving draft/history/custom IDs intact');
 await close();const focus=await b.js('({action:document.activeElement.dataset.action,plan:document.activeElement.dataset.plan})');assert.deepEqual(focus,{action:'variation-plan',plan:'qa-push'});pass('Multi-step Tree A dialog returns keyboard focus to the saved-plan entry');
 await b.route('programs');await tap('[data-action=browse-library]');await b.fill('[data-browser-search]','Push-up');await sleep(180);await tap('[data-browser-results] .browser-row[data-exercise-id=pushup] .browser-info summary');
 const library=await b.js('Boolean(document.querySelector("[data-browser-results] .browser-row[data-exercise-id=pushup] .browser-info[open] [data-action=variation-open]"))');assert.equal(library,true);await tap('[data-browser-results] .browser-row[data-exercise-id=pushup] .browser-info[open] [data-action=variation-open]');await b.until('document.querySelector("[data-variation-map]")');await close();pass('The actual exercise library exposes supported variation maps without shadowing custom identities');
 current=await data();const restored=await b.js('(async()=>{const s=await(await import("./src/storage.js")).loadState(),backup=await import("./src/backup.js");return backup.parseBackup(await backup.exportBackup(s)).state})()');assert.deepEqual(restored,current);assert.deepEqual(b.errors,[]);pass('The actual native backup round-trips the integrated preferences, unchanged active workout and separate records with zero runtime exceptions');
 // Independently seed no-draft daily statuses; no personal storage is involved.
 const completed=structuredClone(state);completed.upgrade.schedule=[];completed.upgrade.recurring=[];completed.sessions.push({...structuredClone(completed.sessions.at(-1)),id:'qa-completed-today',date:on,planId:'qa-lower',name:'Lower B'});await seed(completed);await b.route('workout');assert.equal(await b.js('document.querySelector("[data-daily-workout]").dataset.status'),'completed');assert.equal(await b.js('Boolean(document.querySelector("[data-action=daily-start]"))'),false);
 const rest=structuredClone(state);rest.upgrade.schedule=[];rest.upgrade.advanced.blocks=[];const day=new Date(on+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'});rest.profile.trainingDays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].filter(d=>d!==day);await seed(rest);await b.route('workout');assert.equal(await b.js('document.querySelector("[data-daily-workout]").dataset.status'),'rest');assert.equal(await b.js('Boolean(document.querySelector("[data-action=daily-start]"))'),false);
 const fresh=structuredClone(state);fresh.sessions=[];fresh.upgrade.schedule=[];fresh.upgrade.advanced.blocks=[];fresh.profile.trainingDays=[];await seed(fresh);await b.route('workout');assert.equal(await b.js('document.querySelector("[data-daily-workout]").dataset.source'),'fallback');assert.ok(await b.js('document.querySelector(".daily-workout-reason").textContent.includes("saved workout")'));pass('Completed/rest/new-journal actual home states avoid repeated prompts or invented routine confidence');
 const currentHashes=await hashes('.'),changedInputs=Object.keys(inputs).filter(name=>inputs[name]!==currentHashes[name]);await rm(out+'/failure.png',{force:true});await rm(out+'/failure.json',{force:true});await writeFile(out+'/results.json',JSON.stringify({checks,layouts,captures,errors:b.errors,inputHashes:inputs,changedRuntimeInputsDuringRun:changedInputs,scope:'Private copied source/public application. Fresh Chromium synthetic journal; native touch/mouse and media emulation, real IndexedDB and native backup. No production storage, physical iOS/Android or hosted-Site reachability claim.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});await writeFile(out+'/failure.json',JSON.stringify({error:error.stack,checks,errors:b.errors},null,2)+'\n');throw error;}finally{await b.close();await rm(root,{recursive:true,force:true});}
