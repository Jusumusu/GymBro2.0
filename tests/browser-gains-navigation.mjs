import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';

const out='artifacts/interactive-3d/gains-navigation-glass',checks=[],layouts=[],interactions=[];
await mkdir(out,{recursive:true});
const pass=message=>{checks.push(message);console.log('PASS '+message);};
const ios='Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0 Mobile/15E148 Safari/604.1';
for(const mode of ['chromium','ios-css']){
 const b=await browser({root:'review-site',port:5542,debug:9612});
 const geometry=()=>b.js(`(()=>{const n=document.querySelector('.tracking-subnav'),r=n.getBoundingClientRect(),s=n.querySelector('.liquid-surface'),p=n.querySelector('.liquid-selection'),active=n.querySelector('a[aria-current]'),rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,width:r.width,height:r.height}},links=[...n.querySelectorAll('a')].map(e=>({...rect(e),label:e.textContent,href:e.hash,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}));return{theme:document.documentElement.dataset.theme,mode:n.dataset.liquidGlass,viewport:innerWidth,nav:{...rect(n),scrollWidth:n.scrollWidth,clientWidth:n.clientWidth,scrollLeft:n.scrollLeft},surface:{...rect(s),filter:getComputedStyle(s).backdropFilter,fill:getComputedStyle(s).backgroundColor},pill:rect(p),active:rect(active),pageOverflow:document.documentElement.scrollWidth>innerWidth,links}})()`);
 const point=selector=>b.js(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
 const down=p=>b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
 const up=()=>b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const aligned=(a,c)=>{for(const key of ['x','y','width','height'])assert.ok(Math.abs(a[key]-c[key])<1,JSON.stringify({a,c}));};
 const validate=g=>{
  assert.equal(g.links.length,7);assert.equal(g.pageOverflow,false);assert.ok(g.nav.scrollWidth<=g.nav.clientWidth+1,JSON.stringify(g));assert.equal(g.nav.scrollLeft,0);
  for(const e of g.links){assert.ok(e.x>=g.nav.x&&e.right<=g.nav.right+1);assert.ok(e.height>=44&&e.width>=44);assert.ok(e.scrollWidth<=e.clientWidth+1,JSON.stringify(g));}
  aligned(g.pill,g.active);
 };
 async function dimensions(width){await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:width>=768?1000:844,deviceScaleFactor:1,mobile:width<768});await b.js('document.fonts.ready');await sleep(120);}
 try{
  if(mode==='ios-css')await b.cdp('Network.setUserAgentOverride',{userAgent:ios});
  await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');
  const date=await b.js('(await import("./src/model.js")).today()'),state=refinementFixture(date);state.photos=[];state.draft=makeDraft(state.plans[0],date);
  await b.js(`(await import('./src/storage.js')).saveState(${JSON.stringify(state)})`);await b.reload('document.querySelector(".sidebar")');const baseline=await b.data();
  for(const theme of ['light','dark']){
   await b.route('progress');await b.js(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);await sleep(500);
   for(const width of [320,360,375,390,414,430,650,651,768,1024,1440]){
    await dimensions(width);const g=await geometry();assert.equal(g.theme,theme);validate(g);assert.equal(new Set(g.links.map(e=>Math.round(e.y))).size,width<=650?2:1);
    assert.equal(g.mode,mode==='ios-css'?'fluid-css':'lens');assert.ok(g.surface.filter.includes(theme==='light'?'blur(4px)':'blur(5px)'));
    layouts.push({mode,theme,width,fontScale:1,...g});if([320,390,768,1440].includes(width))await b.shot(out+'/'+mode+'-'+theme+'-'+width+'.png');
   }
   for(const width of [320,390,768]){
    await dimensions(width);await b.js(`{const s=document.createElement('style');s.id='qa-large-nav';s.textContent='.tracking-subnav a{font-size:24px!important}';document.head.append(s)}`);await sleep(120);
    const g=await geometry();assert.equal(g.theme,theme);validate(g);layouts.push({mode,theme,width,fontScale:2,...g});await b.js('document.querySelector("#qa-large-nav").remove()');
   }
  }
  pass(mode+': shared glass, aligned selection and all seven labels fit 28 theme/layout cases without clipping or scrolling, including enlarged text');
  await dimensions(390);await b.route('progress');await sleep(650);
  await down(await point('.tracking-subnav a[href="#review"]'));await sleep(80);
  assert.equal(await b.js('document.querySelector(".tracking-subnav").dataset.liquidPressed'),'true');
  const press=await b.js('(()=>{const s=document.querySelector(".tracking-subnav>.liquid-surface");return{transform:getComputedStyle(s).transform,x:s.style.getPropertyValue("--liquid-x"),y:s.style.getPropertyValue("--liquid-y")}})()');assert.notEqual(press.transform,'none');assert.ok(press.x.endsWith('%')&&press.y.endsWith('%'));
  await up();await b.until('location.hash==="#review"&&document.querySelector(".tracking-subnav>.liquid-selection")');
  const frames=[];for(let i=0;i<6;i++){frames.push(await b.js('(()=>{const m=new DOMMatrix(getComputedStyle(document.querySelector(".tracking-subnav>.liquid-selection")).transform);return{x:m.m41,y:m.m42}})()'));await sleep(45);}
  assert.ok(new Set(frames.map(p=>p.x.toFixed(1))).size>1,JSON.stringify(frames));assert.ok(new Set(frames.map(p=>p.y.toFixed(1))).size>1,JSON.stringify(frames));await sleep(500);validate(await geometry());assert.deepEqual(await b.data(),baseline);interactions.push({mode,press,frames});
  pass(mode+': native touch moves the light, compresses only the glass surface and slides the selection through both rows across an app redraw without journal writes');
  for(const route of ['progress','body','history','calendar','goals','muscles','review']){
   await b.click('.tracking-subnav a[href="#'+route+'"]');await b.until('location.hash==="#'+route+'"&&document.querySelector(".tracking-subnav a[aria-current=page]")?.hash==="#'+route+'"');await sleep(500);
   assert.equal(await b.js('document.querySelectorAll(".tracking-subnav a[aria-current=page]").length'),1);validate(await geometry());assert.deepEqual(await b.data(),baseline);
  }
  await b.route('progress');await b.js('document.querySelector(".tracking-subnav a").focus({preventScroll:true})');
  for(let i=0;i<6;i++){await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});}
  assert.equal(await b.js('document.activeElement.hash'),'#review');await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.until('location.hash==="#review"');
  pass(mode+': all seven routes and native keyboard order retain one selected section, accurate pill alignment and the complete saved draft');
  await b.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await down(await point('.tracking-subnav a[href="#body"]'));await sleep(80);assert.equal(await b.js('document.querySelector(".tracking-subnav>.liquid-surface").getAnimations().length'),0);await up();await b.until('location.hash==="#body"');assert.equal(await b.js('document.querySelector(".tracking-subnav>.liquid-selection").getAnimations().length'),0);validate(await geometry());
  await b.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});await sleep(100);const reduced=await geometry();assert.equal(reduced.surface.filter,'none');
  const solid=await b.js('(()=>{const sample=document.createElement("span");sample.style.background="var(--surface)";document.body.append(sample);const color=getComputedStyle(sample).backgroundColor;sample.remove();return color})()');assert.equal(reduced.surface.fill,solid);
  await b.cdp('Emulation.setEmulatedMedia',{features:[]});
  pass(mode+': Reduced Motion disables press/selection animation and Reduced Transparency uses a solid readable surface');
  await b.route('workout');await b.until('document.querySelector(".exercise-glass-frame>.liquid-surface")');await sleep(650);
  const other=await b.js('(()=>{const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}},main=document.querySelector(".mobile-nav"),rail=document.querySelector(".exercise-jump-nav");return{main:{pill:rect(main.querySelector(".liquid-selection")),active:rect(main.querySelector("a[aria-current]"))},exercise:{pill:rect(rail.querySelector(".liquid-selection")),active:rect(rail.querySelector("button[aria-current]"))},tracking:document.querySelectorAll(".tracking-subnav").length}})()');assert.equal(other.tracking,0);aligned(other.main.pill,other.main.active);aligned(other.exercise.pill,other.exercise.active);assert.deepEqual(await b.data(),baseline);
  pass(mode+': main and exercise selection positions remain independent when leaving Gains; existing workout glass and saved data are intact');
  await b.route('progress');await b.until('navigator.serviceWorker.controller');await b.cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await b.reload('document.querySelector(".tracking-subnav>.liquid-selection")');await sleep(500);validate(await geometry());assert.deepEqual(await b.data(),baseline);assert.deepEqual(b.errors,[]);
  pass(mode+': the new glass navigation and complete synthetic journal reload offline without browser errors');
 }catch(error){await b.shot(out+'/'+mode+'-failure.png').catch(()=>{});throw error;}finally{await b.close();}
}
const release=JSON.parse(await readFile('review-site/preview/version.json','utf8'));
await writeFile(out+'/results.json',JSON.stringify({release:{version:release.version,build:release.build},checks,layouts,interactions,scope:'Fresh synthetic Chromium preview journals; real touch/keyboard, animations, media and workers. Chrome-iOS UA selects the CSS compatibility path, not the physical WebKit engine. Physical phones remain unverified.'},null,2)+'\n');
