import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

// Documentation must not load a mixture of current and installed-app modules.
// Copy only its pure dependency closure beneath its own uncached docs path.
const base='docs/smart-progression/review',output=base+'/runtime',sources=new Map(),pending=['model.js','extensions.js','calendar.js','exercise-variation-graph.js','variation-progression.js','daily-workout.js','advanced-data.js'];
const forbidden=new Set(['storage.js','backup.js','app.js','appearance-init.js']);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
while(pending.length){
 const file=pending.pop();if(sources.has(file))continue;
 assert(!forbidden.has(file)&&/^[a-z][a-z0-9-]*\.js$/.test(file),'Review dependency must be a pure, flat source module: '+file);
 const bytes=await readFile('src/'+file);sources.set(file,bytes);
 for(const match of bytes.toString().matchAll(/(?:\bfrom\s*|\bimport\s*)['"]([^'"]+)['"]/g)){
  assert(/^\.\/[a-z][a-z0-9-]*\.js$/.test(match[1]),'Unexpected review module dependency '+match[1]);pending.push(match[1].slice(2));
 }
}
const files=new Map([...sources]),theme=await readFile('src/design-tokens.css','utf8');
files.set('theme.css',Buffer.from(theme.replaceAll("url('../manrope.woff')","url('./manrope.woff')").replaceAll("url('../dm-sans.woff')","url('./dm-sans.woff')")));
for(const name of ['manrope.woff','dm-sans.woff'])files.set(name,await readFile('public/'+name));
const manifest={boundary:'Pure fictional-review logic and theme only. No application storage, worker, updater or journal APIs are imported.',source:Object.fromEntries([...sources].sort(([a],[b])=>a.localeCompare(b)).map(([name,bytes])=>['src/'+name,digest(bytes)])),assets:Object.fromEntries([...files].sort(([a],[b])=>a.localeCompare(b)).map(([name,bytes])=>[name,digest(bytes)]))};
if(process.argv.includes('--check')){
 assert.deepEqual(JSON.parse(await readFile(base+'/runtime-manifest.json','utf8')),manifest,'Review runtime is stale; regenerate it.');
 assert.deepEqual((await readdir(output)).sort(),[...files.keys()].sort(),'Unexpected review dependency files');
 for(const [name,bytes]of files)assert.equal(digest(await readFile(output+'/'+name)),digest(bytes),'Stale review file '+name);
}else{
 await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});for(const [name,bytes]of files)await writeFile(output+'/'+name,bytes);await writeFile(base+'/runtime-manifest.json',JSON.stringify(manifest,null,2)+'\n');
}
console.log(JSON.stringify({reviewModules:sources.size,files:files.size,bytes:[...files.values()].reduce((n,b)=>n+b.length,0),checked:process.argv.includes('--check')}));
