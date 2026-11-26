import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRestAlerts} from '../src/rest-alerts.js';
import {startRest,pauseRest} from '../src/focus-timer.js';

function harness({initial='running',resume=null,session=true}={}){
 const doc=new EventTarget();doc.visibilityState='visible';
 const evidence={contexts:[],oscillators:[],primes:0,resumes:0,closes:0,session:[]};let now=0,type='ambient';
 const nav=session?{audioSession:{get type(){return type;},set type(value){type=value;evidence.session.push(value);}}}:{};
 class Audio extends EventTarget{
  constructor(){super();this.state=initial;this.currentTime=0;this.destination={};evidence.contexts.push(this);}
  createOscillator(){const voice={cancelled:0,scheduled:null,frequency:{setValueAtTime(){}},connect(){},disconnect(){},start(){},stop(at){if(at===undefined)this.cancelled++;else this.scheduled=at;}};evidence.oscillators.push(voice);return voice;}
  createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  createBuffer(){return{};}
  createBufferSource(){return{connect(){},disconnect(){},start(){evidence.primes++;}};}
  resume(){evidence.resumes++;if(resume)return resume(this,evidence.resumes);this.running();return Promise.resolve();}
  running(){this.state='running';this.dispatchEvent(new Event('statechange'));}
  close(){evidence.closes++;this.state='closed';return Promise.resolve();}
 }
 const state={profile:{restCountdownSound:true,restCompletionSound:true},draft:{id:'workout',restTimer:startRest(5,0)},upgrade:{haptics:true}},before=structuredClone(state),statuses=[];
 const controller=createRestAlerts({getState:()=>state,window:{AudioContext:Audio},document:doc,navigator:nav,onStatus:value=>statuses.push(value),now:()=>now});
 const tick=at=>{now=at;for(const c of evidence.contexts)c.currentTime=at/1000;return controller.tick();};
 return {state,before,doc,nav,evidence,statuses,controller,tick,setNow:at=>now=at,get type(){return type;}};
}

test('completion remains audible through an intervening autosave tick and stops immediately on dismissal',()=>{
 const h=harness();h.state.profile.restCountdownSound=false;h.controller.arm();h.tick(0);h.tick(4000);h.tick(5000);const complete=h.evidence.oscillators.at(-1);assert.equal(complete.scheduled,5.58);h.tick(5080);h.tick(5190);assert.equal(complete.cancelled,0);delete h.state.draft.restTimer;h.tick(5200);assert.equal(complete.cancelled,1);assert.equal(h.type,'ambient');h.controller.stop();
});
test('asynchronous resume retries only the still-current second exactly once',async()=>{
 let resolve;const h=harness({initial:'suspended',resume:context=>new Promise(r=>resolve=()=>{context.running();r();})});const ready=h.controller.arm();h.tick(1000);assert.equal(h.evidence.oscillators.length,0);h.setNow(1100);resolve();await ready;assert.equal(h.evidence.oscillators.length,1);h.tick(1150);assert.equal(h.evidence.oscillators.length,1);h.controller.stop();
});
test('delayed context recovery never replays a prior countdown or a late completion',async()=>{
 for(const complete of [false,true]){let resolve;const h=harness({initial:'suspended',resume:context=>new Promise(r=>resolve=()=>{context.running();r();})});h.state.profile.restCountdownSound=!complete;const ready=h.controller.arm();h.tick(0);if(complete)h.tick(4000);h.tick(complete?5000:1000);h.setNow(complete?5800:2100);resolve();await ready;assert.equal(h.evidence.oscillators.length,0);h.controller.stop();}
});
test('a current completion can recover promptly without replaying on later renders',async()=>{
 let resolve;const h=harness({initial:'suspended',resume:context=>new Promise(r=>resolve=()=>{context.running();r();})});h.state.profile.restCountdownSound=false;const ready=h.controller.arm();h.tick(0);h.tick(4000);h.tick(5000);h.setNow(5200);resolve();await ready;assert.equal(h.evidence.oscillators.length,1);h.tick(5500);h.tick(6000);assert.equal(h.evidence.oscillators.length,1);h.controller.stop();
});
test('interruption cancels suspended cue tails; later recovery allows the next current cue',async()=>{
 const h=harness();h.controller.arm();h.tick(0);const context=h.evidence.contexts[0],voice=h.evidence.oscillators[0];context.state='interrupted';context.dispatchEvent(new Event('statechange'));assert.equal(voice.cancelled,1);assert.equal(h.type,'ambient');h.setNow(1000);await h.controller.arm();h.tick(1000);assert.equal(h.evidence.oscillators.length,2);assert.equal(voice.cancelled,1);h.controller.stop();
});
test('pause, skip, hidden state and stop release voices and the temporary session',()=>{
 for(const reason of ['pause','skip','hidden','stop']){const h=harness();h.controller.arm();h.tick(0);const voice=h.evidence.oscillators[0];assert.equal(h.type,'transient');if(reason==='pause')h.state.draft.restTimer=pauseRest(h.state.draft.restTimer,100);if(reason==='skip')delete h.state.draft.restTimer;if(reason==='hidden'){h.doc.visibilityState='hidden';h.doc.dispatchEvent(new Event('visibilitychange'));}if(reason==='stop')h.controller.stop();else h.tick(100);assert.equal(voice.cancelled,1,reason);assert.equal(h.type,'ambient',reason);h.controller.stop();assert.equal(h.evidence.closes,1);}
});
test('disabling just one sound cancels its active cue even while the other sound stays enabled',()=>{
 for(const complete of [false,true]){const h=harness();h.controller.arm();h.tick(0);if(complete){h.tick(4000);h.tick(5000);}const voice=h.evidence.oscillators.at(-1);h.state.profile[complete?'restCompletionSound':'restCountdownSound']=false;h.tick(complete?5050:50);assert.equal(voice.cancelled,1);h.controller.stop();}
});
test('transient sessions restore only their own lease and tolerate unsupported setters',()=>{
 const h=harness();h.controller.arm();h.tick(0);assert.deepEqual(h.evidence.session,['transient']);h.nav.audioSession.type='playback';h.controller.silence();assert.equal(h.type,'playback');assert.deepEqual(h.evidence.session,['transient','playback']);h.controller.stop();
 const unsupported=harness();Object.defineProperty(unsupported.nav,'audioSession',{get(){throw Error('not available');}});unsupported.controller.arm();unsupported.tick(0);assert.equal(unsupported.evidence.oscillators.length,1);unsupported.controller.stop();
});
test('silent gesture prime runs once, opt-out allocates nothing and stopped callbacks do nothing',()=>{
 const h=harness();h.state.profile={};h.controller.arm();h.tick(0);assert.equal(h.evidence.contexts.length,0);h.state.profile.restCountdownSound=true;h.controller.arm();h.controller.arm();assert.equal(h.evidence.primes,1);assert.deepEqual(h.state.draft,h.before.draft);h.controller.stop();h.controller.arm();h.doc.dispatchEvent(new Event('visibilitychange'));h.tick(4000);assert.equal(h.evidence.contexts.length,1);assert.equal(h.evidence.oscillators.length,0);
});
test('a pending automatic resume does not block the next real gesture retry',async()=>{
 const h=harness({initial:'suspended',resume:(context,n)=>n===1?new Promise(()=>{}):(context.running(),Promise.resolve())});h.controller.arm({gesture:false});assert.equal(h.evidence.resumes,1);await h.controller.arm();assert.equal(h.evidence.resumes,2);assert.equal(h.controller.getStatus(),'ready');h.tick(0);assert.equal(h.evidence.oscillators.length,1);h.controller.stop();
});
test('permission refusal and absent Web Audio leave the timer authoritative and unchanged',async()=>{
 const h=harness({initial:'suspended',resume:()=>Promise.reject(Error('autoplay denied'))});await h.controller.arm();h.tick(0);h.tick(1000);await Promise.resolve();assert.equal(h.controller.getStatus(),'blocked');assert.deepEqual(h.state,h.before);assert.equal(h.evidence.oscillators.length,0);h.controller.stop();
 const statuses=[],doc=new EventTarget();doc.visibilityState='visible';const s={profile:{restCompletionSound:true},draft:{restTimer:startRest(5,0)}};const c=createRestAlerts({getState:()=>s,window:{},document:doc,navigator:{},onStatus:x=>statuses.push(x)});c.arm();assert.deepEqual(statuses,['unsupported']);c.stop();
});
