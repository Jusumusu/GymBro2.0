import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

const destination=process.argv[2];assert(destination&&path.isAbsolute(destination),'Pass the existing isolated Site checkout');
const hosting=JSON.parse(await readFile(path.join(destination,'.openai/hosting.json')));
assert.equal(hosting.project_id,'appgprj_6afb13cac5348191bf97192174fa7bf8');
const release=JSON.parse(await readFile('review-site/preview/version.json'));
const production=JSON.parse(await readFile('review-site/version.json'));
assert.equal(release.environment,'preview');assert.equal(release.version,'0.10.0');
assert.equal(production.environment,'production');assert.equal(production.version,'0.9.0');assert.equal(production.build,'2be4050f23d5');
const target=path.join(destination,'dist/preview');
for(const file of [...Object.keys(release.assets),'sw.js','update.html','update.js','update.css','version.json','docs/RESEARCH.md']){
 const input=path.join('review-site/preview',file),output=path.join(target,file);
 if(release.assets[file])assert.equal(createHash('sha256').update(await readFile(input)).digest('hex'),release.assets[file],file);
 await mkdir(path.dirname(output),{recursive:true});await cp(input,output);
}
await cp('docs/interactive-3d',path.join(target,'docs/interactive-3d'),{recursive:true});
const offline=JSON.parse(await readFile('docs/interactive-3d/offline-manifest.json'));
for(const relative of offline.files){
 const source=path.posix.normalize(path.posix.join('docs/interactive-3d/review',relative)),published=path.join(target,source);
 assert.equal(createHash('sha256').update(await readFile(published)).digest('hex'),createHash('sha256').update(await readFile(path.join('review-site/preview',source))).digest('hex'),source);
}
for(const area of ['anatomy','focus','menu','timer'])for(const theme of ['light','dark']){const image=path.join(target,'docs/interactive-3d/implementation/previews',area+'-'+theme+'.png');assert((await readFile(image)).length>1000,'Missing actual app capture: '+image);}
const landing=(await readFile('docs/interactive-3d/implementation/index.html','utf8')).replace('<head>','<head><base href="./preview/docs/interactive-3d/implementation/"><script src="/review-entry.js"></script>');
await writeFile(path.join(destination,'dist/index.html'),landing);
await writeFile(path.join(destination,'dist/review-entry.js'),'if(location.pathname==="/"||location.pathname==="/index.html"){const review=new URL("./preview/docs/interactive-3d/implementation/",location.href);review.search=location.search;review.hash=location.hash;location.replace(review.href);}\n');
await writeFile(path.join(destination,'README.md'),`# Gym Bro selected anatomy and workout preview\n\nIsolated 0.10.0 development preview from Jusumusu/GymBro2.0, branch feature/interactive-3d-muscle-map-focus-refinement / PR #8. Application main remains released 0.9.0. No main merge is authorized.\n\nThe user approved Anatomy B, Focus C, Motion C, Menu A and Timer B. They are integrated in the real app under /preview/, with actual saved-data anatomy, one-screen Focus logging, 360 ms gesture motion, the dropdown workout menu and a large floating rest-completion action. The root presents actual app captures and the safe preview-update link.\n\nThe application retains its separate database, writer lock, worker/cache scope and explicit update choices. The primary 3D model is the attributed CC BY-SA 4.0 Fit Mit With adaptation of Z-Anatomy / BodyParts3D; full cached notices and source/modification details are provided. The earlier procedural CC0 study is a distinct historical review asset. The approved Atlas remains a capability/load-error fallback.\n\nThe earlier fifteen studies remain at /preview/docs/interactive-3d/review/, with their own narrowly scoped offline cache and fictional in-memory data. Application and review caches do not move or delete either journal. The existing Site project identity and owner-only audience are preserved.\n`);
console.log(JSON.stringify({version:release.version,build:release.build,verifiedAppAssets:Object.keys(release.assets).length,reviewBuild:offline.build,reviewAssets:offline.files.length,audience:'existing owner-private preserved'}));
