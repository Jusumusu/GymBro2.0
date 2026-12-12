import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateState} from '../src/model.js';
import {migrateState,scheduledState} from '../src/extensions.js';
import {occurrences,linkScheduledCompletion,isAmbiguousOccurrenceId,updateOccurrence} from '../src/recurrence.js';
import {recommendDailyWorkout} from '../src/daily-workout.js';
import {createPlanIdentityResolver} from '../src/workout-plan-identity.js';
import {parseBackup} from '../src/backup.js';

const DATE='2026-12-09';
const target={exerciseId:'bench',sets:2,min:6,max:10};
function fixture(){
 const state=migrateState(initialState());
 state.profile={name:'Fictional identity QA',goal:'hypertrophy',days:3,minutes:45,experience:'intermediate',unit:'kg',split:'custom',incrementKg:2.5,equipment:['barbell'],excluded:[],priorities:[],secondaryGoals:[],trainingDays:[],restrictions:'',auto:true,timer:false,restSeconds:120,targetWeight:null};
 state.plans=[{id:'a',name:'Same workout name',exercises:[{...target}]},{id:'b',name:'Same workout name',exercises:[{...target,exerciseId:'row'}]}];
 state.upgrade.schedule=[{id:'planned-a',planId:'a',planName:'Same workout name',date:DATE,status:'planned',time:'18:00',legacyNote:'Preserve this field'}];
 return state;
}
function session(state,planId,date=DATE,extra={}){
 const plan=state.plans.find(p=>p.id===planId)||state.plans[0],id='session-'+state.sessions.length,startedAt=Date.parse(date+'T10:00:00Z');
 return {id,planId,name:plan.name,date,startedAt,finishedAt:startedAt+3600000,notes:'Fictional fixture',readiness:null,exercises:plan.exercises.map((e,i)=>({...e,id:id+'-exercise-'+i,notes:'',entries:Array.from({length:e.sets},(_,j)=>({id:id+'-set-'+i+'-'+j,kg:20,reps:8,rir:2,type:'working',done:true}))})),...extra};
}
function read(state,start=DATE,end=start){
 validateState(state);const before=structuredClone(state),result=occurrences(state,start,end);assert.deepEqual(state,before);return result;
}

test('same-named different non-null plan IDs cannot complete each other in calendar or legacy status',()=>{
 const state=fixture();state.sessions.push(session(state,'b'));
 const item=read(state)[0];assert.equal(item.completedSessionId,undefined);
 assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans),'upcoming');
 const daily=recommendDailyWorkout(state,DATE);assert.equal(daily.source,'schedule');assert.equal(daily.planId,'a');
});

test('stable matching IDs remain authoritative across renamed and removed plans',()=>{
 const state=fixture();state.sessions.push(session(state,'a',DATE,{name:'Historical name'}));state.plans=state.plans.filter(p=>p.id!=='a');
 assert.equal(read(state)[0].completedSessionId,'session-0');
 assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE),'completed');
});

test('a dangling non-null ID is never reattached to a same-named identical prescription',()=>{
 const state=fixture();state.sessions.push(session(state,'deleted',DATE,{name:state.plans[0].name}));
 assert.equal(read(state)[0].completedSessionId,undefined);
 assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans),'upcoming');
 assert.equal(createPlanIdentityResolver(state.plans)(state.sessions[0]),'deleted');
});

test('an explicit unique occurrence link wins over changed plan IDs, names and actual completion date',()=>{
 const state=fixture();state.sessions.push(session(state,'b','2026-12-10',{name:'Changed historical name',scheduledOccurrenceId:'one:planned-a'}));
 assert.equal(read(state)[0].completedSessionId,'session-0');
 assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans),'completed');
 assert.equal(scheduledState(read(state)[0],state.sessions,DATE,state.plans),'completed');
});

test('a session explicitly linked elsewhere cannot implicitly complete another same-plan occurrence',()=>{
 const state=fixture();state.sessions.push(session(state,'a',DATE,{scheduledOccurrenceId:'one:another-occurrence'}));
 assert.equal(read(state)[0].completedSessionId,undefined);
 assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans),'upcoming');
});

test('legacy null and absent plan IDs require one complete matching saved prescription snapshot',()=>{
 for(const absent of [false,true]){
  const state=fixture(),legacy=session(state,'a');if(absent)delete legacy.planId;else legacy.planId=null;state.sessions.push(legacy);
  assert.equal(read(state)[0].completedSessionId,'session-0');
  assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans),'completed');
  assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE),'upcoming','the old signature cannot verify a legacy name without saved plans');
  state.upgrade.schedule[0].planId='b';assert.equal(read(state)[0].completedSessionId,undefined);
 }
});

test('ambiguous legacy snapshots, matching names without snapshots and partial snapshots remain unassigned',()=>{
 const state=fixture(),legacy=session(state,'a',DATE,{planId:null});state.sessions.push(legacy);
 state.plans.push({...structuredClone(state.plans[0]),id:'identical-copy'});
 assert.equal(read(state)[0].completedSessionId,undefined);
 assert.equal(scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans),'upcoming');
 const resolve=createPlanIdentityResolver(state.plans.slice(0,2));
 assert.equal(resolve({name:legacy.name}),null);
 assert.equal(resolve({name:legacy.name,planId:null,exercises:[{exerciseId:'bench'}]}),null);
 assert.equal(createPlanIdentityResolver([{id:'empty',name:'Empty',exercises:[]}])({name:'Empty',exercises:[]}),null);
});

test('completion linking uses exact identity and only one intended pending source',()=>{
 const state=fixture(),other=session(state,'b');linkScheduledCompletion(state,other);assert.equal(other.scheduledOccurrenceId,undefined);
 const matching=session(state,'a');linkScheduledCompletion(state,matching);assert.equal(matching.scheduledOccurrenceId,'one:planned-a');
 const legacy=session(state,'a',DATE,{planId:null});linkScheduledCompletion(state,legacy);assert.equal(legacy.scheduledOccurrenceId,'one:planned-a');
 state.upgrade.schedule.push({...state.upgrade.schedule[0],id:'second-a'});
 const ambiguous=session(state,'a');linkScheduledCompletion(state,ambiguous);assert.equal(ambiguous.scheduledOccurrenceId,undefined);
});

test('an accepted one-time reschedule keeps the skipped original and completes the linked destination only',()=>{
 const state=fixture();state.upgrade.schedule[0].status='skipped';
 state.upgrade.schedule.push({...state.upgrade.schedule[0],id:'rescheduled-a',date:'2026-12-10',status:'planned',rescheduledFrom:'planned-a'});
 state.sessions.push(session(state,'a','2026-12-10',{scheduledOccurrenceId:'one:rescheduled-a'}));
 const before=structuredClone(state),items=read(state,DATE,'2026-12-10');
 assert.equal(items.find(x=>x.sourceId==='planned-a').completedSessionId,undefined);assert.equal(items.find(x=>x.sourceId==='rescheduled-a').completedSessionId,'session-0');
 assert.deepEqual(state,before);
});

test('ambiguous concatenated single/recurring keys get no automatic assignment or new link',()=>{
 const state=fixture();
 state.upgrade.schedule[0].id='s@'+DATE;
 state.upgrade.recurring=[{id:'one:s',planId:'b',planName:'Same workout name',startDate:DATE,endDate:null,weekdays:[3],time:'19:00'}];
 state.sessions.push(session(state,'a',DATE,{scheduledOccurrenceId:'one:s@'+DATE}));
 const before=structuredClone(state),item=read(state)[0];
 assert.equal(isAmbiguousOccurrenceId(state,'one:s@'+DATE),true);assert.equal(item.ambiguousIdentity,true);assert.equal(item.completedSessionId,undefined);
 assert.equal(scheduledState(item,state.sessions,DATE,state.plans),'upcoming');
 const candidate=session(state,'b');linkScheduledCompletion(state,candidate);assert.equal(candidate.scheduledOccurrenceId,undefined);
 assert.deepEqual(state,before,'existing ambiguous history and all IDs remain intact');
});

test('ambiguity detection covers sources on different actual dates and daily recommendations cannot consume the wrong link',()=>{
 const state=fixture();state.upgrade.schedule[0].id='s@'+DATE;state.upgrade.schedule[0].date='2026-12-08';
 state.upgrade.recurring=[{id:'one:s',planId:'b',startDate:DATE,endDate:null,weekdays:[3],time:'19:00'}];
 state.sessions.push(session(state,'a','2026-12-08',{scheduledOccurrenceId:'one:s@'+DATE}));
 assert.equal(read(state,'2026-12-08')[0].completedSessionId,undefined);assert.equal(read(state)[0].completedSessionId,undefined);
 const daily=recommendDailyWorkout(state,DATE);assert.equal(daily.source,'schedule');assert.equal(daily.planId,'b');assert.equal(daily.evidence.kind,'recurring');
});

test('collision detection respects rule bounds and stopped segments without rewriting occurrence keys',()=>{
 const state=fixture();state.upgrade.schedule[0].id='s@'+DATE;
 state.upgrade.recurring=[{id:'one:s',planId:'b',startDate:'2026-12-01',endDate:'2026-12-08',weekdays:[3]}];
 assert.equal(isAmbiguousOccurrenceId(state,'one:s@'+DATE),false);
 state.upgrade.recurring[0].endDate=null;state.upgrade.recurring[0].stoppedFrom=DATE;
 assert.equal(isAmbiguousOccurrenceId(state,'one:s@'+DATE),false);
 delete state.upgrade.recurring[0].stoppedFrom;
 assert.equal(isAmbiguousOccurrenceId(state,'one:s@'+DATE),true);
});

test('safe identity reads and ordinary occurrence edits retain backup records, IDs, names and unknown legacy fields',()=>{
 const state=fixture();state.sessions.push(session(state,'b'));const original=structuredClone(state);
 read(state);scheduledState(state.upgrade.schedule[0],state.sessions,DATE,state.plans);recommendDailyWorkout(state,DATE);
 assert.deepEqual(parseBackup(JSON.stringify({format:'gymbro-backup',version:1,state,media:[]})).state,original);
 updateOccurrence(state,'one:planned-a',{time:'20:00'});
 assert.equal(state.upgrade.schedule[0].legacyNote,'Preserve this field');assert.equal(state.upgrade.schedule[0].id,'planned-a');assert.equal(state.upgrade.schedule[0].planName,'Same workout name');assert.deepEqual(state.sessions,original.sessions);
});
