// Synthetic Chromium installation-metadata/offline QA; never a physical-phone claim.
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {browser} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';
const iconAssets=Object.keys(JSON.parse(await readFile('public/aperture-icons-v2.json')).assets);
const work=await mkdtemp(tmpdir()+'/gymbro-icon-qa-'),site=work+'/site',base='/GymBro2.0/',out='artifacts/smart-progression/icons',checks=[],metadata=[];
const pass=message=>{checks.push(message);console.log('PASS '+message);};
const build=preview=>{const result=spawnSync(process.execPath,['scripts/build.mjs',...(preview?['--preview']:[])],{cwd:work,encoding:'utf8'});assert.equal(result.status,0,result.stderr);};
await mkdir(out,{recursive:true});
for(const file of ['src','public','scripts','docs','package.json','index.html'])await cp(file,work+'/'+file,{recursive:true});
await mkdir(site,{recursive:true});build(false);await cp(work+'/dist',site+base,{recursive:true});build(true);await cp(work+'/dist',site+base+'preview',{recursive:true});
const b=await browser({root:site,port:5377,debug:9447});
try{
 // Pause the application module so its later render cannot hide a head-order bug.
 await b.navigate(base+'aperture-dark.svg');await b.until('document.documentElement.dataset.identity==="aperture-dark"');
 await b.js('localStorage.setItem("gymbro-appearance-production","light");localStorage.setItem("gymbro-appearance-preview","light")');
 await b.cdp('Network.setBlockedURLs',{urls:['*/src/app.js']});
 for(const scope of [base,base+'preview/']){
  await b.navigate(scope);await b.until('window.GymBroAppearance&&document.readyState==="complete"');
  const actual=await b.js('({theme:document.documentElement.dataset.theme,manifest:document.querySelector("link[rel=manifest]").href,svg:document.querySelector("link[rel=icon]").href,png:document.querySelector("link[rel=icon][type=\\"image/png\\"]").href,apple:document.querySelector("link[rel=apple-touch-icon]").href})');
  assert.equal(actual.theme,'light');assert.ok(actual.svg.endsWith('/aperture-light-v2.svg'));assert.ok(actual.png.endsWith('/aperture-light-v2-favicon-32.png'));assert.ok(actual.apple.endsWith('/aperture-light-v2-apple-180.png'));
  const manifest=await b.cdp('Page.getAppManifest');assert.deepEqual(manifest.errors,[]);const parsed=JSON.parse(manifest.data);
  assert.equal(parsed.name,scope.includes('preview')?'Gym Bro Preview':'Gym Bro — Training journal');assert.equal(parsed.id,'./');
  assert.equal(new URL(parsed.id,actual.manifest).pathname,scope);assert.equal(new URL(parsed.start_url,actual.manifest).pathname,scope);assert.equal(new URL(parsed.scope,actual.manifest).pathname,scope);
  metadata.push({scope,...actual,manifest:parsed});
 }
 pass('Production and preview initial light metadata resolves correctly before app rendering; Chromium parses manifests with distinct scope-relative identities');
 await b.cdp('Network.setBlockedURLs',{urls:[]});
 const saved={};
 for(const scope of [base,base+'preview/']){
  await b.navigate(scope);await b.until('document.querySelector("#onboard-form")');
  const fixture=refinementFixture('2026-12-09');fixture.profile.name=scope.includes('preview')?'Icon preview journal':'Icon production journal';fixture.upgrade.theme='light';fixture.photos=[];
  fixture.draft=makeDraft(fixture.plans[0],'2026-12-09');fixture.draft.notes='Keep active icon QA workout';
  await b.js(`(async()=>{const storage=await import('./src/storage.js');await storage.saveState(${JSON.stringify(fixture)});await storage.putPhoto('icon-qa-private',await(await fetch('./aperture-light-v2-apple-180.png')).blob());})()`);
  await b.reload('document.querySelector(".sidebar")');await b.until('navigator.serviceWorker.controller');
  assert.equal(await b.js('navigator.serviceWorker.controller.scriptURL'),`http://127.0.0.1:5377${scope}sw.js`);
  saved[scope]=await b.data();
  const before=b.navigations.length;await b.js('window.GymBroAppearance.apply("dark");window.GymBroAppearance.apply("light")');assert.equal(b.navigations.length,before);
  assert.deepEqual(await b.data(),saved[scope]);
  const release=JSON.parse(await readFile(site+scope+'version.json'));
  for(const icon of iconAssets){
   const actual=await b.js(`(async()=>{const response=await fetch(${JSON.stringify('./'+icon)});return {ok:response.ok,mime:response.headers.get('Content-Type'),sha:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await response.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')}})()`);
   assert.equal(actual.ok,true,icon);assert.equal(actual.sha,release.assets[icon],icon);
   if(icon.endsWith('.png'))assert.match(actual.mime,/^image\/png/);if(icon.endsWith('.webmanifest'))assert.match(actual.mime,/^application\/manifest\+json/);
  }
 }
 pass('Both real app workers independently cache digest-verified icon/manifest assets; appearance changes leave synthetic journals and active workouts unchanged without navigation');
 for(const scope of [base,base+'preview/']){
  await b.navigate(scope);await b.until('document.querySelector(".sidebar")');await b.until('navigator.serviceWorker.controller');
  await b.cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await b.reload('document.querySelector(".sidebar")');assert.deepEqual(await b.data(),saved[scope]);
  const offline=await b.js('(async()=>{const manifest=await(await fetch(document.querySelector("link[rel=manifest]").href)).json();const images=await Promise.all([...manifest.icons.map(i=>i.src),document.querySelector("link[rel=apple-touch-icon]").href].map(async src=>{const r=await fetch(src);return r.ok&&r.headers.get("Content-Type").startsWith("image/png")}));const photo=await(await import("./src/storage.js")).getPhoto("icon-qa-private");return {images,photo:Array.from(new Uint8Array(await photo.arrayBuffer()))}})()');
  assert.ok(offline.images.every(Boolean));assert.deepEqual(offline.photo,[...await readFile('public/aperture-light-v2-apple-180.png')]);
  await b.cdp('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 }
 pass('Production and preview restart offline with their own journals, active workouts, private photo bytes, manifests, Apple icon and all PWA icon variants intact');
 const sheets=['light','dark'].map(theme=>`<section><h2>${theme} · approved Aperture</h2><div class="row"><figure><img width="32" height="32" src="${base}aperture-${theme}-v2-favicon-32.png"><figcaption>Favicon 32</figcaption></figure><figure><img src="${base}aperture-${theme}-v2-192.png"><figcaption>Standard</figcaption></figure><figure><img class="apple" src="${base}aperture-${theme}-v2-apple-180.png"><figcaption>Apple 180</figcaption></figure><figure><img class="round" src="${base}aperture-${theme}-v2-maskable-512.png"><figcaption>Circle mask</figcaption></figure><figure><img class="squircle" src="${base}aperture-${theme}-v2-maskable-512.png"><figcaption>Squircle mask</figcaption></figure><figure><span class="safe"><img src="${base}aperture-${theme}-v2-maskable-512.png"></span><figcaption>80% safe circle</figcaption></figure></div></section>`).join('');
 await writeFile(site+'/icons.html','<!doctype html><html><head><link rel="stylesheet" href="./icons.css"><title>Approved Aperture icon QA</title></head><body><h1>Approved Identity D · installation assets</h1>'+sheets+'<p>Synthetic browser masks; physical Home Screen installation remains unverified.</p></body></html>');
 await writeFile(site+'/icons.css','body{margin:32px;background:#f4f6f7;color:#263344;font:16px system-ui}h1{font-size:25px}h2{font-size:18px}section{padding:20px;margin:20px 0;background:white;border:1px solid #cbd5e1;border-radius:16px}section+section{background:#14191c;color:#e5eaf1}.row{display:flex;align-items:center;gap:16px}figure{margin:0;width:128px;text-align:center}img{width:96px;height:96px;object-fit:contain}img[width]{width:32px;height:32px;margin:32px}.apple,.squircle{border-radius:22%}.round{border-radius:50%}.safe{display:inline-block;position:relative}.safe:after{content:"";position:absolute;inset:10%;border:1px dashed #ee783a;border-radius:50%}figcaption{font-size:13px;margin-top:8px}p{font-size:13px}');
 await b.cdp('Emulation.setDeviceMetricsOverride',{width:1080,height:650,deviceScaleFactor:1,mobile:false});await b.navigate('/icons.html');await b.until('document.images.length===12&&[...document.images].every(i=>i.complete&&i.naturalWidth)');await b.shot(out+'/icons-light-dark.png');
 assert.deepEqual(b.errors,[]);
 await writeFile(out+'/results.json',JSON.stringify({checks,metadata,errors:b.errors,scope:'Synthetic fresh-profile desktop Chromium at Pages-shaped /GymBro2.0/ and /GymBro2.0/preview/. Includes actual manifest parser, verified workers/offline startup, synthetic saved journals and media. No Android/iOS physical installation or existing OS icon-refresh certification.'},null,2)+'\n');
 console.log('PASS icon proof sheet captured at '+out+'/icons-light-dark.png');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});throw error;}finally{await b.close();await rm(work,{recursive:true,force:true});}
