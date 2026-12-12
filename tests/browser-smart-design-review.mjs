import assert from 'node:assert/strict';
import {mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';

const out=process.env.GYMBRO_SMART_DESIGN_ARTIFACTS||'artifacts/smart-progression/design-review';
const root=process.env.GYMBRO_SMART_DESIGN_ROOT||'review-site';
await mkdir(out,{recursive:true});
const b=await browser({root,port:5770,debug:9840}),checks=[],layouts=[],scenarios=[],presses=[],captures=[];
const pass=label=>{checks.push(label);console.log('PASS '+label);};
const areas=['focus','progression','buttons','daily'],themes=['light','dark'],concepts=['a','b','c'];
const card=key=>`[data-key="${key}"]`,screen=key=>card(key)+' .demo-screen';
const action=(key,name,extra='')=>screen(key)+` [data-demo-action="${name}"]${extra}`;
const model=key=>b.js(`JSON.parse(JSON.stringify(smartReview.models.get(${JSON.stringify(key)})))`);
const render=async(area,theme='light',height='740')=>{
 await b.js(`{Object.assign(smartReview.state,${JSON.stringify({area,theme,height})});smartReview.render();}`);
 await b.until('smartReviewReady');await b.js('document.fonts.ready');await sleep(35);
};
const reset=async key=>b.click(card(key)+' [data-reset]');
const dims=async(width,height=1100)=>b.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
const key=async name=>{const code={Enter:13,Escape:27,Tab:9,End:35}[name]||0;await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:name,windowsVirtualKeyCode:code,...(name==='Enter'?{code:'Enter',text:'\r',unmodifiedText:'\r'}:{})});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:name,windowsVirtualKeyCode:code});};
const point=async selector=>{
 await b.js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`);await sleep(35);
 const p=await b.js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height,hit:e===h||e.contains(h)}})()`);
 assert.ok(p.hit,'Control is covered: '+selector+' '+JSON.stringify(p));return p;
};
const tap=async selector=>{const p=await point(selector);await b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});await b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(70);};
const readActual=()=>b.js(`(async()=>{const s=await import('/preview/src/storage.js');await s.openDB();return s.loadState()})()`);
const photo=async(selector,name)=>{
 await b.js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`);await sleep(70);
 const clip=await b.js(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()`);
 const result=await b.cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});await writeFile(out+'/'+name,Buffer.from(result.data,'base64'));captures.push({name,clip});
};
const layout=`(()=>{
 const box=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right}};
 const phones=[...document.querySelectorAll('.phone-frame')].map(p=>{const s=p.querySelector('.demo-screen'),r=box(p);return{key:p.closest('.study-card').dataset.key,box:r,horizontal:s.scrollWidth>s.clientWidth+1,clipped:[...p.querySelectorAll('button,input,select,textarea')].filter(e=>e.getClientRects().length&&!e.closest('.pv-journey')).map(e=>({label:(e.getAttribute('aria-label')||e.textContent).trim().slice(0,55),...box(e)})).filter(q=>q.x<r.x-1||q.right>r.right+1)}});
 const small=[...document.querySelectorAll('button,input,select,textarea')].filter(e=>e.getClientRects().length&&!e.disabled&&e.getBoundingClientRect().height<43.9).map(e=>({label:(e.getAttribute('aria-label')||e.textContent).trim().slice(0,55),...box(e)}));
 return{pageWidth:document.documentElement.scrollWidth,width:innerWidth,phones,small};
})()`;
try{
 await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 // Seed the actual preview database on the same origin, before visiting the gallery.
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
 const state=refinementFixture('2026-12-09');state.photos=[];state.profile.name='Synthetic gallery storage sentinel';state.draft=makeDraft(state.plans[0],'2026-12-09');state.draft.exercises[0].entries[0].kg=17.375;
 await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);await b.reload('document.querySelector(".workout-list")');const original=await b.data();
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:`window.__galleryWrites=[];const tx=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(...args){if(args[1]==='readwrite')__galleryWrites.push({type:'indexedDB',database:this.name,stores:args[0]});return tx.apply(this,args)};for(const name of ['setItem','removeItem','clear']){const original=Storage.prototype[name];Storage.prototype[name]=function(...args){__galleryWrites.push({type:'webStorage',method:name,key:args[0]});return original.apply(this,args)}}`});
 await b.navigate('/preview/docs/smart-progression/review/');await b.until('window.smartReviewReady&&window.smartReview');
 assert.equal(await b.js('document.querySelectorAll(".demo-screen").length'),3);
 assert.ok(await b.js('[...document.querySelectorAll("[data-app-link]")].every(a=>new URL(a.href).pathname==="/preview/")'));
 for(const area of areas){await b.click('.area-tabs [data-area='+area+']');assert.equal(await b.js('smartReview.state.area'),area);assert.equal(await b.js('document.querySelectorAll(".demo-screen").length'),3);}
 for(const theme of ['light','dark','both']){await b.fill('#appearance',theme);assert.equal(await b.js('document.querySelectorAll(".demo-screen").length'),theme==='both'?6:3);}
 for(const height of ['568','740','844']){await b.fill('#phone-height',height);assert.equal(await b.js('Math.round(document.querySelector(".phone-frame").getBoundingClientRect().height)'),Number(height));}
 pass('Built gallery loads all four modules, three concepts each, both themes, all three phone heights and correctly scoped working-app links');
 for(const area of areas)for(const width of [320,360,375,390,414,430,768,1440])for(const height of ['568','740','844']){
  await dims(width);await render(area,'both',height);const r=await b.js(layout);
  assert.ok(r.pageWidth<=width+1,`${area}/${width}/${height}: page overflow`);assert.equal(r.phones.length,6);
  for(const p of r.phones){assert.equal(p.horizontal,false,p.key+' inner horizontal overflow');assert.deepEqual(p.clipped,[],p.key+' horizontally clipped control');}
  assert.deepEqual(r.small,[],`${area}/${width}/${height}: target below 44px`);layouts.push({area,width,height,...r});
 }
 pass('96 paired-theme layout configurations fit eight required phone/tablet/desktop widths and three phone heights, with unclipped controls and 44px targets');
 // Exercise the actual outer scenario controls, then bring each editor into reach.
 for(const theme of themes)for(const concept of concepts)for(const width of [320,390]){
  await dims(width);await render('focus',theme,'568');const k=`focus-${concept}-${theme}`;
  for(const scenario of ['active','complete','rest','keyboard','large']){
   await b.click(card(k)+` [data-focus-scenario="${scenario}"]`);
   const m=await model(k);assert.equal(m.keyboard,scenario==='keyboard');assert.equal(m.large,scenario==='large');assert.equal(m.entries[m.exercise][m.set].done,scenario==='complete');
   for(const field of ['kg','reps','rir'])await point(screen(k)+` [data-field="${field}"]`);
   await point(action(k,'complete'));const r=await b.js(layout);assert.ok(r.pageWidth<=width+1);assert.deepEqual(r.phones.find(p=>p.key===k).clipped,[]);scenarios.push({area:'focus',theme,concept,width,scenario});
  }
 }
 pass('All Focus concepts support active/completed/rest/keyboard/large-text simulations in both themes at 320px and 390px; all editor fields and the action remain reachable');
 for(const theme of themes)for(const concept of concepts){
  await dims(430);await render('focus',theme);const k=`focus-${concept}-${theme}`;await reset(k);
  await b.fill(screen(k)+' [data-field=kg]','27.375');await b.fill(screen(k)+' [data-field=reps]','11');await b.fill(screen(k)+' [data-field=rir]','');
  await tap(action(k,'next'));await tap(action(k,'previous'));let m=await model(k);assert.deepEqual(m.entries[0][1],{kg:'27.375',reps:'11',rir:'',done:false});
  await tap(action(k,'open-tools'));await tap(screen(k)+' [role=dialog] [data-demo-action=open-notes]');assert.ok(await b.js(`Boolean(document.activeElement.closest('${card(k)} [role=dialog]'))`),'Nested sheet has keyboard focus');
  await b.fill(screen(k)+' textarea[data-field=notes]','Fictional controlled lowering cue');await key('Escape');assert.equal(await b.js(`Boolean(document.querySelector('${screen(k)} [role=dialog]'))`),false);assert.equal(await b.js(`document.activeElement.dataset.demoAction`),'open-tools');
  await tap(action(k,'complete'));m=await model(k);assert.equal(m.entries[0][1].done,true);assert.ok(m.restEnd>Date.now());
  await tap(action(k,'rest-pause'));m=await model(k);assert.ok(m.paused>0);const paused=m.paused;await sleep(330);assert.equal((await model(k)).paused,paused);await tap(action(k,'rest-pause'));assert.equal((await model(k)).paused,null);await tap(action(k,'rest-done'));m=await model(k);assert.equal(m.restEnd,null);assert.equal(m.notes,'Fictional controlled lowering cue');
 }
 pass('Focus fields/optional RIR survive exercise navigation; nested notes retain keyboard focus and save locally; complete/rest pause/resume/dismiss work in all six variants');
 for(const theme of themes)for(const concept of concepts){
  await render('progression',theme);const k=`progression-${concept}-${theme}`;await reset(k);const baseline=await model(k);assert.equal(baseline.journal.upgrade.variationProgression.enabled,false);
  for(const id of ['gb-incline-pushup','pushup','gb-decline-pushup']){await tap(action(k,'pv-select',`[data-exercise="${id}"]`));assert.equal((await model(k)).selected,id);}
  assert.deepEqual((await model(k)).journal.plans,baseline.journal.plans);
  if(concept==='b')assert.ok(await b.js(`document.querySelector('${screen(k)} .pv-journey').scrollLeft>0`),'Native journey scroll exposes later nodes');
  await tap(action(k,'pv-toggle'));assert.equal((await model(k)).journal.upgrade.variationProgression.enabled,true);await tap(action(k,'pv-review'));
  await b.fill(screen(k)+' [data-field=pv-sets]',0);
  for(const check of ['comfort','control','range','comparable','setup','target'])await tap(action(k,'pv-check',`[data-check="${check}"]`));
  assert.equal(await b.js(`document.querySelector('${action(k,'pv-prepare')}').disabled`),true);
  await b.fill(screen(k)+' [data-field=pv-sets]',2);await b.fill(screen(k)+' [data-field=pv-min]',7);await b.fill(screen(k)+' [data-field=pv-max]',11);
  await b.until(`!document.querySelector('${action(k,'pv-prepare')}').disabled`);
  await tap(action(k,'pv-prepare'));let m=await model(k);assert.equal(m.panel,'confirm');assert.deepEqual(m.journal.plans,baseline.journal.plans);assert.deepEqual(m.journal.sessions,baseline.journal.sessions);
  await tap(action(k,'pv-back'));assert.deepEqual((await model(k)).journal.plans,baseline.journal.plans);await tap(action(k,'pv-review'));await tap(action(k,'pv-prepare'));await tap(action(k,'pv-confirm'));m=await model(k);
  assert.equal(m.panel,'applied');assert.equal(m.journal.plans[0].exercises[0].exerciseId,'gb-decline-pushup');assert.equal(m.journal.plans[0].exercises[0].min,7);assert.equal(m.journal.plans[0].exercises[0].max,11);assert.deepEqual(m.journal.sessions,baseline.journal.sessions);
  await tap(action(k,'pv-toggle'));assert.equal((await model(k)).journal.plans[0].exercises[0].exerciseId,'gb-decline-pushup');
 }
 pass('Progression defaults off, nodes browse through real scrollers, validation recovers, and only explicit confirmation changes a fictional plan; all variation histories stay separate');
 for(const theme of themes)for(const concept of concepts){
  await render('buttons',theme);const k=`buttons-${concept}-${theme}`;await reset(k);const save=action(k,'save');const p=await point(save);
  await b.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});await b.cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await sleep(90);
  const pressed=await b.js(`({transform:getComputedStyle(document.querySelector('${save}')).transform,highlight:document.querySelector('${save}').style.getPropertyValue('--touch-x')})`);assert.notEqual(pressed.transform,'none');presses.push({theme,concept,...pressed});
  await b.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});await b.until(`smartReview.models.get('${k}').busy`);
  await b.js(`{const b=document.querySelector('${save}');b.click();b.click();b.click();}`);assert.equal((await model(k)).presses,1);assert.equal(await b.js(`document.querySelector('${save}').getAttribute('aria-busy')`),'true');
  await b.until(`smartReview.models.get('${k}').status==='saved'`);assert.equal((await model(k)).presses,1);
  await tap(action(k,'complete'));assert.equal((await model(k)).done,true);const before=await model(k);await b.click(action(k,'none'));assert.deepEqual(await model(k),before);
  await b.js(`document.querySelector('${action(k,'choose')}').focus()`);await key('Enter');assert.ok(await b.js(`Boolean(document.activeElement.closest('${screen(k)} [role=dialog]'))`));await key('Escape');assert.equal(await b.js('document.activeElement.dataset.demoAction'),'choose');
  await tap(action(k,'failure'));assert.equal((await model(k)).status,'error');await tap(action(k,'save'));await b.until(`smartReview.models.get('${k}').status==='saved'`);assert.equal((await model(k)).presses,2);
  await b.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'},{name:'prefers-reduced-transparency',value:'reduce'}]});
  const reduced=await point(action(k,'complete'));await b.cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:reduced.x,y:reduced.y,button:'left',clickCount:1});await sleep(50);assert.equal(await b.js(`getComputedStyle(document.querySelector('${action(k,'complete')}')).transform`),'none');await b.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:reduced.x,y:reduced.y,button:'left',clickCount:1});
  if(concept==='c')assert.equal(await b.js(`getComputedStyle(document.querySelector('${action(k,'choose')}')).backdropFilter`),'none');await b.cdp('Emulation.setEmulatedMedia',{features:[]});
 }
 assert.equal(new Set(presses.filter(p=>p.theme==='light').map(p=>p.transform)).size,3);
 pass('All button styles produce distinct real press feedback, guard rapid saves, expose loading/error/disabled states, support keyboard modal return and honor Reduced Motion/Transparency');
 const expected={weekday:['suggested','weekday'],irregular:['suggested','fallback'],rotation:['suggested','rotation'],schedule:['suggested','schedule'],completed:['completed','completed'],new:['suggested','fallback'],changing:['suggested','weekday'],block:['suggested','block'],rest:['rest','preference']};
 for(const theme of themes)for(const concept of concepts){
  await render('daily',theme);const k=`daily-${concept}-${theme}`;
  for(const [scenario,want]of Object.entries(expected)){
   await tap(action(k,'scenarios'));await tap(action(k,'scenario-'+scenario));const r=await b.js(`(async()=>{const m=smartReview.models.get('${k}'),{recommendDailyWorkout}=await import('/preview/src/daily-workout.js');return recommendDailyWorkout(m.journal,m.date,{selectedPlanId:m.selectedPlanId})})()`);
   assert.deepEqual([r.status,r.source],want,`${k}/${scenario}`);assert.ok(await b.js(`document.querySelector('${screen(k)} .daily-reason').textContent.includes(${JSON.stringify(r.reason)})`));
   if(['rest','completed'].includes(r.status))assert.equal(await b.js(`Boolean(document.querySelector('${action(k,'start')}'))`),false);scenarios.push({area:'daily',theme,concept,scenario,result:r});
  }
  await tap(action(k,'choose'));await tap(screen(k)+' [role=dialog] [data-demo-action=select][data-plan=daily-a]');let m=await model(k);assert.equal(m.selectedPlanId,'daily-a');assert.equal(m.journal.draft,null);
  await tap(action(k,'pin'));assert.equal((await model(k)).journal.upgrade.dailyWorkout.selection.planId,'daily-a');await tap(action(k,'clear'));assert.equal((await model(k)).selectedPlanId,undefined);
  await tap(action(k,'choose'));await tap(screen(k)+' [role=dialog] [data-demo-action=select][data-plan=daily-a]');const count=(await model(k)).journal.sessions.length;await tap(action(k,'start'));m=await model(k);assert.equal(m.journal.draft.planId,'daily-a');await tap(action(k,'resume'));assert.equal((await model(k)).journal.sessions.length,count);
  await tap(action(k,'finish'));m=await model(k);assert.equal(m.journal.draft,null);assert.equal(m.journal.sessions.length,count+1);assert.equal(await b.js(`Boolean(document.querySelector('${action(k,'start')}'))`),false);
 }
 pass('Daily scenarios A–H plus preferred rest render actual pure-engine results in all six variants; overrides/pins/start/resume/finish remain fictional and completed work is not prompted again');
 // Reset all demonstration state before retaining the comparison images.
 for(const area of areas)for(const theme of themes){
  await dims(430,1100);await render(area,theme,'740');for(const concept of concepts){const k=`${area}-${concept}-${theme}`;await reset(k);await photo(card(k)+' .phone-frame',`${area}-${concept}-${theme}.png`);}
  await dims(1480,1400);await render(area,theme,'740');await photo('#concepts',`${area}-${theme}-overview.png`);
 }
 assert.equal(captures.length,32);pass('Captured 24 complete individual phone frames and 8 actual three-concept overview screenshots, with baseline fictional state');
 for(const [area,concept]of [['focus','a'],['progression','b'],['buttons','a'],['daily','b']]){await render(area,'light');await b.click(card(`${area}-${concept}-light`)+' [data-shortlist]');}
 assert.equal(await b.js('document.querySelector("#shortlist").textContent'),'Focus A · Map B · Buttons A · Today B');
 assert.deepEqual(await b.js('window.__galleryWrites'),[]);assert.deepEqual(await readActual(),original);assert.deepEqual(b.errors,[]);
 pass('Shortlist works; gallery performed zero IndexedDB/Web Storage writes and the separately seeded actual preview journal remains exactly unchanged');
 const build=JSON.parse(await readFile(root+'/preview/version.json','utf8'));
 const hash=createHash('sha256');for(const name of ['review.js','focus.js','progression.js','buttons.js','daily.js','review.css','focus.css','progression.css','buttons.css','daily.css'])hash.update(await readFile(root+'/preview/docs/smart-progression/review/'+name));
 await rm(out+'/failure.png',{force:true});await writeFile(out+'/results.json',JSON.stringify({checks,build,galleryDigest:hash.digest('hex'),layouts,scenarios,presses,captures,storageWrites:await b.js('window.__galleryWrites'),errors:b.errors,scope:'Built local review-site; fresh Chromium profile with a separately seeded synthetic actual preview journal. Actual module controls, keyboard/native touch/mouse and media emulation. Fictional gallery-only state. Physical mobile devices, Safari/WebKit, real keyboards and OS music/audio integration unverified.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();}
