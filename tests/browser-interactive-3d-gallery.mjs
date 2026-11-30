import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp,symlink,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {browser,sleep} from './helpers/mobile-browser.mjs';
const out='artifacts/interactive-3d/review';await mkdir(out,{recursive:true});
const generatedRoot=!process.env.GYMBRO_3D_GALLERY_ROOT,reviewRoot=process.env.GYMBRO_3D_GALLERY_ROOT||await mkdtemp(tmpdir()+'/gymbro-gallery-site-');
if(generatedRoot)await Promise.all(['docs','src','aperture-light.svg','aperture-dark.svg','manrope.woff','dm-sans.woff'].map(name=>symlink(resolve(['docs','src'].includes(name)?name:'public/'+name),reviewRoot+'/'+name)));
const b=await browser({root:reviewRoot,port:5451,debug:9521}),checks=[],layouts=[],fullMatrix=!process.env.GYMBRO_GALLERY_INTERACTIONS_ONLY;
const pass=name=>{checks.push(name);console.log('PASS '+name);};
const dimensions=async(width,height=1000)=>b.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
const area=async id=>{await b.click(`[data-area="${id}"]`);await b.until('window.interactiveReviewReady');};
const metrics=()=>b.js(`(()=>[...document.querySelectorAll('.phone')].map(p=>{const main=p.querySelector('.phone-main'),content=p.querySelector('.exercise-content'),r=p.getBoundingClientRect(),buttons=[...p.querySelectorAll('button,input,select')].filter(x=>x.offsetParent!==null&&!x.closest('[hidden]'));return{key:p.dataset.key,width:r.width,height:r.height,main:main&&{client:main.clientHeight,scroll:main.scrollHeight},content:content&&{client:content.clientHeight,scroll:content.scrollHeight},horizontal:p.scrollWidth>p.clientWidth+1,buttons:buttons.map(x=>({text:x.getAttribute('aria-label')||x.textContent.trim(),x:x.getBoundingClientRect().left-r.left,right:x.getBoundingClientRect().right-r.left,top:x.getBoundingClientRect().top-r.top,bottom:x.getBoundingClientRect().bottom-r.top}))}}))()`);
async function finalAnatomySelection(){
 await b.navigate('/docs/interactive-3d/review/?area=anatomy');await b.until('window.interactiveReviewReady');await b.js('document.fonts.ready');await dimensions(1440,1100);
 const selections=[];
 for(const appearance of ['light','dark']){
  await b.fill('#theme',appearance);await b.until('window.interactiveReviewReady');
  for(const c of ['a','b','c']){
   const selector=`.phone[data-concept="${c}"]`,key=`anatomy-${c}-${appearance}`;
   const result=await b.js(`(()=>{const api=window.reviewAnatomyViewers.get('${key}'),counts=JSON.stringify(api.getDiagnostics().counts);api.selectMuscle('Chest');const ids=api.getDiagnostics().selectionOutlineIds;api.selectMuscle(null);const before=ids.map(id=>api.getRegionStyle(id));return {ids,before,counts,error:api.getDiagnostics().loadError}})()`);
   assert.equal(result.error,null);assert.ok(result.ids.length>0);
   await b.fill(selector+' [data-anatomy-muscle]','Chest');
   const selected=await b.js(`(()=>{const api=window.reviewAnatomyViewers.get('${key}');return{diagnostic:api.getDiagnostics(),styles:${JSON.stringify(result.ids)}.map(id=>api.getRegionStyle(id))}})()`);
   assert.equal(selected.diagnostic.selected.muscle,'Chest');assert.equal(JSON.stringify(selected.diagnostic.counts),result.counts);
   assert.deepEqual(selected.styles.map(x=>x.color),result.before.map(x=>x.color));assert.deepEqual(selected.styles.map(x=>x.role),result.before.map(x=>x.role));assert.ok(selected.styles.every(x=>x.selected));
   selections.push({key,outlineMeshes:result.ids,trainingMaterialsUnchanged:true,countsUnchanged:true});
  }
  await b.js('document.querySelector("#concepts").scrollIntoView({block:"start",behavior:"instant"})');await b.until('[...window.reviewAnatomyViewers.values()].every(v=>v.getDiagnostics().frames>0)');await sleep(100);
  await b.shot(`${out}/anatomy-selection-${appearance}.png`);
  for(const c of ['a','b','c'])await b.fill(`.phone[data-concept="${c}"] [data-anatomy-muscle]`,'');
  await sleep(100);await b.shot(`${out}/anatomy-${appearance}.png`);
 }
 assert.deepEqual(b.errors,[]);
 await writeFile(out+'/anatomy-selection-results.json',JSON.stringify({checks:['All six neutral anatomy views compile and select with unchanged base contribution materials and counts; a teal overlay and bold contours identify selection separately.'],selections,errors:b.errors,scope:'Fresh Chromium source-gallery verification after final selection shader change; existing responsive matrix remains valid.'},null,2)+'\n');
 pass('All six final anatomy views preserve base training materials/counts during group selection and render updated default/selected light-dark evidence');
}
try{
 if(process.env.GYMBRO_GALLERY_ANATOMY_ONLY)await finalAnatomySelection();else{
 await b.navigate('/docs/interactive-3d/review/?area=focus');await b.until('window.interactiveReviewReady');await b.js('document.fonts.ready');assert.equal(await b.js('[...document.images].every(i=>i.complete&&i.naturalWidth>0)'),true,'Local review identity assets load');assert.equal(await b.js("document.fonts.check('12px Manrope')"),true,'Local Manrope font loads');
 const verifyLayout=async(name,appearance,width,height,mode)=>{
  assert.equal(await b.js('document.documentElement.scrollWidth>innerWidth'),false,`${name}/${appearance}/${width}`);
  const phones=await metrics();
  for(const p of phones){
   assert.equal(p.horizontal,false,`${p.key}/${width}/${height}/${mode}`);
   if(p.main){assert.ok(p.main.scroll<=p.main.client+1,`Main overflow ${JSON.stringify({width,height,mode,...p})}`);if(p.content)assert.ok(p.content.scroll<=p.content.client+1,`Content overflow ${JSON.stringify({width,height,mode,...p})}`);}
   for(const button of p.buttons){assert.ok(button.x>=-1&&button.right<=p.width+1,`Horizontal clipping ${p.key}/${button.text}`);assert.ok(button.top>=-1&&button.bottom<=p.height+1,`Vertical clipping ${JSON.stringify({width,height,mode,key:p.key,button})}`);}
  }
  layouts.push({theme:appearance,width,area:name,height:Number(height),mode,phones:phones.map(({buttons,...rest})=>rest)});
 };
 if(fullMatrix)for(const appearance of ['light','dark']){
  await b.fill('#theme',appearance);
  for(const width of [320,360,375,390,414,430,768,1440]){
   await dimensions(width);
   for(const name of ['focus','motion','menu','timer','anatomy']){
    await area(name);
    for(const height of ['568','740','844']){
     await b.js(`{for(const p of document.querySelectorAll('.phone:not(.anatomy-phone)')){const s=window.interactiveReview.getState(p.dataset.key);s.mode=${JSON.stringify(name==='timer'?'expired':'normal')};s.focus=${name!=='menu'};s.restDismissed=false;}}`);
     await b.fill('#phone-height',height);await b.until('window.interactiveReviewReady');
     await verifyLayout(name,appearance,width,height,name==='timer'?'expired':'normal');
     if(['focus','motion','menu'].includes(name)){
      await b.js(`{for(const p of document.querySelectorAll('.phone')){const s=window.interactiveReview.getState(p.dataset.key);s.mode='expired';s.focus=true;s.restDismissed=false;}window.interactiveReview.render();}`);await b.until('window.interactiveReviewReady');
      await verifyLayout(name,appearance,width,height,'expired');
     }
    }
   }
  }
  console.log('Verified responsive normal/expired matrix: '+appearance);
 }
 if(fullMatrix)pass('All 15 alternatives fit eight widths, three phone heights (568/740/844) and both themes; Focus and expired alerts keep controls visible without normal-use scrolling');
 await dimensions(1440,1100);await b.fill('#phone-height','740');await b.fill('#theme','light');await area('focus');
 await b.fill('.phone[data-concept="a"] [data-demo-row="0"][data-demo-field="kg"]','72.5');const before=await b.js('scrollY');await b.click('.phone[data-concept="a"] [data-demo-action="complete"]');assert.equal(await b.js('window.interactiveReview.getState("focus-a-light").set'),1);assert.equal(await b.js('window.interactiveReview.getState("focus-a-light").values[0][0].kg'),'72.5');assert.equal(await b.js('scrollY'),before);assert.equal(await b.js('document.querySelector(".phone[data-concept=a] .set-line.is-complete .set-done").textContent'),'✓');
 await b.click('.phone[data-concept="a"] [data-demo-action="complete"]');await b.click('.phone[data-concept="a"] [data-demo-action="complete"]');await b.until('window.interactiveReview.getState("focus-a-light").index===1');assert.deepEqual(await b.js('window.interactiveReview.getState("focus-a-light").done[0]'),[0,1,2]);assert.equal(await b.js('scrollY'),before);pass('Set completion preserves edited values, advances the blue selection and then the exercise without scrolling the document');
 await area('motion');const p='.phone[data-concept="b"]';await b.js(`document.querySelector('${p} .exercise-stage').scrollIntoView({block:'center'})`);const r=await b.js(`(()=>{const r=document.querySelector('${p} .exercise-stage').getBoundingClientRect();return{x:r.x+r.width*.72,y:r.y+35}})()`);await b.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});for(let i=1;i<=6;i++)await b.cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x-i*18,y:r.y+1}]});await b.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await b.until('window.interactiveReview.getState("motion-b-light").index===1');assert.equal(await b.js('window.interactiveReview.getState("motion-b-light").done.flat().length'),0);pass('Native horizontal touch swipe moves to the next exercise without logging a set');
 await area('menu');await b.js('window.interactiveReview.states.clear();window.interactiveReview.render()');await b.until('window.interactiveReviewReady');
 for(const c of ['a','b','c']){
  const selector=`.phone[data-concept="${c}"]`,key=`menu-${c}-light`;
  await b.click(selector+' .hamburger');
  assert.equal(await b.js(`document.querySelector('${selector} [data-overlay]').hidden`),false);
  const ids=await b.js(`[...document.querySelectorAll('${selector} [data-menu-action]')].map(x=>x.dataset.menuAction)`);
  assert.deepEqual(ids,['shorten','rest','add','details','recovery','plates','discard','finish']);
  for(const [keyName,wanted] of [['Home','shorten'],['End','finish'],['ArrowDown','shorten'],['ArrowUp','finish']]){
   await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:keyName});
   assert.equal(await b.js('document.activeElement.dataset.menuAction'),wanted);
  }
  await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab'});
  assert.equal(await b.js('document.activeElement.hasAttribute("data-close-overlay")'),true);
  await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',modifiers:8});
  assert.equal(await b.js('document.activeElement.dataset.menuAction'),'finish');
  await b.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});
  assert.equal(await b.js(`document.querySelector('${selector} [data-overlay]').hidden`),true);
  assert.equal(await b.js(`document.activeElement===document.querySelector('${selector} .hamburger')`),true);
  await b.js(`document.querySelector('${selector}').scrollIntoView({block:'center',behavior:'instant'})`);
  await b.click(selector+' .hamburger');
  const outside=await b.js(`(()=>{const r=document.querySelector('${selector} [data-overlay]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+5}})()`);
  await b.cdp('Input.dispatchMouseEvent',{type:'mousePressed',...outside,button:'left',clickCount:1});
  await b.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...outside,button:'left',clickCount:1});
  assert.equal(await b.js(`document.querySelector('${selector} [data-overlay]').hidden`),true);
  for(const id of ['shorten','rest','add','details','recovery','plates','finish','discard']){
   await b.click(selector+' .hamburger');await b.click(selector+` [data-menu-action="${id}"]`);
   assert.equal(await b.js(`Boolean(document.querySelector('${selector} [role=dialog]'))`),true,id);
   if(id==='shorten')await b.fill(selector+' [data-minutes]','45');
   if(id==='rest')await b.fill(selector+' [data-seconds]','120');
   if(id==='add')await b.js(`document.querySelector('${selector} [data-exercise]').selectedIndex=1`);
   if(id==='details')await b.fill(selector+' [data-session-name]','Synthetic evening session');
   const values=await b.js(`JSON.stringify(window.interactiveReview.getState('${key}').values)`);
   await b.click(selector+' [data-dialog-confirm]');
   assert.equal(await b.js(`document.querySelector('${selector} [data-overlay]').hidden`),true,id);
   if(id==='shorten')assert.ok((await b.js(`window.interactiveReview.getState('${key}').notice`)).includes('45'));
   if(id==='rest')assert.equal(await b.js(`window.interactiveReview.getState('${key}').mode`),'rest');
   if(id==='add')assert.equal(await b.js(`window.interactiveReview.getState('${key}').index`),1);
   if(id==='details')assert.equal(await b.js(`window.interactiveReview.getState('${key}').sessionName`),'Synthetic evening session');
   if(id!=='discard')assert.equal(await b.js(`JSON.stringify(window.interactiveReview.getState('${key}').values)`),values,id);
   if(id==='discard')assert.equal(await b.js(`window.interactiveReview.getState('${key}').sessionName`),'Upper body · A');
  }
 }
 pass('All three menus exercise all eight actual toolbar actions through synthetic dialogs, preserve logging values, trap keyboard focus, support arrow navigation, outside clicks, Escape and focus return');
 await area('timer');for(const c of ['a','b','c']){const selector=`.phone[data-concept="${c}"]`;const unchanged=await b.js(`JSON.stringify(window.interactiveReview.getState('timer-${c}-light').values)`);const hit=await b.js(`(()=>{const b=document.querySelector('${selector} [data-demo-action=dismiss]'),r=b.getBoundingClientRect();return {height:r.height,width:r.width}})()`);assert.ok(hit.height>=52&&hit.width>=180);await b.click(selector+' [data-demo-action="dismiss"]');assert.equal(await b.js(`Boolean(document.querySelector('${selector} [data-demo-action=dismiss]'))`),false);assert.equal(await b.js(`JSON.stringify(window.interactiveReview.getState('timer-${c}-light').values)`),unchanged);}pass('All three large rest-completion actions dismiss only the alert and preserve the current set');
 await area('focus');await dimensions(390,1000);
 for(const appearance of ['light','dark']){
  await b.fill('#theme',appearance);
  for(const height of ['568','740','844']){
   await b.fill('#phone-height',height);
   for(const c of ['a','b','c']){
    const selector=`.phone[data-concept="${c}"]`;
    for(const mode of ['keyboard','large']){
     await b.click(`[data-concept-control="${c}"][data-state="normal"]`);
     await b.click(`[data-concept-control="${c}"]${mode==='keyboard'?'[data-state="keyboard"]':'[data-large-text]'}`);
     assert.equal(await b.js(`getComputedStyle(document.querySelector('${selector} .phone-main')).overflowY`),'auto');
     if(mode==='keyboard')assert.equal(await b.js(`Boolean(document.querySelector('${selector} .demo-keyboard'))`),true);
     if(mode==='large'){assert.ok(await b.js(`parseFloat(getComputedStyle(document.querySelector('${selector} .exercise-heading h4')).fontSize)>=32`));assert.ok(await b.js(`parseFloat(getComputedStyle(document.querySelector('${selector} .set-status')).fontSize)>=14`));}
     for(const action of ['complete','next']){
      await b.js(`document.querySelector('${selector} [data-demo-action=${action}]').scrollIntoView({block:'center',behavior:'instant'})`);
      assert.equal(await b.js(`(()=>{const e=document.querySelector('${selector} [data-demo-action=${action}]'),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===hit||e.contains(hit)})()`),true,`${appearance}/${height}/${c}/${mode}/${action}`);
     }
     if(mode==='large')await b.click(`[data-concept-control="${c}"][data-large-text]`);
    }
    await b.click(`[data-concept-control="${c}"][data-state="normal"]`);
   }
  }
 }
 pass('Simulated keyboard and large-text fallback keep completion/navigation reachable through contained scrolling at 568/740/844 px in both themes');
 await dimensions(1440,1100);await b.fill('#theme','light');await b.fill('#phone-height','740');await area('motion');await b.js('window.interactiveReview.states.clear();window.interactiveReview.render()');await b.until('window.interactiveReviewReady');
 await b.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 assert.equal(await b.js('matchMedia("(prefers-reduced-motion: reduce)").matches'),true);
 await b.until('document.getAnimations().filter(a=>a.playState==="running").length===0');
 await b.click('.phone[data-concept="b"] [data-demo-action="next"]');
 assert.equal(await b.js('window.interactiveReview.getState("motion-b-light").index'),1);
 assert.equal(await b.js('document.getAnimations().filter(a=>a.playState==="running"&&a.effect?.target?.closest(".exercise-content")).length'),0,JSON.stringify(await b.js('document.getAnimations().filter(a=>a.playState==="running").map(a=>({target:a.effect?.target?.className,duration:a.effect?.getTiming().duration}))')));
 await b.cdp('Emulation.setEmulatedMedia',{features:[]});
 pass('Reduced Motion performs exercise navigation without running movement animations');
 await area('anatomy');
 for(const appearance of ['light','dark']){
  await b.fill('#theme',appearance);await b.until('window.interactiveReviewReady');
  for(const c of ['a','b','c']){
   const selector=`.phone[data-concept="${c}"]`,key=`anatomy-${c}-${appearance}`;
   const diagnostic=await b.js(`window.reviewAnatomyViewers.get('${key}').getDiagnostics()`);
   assert.equal(diagnostic.loading,false);assert.equal(diagnostic.loadError,null);assert.equal(diagnostic.modelFallback,false);
   assert.ok(diagnostic.modelStats.assetBytes>2500000);assert.equal(diagnostic.modelStats.license,'CC-BY-SA-4.0');assert.equal(diagnostic.modelStats.canonicalGroups,14);assert.ok(diagnostic.meshCount>100);
   await b.fill(selector+' [data-anatomy-scenario]','bench');
   await b.fill(selector+' [data-anatomy-muscle]','Chest');
   assert.ok((await b.js(`document.querySelector('${selector} [data-muscle-name]').textContent`)).toLowerCase().includes('chest'));
   assert.ok((await b.js(`document.querySelector('${selector} [data-muscle-detail]').textContent`)).includes('direct'));
   await b.fill(selector+' [data-anatomy-filter]','primary');
   assert.equal(await b.js(`window.reviewAnatomyViewers.get('${key}').getDiagnostics().filter`),'primary');
   await b.click(selector+' [data-camera-view=back]');
   const back=await b.js(`window.reviewAnatomyViewers.get('${key}').getDiagnostics().camera.yaw`);
   await b.click(selector+' [data-camera-view=side]');
   assert.notEqual(await b.js(`window.reviewAnatomyViewers.get('${key}').getDiagnostics().camera.yaw`),back);
   const distance=await b.js(`window.reviewAnatomyViewers.get('${key}').getDiagnostics().camera.distance`);
   await b.click(selector+' [data-camera-zoom="+"]');
   assert.ok(await b.js(`window.reviewAnatomyViewers.get('${key}').getDiagnostics().camera.distance<${distance}`));
   await b.click(selector+' [data-camera-reset]');
  }
 }
 pass('All six anatomy views load the verified 2.55 MB licensed mesh and connect scenario, named selection, contribution text, filters, camera positions, zoom and reset');
 await b.js(`{const theme=document.querySelector('#theme');theme.value='both';theme.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-area=focus]').click();}`);
 await b.until('window.interactiveReviewReady&&window.interactiveReview.area==="focus"');
 assert.equal(await b.js('document.querySelectorAll(".anatomy-phone").length'),0);
 await area('anatomy');assert.equal(await b.js('window.reviewAnatomyViewers.size'),6);
 assert.ok(await b.js('[...window.reviewAnatomyViewers.values()].every(v=>!v.destroyed&&!v.loading&&!v.loadError)'));
 pass('Light + dark mode loads six real anatomy views; rapid area/theme changes leave the active design intact');
 for(const appearance of ['light','dark']){await b.fill('#theme',appearance);await b.fill('#phone-height','740');await dimensions(1440,1100);for(const name of ['focus','motion','menu','timer','anatomy']){await area(name);await b.js('window.interactiveReview.states.clear();window.interactiveReview.render()');await b.until('window.interactiveReviewReady');if(name==='menu'){for(const c of ['a','b','c'])await b.click(`.phone[data-concept="${c}"] .hamburger`);}await b.js('document.querySelector("#concepts").scrollIntoView({block:"start",behavior:"instant"})');await sleep(100);if(name==='anatomy')await b.until('[...window.reviewAnatomyViewers.values()].every(v=>v.getDiagnostics().frames>0)');await b.shot(`${out}/${name}-${appearance}.png`);}}
 for(const appearance of ['light','dark']){
  await b.fill('#theme',appearance);await dimensions(390,820);await b.fill('#phone-height','568');await area('focus');
  await b.js('window.interactiveReview.states.clear();window.interactiveReview.render()');await b.until('window.interactiveReviewReady');
  for(const mode of ['normal','expired','keyboard','large']){
   await b.click('[data-concept-control="b"][data-state="normal"]');
   if(mode==='large')await b.click('[data-concept-control="b"][data-large-text]');
   else if(mode!=='normal')await b.click(`[data-concept-control="b"][data-state="${mode}"]`);
   await b.js('document.querySelector(".phone[data-concept=b]").scrollIntoView({block:"start",behavior:"instant"})');
   await sleep(100);await b.shot(`${out}/focus-b-568-${mode}-${appearance}.png`);
   if(mode==='large')await b.click('[data-concept-control="b"][data-large-text]');
  }
 }
 assert.equal(await b.js('Boolean(window.interactiveAnatomyError)'),false,await b.js('window.interactiveAnatomyError'));assert.deepEqual(b.errors,[]);pass('Actual light/dark comparisons cover every design area plus 568 px normal, expired, keyboard and large-text Focus states, with no uncaught browser errors');
 await area('focus');await b.click('[data-shortlist="b"]');await area('menu');await b.click('[data-shortlist="a"]');assert.ok((await b.js('document.querySelector("#shortlist").textContent')).includes('Focus B · Menu A'));assert.equal(await b.js('localStorage.length'),0);pass('Shortlisting remains in memory and does not write local storage or a workout journal');
 const assetSha256=await b.js("(async()=> (await import('../model.js')).MODEL_ASSET_SHA256)()");
 const assetBytes=await readFile('docs/interactive-3d/assets/anatomy-male.glb');
 assert.equal(assetSha256,createHash('sha256').update(assetBytes).digest('hex'));
 const override=await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:'HTMLCanvasElement.prototype.getContext=function(){return null;};'});
 await b.navigate('/docs/interactive-3d/review/?area=anatomy');await b.until('window.interactiveReviewReady&&window.interactiveReview.area==="anatomy"');
 assert.equal(await b.js('document.querySelectorAll("[data-anatomy-stage][data-renderer=fallback]").length'),3);
 for(const c of ['a','b','c']){
  const selector=`.phone[data-concept="${c}"]`;
  assert.equal(await b.js(`document.querySelectorAll('${selector} [data-fallback-muscle]').length`),14);
  await b.fill(selector+' [data-anatomy-muscle]','Chest');
  assert.ok((await b.js(`document.querySelector('${selector} [data-muscle-name]').textContent`)).toLowerCase().includes('chest'));
  assert.equal(await b.js(`getComputedStyle(document.querySelector('${selector} [data-anatomy-stage]')).overflowY`),'auto');
 }
 await b.cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:override.identifier});
 assert.deepEqual(b.errors,[]);
 pass('WebGL-unavailable fallback retains fourteen named muscle controls, shared contribution readouts and contained scrolling');
 await writeFile(out+(fullMatrix?'/results.json':'/interaction-results.json'),JSON.stringify({checks,layouts,anatomyAsset:{sha256:assetSha256,bytes:assetBytes.length},errors:b.errors,scope:(fullMatrix?'Source gallery in Chromium with all five areas at 320/360/375/390/414/430/768/1440 widths, 568/740/844 phone heights and normal/expired states. ':'Interactions-only Chromium run. ')+'Native emulated touch, both themes, synthetic dialogs, keyboard and large-text simulations. Physical iPhone/WebKit, Android and installed keyboard behavior not certified.'},null,2)+'\n');
}}catch(error){await b.shot('work/interactive-3d/gallery-failure.png').catch(()=>{});throw error;}finally{await b.close();if(generatedRoot)await rm(reviewRoot,{recursive:true,force:true});}
