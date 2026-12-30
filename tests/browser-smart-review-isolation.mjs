import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {browser,sleep} from './helpers/mobile-browser.mjs';
import {refinementFixture} from './fixtures/refinement.mjs';
import {makeDraft} from '../src/planner.js';
const work=await mkdtemp(tmpdir()+'/gymbro-review-isolation-'),site=work+'/site',old=work+'/old',out='artifacts/smart-progression/gallery-isolation',checks=[];
await mkdir(old,{recursive:true});await mkdir(out,{recursive:true});
const run=(cmd,args,cwd=process.cwd())=>{const r=spawnSync(cmd,args,{cwd,encoding:'utf8'});assert.equal(r.status,0,r.stderr);};
run('git',['archive','--format=tar','--output='+work+'/source.tar','5bb99b1f76896256b080a302c0be532feb2d76b9','src','public','scripts','docs','package.json','index.html']);run('tar',['-xf',work+'/source.tar','-C',old]);run(process.execPath,['scripts/build.mjs','--preview'],old);assert.equal(JSON.parse(await readFile(old+'/dist/version.json','utf8')).build,'1356c7c95c7a');
await cp(old+'/dist',site+'/preview',{recursive:true});const b=await browser({root:site,port:5782,debug:9852});
const pass=message=>{checks.push(message);console.log('PASS '+message);};
const journal=()=>b.js(`new Promise((resolve,reject)=>{const request=indexedDB.open('gymbro-preview-v1',1);request.onupgradeneeded=()=>request.transaction.abort();request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('state','readonly'),read=tx.objectStore('state').get('current');let state;read.onsuccess=()=>state=read.result;tx.oncomplete=()=>{db.close();resolve(state)};tx.onerror=()=>{db.close();reject(tx.error)}}})`);
try{
 await b.navigate('/preview/');await b.until('document.querySelector("#onboard-form")');await b.submit('#onboard-form');await b.until('navigator.serviceWorker.controller');
 const state=refinementFixture('2026-12-09');state.photos=[];state.draft=makeDraft(state.plans[0],'2026-12-09');state.draft.notes='Keep this released journal untouched';delete state.upgrade.variationProgression;delete state.upgrade.dailyWorkout;
 await b.js(`(await import('/preview/src/storage.js')).saveState(${JSON.stringify(state)})`);await b.reload('document.querySelector(".sidebar")');const before=await journal(),controller=await b.js('navigator.serviceWorker.controller.scriptURL');assert.equal(await b.js('document.querySelector("meta[name=gymbro-build]").content'),'1356c7c95c7a');
 pass('The exact released 0.10 preview worker controls an older complete synthetic journal and active draft');
 // Publish the new build while leaving its old active worker and journal alone.
 await cp('review-site/preview',site+'/preview',{recursive:true});await b.navigate('/preview/docs/smart-progression/review/');await b.until('window.smartReviewReady');
 assert.equal(await b.js('navigator.serviceWorker.controller.scriptURL'),controller);assert.deepEqual(await journal(),before);pass('New gallery opens under the still-active old worker without updating or migrating the app journal');
 for(const area of ['focus','progression','buttons','daily']){await b.click('.area-tabs [data-area='+area+']');assert.equal(await b.js('document.querySelectorAll(".demo-screen").length'),3);}
 await b.click('.area-tabs [data-area=progression]');await b.click('[data-key=progression-a-light] [data-demo-action=pv-toggle]');assert.equal(await b.js('smartReview.models.get("progression-a-light").journal.upgrade.variationProgression.enabled'),true);assert.deepEqual(await journal(),before);assert.deepEqual(b.errors,[]);pass('Every concept module and in-memory opt-in work with isolated current logic, while the old app state remains exact');
 await cp('review-site/smart-progression-review.html',site+'/smart-progression-review.html');
 await b.navigate('/smart-progression-review.html');await b.until('window.smartReviewReady');
 assert.equal(await b.js('new URL(location.href).pathname'),'/smart-progression-review.html');
 assert.equal(await b.js('new URL(document.baseURI).pathname'),'/preview/docs/smart-progression/review/');
 assert.equal(await b.js('document.title'),'Gym Bro — Smart progression design review');
 assert.equal(await b.js('new URL(document.querySelector("[data-app-link]").href).pathname'),'/preview/');
 assert.equal(await b.js('new URL(document.querySelector(".brand").href).pathname'),'/smart-progression-review.html');
 for(const area of ['focus','progression','buttons','daily']){await b.click('.area-tabs [data-area='+area+']');assert.equal(await b.js('document.querySelectorAll(".demo-screen").length'),3);}
 assert.deepEqual(await journal(),before);assert.deepEqual(b.errors,[]);pass('Direct HTML review entry loads all concepts with correct assets, self-link and working-app destination without changing the installed preview journal');
 await b.navigate('/preview/');await b.until('document.querySelector("meta[name=gymbro-build]")?.content==="1356c7c95c7a"&&document.querySelector(".sidebar")');assert.deepEqual(await journal(),before);pass('Returning to the app retains the original installed 0.10 build and its active workout until explicit update');
 await rm(out+'/failure.png',{force:true});await rm(out+'/failure.json',{force:true});await writeFile(out+'/results.json',JSON.stringify({checks,errors:b.errors,oldController:controller,scope:'Actual released worker and synthetic journal with the current network gallery. No app update/activation or journal writes; source Chromium only.'},null,2)+'\n');
}catch(error){await b.shot(out+'/failure.png').catch(()=>{});await writeFile(out+'/failure.json',JSON.stringify({message:error.stack,checks,errors:b.errors},null,2)+'\n');throw error;}finally{await b.close();await rm(work,{recursive:true,force:true});}
