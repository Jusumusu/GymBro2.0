import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {browser,sleep} from './helpers/mobile-browser.mjs';

const out='artifacts/interactive-3d/offline';await mkdir(out,{recursive:true});
const b=await browser({root:'review-site',port:5422,debug:9492}),checks=[];
const pass=name=>{checks.push(name);console.log('PASS '+name);};
const review='/preview/docs/interactive-3d/review/';
try{
 // Keep a real production worker/cache beside the narrowly scoped gallery.
 await b.navigate('/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');await b.until('navigator.serviceWorker.controller');
 const production=await b.data(),productionCaches=await b.js('caches.keys()');
 await b.navigate(review);await b.until('window.interactiveReviewReady&&window.galleryOfflineReady');
 assert.equal(await b.js('window.galleryOfflineReady'),true);
 await b.until('navigator.serviceWorker.controller?.scriptURL.includes("/docs/interactive-3d/review/sw.js")');
 const cached=await b.js('(async()=>{const keys=await caches.keys();const key=keys.find(k=>k.startsWith("gymbro-anatomy-review:"));return{keys,key,entries:(await(await caches.open(key)).keys()).map(r=>new URL(r.url).pathname)};})()');
 for(const key of productionCaches)assert.ok(cached.keys.includes(key),key);
 assert.ok(cached.entries.some(path=>path.endsWith('/model.js')));assert.ok(cached.entries.some(path=>path.endsWith('/renderer.js')));
 assert.ok(!cached.entries.some(path=>/\/(?:update\.(?:js|html)|storage\.js)$/.test(path)));
 pass('The complete 3D review caches only its dependency closure and preserves the independent production cache');
 const manifest=JSON.parse(await readFile('docs/interactive-3d/offline-manifest.json'));assert.equal(cached.entries.length,manifest.files.length);
 await b.cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await b.reload('window.interactiveReviewReady&&document.querySelectorAll("[data-anatomy-stage] canvas").length>=3');await sleep(300);
 assert.equal(await b.js('document.querySelectorAll("[data-anatomy-stage] canvas").length'),3);
 assert.ok(await b.js('document.querySelector("[data-anatomy-stage] canvas").getBoundingClientRect().height>100'));
 pass('An offline reload reconstructs all three real geometry viewers without an external asset request');
 for(const area of ['focus','motion','menu','timer','anatomy']){
  await b.click(`[data-area="${area}"]`);await b.until('window.interactiveReviewReady');
  assert.equal(await b.js('document.querySelectorAll(".concept-card").length'),3);
 }
 assert.deepEqual(b.errors,[]);await b.shot(out+'/offline-anatomy.png');
 pass('All fifteen interactive studies remain navigable offline with no uncaught browser error');
 await b.navigate('/');await b.until('document.querySelector(".sidebar")');assert.deepEqual(await b.data(),production);
 assert.equal(await b.js('document.querySelector("meta[name=gymbro-build]").content'),'2be4050f23d5');
 pass('Returning offline to production retains its released 0.9 shell and unchanged journal');
 await writeFile(out+'/results.json',JSON.stringify({checks,reviewBuild:manifest.build,assets:manifest.files.length,bytes:manifest.bytes,errors:b.errors,scope:'Actual Chromium verified gallery-worker install, offline reload and separate production worker/journal. Synthetic fresh browser profile; not physical-device certification.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();}
