import assert from 'node:assert/strict';
import {mkdir,writeFile,cp} from 'node:fs/promises';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';
import {startRest} from '../src/focus-timer.js';

const out='artifacts/interactive-3d/implementation/applied',previews='docs/interactive-3d/implementation/previews';
await mkdir(out,{recursive:true});await mkdir(previews,{recursive:true});
const b=await browser({root:'review-site',port:5487,debug:9557}),checks=[],captures=[];
const pass=name=>{checks.push(name);console.log('PASS '+name);};
const seed=async state=>{await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);await b.reload('document.querySelector(".sidebar")');};
async function capture(name){await b.js('document.fonts.ready');await sleep(100);await b.shot(out+'/'+name+'.png');await cp(out+'/'+name+'.png',previews+'/'+name+'.png');captures.push(name);}
async function tap(selector){await b.js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'nearest',behavior:'instant'})`);const p=await b.js(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()`);await b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(150);}
const retained=(actual,before)=>{for(const key of ['sessions','plans','weights','measurements','customExercises','photos'])assert.deepEqual(actual[key],before[key],key);assert.equal(actual.draft.id,before.draft.id);for(const e of before.draft.exercises){const saved=actual.draft.exercises.find(x=>x.id===e.id);assert.equal(saved.exerciseId,e.exerciseId);for(const set of e.entries){const next=saved.entries.find(x=>x.id===set.id);for(const key of ['kg','reps','rir','type'])assert.equal(next[key],set[key],key);}}};
try{
 await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});await b.cdp('Emulation.setTimezoneOverride',{timezoneId:'Asia/Jerusalem'});
 await b.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
 const date=await b.js('(await import("./src/model.js")).today()'),state=refinementFixture(date);state.photos=[];state.profile.timer=true;state.profile.restSeconds=120;state.draft=makeDraft(state.plans[0],date);state.draft.focusMode=true;
 for(const exercise of state.draft.exercises)for(const set of exercise.entries)Object.assign(set,{kg:exercise.exerciseId==='squat'?40:60,reps:8,rir:2});
 await seed(state);await b.route('workout');await b.until('document.querySelector(".focus-training-panel")');const original=await b.data();
 const geometry=await b.js('(()=>{const selectors=[".focus-card h2",".focus-training-panel input[data-field]",".focus-card [data-action=toggle-set]",".focus-carousel-controls"],rect=e=>{const r=e.getBoundingClientRect();return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};return{overflow:document.documentElement.scrollWidth>innerWidth+1,items:selectors.flatMap(s=>[...document.querySelectorAll(s)]).map(rect)}})()');
 assert.equal(geometry.overflow,false);assert.ok(geometry.items.length>=5);assert.ok(geometry.items.every(r=>r.left>=0&&r.right<=390+1&&r.top>=0&&r.bottom<=844+1),JSON.stringify(geometry));
 await b.js('window.__appliedShell=document.querySelector(".focus-workout");window.__appliedStage=document.querySelector(".focus-carousel")');
 pass('Actual Focus C exposes logging, previous context and navigation within the mobile viewport');
 const current=await b.js('document.querySelector("[data-focus-exercise]").dataset.focusExercise');
 const p=await b.js('(()=>{const r=document.querySelector(".focus-card h2").getBoundingClientRect();return{x:r.left+r.width*.7,y:r.top+r.height*.5}})()');
 await b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});for(let i=1;i<=6;i++){await b.cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x-i*18,y:p.y}]});await sleep(25);}await b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await b.until(`document.querySelector('[data-focus-exercise]').dataset.focusExercise!==${JSON.stringify(current)}`);await sleep(450);
 assert.equal(await b.js('document.querySelector(".focus-workout")===__appliedShell&&document.querySelector(".focus-carousel")===__appliedStage'),true);retained(await b.data(),original);
 pass('Native Motion C swipe navigates the saved draft while retaining the Focus shell, stage and every entered value');
 const setId=await b.js('document.querySelector(".focus-card [data-action=toggle-set]").dataset.set');await tap('.focus-card [data-action=toggle-set]');
 await b.until(`(async()=>{const s=await(await import('./src/storage.js')).loadState();return s.draft.exercises.flatMap(e=>e.entries).find(s=>s.id===${JSON.stringify(setId)})?.done;})()`);
 assert.equal(await b.js('document.querySelector(".focus-workout")===__appliedShell&&document.querySelector(".focus-carousel")===__appliedStage'),true);let saved=await b.data();retained(saved,original);assert.equal(saved.draft.exercises.flatMap(e=>e.entries).filter(s=>s.done).length,1);
 pass('Native set completion persists exactly one set without remounting the Focus shell or changing history');
 for(const theme of ['light','dark']){
  await b.route('settings');await b.fill('#appearance-form [name=theme]',theme);await b.route('workout');await b.until('document.querySelector(".focus-training-panel")');
  if(await b.js('Boolean(document.querySelector("[data-action=rest-dismiss]"))')){await b.click('[data-action=rest-dismiss]');await b.until('!document.querySelector("#rest-timer")');}
  await capture('focus-'+theme);const beforeMenu=await b.data();await tap('[data-workout-menu-toggle]');assert.equal(await b.js('document.querySelector("[data-workout-menu-toggle]").getAttribute("aria-expanded")'),'true');
  const actions=await b.js('[...document.querySelectorAll("[data-workout-menu-item]")].map(e=>e.dataset.action)');for(const action of ['time-dialog','rest-settings','pick-exercise','session-details','recovery-dialog','plates-dialog','discard','finish'])assert.equal(actions.filter(a=>a===action).length,1,action);
  await capture('menu-'+theme);await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape'});assert.deepEqual(await b.data(),beforeMenu);
  saved=await b.data();saved.draft.restTimer=startRest(2);await seed(saved);await b.until('document.querySelector("#rest-timer")?.dataset.phase==="complete"');
  const alert=await b.js('(()=>{const a=document.querySelector("#rest-timer"),d=a.querySelector(".rest-alert-dismiss"),r=d.getBoundingClientRect();return{width:r.width,height:r.height,bottom:r.bottom,top:r.top,position:getComputedStyle(a).position}})()');assert.equal(alert.position,'fixed');assert.ok(alert.height>=48&&alert.width>=100&&alert.top>=0&&alert.bottom<=844,JSON.stringify(alert));await capture('timer-'+theme);
  const beforeDismiss=await b.data();await tap('#rest-timer .rest-alert-dismiss');await b.until('!document.querySelector("#rest-timer")');const afterDismiss=await b.data();assert.equal(afterDismiss.draft.restTimer,undefined);const expectedDismiss=structuredClone(beforeDismiss);delete expectedDismiss.draft.restTimer;assert.deepEqual(afterDismiss,expectedDismiss);
  await b.route('muscles');await b.until('document.querySelector("[data-anatomy-viewer]")?.dataset.renderer==="webgl"&&document.querySelector("[data-anatomy-viewer]")?.getAttribute("aria-busy")==="false"');const beforeSelection=await b.data();await b.js('window.__appliedCanvas=document.querySelector("[data-anatomy-viewer] canvas")');await b.fill('[data-anatomy-muscle]','Chest');assert.equal(await b.js('document.querySelector("[data-anatomy-viewer] canvas")===__appliedCanvas'),true);assert.deepEqual(await b.data(),beforeSelection);await b.js('document.querySelector("[data-anatomy-viewer]").scrollIntoView({block:"center",behavior:"instant"})');await capture('anatomy-'+theme);
 }
 pass('Both themes render selected Anatomy B, Focus C, Menu A and Timer B with exact real controls and no menu/selection journal writes');
 retained(await b.data(),original);await b.route('progress');assert.equal(await b.js('document.querySelectorAll(".review-summary,#review-date").length'),0);assert.equal(await b.js('document.querySelectorAll("[data-muscle-distribution]>div").length'),14);await b.route('review');await b.until('document.querySelector(".review-unified-summary")');pass('Gains retains corrected distribution and the dedicated Weekly Review remains available after the visual integration');
 await b.until('navigator.serviceWorker.controller');const beforeOffline=await b.data();await b.cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await b.reload('document.querySelector(".sidebar")');await b.route('muscles');await b.until('document.querySelector("[data-anatomy-viewer]")?.dataset.renderer==="webgl"&&document.querySelector("[data-anatomy-viewer]")?.getAttribute("aria-busy")==="false"');assert.deepEqual(await b.data(),beforeOffline);assert.deepEqual(b.errors,[]);pass('The verified installed app loads real 3D anatomy offline while retaining the complete journal and active workout');
 const release=await b.js('({version:document.querySelector("meta[name=gymbro-version]").content,build:document.querySelector("meta[name=gymbro-build]").content})');
 await writeFile(out+'/results.json',JSON.stringify({release,checks,captures,geometry,errors:b.errors,scope:'Actual integrated app in Chromium with trusted touch, one real worker, fresh synthetic preview journal and both themes; physical iPhone/WebKit not certified.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();}
