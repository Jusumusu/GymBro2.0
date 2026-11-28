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
const landing=(await readFile('docs/interactive-3d/review/index.html','utf8')).replace('<head>','<head><base href="./preview/docs/interactive-3d/review/"><script src="/review-entry.js"></script>');
await writeFile(path.join(destination,'dist/index.html'),landing);
await writeFile(path.join(destination,'dist/review-entry.js'),'if(location.pathname==="/"||location.pathname==="/index.html"){const review=new URL("./preview/docs/interactive-3d/review/",location.href);review.search=location.search;review.hash=location.hash;location.replace(review.href);}\n');
await writeFile(path.join(destination,'README.md'),`# Gym Bro interactive anatomy and Focus review\n\nIsolated 0.10.0 development preview from Jusumusu/GymBro2.0, branch feature/interactive-3d-muscle-map-focus-refinement. Application main remains released 0.9.0. No main merge is authorized.\n\nThe root presents five connected interactive design areas: three genuine WebGL anatomy models, three one-screen Focus layouts, three motion treatments, three workout menus and three rest-completion designs. All review data is fictional and held in memory; selection in the gallery does not record approval or touch a journal.\n\nThe working app remains under /preview/, with its own database, writer lock and service worker. Independent functional fixes are included, while new aesthetic integration awaits the user's choices. The original Athletic Atlas remains the actual app anatomy and fallback. The anatomy geometry is original CC0 educational artwork; see MODEL_LICENSE.md for source and limits.\n\nThe narrowly scoped review cache supports offline reopening without changing application caches or storage. The existing Site project identity and owner-only audience are preserved. Earlier review documentation stays at its original paths.\n`);
console.log(JSON.stringify({version:release.version,build:release.build,verifiedAppAssets:Object.keys(release.assets).length,reviewBuild:offline.build,reviewAssets:offline.files.length,audience:'existing owner-private preserved'}));
