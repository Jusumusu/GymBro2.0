import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {muscleDistribution} from '../src/analytics.js';
import {formatContribution} from '../src/muscle-contributions.js';
import {makeDraft} from '../src/planner.js';

const out='artifacts/interactive-3d/functional';await mkdir(out,{recursive:true});
const b=await browser({root:'review-site',port:5416,debug:9486}),checks=[],layouts=[];
const pass=name=>{checks.push(name);console.log('PASS '+name);};
const seed=async state=>{await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);await b.reload('document.querySelector(".sidebar")');};
try{
 await b.cdp('Emulation.setTimezoneOverride',{timezoneId:'Asia/Jerusalem'});
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
 const date=await b.js('(await import("./src/model.js")).today()'),state=refinementFixture(date);state.photos=[];state.draft=makeDraft(state.plans[0],date);
 await seed(state);const saved=await b.data();await b.route('progress');
 assert.equal(await b.js('document.querySelectorAll(".review-summary,.review-unified-summary,#review-date").length'),0);
 assert.ok(await b.js('document.querySelector(".chart-controls")&&document.querySelector(".achievement-grid")&&document.querySelector("[data-analytics]")'));
 pass('Gains no longer duplicates the full Weekly Review and retains strength controls, analytics and milestones');
 const expected=muscleDistribution(saved,date);
 const rows=await b.js('[...document.querySelectorAll("[data-muscle-distribution]>div")].map(e=>({muscle:e.dataset.muscle,role:e.dataset.role,value:e.querySelector("progress").value,label:e.querySelector("strong").textContent,aria:e.querySelector("progress").getAttribute("aria-label")}))');
 assert.equal(rows.length,14);
 for(const row of rows){const source=expected.rows.find(r=>r.muscle===row.muscle);assert.equal(row.role,source.role);assert.equal(row.value,source.weighted);assert.equal(row.label,formatContribution(source.weighted));assert.match(row.aria,/direct sets; .*weighted secondary; .*weighted stabilizing/);}
 assert.ok(rows.find(r=>r.muscle==='Glutes').value>0);assert.ok(rows.find(r=>r.muscle==='Triceps').value>0);
 pass('Every canonical distribution row includes the same weighted direct, secondary and stabilizing work as the central engine');
 await b.route('review');await b.until('document.querySelector(".review-unified-summary")');
 assert.ok(await b.js('document.querySelector(".review-goals")&&document.querySelector(".review-wins")&&document.querySelector(".review-method")'));
 const start=await b.js('document.querySelector(".review-summary").dataset.weekStart');
 await b.click('[data-action=review-previous]');assert.notEqual(await b.js('document.querySelector(".review-summary").dataset.weekStart'),start);
 await b.click('[data-action=review-current]');assert.equal(await b.js('document.querySelector(".review-summary").dataset.weekStart'),start);
 assert.deepEqual(await b.data(),saved);pass('Dedicated Weekly Review, historical navigation and goal context remain available without changing saved records');
 await b.route('workout');assert.ok(await b.js('document.querySelector("[data-action=focus-enter]")&&document.querySelector("[data-action=time-dialog]")&&document.querySelector("[data-action=rest-settings]")'));
 await b.click('[data-action=focus-enter]');assert.ok(await b.js('document.body.classList.contains("focus-mode")'));
 const afterFocus=await b.data();assert.deepEqual(afterFocus.sessions,saved.sessions);assert.equal(afterFocus.draft.id,saved.draft.id);
 pass('The approved Focus and workout controls remain functional with the active workout preserved');
 for(const theme of ['light','dark']){
  await b.route('settings');await b.fill('#appearance-form [name=theme]',theme);await b.route('progress');
  for(const width of [320,360,375,390,414,430,768,1024]){
   await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<768});await sleep(30);
   const geometry=await b.js('(()=>{const rows=[...document.querySelectorAll("[data-muscle-distribution]>div")];return{overflow:document.documentElement.scrollWidth>innerWidth+1,rows:rows.length,invalid:rows.filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1}).length}})()');
   assert.equal(geometry.overflow,false,JSON.stringify({theme,width,...geometry}));assert.equal(geometry.invalid,0);assert.equal(geometry.rows,14);layouts.push({theme,width,...geometry});
   if(width===390){await b.js('document.querySelector("[data-muscle-distribution]").closest("section").scrollIntoView({block:"center",behavior:"instant"})');await b.shot(out+'/gains-'+theme+'.png');}
  }
 }
 pass('The corrected fourteen-row distribution stays readable at eight widths in both themes without adding a new layout');
 await b.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await b.route('muscles');await b.until('document.querySelector("[data-anatomy-viewer]").dataset.renderer==="webgl"');await b.fill('[data-anatomy-muscle]','Glutes');
 const totals=await b.js('[...document.querySelectorAll(".muscle-totals dd")].map(e=>e.textContent)');const glutes=muscleDistribution(await b.data(),date).rows.find(r=>r.muscle==='Glutes');assert.deepEqual(totals,[glutes.direct,glutes.indirect,glutes.stabilizing].map(v=>formatContribution(v)));
 assert.equal(await b.js('document.querySelector("[data-anatomy-map]").dataset.anatomyModel'),'B');assert.ok(await b.js('!!document.querySelector("[data-anatomy-viewer] canvas")'));pass('The approved 3D Anatomy B uses the same saved contribution totals through its accessible muscle-name picker');
 await b.route('progress');const beforeOffline=await b.data();await b.until('navigator.serviceWorker.controller');await b.cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await b.reload('document.querySelector("[data-muscle-distribution]")');assert.deepEqual(await b.data(),beforeOffline);assert.deepEqual(b.errors,[]);
 pass('The installed technical preview reopens offline with the complete synthetic journal and active workout intact');
 await writeFile(out+'/results.json',JSON.stringify({checks,layouts,errors:b.errors,scope:'Actual Chromium source-browser interaction with fresh synthetic preview storage. Physical iPhone/WebKit and external-player behavior are unverified.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();}
