import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';
import {selectActiveSet} from '../src/active-workout.js';

const baseline=process.env.GYMBRO_FOCUS_BASELINE==='1',out='artifacts/smart-progression/focus-applied',root=await mkdtemp('/tmp/gymbro-focus-b-');
await mkdir(out,{recursive:true});await mkdir(root+'/preview');await cp('src',root+'/preview/src',{recursive:true});await cp('public',root+'/preview',{recursive:true});
const head=name=>{const r=spawnSync('git',['show','HEAD:'+name],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout;};
let html=baseline?head('index.html'):await readFile('index.html','utf8');if(!html.includes('smart-focus.css'))html=html.replace('</head>','<link rel="stylesheet" href="./src/smart-focus.css"></head>');
await writeFile(root+'/preview/index.html',html);if(baseline)await writeFile(root+'/preview/src/app.js',head('src/app.js'));
const b=await browser({root,port:5795,debug:9865}),checks=[],layouts=[];
const pass=label=>{checks.push(label);console.log('PASS '+label);};
const dimensions=(width,height)=>b.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
const settle=async()=>{await b.js('document.fonts.ready');await sleep(80);};
const read=()=>b.data();
const reveal=async selector=>{
 await b.js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})`);await sleep(30);
 const result=await b.js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {x:r.x,y:r.y,width:r.width,height:r.height,hit:hit===e||e.contains(hit)}})()`);
 assert(result.hit,'Unreachable control '+selector+' '+JSON.stringify(result));assert(result.height>=43.9,'Small target '+selector);return result;
};
try{
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
 const state=refinementFixture('2026-12-11');state.photos=[];state.upgrade.theme='light';state.profile.timer=true;state.draft=makeDraft(state.plans[0],'2026-12-11');state.draft.focusMode=true;
 const first=state.draft.exercises[0];first.entries.forEach((set,i)=>Object.assign(set,{kg:24,reps:10,rir:i===1?null:2,done:i===0}));selectActiveSet(state.draft,first.entries[1].id);
 await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);await b.reload('document.querySelector("[data-focus-design=B]")');await settle();
 assert.equal(await b.js('Boolean(document.querySelector(".focus-training-panel .focus-previous"))'),true);assert.equal(await b.js('Boolean(document.querySelector(".focus-session-tools"))'),false);assert.equal(await b.js('document.querySelectorAll(".focus-set-picker [data-action=focus-set]").length'),3);
 pass('Actual approved Focus B uses one performance card, a concise set list and the bottom exercise picker');
 for(const theme of ['light','dark'])for(const width of [320,360,375,390,414,430,768,1440])for(const height of [568,740,844]){
  await dimensions(width,height);await b.js(`window.GymBroAppearance.apply(${JSON.stringify(theme)})`);await settle();
  for(const selector of ['.focus-inputs [data-field=kg]','.focus-inputs [data-field=reps]','.focus-inputs [data-field=rir]','.focus-training-panel [data-action=toggle-set]','[data-action=focus-choose]'])await reveal(selector);
  const layout=await b.js(`(()=>{const p=document.querySelector('.focus-workout'),r=p.getBoundingClientRect(),list=getComputedStyle(p.querySelector('.focus-set-picker'));return{page:document.documentElement.scrollWidth,width:innerWidth,scrollX,scrollY,overflow:p.scrollWidth>p.clientWidth+1,pane:{top:r.top,bottom:r.bottom},setDirection:list.flexDirection}})()`);
  assert(layout.page<=width+1,JSON.stringify({theme,width,height,layout}));assert.equal(layout.overflow,false);assert.equal(layout.setDirection,'column');assert.equal(layout.scrollX,0);assert.equal(layout.scrollY,0);layouts.push({theme,width,height,...layout});
  if(width===390&&height===844){await b.js('document.querySelector(".focus-viewport-scroll").scrollTop=0');await b.shot(out+'/'+theme+'-focus-b.png');}
 }
 pass('48 paired-theme phone/tablet/desktop layouts retain 44px reachable fields/actions and a vertical set list without horizontal page overflow');
 await dimensions(390,844);await b.js('window.GymBroAppearance.apply("light")');
 await b.js('window.__focusEditor=document.querySelector(".focus-inputs [data-field=kg]");window.__focusEditor.focus()');await b.fill('.focus-inputs [data-field=kg]',63.75);await b.fill('.focus-inputs [data-field=reps]',9);await b.fill('.focus-inputs [data-field=rir]','');
 assert.equal(await b.js('window.__focusEditor===document.querySelector(".focus-inputs [data-field=kg]")'),true);
 await b.click('.focus-training-panel [data-action=toggle-set]');let next=await read();assert.equal(next.draft.exercises[0].entries[1].kg,63.75);assert.equal(next.draft.exercises[0].entries[1].reps,9);assert.equal(next.draft.exercises[0].entries[1].rir,null);assert.equal(next.draft.exercises[0].entries[1].done,true);assert(next.draft.restTimer);
 await b.click('[data-action=rest-pause]');next=await read();assert(next.draft.restTimer.pausedRemainingMs>=0);await b.click('[data-action=rest-resume]');next=await read();assert.equal(next.draft.restTimer.pausedRemainingMs,undefined);
 assert.deepEqual(next.sessions,state.sessions);assert.deepEqual(next.plans,state.plans);assert.deepEqual(next.weights,state.weights);
 pass('Real edit/autosave keeps the input node, exact 63.75kg, optional RIR and normal completion/rest semantics; saved records stay exact');
 await b.click('[data-action=focus-choose]');await b.until('document.querySelector("dialog[open] .focus-exercise-picker")');const id=next.draft.exercises[2].id;
 await b.click('dialog [data-action=focus-choose-go][data-id="'+id+'"]');await b.until('!document.querySelector("dialog[open]")');assert.equal((await read()).draft.focusExerciseId,id);assert.equal(await b.js('document.activeElement.dataset.action'),'focus-choose');
 await b.click('[data-action=focus-nav][data-offset="-1"]');assert.equal((await read()).draft.focusExerciseId,next.draft.exercises[1].id);
 await b.click('[data-workout-menu-toggle]');await b.click('[data-workout-menu-item][data-action=focus-exit]');assert.equal((await read()).draft.focusMode,false);assert.ok(await b.js('Boolean(document.querySelector(".set-row.complete"))'));await b.click('[data-action=focus-enter]');
 pass('The actual picker selects any existing exercise and restores keyboard focus; previous/next and menu exit agree with the full workout');
 for(const height of [568,360]){await dimensions(320,height);await b.js('document.documentElement.style.fontSize="20px"');await settle();for(const field of ['kg','reps','rir'])await reveal('.focus-inputs [data-field='+field+']');await reveal('.focus-training-panel [data-action=toggle-set]');assert.equal(await b.js('document.documentElement.scrollWidth<=innerWidth+1'),true);}
 await b.js('document.documentElement.style.fontSize=""');await dimensions(390,844);
 pass('Large text and a reduced 360px visual height keep every editor field and completion action reachable through the bounded content scroller');
 const special=structuredClone(state);special.profile.timer=false;special.draft=makeDraft({...special.plans[0],exercises:special.plans[0].exercises.map((e,i)=>({...e,warmups:i<2?1:0,group:i<2?'A':''}))},'2026-12-11');for(const e of special.draft.exercises)for(const row of e.entries)Object.assign(row,{kg:35,reps:8,rir:2});
 const groupFirst=special.draft.exercises[0];groupFirst.entries[2].type='drop';groupFirst.entries[2].skipped=true;groupFirst.entries[3].type='failure';special.draft.focusMode=true;special.draft.focusExerciseId=groupFirst.id;special.draft.focusSetId=groupFirst.entries[0].id;
 await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(special)}))()`);await b.reload('document.querySelector("[data-focus-design=B]")');
 assert.match(await b.js('document.querySelector(".focus-set-meta").textContent'),/Warm-up/);assert.match(await b.js('document.querySelector(".focus-superset").textContent'),/Superset A/);
 await b.click('[data-action=focus-set][data-set="'+groupFirst.entries[2].id+'"]');assert.match(await b.js('document.querySelector(".focus-set-meta").textContent'),/Skipped.*Drop set/);
 await b.click('[data-action=focus-set][data-set="'+groupFirst.entries[3].id+'"]');assert.match(await b.js('document.querySelector(".focus-set-meta").textContent'),/To failure/);
 await b.click('[data-action=focus-set][data-set="'+groupFirst.entries[0].id+'"]');const progressBefore=await b.js('document.querySelector("[data-workout-progress-label]").textContent');await b.click('.focus-training-panel [data-action=toggle-set]');
 assert.equal(await b.js('document.querySelector("[data-workout-progress-label]").textContent'),progressBefore);const specialSaved=await read();assert.equal(specialSaved.draft.exercises[0].entries[0].done,true);assert.deepEqual(specialSaved.draft.exercises[0].entries.slice(1),groupFirst.entries.slice(1));assert.equal(specialSaved.draft.exercises[1].group,'A');assert.deepEqual(specialSaved.sessions,state.sessions);
 pass('Actual warm-up, skipped drop, failure and superset review retain their values/types; warm-up completion does not advance required working-set progress');
 specialSaved.draft.restTimer={version:1,id:'focus-b-native-expiry',endsAt:Date.now()+1300,durationSeconds:2};
 await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(specialSaved)}))()`);await b.reload('document.querySelector("#rest-timer")');await b.js('window.__timerInput=document.querySelector(".focus-inputs input")');await b.until('document.querySelector("#rest-timer").dataset.phase==="complete"');
 assert.equal(await b.js('window.__timerInput===document.querySelector(".focus-inputs input")'),true);await dimensions(320,360);await b.js('document.documentElement.style.fontSize="20px"');await settle();await reveal('.focus-inputs [data-field=kg]');await reveal('.rest-alert-dismiss');
 await b.click('.rest-alert-dismiss');assert.equal(await b.js('Boolean(document.querySelector("#rest-timer"))'),false);assert.deepEqual((await read()).draft.exercises,specialSaved.draft.exercises);await b.js('document.documentElement.style.fontSize=""');
 pass('The shared timer expires without replacing the editor; large-text keyboard-height input and dismissal remain reachable and preserve every set');
 assert.deepEqual(b.errors,[]);await rm(out+'/failure.png',{force:true});await writeFile(out+'/results.json',JSON.stringify({checks,layouts,errors:b.errors,baselineShell:baseline,scope:'Actual source app, synthetic journal, Chromium viewport/touch/DOM checks. '+(baseline?'HEAD app/index shell plus the new Focus module/controller/CSS, for isolated development.':'Current integrated source app.')+' No physical phone, WebKit or real mobile keyboard certification.'},null,2)+'\n');
}catch(error){console.log('GEOMETRY',await b.js(`(()=>{const box=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{class:e.className,y:r.y,h:r.height,scroll:e.scrollTop,scrollHeight:e.scrollHeight,client:e.clientHeight,overflow:s.overflow,flex:s.flex,minHeight:s.minHeight}};return{active:document.activeElement.outerHTML.slice(0,150),boxes:[...document.querySelectorAll('.focus-workout,.focus-viewport-scroll,.focus-carousel,.focus-card,.focus-training-panel,.focus-inputs,[data-field=kg],.focus-rest-slot')].map(box)}})()`));await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();await rm(root,{recursive:true,force:true});}
