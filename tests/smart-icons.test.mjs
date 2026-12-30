import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const digest=data=>createHash('sha256').update(data).digest('hex');
function pixels(name){
 const png=read('public/'+name),width=png.readUInt32BE(16),height=png.readUInt32BE(20),chunks=[];
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png[24],8);assert.ok([2,6].includes(png[25]));assert.equal(png[28],0);
 for(let i=8;i<png.length;){const length=png.readUInt32BE(i);if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+length));i+=length+12;}
 const raw=inflateSync(Buffer.concat(chunks)),channels=png[25]===6?4:3,stride=width*channels,native=Buffer.alloc(width*height*channels);
 for(let y=0;y<height;y++){
  const filter=raw[y*(stride+1)];assert.ok(filter<=4);
  for(let x=0;x<stride;x++){
   const a=x>=channels?native[y*stride+x-channels]:0,b=y?native[(y-1)*stride+x]:0,c=y&&x>=channels?native[(y-1)*stride+x-channels]:0;
   const paeth=()=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
   const predicted=[()=>0,()=>a,()=>b,()=>Math.floor((a+b)/2),paeth][filter]();
   native[y*stride+x]=(raw[y*(stride+1)+x+1]+predicted)&255;
  }
 }
 const data=Buffer.alloc(width*height*4);for(let i=0;i<width*height;i++){data.set(native.subarray(i*channels,i*channels+3),i*4);data[i*4+3]=channels===4?native[i*channels+3]:255;}
 return {width,height,data,at:(x,y)=>[...data.subarray((y*width+x)*4,(y*width+x)*4+4)]};
}
test('Versioned install assets and aliases retain the exact approved Identity D source with verified digests',()=>{
 const index=JSON.parse(read('public/aperture-icons-v2.json'));assert.equal(index.revision,'v2');
 for(const [name,expected]of Object.entries(index.assets))assert.equal(digest(read('public/'+name)),expected,name);
 for(const theme of ['light','dark']){
  const source=read(index.sources[theme].path).toString();assert.equal(digest(source),index.sources[theme].sha256);
  for(const file of [`aperture-${theme}.svg`,`aperture-${theme}-v2.svg`])assert.equal(read('public/'+file).toString().replace(/ data-identity="[^"]+"/,''),source);
  const maskable=read(`public/aperture-${theme}-v2-maskable.svg`).toString().replace(/ data-identity="[^"]+"/,'').replace(/<rect width="96" height="96" fill="[^"]+"\/>/,'');
  assert.equal(maskable,source,'No geometry, path, gradient or proportion changed');
 }
});
test('Apple and maskable canvases are opaque, foreground stays in the safe circle, and standard artwork stays unchanged',()=>{
 for(const theme of ['light','dark']){
  const background=theme==='dark'?[38,51,68,255]:[229,234,241,255];
  for(const size of [192,512]){
   const standard=pixels(`aperture-${theme}-v2-${size}.png`),mask=pixels(`aperture-${theme}-v2-maskable-${size}.png`);
   assert.equal(mask.width,size);assert.equal(mask.height,size);assert.equal(standard.at(0,0)[3],0);let foreground=0;
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const pixel=mask.at(x,y);assert.equal(pixel[3],255);
    if(standard.at(x,y)[3]===255)assert.deepEqual(pixel,standard.at(x,y),'Opaque original pixels keep coordinates/colors');
    // Chromium can round an antialiased same-color tile edge by one channel step.
    if(pixel.some((v,i)=>Math.abs(v-background[i])>1)){foreground++;assert.ok(Math.hypot(x+.5-size/2,y+.5-size/2)<size*.4,'Meaningful foreground must fit the Android safe circle');}
   }
   assert.ok(foreground>size*size*.1,'Foreground must be present');
  }
  const apple=pixels(`aperture-${theme}-v2-apple-180.png`);assert.equal(apple.width,180);assert.equal(apple.height,180);
  for(let i=3;i<apple.data.length;i+=4)assert.equal(apple.data[i],255);
  for(const size of [16,32]){const favicon=pixels(`aperture-${theme}-v2-favicon-${size}.png`);assert.equal(favicon.width,size);assert.equal(favicon.height,size);}
 }
});
test('Manifests have separate standard/maskable purposes and preserve Pages production and preview identities',()=>{
 for(const theme of ['dark','light']){
  const name=theme==='dark'?'manifest-aperture-v2.webmanifest':'manifest-aperture-light-v2.webmanifest',m=JSON.parse(read('public/'+name));
  assert.equal(m.id,'./');assert.equal(m.start_url,'./');assert.equal(m.scope,'./');assert.equal(m.icons.length,4);
  for(const purpose of ['any','maskable'])for(const size of [192,512]){
   const icon=m.icons.find(i=>i.purpose===purpose&&i.sizes===`${size}x${size}`);assert.ok(icon);assert.equal(icon.type,'image/png');
   const png=pixels(icon.src);assert.equal(png.width,size);assert.equal(png.height,size);
  }
  const scopes=['/GymBro2.0/','/GymBro2.0/preview/'].map(base=>{
   const manifestURL=new URL(name,'https://example.test'+base),scope=new URL(m.scope,manifestURL);
   assert.equal(new URL(m.id,manifestURL).href,scope.href);assert.equal(new URL(m.start_url,manifestURL).href,scope.href);
   for(const icon of m.icons)assert.ok(new URL(icon.src,manifestURL).href.startsWith(scope.href));
   return scope.href;
  });assert.notEqual(...scopes);
  assert.deepEqual(m,JSON.parse(read('public/'+(theme==='dark'?'manifest.webmanifest':'manifest-light.webmanifest'))));
 }
 const html=read('index.html').toString();assert.ok(html.indexOf('rel="apple-touch-icon"')<html.indexOf('src="./src/appearance-init.js"'),'All icon nodes must exist before synchronous theme initialization');
 assert.match(html,/rel="apple-touch-icon"[^>]+sizes="180x180"/);
});
