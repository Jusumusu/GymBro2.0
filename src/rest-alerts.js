import {remainingRest,restPhase} from './focus-timer.js';
// Deadline sampling emits only the current second, never a backlog after suspension.
export function createRestSignalTracker(){
 let id=null,seen=new Set(),completed=false,last=null;
 return {sample(timer,{now=Date.now(),visible=true,key='legacy'}={}){
  if(!timer){id=null;last=null;seen.clear();completed=false;return [];}
  const next=timer.id||key,n=remainingRest(timer,now),phase=restPhase(timer,now);if(next!==id){id=next;seen=new Set();completed=n===0;last=null;}
  // An explicit extension can revisit the final five seconds on a later deadline.
  // Pause/resume and repainting keep the same remaining second and never rearm it.
  if(last&&n>last.n){seen.clear();completed=false;}
  const events=[];
  if(phase==='running'&&visible&&n<=5&&!seen.has(n)){seen.add(n);events.push({type:'countdown',second:n});}
  if(n===0&&!completed){completed=true;if(visible&&last?.visible&&last.phase==='running'&&last.n>0&&last.n<=5&&now-last.at<2200)events.push({type:'complete'});}
  last={at:now,n,phase,visible};return events;
 },reset(){id=null;last=null;seen.clear();completed=false;}};
}
// Shared by the live player and actual OfflineAudioContext waveform checks.
// The completion envelope contains two distinct attacks rather than one quiet click.
export function scheduleRestCue(audio,{complete=false,onEnded=()=>{}}={}){
 const oscillator=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime,duration=complete?.58:.14;
 let ended=false;
 function release(){if(ended)return;ended=true;oscillator.disconnect();gain.disconnect();onEnded();}
 oscillator.type='sine';oscillator.frequency.setValueAtTime(complete?880:660,at);
 gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(complete?.18:.14,at+.012);
 if(complete){gain.gain.exponentialRampToValueAtTime(.001,at+.14);oscillator.frequency.setValueAtTime(1175,at+.18);gain.gain.setValueAtTime(0,at+.18);gain.gain.linearRampToValueAtTime(.2,at+.192);}
 gain.gain.exponentialRampToValueAtTime(.001,at+duration-.015);gain.gain.linearRampToValueAtTime(0,at+duration);
 oscillator.connect(gain);gain.connect(audio.destination);oscillator.onended=release;oscillator.start(at);oscillator.stop(at+duration);
 return {duration,stop(){try{oscillator.stop();}catch{}release();}};
}
export function createRestAlerts({getState,window:win=window,document:doc=document,navigator:nav=navigator,onStatus=()=>{},now:clock=Date.now}){
 const tracker=createRestSignalTracker(),voices=new Set();
 let audio=null,arming=null,armId=0,stopped=false,pageHidden=false,lastTimerKey=null,pending=null,status=null,sessionLease=null,primed=false;
 const prefs=()=>getState().profile||{},enabled=()=>!!(prefs().restCountdownSound||prefs().restCompletionSound);
 const visible=()=>!pageHidden&&doc.visibilityState==='visible';
 const timerKey=s=>s.draft?.restTimer?(s.draft.restTimer.id||s.draft.id+':legacy'):null;
 const report=value=>{if(value!==status){status=value;onStatus(value);}};
 function releaseSession(){
  if(!sessionLease)return;const {session,previous}=sessionLease;sessionLease=null;
  try{if(session.type==='transient')session.type=previous;}catch{}
 }
 function beginSession(){
  if(sessionLease)return;
  // Notification semantics are a hint. No exclusive playback or external-app control.
  try{const session=nav.audioSession;if(!session||typeof session.type!=='string')return;const previous=session.type;session.type='transient';if(session.type==='transient')sessionLease={session,previous};}catch{}
 }
 function silence(){pending=null;for(const voice of [...voices])voice.stop();voices.clear();releaseSession();}
 function validCue(cue,at=clock()){
  if(!cue||stopped||!visible())return false;
  const s=getState(),t=s.draft?.restTimer,p=s.profile||{};if(!t||timerKey(s)!==cue.key)return false;
  return cue.event.type==='complete'?p.restCompletionSound&&restPhase(t,at)==='complete'&&at-cue.at>=0&&at-cue.at<=750:p.restCountdownSound&&restPhase(t,at)==='running'&&remainingRest(t,at)===cue.event.second;
 }
 function play(cue,at=clock()){
  if(!validCue(cue,at))return;
  if(audio?.state!=='running'){pending=cue;report('blocked');if(audio)arm({gesture:false});return;}
  pending=null;beginSession();
  try{let voice;voice=scheduleRestCue(audio,{complete:cue.event.type==='complete',onEnded:()=>{voices.delete(voice);if(!voices.size)releaseSession();}});voice.cue=cue;voices.add(voice);report('ready');}catch{releaseSession();report('blocked');}
 }
 function flushPending(){const cue=pending;pending=null;if(validCue(cue))play(cue);}
 function audioState(){if(stopped)return;if(audio.state==='running'){report('ready');flushPending();}else{silence();if(enabled())report('blocked');}}
 function prime(){
  if(primed||!audio?.createBufferSource||!audio.createBuffer)return;
  // A silent PCM frame starts in the user's gesture as well as calling resume().
  // This adds no audible cue and does not keep a source running between alerts.
  try{const source=audio.createBufferSource();source.buffer=audio.createBuffer(1,1,22050);source.connect(audio.destination);source.onended=()=>source.disconnect();source.start(0);primed=true;}catch{}
 }
 function arm({force=false,gesture=true}={}){
  if(stopped||!force&&!enabled()||!visible())return;
  const Audio=win.AudioContext||win.webkitAudioContext;if(!Audio){report('unsupported');return;}
  try{
   if(!audio||audio.state==='closed'){audio?.removeEventListener?.('statechange',audioState);audio=new Audio();primed=false;audio.addEventListener?.('statechange',audioState);}
   if(gesture)prime();if(audio.state==='running'){report('ready');flushPending();return Promise.resolve();}
   // A visibility-triggered resume may remain pending until a user gesture.
   // A new real gesture must be allowed to retry instead of waiting on it forever.
   if(arming&&!gesture)return arming;
   const context=audio,attempt=++armId;
   arming=Promise.resolve(context.resume()).then(()=>{if(stopped||audio!==context||attempt!==armId)return;if(context.state==='running'){report('ready');flushPending();}else report('blocked');}).catch(()=>{if(!stopped&&audio===context&&attempt===armId)report('blocked');}).finally(()=>{if(attempt===armId)arming=null;});return arming;
  }catch{report('blocked');}
 }
 function tick(now=clock()){
  if(stopped)return [];
  const s=getState(),p=prefs(),timer=s.draft?.restTimer,isVisible=visible(),key=timerKey(s),phase=restPhase(timer,now);
  if(key!==lastTimerKey){silence();lastTimerKey=key;}
  // Completion is still an active cue: a set autosave must not cut it short.
  if(!isVisible||!timer||phase==='paused'||!enabled())silence();
  // Adjustments can move to another second before a short cue has ended.
  // Cancel that obsolete cue before starting the replacement on this tick.
  for(const voice of [...voices])if(!validCue(voice.cue,now))voice.stop();
  const events=tracker.sample(timer,{now,visible:isVisible,key:s.draft?.id||'legacy'});
  for(const event of events){
   if(event.type==='countdown'&&p.restCountdownSound||event.type==='complete'&&p.restCompletionSound)play({event,key,at:now},now);
   if(event.type==='complete'&&p.restVibration&&s.upgrade?.haptics&&nav.vibrate)try{nav.vibrate([100,60,180]);}catch{}
  }
  if(pending&&!validCue(pending,now))pending=null;return events;
 }
 const visibility=()=>{if(!visible())silence();else if(audio&&enabled())arm({gesture:false});tick();};
 const pageHide=()=>{pageHidden=true;silence();tick();};
 const pageShow=()=>{pageHidden=false;visibility();};
 function userGesture(event){
  if(!event.isTrusted||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
  const target=event.target;if(!target?.closest?.('.focus-workout,.exercise-card,#rest-timer,#rest-settings-form,#workout-preferences-form'))return;
  if(target.closest('[data-action=rest-dismiss],[data-action=rest-pause]'))return;arm();
 }
 doc.addEventListener('visibilitychange',visibility);doc.addEventListener('pointerdown',userGesture,{passive:true});doc.addEventListener('pointerup',userGesture,{passive:true});doc.addEventListener('keydown',userGesture);
 win.addEventListener?.('pagehide',pageHide);win.addEventListener?.('pageshow',pageShow);
 return {arm,tick,silence,getStatus:()=>status,stop(){if(stopped)return;stopped=true;silence();tracker.reset();doc.removeEventListener('visibilitychange',visibility);doc.removeEventListener('pointerdown',userGesture);doc.removeEventListener('pointerup',userGesture);doc.removeEventListener('keydown',userGesture);win.removeEventListener?.('pagehide',pageHide);win.removeEventListener?.('pageshow',pageShow);audio?.removeEventListener?.('statechange',audioState);try{audio?.close()?.catch?.(()=>{});}catch{}}};
}
