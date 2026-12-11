import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';
import {formatChartNumber} from '../src/chart-format.js';

// Exercise the current app, rather than the separate unapproved concept gallery.
const out=process.env.GYMBRO_CONSISTENCY_ARTIFACTS||'artifacts/smart-progression/consistency';
await mkdir(out,{recursive:true});
const root=await mkdtemp('/tmp/gymbro-smart-consistency-');
await mkdir(root+'/preview');
await cp('src',root+'/preview/src',{recursive:true});
await cp('public',root+'/preview',{recursive:true});
await cp('index.html',root+'/preview/index.html');
const b=await browser({root,port:5418,debug:9488});
const checks=[],layouts=[],layers=[],dialogs=[];
const pass=name=>{checks.push(name);console.log('PASS '+name);};
const settle=async()=>{
 await b.js('document.fonts.ready');
 await b.js('Promise.all(document.querySelector("#main").getAnimations().map(a=>a.finished.catch(()=>{})))');
 await b.until('getComputedStyle(document.querySelector("#main")).opacity==="1"&&getComputedStyle(document.querySelector("#main")).transform==="none"');
};
const dimensions=async(width,height=width<768?844:1000)=>{
 await b.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
};
const layerModel=`(()=>{
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}};
 const style=e=>{const s=getComputedStyle(e);return{...rect(e),class:e.className,filter:s.filter,backdrop:s.backdropFilter,opacity:s.opacity,transform:s.transform,position:s.position,z:s.zIndex,pointer:s.pointerEvents}};
 const foreground=[...document.querySelectorAll('.topbar,.page-head h1,.tracking-subnav a,.exercise-jump-nav button,.focus-heading h1,.focus-heading h2,.focus-inputs input,.focus-card h2')].filter(e=>e.getClientRects().length);
 const defects=[];
 for(const e of foreground)for(let a=e;a;a=a.parentElement){const s=getComputedStyle(a);if(s.filter!=='none'||Number(s.opacity)!==1||s.transform!=='none')defects.push({foreground:e.className,ancestor:style(a)});}
 const surfaces=[...document.querySelectorAll('[data-liquid-motion]>.liquid-surface')].filter(e=>e.getClientRects().length).map(style);
 return{scrollY,pageWidth:document.documentElement.scrollWidth,foreground:foreground.map(style),defects,surfaces,topbar:style(document.querySelector('.topbar')),banner:style(document.querySelector('.preview-banner')),sticky:document.querySelector('.workout-navigation')?style(document.querySelector('.workout-navigation')):null};
})()`;
const hit=selector=>b.js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{width:r.width,height:r.height,reachable:e===h||e.contains(h),x:r.x,y:r.y}})()`);
const key=async name=>{await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:name});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:name});};
const closeDialog=async()=>{await b.click('dialog [data-action=close]');await b.until('!document.querySelector("dialog[open]")');};
try{
 await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
 const today=await b.js('new Date().toLocaleDateString("en-CA")');
 const state=refinementFixture(today);state.photos=[];state.profile.name='Synthetic consistency QA';state.profile.timer=false;
 state.weights=[{date:'2026-11-25',kg:71.25324},{date:'2026-12-01',kg:70.875},{date:today,kg:70.125}];
 state.draft=makeDraft(state.plans[0],today);
 for(const e of state.draft.exercises)for(const row of e.entries)Object.assign(row,{kg:62.5,reps:10,rir:2});
 await b.js(`(async()=>await(await import('./src/storage.js')).saveState(${JSON.stringify(state)}))()`);
 await b.reload('document.querySelector(".workout-list")');await settle();
 await b.until('[...document.querySelectorAll(".brand-icon")].every(i=>i.complete&&i.naturalWidth>0)');
 const initial=await b.data();
 for(const theme of ['light','dark']){
  await b.route('settings');await b.fill('#appearance-form [name=theme]',theme);await settle();
  for(const width of [320,360,375,390,414,430,768,1440]){
   await dimensions(width);
   for(const route of ['workout','programs','progress','review','muscles','settings','coach','body','history','calendar','goals']){
    await b.route(route);await settle();
    assert.equal(await b.js('document.documentElement.scrollWidth>innerWidth'),false,`${theme}/${width}/${route}: page overflow`);
    layouts.push({theme,width,route,pageWidth:await b.js('document.documentElement.scrollWidth')});
    if(['workout','progress','settings'].includes(route)){
     await b.js('scrollTo({top:0,behavior:"instant"})');
     let model=await b.js(layerModel);assert.deepEqual(model.defects,[],`${theme}/${width}/${route}: settled foreground`);
     assert.equal(model.topbar.backdrop,'none');assert.equal(model.topbar.filter,'none');
     for(const s of model.surfaces){assert.equal(s.filter,'none');assert.equal(s.pointer,'none');assert.ok(s.backdrop.includes(theme==='light'?'blur(4px)':'blur(5px)'),s.backdrop);}
     layers.push({theme,width,route,phase:'rest',...model});
     if(width===390)await b.shot(`${out}/${theme}-${route}-rest.png`);
     if(route==='progress')assert.equal(await b.js('document.querySelectorAll(".tracking-subnav a").length'),7);
     for(const top of [500,800]){
      await b.js(`scrollTo({top:${top},behavior:"instant"})`);await sleep(70);model=await b.js(layerModel);assert.deepEqual(model.defects,[],`${theme}/${width}/${route}: scrolled foreground`);
      if(route==='workout'){assert.equal(model.sticky.position,'sticky');assert.ok(Math.abs(model.sticky.y-48)<1,JSON.stringify(model.sticky));const current=await hit('.exercise-jump-nav [aria-current]');assert.ok(current.reachable,JSON.stringify(current));}
      layers.push({theme,width,route,phase:'scroll-'+top,...model});
     }
     if(width===390)await b.shot(`${out}/${theme}-${route}-scroll.png`);
    }
   }
   await b.route('workout');await b.click('[data-action=focus-enter]');await settle();
   const focus=await b.js(layerModel);assert.deepEqual(focus.defects,[],`${theme}/${width}/focus`);
   assert.equal(await b.js('getComputedStyle(document.querySelector(".topbar")).display'),'none');
   for(const selector of ['.focus-inputs [data-field=kg]','.focus-inputs [data-field=reps]','.focus-inputs [data-field=rir]','[data-action=toggle-set]']){const h=await hit(selector);assert.ok(h.reachable&&h.height>=44,`${theme}/${width}/${selector} ${JSON.stringify(h)}`);}
   assert.equal(focus.pageWidth,width);layers.push({theme,width,route:'focus',phase:'rest',...focus});
   if(width===390)await b.shot(`${out}/${theme}-focus-rest.png`);
   await b.click('[data-action=focus-exit]');
  }
  pass(`${theme}: eleven screens plus active Focus fit 320/360/375/390/414/430/768/1440px; foreground stays sharp at rest and under sticky scrolling`);
  // Include a tall, internally scrolling native dialog and inspect its sticky head.
  await dimensions(320,600);await b.route('programs');await settle();
  for(const action of ['new-plan','block-new']){
   await b.click(`[data-action=${action}]`);await settle();
   for(const scroll of [false,true]){
    if(scroll)await b.js('document.querySelector("dialog").scrollTop=200');
    const d=await b.js(`(()=>{const d=document.querySelector('dialog[open]'),h=d.querySelector('.dialog-head'),t=h.querySelector('h2'),r=d.getBoundingClientRect(),s=getComputedStyle(h);return {x:r.x,right:r.right,width:r.width,overflow:d.scrollWidth>d.clientWidth,scrollTop:d.scrollTop,head:{filter:s.filter,backdrop:s.backdropFilter,opacity:s.opacity,position:s.position},title:{filter:getComputedStyle(t).filter,opacity:getComputedStyle(t).opacity}}})()`);
    assert.ok(d.x>=-1&&d.right<=321);assert.equal(d.overflow,false);assert.equal(d.head.filter,'none');assert.equal(d.title.filter,'none');assert.equal(d.title.opacity,'1');assert.equal(d.head.position,'sticky');dialogs.push({theme,action,scroll,...d});
   }
   if(action==='new-plan')await b.shot(`${out}/${theme}-plan-dialog.png`);
   await closeDialog();
  }
  pass(`${theme}: Create Plan and Training Block dialogs fit a 320×600 viewport; sticky dialog titles retain foreground sharpness`);
 }
 // Save an actual edit; change routes and Focus without replacing historical data.
 await dimensions(390);await b.route('workout');await b.click('[data-action=focus-enter]');await settle();
 await b.fill('.focus-inputs [data-field=kg]',63.75);await b.fill('.focus-inputs [data-field=reps]',9);await b.fill('.focus-inputs [data-field=rir]','');await b.click('[data-action=toggle-set]');
 await b.route('settings');await b.route('progress');await b.route('workout');await settle();
 let saved=await b.data();assert.deepEqual(saved.draft.exercises[0].entries[0],{...initial.draft.exercises[0].entries[0],kg:63.75,reps:9,rir:null,done:true});
 await b.click('[data-action=focus-exit]');await settle();assert.ok(await b.js('Boolean(document.querySelector(".complete-button.checked"))'));
 pass('Actual Focus edits, optional RIR and completion persist across Settings/Gains navigation and agree with normal workout completion state');
 await b.click('[data-workout-menu-toggle]');await key('End');assert.equal(await b.js('document.activeElement.dataset.action'),'finish');await key('Escape');assert.equal(await b.js('document.querySelector("[data-workout-menu-panel]").hidden'),true);assert.equal(await b.js('document.activeElement.matches("[data-workout-menu-toggle]")'),true);
 await b.click('[data-workout-menu-toggle]');await b.click('[data-workout-menu-item][data-action=discard]');assert.equal(await b.js('document.querySelector("dialog[open]").getAttribute("aria-label")'),'Discard this draft?');await closeDialog();assert.deepEqual((await b.data()).draft.exercises,saved.draft.exercises);
 pass('Workout menu keyboard navigation/Escape restores its trigger; cancelling destructive confirmation retains the edited draft');
 await b.route('settings');assert.equal(await b.js('document.querySelector("#appearance-form [name=theme]").value'),'dark');await b.reload('document.querySelector("#appearance-form")');assert.equal(await b.js('document.documentElement.dataset.theme'),'dark');
 await b.route('body');await settle();
 await b.js('document.querySelector(".analytics-grid>section:first-child [data-plot]").scrollIntoView({block:"center",behavior:"instant"})');await b.js('document.querySelector(".analytics-grid>section:first-child [data-plot]").focus({preventScroll:true})');await key('End');
 assert.equal(await b.js('document.querySelector(".analytics-grid>section:first-child [data-point-value]").textContent'),formatChartNumber(state.weights.at(-1).kg)+' kg');await key('Escape');assert.equal(await b.js('document.querySelector(".analytics-grid>section:first-child .chart").dataset.inspecting'),'false');
 pass('Settings reflects the saved theme after reload; the actual body graph uses shared one-decimal formatting without rounding source records');
 for(const theme of ['light','dark']){
  await b.route('settings');await b.fill('#appearance-form [name=theme]',theme);await b.route('progress');await settle();
  await b.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'},{name:'prefers-reduced-motion',value:'reduce'}]});
  await b.until('getComputedStyle(document.querySelector(".tracking-subnav>.liquid-surface")).backdropFilter==="none"');
  assert.equal(await b.js('document.querySelector(".tracking-subnav").dataset.liquidMotion'),'reduced');
  assert.equal(await b.js('document.querySelector(".tracking-subnav>.liquid-selection").getAnimations().length'),0);
  assert.equal(await b.js('getComputedStyle(document.querySelector(".tracking-subnav a")).filter'),'none');
  await b.shot(`${out}/${theme}-gains-accessibility.png`);
  await b.cdp('Emulation.setEmulatedMedia',{features:[]});
 }
 pass('Both themes honor Reduced Transparency and Reduced Motion while preserving readable Gains controls');
 saved=await b.data();for(const name of ['sessions','plans','weights','measurements','photos','customExercises'])assert.deepEqual(saved[name],initial[name]);
 assert.deepEqual(b.errors,[]);pass('Synthetic workout history, distinct exercises, plans and body records remain byte-for-byte equivalent; no runtime exceptions');
 await writeFile(out+'/results.json',JSON.stringify({checks,layouts,layers,dialogs,errors:b.errors,scope:'Current application in a copied source/public snapshot, fresh synthetic Chromium profile, isolated /preview database. Viewports/touch/keyboard/media emulation, computed layering and rendered screenshots. Safari/WebKit, physical hardware, Bluetooth/music interaction and installed-PWA safe areas are unverified.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();await rm(root,{recursive:true,force:true});}
