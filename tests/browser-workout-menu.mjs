import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';

// Snapshot every source/asset byte before starting Chromium. Parallel feature
// work and a later build cannot change the candidate under this test.
const snapshot=await mkdtemp(tmpdir()+'/gymbro-menu-candidate-'),out=process.env.GYMBRO_MENU_OUT||'artifacts/interactive-3d/menu-implementation';
await mkdir(out,{recursive:true});await cp('src',snapshot+'/src',{recursive:true});await cp('public',snapshot,{recursive:true});
const html=(await readFile('index.html','utf8')).replace('<head>','<head><meta name="gymbro-environment" content="preview">');
assert.match(html,/workout-menu.css/,'The actual app must link the approved menu stylesheet');await writeFile(snapshot+'/index.html',html);
const source=await readFile(snapshot+'/src/app.js','utf8');assert.match(source,/createWorkoutMenu/,'The actual app must mount the menu controller');
const b=await browser({root:snapshot,port:Number(process.env.GYMBRO_MENU_PORT||5593),debug:Number(process.env.GYMBRO_MENU_DEBUG||9663)}),checks=[],geometry=[],handlers=[];
const inventory=['time-dialog','rest-settings','pick-exercise','session-details','recovery-dialog','plates-dialog','discard','finish'];
const pass=name=>{checks.push(name);console.log('PASS '+name);};
const dimensions=(width,height)=>b.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
const key=async(name,modifiers=0)=>{await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:name,code:name,windowsVirtualKeyCode:name==='Tab'?9:name==='Escape'?27:undefined,modifiers});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:name,code:name,modifiers});await sleep(50);};
const menuOpen=()=>b.js('!document.querySelector("[data-workout-menu-panel]").hidden');
const open=async()=>{await b.js('document.querySelector("[data-workout-menu-toggle]").scrollIntoView({block:"nearest",behavior:"instant"})');await b.click('[data-workout-menu-toggle]');assert.equal(await menuOpen(),true);};
const select=async action=>{await open();await b.click(`[data-workout-menu-item][data-action="${action}"]`);assert.equal(await menuOpen(),false);};
const seed=async({focus=false,editing=false,theme='light'}={})=>{
 const state=refinementFixture('2026-11-29');state.photos=[];state.upgrade.theme=theme;state.draft=makeDraft(state.plans[0],'2026-11-29');state.draft.id='menu-synthetic-draft';state.draft.notes='Synthetic session note retained';
 for(const exercise of state.draft.exercises)for(const set of exercise.entries)Object.assign(set,{kg:20,reps:8,rir:2});
 state.draft.exercises[0].entries[0].done=true;state.draft.focusMode=focus;if(editing){state.draft.editingId=state.sessions[0].id;state.draft.id=state.sessions[0].id;state.draft.startedAt=state.sessions[0].startedAt;}
 await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);await b.js('location.hash="workout"');await b.reload('document.querySelector("[data-workout-toolbar]")');
 await b.js(`window.menuEvidence={writes:0,dispatch:[]};const transaction=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(...args){if(args[1]==='readwrite')menuEvidence.writes++;return transaction.apply(this,args);};document.addEventListener('click',event=>{const item=event.target.closest('[data-workout-menu-item]');if(item)menuEvidence.dispatch.push({action:item.dataset.action,closed:item.closest('[data-workout-toolbar]').querySelector('[data-workout-menu-panel]').hidden,expanded:item.closest('[data-workout-toolbar]').querySelector('[data-workout-menu-toggle]').getAttribute('aria-expanded')});},true);`);
 return b.data();
};
const closeDialog=async()=>{await b.click('dialog [data-action=close]');await b.until('!document.querySelector("dialog[open]")');};
try{
 await b.navigate('/');await b.until('document.querySelector("#onboard-form")');await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 for(const focus of [false,true]){
  await dimensions(390,844);const initial=await seed({focus});
  assert.equal(await b.js('document.querySelector("[data-workout-toolbar] .workout-focus-toggle").getAttribute("aria-pressed")'),String(focus));
  assert.ok(await b.js('document.querySelectorAll(".exercise-jump-nav button").length')>=3);
  await b.js('window.unsavedMenuField=document.querySelector(".set-row input[data-field=kg]");unsavedMenuField.value="72.375";');
  await open();assert.deepEqual(await b.js('[...document.querySelectorAll("[data-workout-menu-item]")].map(item=>item.dataset.action)'),[...inventory,...(focus?['focus-skip','focus-exit']:[])]);
  for(const [name,wanted] of [['Home','time-dialog'],['End',focus?'focus-exit':'finish'],['ArrowDown','time-dialog'],['ArrowUp',focus?'focus-exit':'finish']]){await key(name);assert.equal(await b.js('document.activeElement.dataset.action'),wanted);}
  await key('Escape');assert.equal(await menuOpen(),false);assert.equal(await b.js('document.activeElement.matches("[data-workout-menu-toggle]")'),true);
  await open();await b.click('[data-workout-menu-close]');assert.equal(await menuOpen(),false);assert.equal(await b.js('document.activeElement.matches("[data-workout-menu-toggle]")'),true);
  await open();await key('Tab');assert.equal(await menuOpen(),false);assert.equal(await b.js('Boolean(document.activeElement.closest("[data-workout-menu-panel]"))'),false);
  await open();await key('Tab',8);assert.equal(await menuOpen(),false);assert.equal(await b.js('document.activeElement.matches(".workout-focus-toggle")'),true);
  await b.js('document.querySelector("[data-workout-menu-toggle]").focus()');await key('ArrowUp');assert.equal(await b.js('document.activeElement.dataset.action'),focus?'focus-exit':'finish');await key('Escape');
  for(const mode of ['pointer','touch']){
   await open();if(mode==='pointer'){await b.cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:3,y:3,button:'left',clickCount:1});await b.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:3,y:3,button:'left',clickCount:1});}else{await b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:3,y:3}]});await b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}assert.equal(await menuOpen(),false);
  }
  assert.equal(await b.js('unsavedMenuField===document.querySelector(".set-row input[data-field=kg]")&&unsavedMenuField.value==="72.375"'),true);assert.equal(await b.js('menuEvidence.writes'),0);assert.deepEqual(await b.data(),initial);
  pass(`${focus?'Focus':'Normal'} menu keyboard, close, pointer and touch dismissal retain the exact edited field and perform zero journal writes`);
  await open();await b.route('settings');await b.route('workout');assert.equal(await menuOpen(),false);assert.equal(await b.js('document.querySelector("[data-workout-menu-toggle]").getAttribute("aria-expanded")'),'false');
  pass(`${focus?'Focus':'Normal'} route/remount removes stale menu visibility and anchors`);
 }
 for(const theme of ['light','dark'])for(const focus of [false,true]){
  await seed({theme,focus});
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,740],[390,320],[1440,900]]){
   await dimensions(width,height);await open();const layout=await b.js(`(()=>{const panel=document.querySelector('[data-workout-menu-panel]'),r=panel.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,client:panel.clientHeight,scroll:panel.scrollHeight,horizontal:panel.scrollWidth>panel.clientWidth,items:[...panel.querySelectorAll('[role=menuitem]')].map(item=>({action:item.dataset.action,height:item.getBoundingClientRect().height})),pageOverflow:document.documentElement.scrollWidth>innerWidth}})()`);
   assert.ok(layout.x>=0&&layout.y>=0&&layout.right<=width+1&&layout.bottom<=height+1,JSON.stringify({theme,focus,width,height,layout}));assert.equal(layout.horizontal,false);assert.equal(layout.pageOverflow,false);assert.ok(layout.items.every(item=>item.height>=44));if(height===320)assert.ok(layout.scroll>layout.client);geometry.push({theme,focus,width,height,...layout});
   await key('End');assert.equal(await b.js('document.activeElement.dataset.action'),focus?'focus-exit':'finish');assert.equal(await b.js('(()=>{const r=document.activeElement.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()'),true);
   if(width===390&&height===844){await key('Home');await b.shot(resolve(out,`${focus?'focus':'normal'}-${theme}.png`));}
   await key('Escape');
  }
 }
 pass('Both themes and views keep every 44px menu action within six phone/desktop/keyboard viewports with vertical scrolling on short screens');
 await dimensions(390,844);
 for(const focus of [false,true])for(const action of inventory){
  const before=await seed({focus});await select(action);
  if(action==='time-dialog'){await b.until('document.querySelector("#time-budget-form")');await b.fill('#time-budget-form [name=minutes]',15);await b.submit('#time-budget-form');assert.equal(await b.js('document.querySelector("dialog h2").textContent'),'Review your shorter session');assert.ok(await b.js('document.querySelectorAll(".time-changes li").length')>=3);await closeDialog();assert.deepEqual((await b.data()).draft,before.draft);}
  if(action==='rest-settings'){await b.fill('#rest-settings-form [name=seconds]',31);await b.submit('#rest-settings-form');assert.equal((await b.data()).draft.restTimer.durationSeconds,31);assert.deepEqual((await b.data()).draft.exercises,before.draft.exercises);}
  if(action==='pick-exercise'){await b.fill('dialog [data-browser-search]','leg press');await b.until('document.querySelector("dialog [data-action=browser-select]")');await b.click('dialog [data-action=browser-select]');assert.equal((await b.data()).draft.exercises.length,4);assert.deepEqual((await b.data()).draft.exercises.slice(0,3),before.draft.exercises);}
  if(action==='session-details'){await b.fill('#session-form [name=name]','Menu QA renamed');await b.fill('#session-form [name=notes]','Menu QA details preserved');await b.submit('#session-form');assert.equal((await b.data()).draft.name,'Menu QA renamed');assert.equal((await b.data()).draft.notes,'Menu QA details preserved');assert.deepEqual((await b.data()).draft.exercises,before.draft.exercises);}
  if(action==='recovery-dialog'){await b.fill('#recovery-form [name=energy]',4);await b.submit('#recovery-form');assert.equal((await b.data()).upgrade.readiness.at(-1).energy,4);assert.deepEqual((await b.data()).draft,before.draft);}
  if(action==='plates-dialog'){await b.fill('#plates-form [name=total]',70);await b.submit('#plates-form');assert.match(await b.js('document.querySelector("#plate-result").textContent'),/Per side:.*Exact total/);await closeDialog();assert.deepEqual((await b.data()).draft,before.draft);}
  if(action==='discard'){await b.until('document.querySelector("[data-action=confirm-discard]")');assert.deepEqual((await b.data()).draft,before.draft);await b.click('[data-action=confirm-discard]');assert.equal((await b.data()).draft,null);}
  if(action==='finish'){await b.until('document.querySelector("[data-action=confirm-finish]")');assert.deepEqual((await b.data()).draft,before.draft);await b.click('[data-action=confirm-finish]');assert.equal((await b.data()).draft,null);assert.equal((await b.data()).sessions.length,before.sessions.length+1);assert.deepEqual((await b.data()).sessions.at(-1).exercises,before.draft.exercises);assert.equal((await b.data()).sessions.at(-1).notes,before.draft.notes);}
  const dispatch=await b.js('menuEvidence.dispatch');assert.deepEqual(dispatch,[{action,closed:true,expanded:'false'}]);handlers.push({focus,action,closedBeforeDispatch:true});
  if(!['finish'].includes(action))assert.deepEqual((await b.data()).sessions,before.sessions);
  if(['time-dialog','plates-dialog'].includes(action))assert.equal(await b.js('document.activeElement.matches("[data-workout-menu-toggle]")'),true,'Dialog returns focus to the visible hamburger');
 }
 pass('All eight existing handlers execute through the actual normal and Focus menus, with capture-phase closure before dispatch and saved history preserved');
 await seed({focus:true});await select('focus-skip');assert.ok((await b.data()).draft.exercises[0].entries.slice(1).every(set=>set.skipped));assert.equal((await b.data()).draft.exercises[0].entries[0].done,true);
 await seed({focus:true});await select('focus-exit');assert.equal((await b.data()).draft.focusMode,false);
 for(const focus of [false,true]){const before=await seed({focus,editing:true});await open();assert.equal(await b.js('document.querySelector("[data-workout-menu-item][data-action=finish]").textContent.trim()'),'✓Save changes');await b.click('[data-workout-menu-item][data-action=finish]');await b.click('[data-action=confirm-finish]');assert.equal((await b.data()).draft,null);assert.equal((await b.data()).sessions.length,before.sessions.length);assert.deepEqual((await b.data()).sessions.find(session=>session.id===before.draft.editingId).exercises,before.draft.exercises);}
 pass('Focus skip/full-workout and existing saved-session Save changes retain their original behavior');
 await seed();await open();await b.js('window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:false}))');assert.equal(await menuOpen(),false);await b.click('[data-workout-menu-toggle]');assert.equal(await menuOpen(),false);pass('Application teardown closes the panel and removes the menu event listeners');
 assert.deepEqual(b.errors,[]);pass('No browser runtime exceptions');
 const digest=createHash('sha256').update(source).update(html).update(await readFile(snapshot+'/src/workout-menu.js')).update(await readFile(snapshot+'/src/workout-menu.css')).digest('hex');
 await rm(resolve(out,'failure.png'),{force:true});await writeFile(resolve(out,'results.json'),JSON.stringify({checks,handlers,geometry,errors:b.errors,candidateDigest:digest,snapshot,scope:'Fresh copied source candidate, isolated preview database, synthetic journal and fresh Chromium profile; actual app handlers and native keyboard/pointer/touch events.'},null,2)+'\n');
}catch(error){await b.shot(resolve(out,'failure.png')).catch(()=>{});throw error;}finally{await b.close();await rm(snapshot,{recursive:true,force:true});}
