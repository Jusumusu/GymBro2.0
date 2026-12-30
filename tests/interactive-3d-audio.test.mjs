import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRestAlerts} from '../src/rest-alerts.js';
import {startRest,pauseRest,resumeRest,resetRest,adjustRest} from '../src/focus-timer.js';

function harness({initial='running',resume=null,session=true}={}){
 const doc=new EventTarget(),win=new EventTarget();doc.visibilityState='visible';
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
 win.AudioContext=Audio;
 const controller=createRestAlerts({getState:()=>state,window:win,document:doc,navigator:nav,onStatus:value=>statuses.push(value),now:()=>now});
 const tick=at=>{now=at;for(const c of evidence.contexts)c.currentTime=at/1000;return controller.tick();};
 return {state,before,doc,win,nav,evidence,statuses,controller,tick,setNow:at=>now=at,get type(){return type;}};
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

test('adding rest time rearms the final countdown only for the extended deadline',()=>{
 const h=harness();h.controller.arm();h.tick(0);h.tick(1000);
 const old=h.evidence.oscillators.at(-1);h.state.draft.restTimer=adjustRest(h.state.draft.restTimer,15,1050);h.tick(1050);assert.equal(old.cancelled,1);assert.equal(h.evidence.oscillators.length,2);
 for(let at=15000;at<=21000;at+=1000){h.tick(at);h.tick(at+1);}
 assert.equal(h.evidence.oscillators.length,8);assert.deepEqual(h.evidence.oscillators.slice(2).map(v=>Math.round((v.scheduled*1000)%1000)),[140,140,140,140,140,580]);h.controller.stop();
});
test('a rapid reduction replaces the current cue instead of overlapping it',()=>{
 const h=harness();h.controller.arm();h.tick(0);const first=h.evidence.oscillators[0];h.state.draft.restTimer=adjustRest(h.state.draft.restTimer,-15,50);h.tick(50);assert.equal(first.cancelled,1);assert.equal(h.evidence.oscillators.length,2);h.tick(60);assert.equal(h.evidence.oscillators.length,2);h.controller.stop();
});
test('pause and resume do not reprise a second, while reset cancels the old timer and starts a new sequence',()=>{
 const h=harness();h.controller.arm();h.tick(0);const first=h.evidence.oscillators[0];h.state.draft.restTimer=pauseRest(h.state.draft.restTimer,50);h.tick(50);assert.equal(first.cancelled,1);h.state.draft.restTimer=resumeRest(h.state.draft.restTimer,10000);h.tick(10000);assert.equal(h.evidence.oscillators.length,1);h.state.draft.restTimer=resetRest(h.state.draft.restTimer,5,10050);h.tick(10050);assert.equal(h.evidence.oscillators.length,2);h.tick(11050);assert.equal(h.evidence.oscillators.length,3);h.controller.stop();
});
test('reset replaces an asynchronously pending old cue with the current new timer',async()=>{
 let resolve;const h=harness({initial:'suspended',resume:context=>new Promise(r=>resolve=()=>{context.running();r();})});const ready=h.controller.arm();h.tick(1000);h.state.draft.restTimer=resetRest(h.state.draft.restTimer,5,1100);h.tick(1100);h.setNow(1200);resolve();await ready;assert.equal(h.evidence.oscillators.length,1);h.tick(1200);assert.equal(h.evidence.oscillators.length,1);h.controller.stop();
});
test('natural cue completion restores its session between sounds without render-driven interruptions',()=>{
 const h=harness();h.controller.arm();h.tick(0);h.tick(50);assert.deepEqual(h.evidence.session,['transient']);h.evidence.oscillators[0].onended();assert.equal(h.type,'ambient');h.tick(100);assert.equal(h.evidence.oscillators.length,1);h.tick(1000);h.evidence.oscillators[1].onended();assert.deepEqual(h.evidence.session,['transient','ambient','transient','ambient']);h.controller.stop();
});
test('an older automatic resume refusal cannot overwrite a newer successful gesture',async()=>{
 let reject;const h=harness({initial:'suspended',resume:(context,n)=>n===1?new Promise((_,r)=>reject=r):(context.running(),Promise.resolve())});const old=h.controller.arm({gesture:false});await h.controller.arm();assert.equal(h.controller.getStatus(),'ready');reject(Error('old autoplay refusal'));await old;assert.equal(h.controller.getStatus(),'ready');h.controller.stop();
});
test('pagehide releases an alert before a cached page freezes and pageshow never replays its expiry',()=>{
 const h=harness();h.controller.arm();h.tick(0);const first=h.evidence.oscillators[0];h.setNow(50);h.win.dispatchEvent(new Event('pagehide'));assert.equal(first.cancelled,1);assert.equal(h.type,'ambient');h.tick(1000);assert.equal(h.evidence.oscillators.length,1);h.setNow(6000);h.win.dispatchEvent(new Event('pageshow'));assert.equal(h.evidence.oscillators.length,1);h.state.draft.restTimer=startRest(5,6000);h.tick(6000);assert.equal(h.evidence.oscillators.length,2);h.controller.stop();
});
test('vibration has independent opt-in and capability gates and fires once without requiring audio',()=>{
 for(const allowed of [true,false]){const h=harness(),calls=[];h.nav.vibrate=pattern=>calls.push(pattern);h.state.profile.restCountdownSound=false;h.state.profile.restCompletionSound=false;h.state.profile.restVibration=true;h.state.upgrade.haptics=allowed;for(let at=0;at<=7000;at+=100)h.tick(at);assert.deepEqual(calls,allowed?[[100,60,180]]:[]);assert.equal(h.evidence.contexts.length,0);h.controller.stop();}
});
