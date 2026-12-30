import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {initialState,validateState} from '../src/model.js';
import {migrateState} from '../src/extensions.js';
import {createBlock} from '../src/advanced-data.js';
import {addDays} from '../src/calendar.js';
import {recommendDailyWorkout} from '../src/daily-workout.js';
import {createState as createReviewState,act as reviewAction,view as reviewView,concepts as reviewConcepts} from '../docs/smart-progression/review/daily.js';

const target={exerciseId:'bench',sets:2,min:6,max:10};
function fixture(){
 const state=migrateState(initialState());
 state.profile={name:'Fictional daily QA',goal:'hypertrophy',days:3,minutes:45,experience:'intermediate',unit:'kg',split:'custom',incrementKg:2.5,equipment:['barbell'],excluded:[],priorities:[],secondaryGoals:[],trainingDays:[],restrictions:'',auto:true,timer:false,restSeconds:120,targetWeight:null};
 state.plans=['a','b','c'].map(id=>({id,name:'Full body '+id.toUpperCase(),exercises:[{...target}]}));
 return state;
}
function session(state,planId,date,extra={}){
 const id='session-'+state.sessions.length,plan=state.plans.find(p=>p.id===planId),startedAt=Date.parse(date+'T10:00:00Z');
 const record={id,planId,name:plan?.name||'Removed program',date,startedAt,finishedAt:startedAt+3600000,notes:'Synthetic fixture',readiness:null,exercises:[{...target,id:id+'-exercise',notes:'',entries:[0,1].map(i=>({id:id+'-set-'+i,kg:20,reps:8,rir:2,type:'working',done:true}))}],...extra};
 state.sessions.push(record);return record;
}
function regular(){
 const state=fixture();
 for(let week=0;week<4;week++)for(const [offset,id] of [[0,'a'],[2,'b'],[4,'c']])session(state,id,addDays('2026-11-02',week*7+offset));
 return state;
}
function recurring(state,overrides={}){
 const rule={id:'weekly',planId:'c',planName:state.plans.find(p=>p.id==='c')?.name,startDate:'2026-11-02',endDate:null,weekdays:[1,3,5],time:'18:00',...overrides};
 state.upgrade.recurring.push(rule);return rule;
}
function block(state,overrides={}){
 const item=createBlock({id:'block',name:'Foundation',goal:'hypertrophy',startDate:'2026-11-30',duration:6,planIds:['b','c'],...overrides},1000);
 state.upgrade.advanced.blocks.push(item);return item;
}
function recommend(state,date,options){
 validateState(state);
 const before=structuredClone(state),result=recommendDailyWorkout(state,date,options);
 assert.deepEqual(state,before,'recommendations must not change the journal');
 assert.deepEqual(JSON.parse(JSON.stringify(result)),result,'result must be independent JSON data');
 assert.ok(result.reason.length>0);
 assert.ok(!Object.hasOwn(result,'confidence'),'observations must not be presented as invented confidence');
 return result;
}

test('daily A: consistent Monday/Wednesday/Friday history follows the weekday, not the first or last plan',()=>{
 const state=regular();
 for(const [date,planId,label] of [['2026-11-30','a','Monday'],['2026-12-02','b','Wednesday'],['2026-12-04','c','Friday']]){
  const result=recommend(state,date);
  assert.equal(result.planId,planId);assert.equal(result.source,'weekday');assert.match(result.reason,new RegExp(label));assert.equal(result.evidence.matchingDates.length,4);
 }
});

test('daily B: irregular training remains an honest neutral saved-workout fallback',()=>{
 const state=fixture();
 for(const [date,id] of [['2026-11-01','a'],['2026-11-03','c'],['2026-11-06','b'],['2026-11-10','a'],['2026-11-12','c'],['2026-11-16','b'],['2026-11-20','c'],['2026-11-24','a'],['2026-11-27','b']])session(state,id,date);
 const result=recommend(state,'2026-11-30');
 assert.equal(result.source,'fallback');assert.equal(result.planId,'a');assert.match(result.reason,/whenever you are ready/);
});

test('daily C: two observed three-plan cycles suggest the next member across a week boundary',()=>{
 const state=fixture();
 ['a','b','c','a','b','c'].forEach((id,i)=>session(state,id,addDays('2026-11-17',i*2)));
 const result=recommend(state,'2026-11-30');
 assert.equal(result.source,'rotation');assert.equal(result.planId,'a');assert.deepEqual(result.evidence.cycle,['a','b','c']);assert.equal(result.evidence.matchingDates.length,6);
});

test('daily D: a recurring schedule outranks the block and habitual weekday unless explicitly selected',()=>{
 const state=regular();block(state);recurring(state);
 const scheduled=recommend(state,'2026-11-30');
 assert.equal(scheduled.source,'schedule');assert.equal(scheduled.planId,'c');assert.equal(scheduled.occurrenceId,'weekly@2026-11-30');
 state.upgrade.dailyWorkout={selection:{date:'2026-11-30',planId:'a'}};
 assert.equal(recommend(state,'2026-11-30').planId,'a');
 const override=recommend(state,'2026-11-30',{selectedPlanId:'b'});
 assert.equal(override.source,'selection');assert.equal(override.planId,'b');assert.equal(override.evidence.selection,'caller');
 assert.equal(recommend(state,'2026-11-30',{selectedPlanId:null}).source,'schedule');
});

test('daily E: completed planned work is not prompted again and another explicit pending plan remains available',()=>{
 const state=regular();recurring(state);
 session(state,'c','2026-11-30',{scheduledOccurrenceId:'weekly@2026-11-30'});
 const result=recommend(state,'2026-11-30');
 assert.equal(result.status,'completed');assert.equal(result.planId,null);assert.deepEqual(result.evidence.completedPlanIds,['c']);
 state.upgrade.schedule.push({id:'second',planId:'b',date:'2026-11-30',status:'planned',time:'20:00'});
 const second=recommend(state,'2026-11-30');assert.equal(second.planId,'b');assert.equal(second.source,'schedule');
});

test('daily F: new users retain the first-saved-plan fallback, and an empty library stays empty',()=>{
 const state=fixture();
 assert.equal(recommend(state,'2026-12-09').source,'fallback');
 session(state,'b','2026-12-07');
 assert.equal(recommend(state,'2026-12-09').planId,'a','one workout cannot establish a habit');
 state.plans=[];
 const empty=recommend(state,'2026-12-09');assert.equal(empty.status,'empty');assert.equal(empty.planId,null);
 assert.equal(recommendDailyWorkout(initialState(),'2026-12-09').status,'empty','pre-upgrade states need no mutation or migration');
});

test('daily G: recent repeated weekday changes outweigh older habits without one-off overfitting',()=>{
 const state=fixture();
 for(let i=0;i<8;i++)session(state,i<4?'a':'b',addDays('2026-10-14',i*7));
 const beforeChange=structuredClone(state);beforeChange.sessions=beforeChange.sessions.filter(s=>s.date!=='2026-11-11');
 assert.equal(recommend(beforeChange,'2026-11-11').planId,'a','future records cannot change a past-day recommendation');
 const changed=recommend(state,'2026-12-09');assert.equal(changed.source,'weekday');assert.equal(changed.planId,'b');
 session(state,'c','2026-12-09');
 const oneOff=recommend(state,'2026-12-16');assert.notEqual(oneOff.planId,'c');
});

test('daily H: an active block respects its actual membership, suggested days and pause-adjusted week',()=>{
 const state=regular(),item=block(state);
 state.plans.find(p=>p.id==='c').suggestedDays=['Wed'];
 item.pauses=[{start:'2026-12-01',end:'2026-12-03'}];
 const result=recommend(state,'2026-12-09');
 assert.equal(result.source,'block');assert.equal(result.planId,'c');assert.equal(result.blockId,'block');assert.equal(result.evidence.week,2);assert.equal(result.evidence.selection,'suggested-day');
 const original=structuredClone(state.plans);recommend(state,'2026-12-09');assert.deepEqual(state.plans,original);
});

test('an active draft is resumed even if its saved plan was deleted or another plan is selected',()=>{
 const state=fixture(),draft=session(state,'b','2026-12-08');state.sessions=[];delete draft.finishedAt;state.draft=draft;state.plans=state.plans.filter(p=>p.id!=='b');
 const result=recommend(state,'2026-12-09',{selectedPlanId:'a'});
 assert.equal(result.status,'resume');assert.equal(result.draftId,draft.id);assert.equal(result.planId,null);assert.equal(result.evidence.draftDate,'2026-12-08');
});

test('stale, future and removed-plan day pins are ignored without deletion',()=>{
 const state=fixture();
 for(const selection of [{date:'2026-12-08',planId:'c'},{date:'2026-12-10',planId:'c'},{date:'2026-12-09',planId:'deleted'}]){
  state.upgrade.dailyWorkout={selection};const result=recommend(state,'2026-12-09');assert.equal(result.source,'fallback');assert.equal(result.planId,'a');
 }
});

test('preferred nontraining days remain optional rest days; an explicit schedule or selection overrides them',()=>{
 const state=fixture();state.profile.trainingDays=['Mon','Wed','Fri'];
 assert.equal(recommend(state,'2026-12-08').status,'rest');
 assert.equal(recommend(state,'2026-12-08',{selectedPlanId:'b'}).source,'selection');
 state.upgrade.schedule.push({id:'tuesday',planId:'c',date:'2026-12-08',status:'planned'});
 assert.equal(recommend(state,'2026-12-08').source,'schedule');
});

test('stable historical nontraining weekdays are not turned into a daily workout requirement',()=>{
 const result=recommend(regular(),'2026-12-01');
 assert.equal(result.status,'rest');assert.equal(result.source,'routine');assert.equal(result.evidence.kind,'weekday');
});

test('a regular multiweek spacing pattern can leave an optional day between workouts',()=>{
 const state=fixture();for(let i=0;i<8;i++)session(state,['a','b','c'][i%3],addDays('2026-11-15',i*3));
 const result=recommend(state,'2026-12-07');assert.equal(result.status,'rest');assert.equal(result.evidence.kind,'spacing');assert.equal(result.evidence.usualGapDays,3);
});

test('skipped, canceled and deferred occurrences cannot be silently resurfaced by a learned weekday or block',()=>{
 for(const status of ['skipped','canceled']){
  const state=regular();block(state);recurring(state);
  state.upgrade.scheduleExceptions.push({id:'weekly@2026-11-30',seriesId:'weekly',originalDate:'2026-11-30',date:'2026-11-30',status});
  const result=recommend(state,'2026-11-30');assert.equal(result.status,'rest');assert.equal(result.source,'schedule');
 }
 const moved=regular();recurring(moved);
 moved.upgrade.scheduleExceptions.push({id:'weekly@2026-11-30',seriesId:'weekly',originalDate:'2026-11-30',date:'2026-12-01',status:'planned'});
 assert.equal(recommend(moved,'2026-11-30').status,'rest');
 const destination=recommend(moved,'2026-12-01');assert.equal(destination.source,'schedule');assert.equal(destination.evidence.originalDate,'2026-11-30');
});

test('a moved recurring occurrence still appears after the original rule has ended',()=>{
 const state=fixture();recurring(state,{endDate:'2026-11-03'});
 state.upgrade.scheduleExceptions.push({id:'weekly@2026-11-02',seriesId:'weekly',originalDate:'2026-11-02',date:'2026-12-09',status:'planned',planId:'b'});
 const result=recommend(state,'2026-12-09');assert.equal(result.source,'schedule');assert.equal(result.planId,'b');
});

test('stopped, expired and future recurring rules do not create active recommendations',()=>{
 const state=fixture();recurring(state,{stoppedFrom:'2026-12-09'});recurring(state,{id:'expired',endDate:'2026-12-08'});recurring(state,{id:'future',startDate:'2026-12-10'});
 assert.equal(recommend(state,'2026-12-09').source,'fallback');
});

test('a rescheduled one-time entry leaves its skipped original alone and recommends the accepted new date',()=>{
 const state=fixture();
 state.upgrade.schedule=[{id:'old',planId:'b',date:'2026-12-08',status:'skipped',canceled:false},{id:'new',planId:'b',date:'2026-12-09',status:'planned',rescheduledFrom:'old'}];
 assert.equal(recommend(state,'2026-12-08').status,'rest');assert.equal(recommend(state,'2026-12-09').occurrenceId,'one:new');
});

test('completed same-day work suppresses block, weekday, rotation, fallback and a repeated same-plan pin',()=>{
 const state=regular();block(state);session(state,'a','2026-11-30');state.upgrade.dailyWorkout={selection:{date:'2026-11-30',planId:'a'}};
 const result=recommend(state,'2026-11-30');assert.equal(result.status,'completed');assert.equal(result.planId,null);
 assert.equal(recommend(state,'2026-11-30',{selectedPlanId:'b'}).planId,'b','an explicit different workout remains possible');
});

test('removed scheduled plans are never returned and valid parallel schedules still work',()=>{
 const state=fixture();state.upgrade.schedule=[{id:'removed',planId:'gone',date:'2026-12-09',status:'planned',time:'08:00'}];
 const fallback=recommend(state,'2026-12-09');assert.equal(fallback.source,'fallback');assert.deepEqual(fallback.evidence.unavailablePlanIds,['gone']);
 state.upgrade.schedule.push({id:'valid',planId:'b',date:'2026-12-09',status:'planned',time:'10:00'});
 assert.equal(recommend(state,'2026-12-09').planId,'b');
});

test('different plans with the same name are not treated as the same completed scheduled workout',()=>{
 const state=fixture();state.plans[0].name=state.plans[1].name='Shared name';session(state,'a','2026-12-09');
 state.upgrade.schedule=[{id:'other',planId:'b',planName:'Shared name',date:'2026-12-09',status:'planned'}];
 assert.equal(recommend(state,'2026-12-09').planId,'b');
});

test('unlinked same-plan completion suppresses recurring prompts; a different explicit identity is preserved',()=>{
 const state=fixture();recurring(state);session(state,'c','2026-12-09');
 assert.equal(recommend(state,'2026-12-09').status,'completed');
 state.upgrade.schedule.push({id:'different',planId:'b',date:'2026-12-09',status:'planned'});
 assert.equal(recommend(state,'2026-12-09').planId,'b');
});

test('multiple schedules have a deterministic time/identity order and completed candidates are skipped',()=>{
 const state=fixture();
 state.upgrade.schedule=[{id:'late',planId:'c',date:'2026-12-09',time:'19:00',status:'planned'},{id:'early',planId:'b',date:'2026-12-09',time:'08:00',status:'planned'}];
 const first=recommend(state,'2026-12-09');assert.equal(first.planId,'b');assert.equal(first.evidence.pendingCount,2);
 state.upgrade.schedule.reverse();assert.deepEqual(recommend(state,'2026-12-09'),first);
 session(state,'b','2026-12-09',{scheduledOccurrenceId:'one:early'});assert.equal(recommend(state,'2026-12-09').planId,'c');
});

test('custom plan IDs and colliding single/recurring occurrence strings preserve source identity',()=>{
 const state=fixture();state.plans[0].id='__proto__';state.plans[1].id='constructor';
 state.upgrade.schedule=[{id:'s@2026-12-09',planId:'__proto__',date:'2026-12-09',time:'08:00',status:'planned'}];
 recurring(state,{id:'one:s',planId:'constructor',weekdays:[3],time:'19:00'});
 const first=recommend(state,'2026-12-09');assert.equal(first.planId,'__proto__');assert.equal(first.evidence.kind,'single');assert.equal(first.evidence.pendingCount,2);
 state.upgrade.schedule[0].status='skipped';
 const second=recommend(state,'2026-12-09');assert.equal(second.planId,'constructor');assert.equal(second.evidence.kind,'recurring');
 state.upgrade.scheduleExceptions=[{id:'one:s@2026-12-09',seriesId:'one:s',originalDate:'2026-12-09',date:'2026-12-10',status:'planned'}];
 assert.equal(recommend(state,'2026-12-10').planId,'constructor');
});

test('legacy planless imports are usable only with one matching full prescription snapshot',()=>{
 const state=fixture();
 for(let i=0;i<4;i++){const record=session(state,'b',addDays('2026-11-04',i*7));delete record.planId;record.startedAt=0;record.finishedAt=0;record.importMetadata={sourcePlanId:'old-id',timePrecision:'date-only',durationKnown:false};}
 assert.equal(recommend(state,'2026-12-02').planId,'b');
 state.plans.push({...structuredClone(state.plans[1]),id:'copy'});
 assert.equal(recommend(state,'2026-12-02').source,'fallback','ambiguous names and snapshots cannot identify an imported plan');
});

test('renamed stable plan IDs retain history, while deleted IDs never attach to an identical-looking replacement',()=>{
 const state=regular();state.plans.find(p=>p.id==='b').name='Renamed B';
 assert.equal(recommend(state,'2026-12-02').planId,'b');
 state.plans.find(p=>p.id==='b').id='replacement';
 const result=recommend(state,'2026-12-02');assert.notEqual(result.source,'weekday');assert.notEqual(result.planId,'replacement');
});

test('recent unidentified weekday workouts weaken an older known-plan habit instead of disappearing from the evidence',()=>{
 const state=fixture();for(let i=0;i<4;i++)session(state,i===3?'deleted':'b',addDays('2026-11-04',i*7));
 const result=recommend(state,'2026-12-02');assert.equal(result.source,'fallback');
});

test('single recent deviations and unknown/deleted workouts break a previously repeated rotation',()=>{
 const state=fixture();['a','b','a','b','a','b'].forEach((id,i)=>session(state,id,addDays('2026-11-17',i*2)));
 assert.equal(recommend(state,'2026-11-29').source,'rotation');
 session(state,'gone','2026-11-28');
 const result=recommend(state,'2026-11-30');assert.equal(result.source,'fallback');
});

test('same-day repeated records do not manufacture a weekday habit and old history is not current evidence',()=>{
 const state=fixture();for(let i=0;i<5;i++)session(state,'b','2026-11-25');
 assert.equal(recommend(state,'2026-12-02').source,'fallback');
 const stale=regular();assert.equal(recommend(stale,'2027-03-10').source,'fallback');
});

test('paused, ended, expired, future and removed-member blocks are ignored',()=>{
 for(const stateKind of ['paused','ended','expired','future','removed']){
  const state=fixture(),item=block(state);
  if(stateKind==='paused'){item.status='paused';item.pauses=[{start:'2026-12-01',end:null}];}
  if(stateKind==='ended'){item.status='ended';item.endedOn='2026-12-01';}
  if(stateKind==='future')item.startDate='2027-01-01';
  if(stateKind==='expired'){item.startDate='2026-09-01';item.duration=1;item.weeks=item.weeks.slice(0,1);}
  if(stateKind==='removed')item.planIds=['deleted'];
  assert.equal(recommend(state,'2026-12-09').source,'fallback',stateKind);
 }
});

test('local dates survive UTC midnight, both DST boundaries and Sunday/Monday week preferences',()=>{
 const source=`import {recommendDailyWorkout} from ${JSON.stringify(new URL('../src/daily-workout.js',import.meta.url).href)};
 const state={plans:[{id:'a',name:'A',exercises:[]},{id:'b',name:'B',exercises:[]}],sessions:[],draft:null,upgrade:{recurring:[{id:'r',planId:'b',startDate:'2026-01-01',weekdays:[3]}]}};
 console.log(JSON.stringify([recommendDailyWorkout(state,new Date('2026-12-10T01:00:00Z')),recommendDailyWorkout(state,'2026-03-08'),recommendDailyWorkout(state,'2026-11-01')]));`;
 const [local,spring,fall]=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',source],{env:{...process.env,TZ:'America/Los_Angeles'},encoding:'utf8'}));
 assert.equal(local.date,'2026-12-09');assert.equal(local.planId,'b');assert.equal(local.source,'schedule');assert.equal(spring.date,'2026-03-08');assert.equal(fall.date,'2026-11-01');
 const state=regular(),monday=recommend(state,'2026-11-30');state.upgrade.weekStartsOn=0;
 assert.deepEqual(recommend(state,'2026-11-30'),monday);
});

test('invalid dates are rejected without silently using the system day',()=>{
 for(const date of [undefined,'2026-02-30','2026-12-09T10:00:00Z',new Date(NaN),0])assert.throws(()=>recommendDailyWorkout(fixture(),date),/valid|date/);
});

test('recommendations remain deterministic under history reordering and never expose mutable source references',()=>{
 const state=regular(),first=recommend(state,'2026-12-02');state.sessions.reverse();
 assert.deepEqual(recommend(state,'2026-12-02'),first);
 first.evidence.matchingDates.push('2040-01-01');
 assert.equal(recommend(state,'2026-12-02').evidence.matchingDates.length,4);
});

test('the three isolated review concepts use validated fictional journals and the real A–H recommendation outcomes',()=>{
 assert.equal(reviewConcepts.length,3);
 const expected={schedule:'schedule',weekday:'weekday',irregular:'fallback',rotation:'rotation',completed:'completed',new:'fallback',changing:'weekday',block:'block',rest:'preference'};
 for(const [scenario,source] of Object.entries(expected)){
  const model=createReviewState();reviewAction(model,'scenario-'+scenario);validateState(model.journal);
  const before=structuredClone(model.journal),result=recommendDailyWorkout(model.journal,model.date);
  assert.equal(result.source,source,scenario);
  for(const concept of reviewConcepts){const html=reviewView(model,concept.id);assert.match(html,/Fictional review/);assert.ok(!html.includes('undefined'));}
  assert.deepEqual(model.journal,before,'rendering a review cannot start or change a workout');
 }
});

test('review choice, pin and decline remain advisory; only explicit demo start and finish change the fictional workout',()=>{
 const model=createReviewState();reviewAction(model,'select',{dataset:{plan:'daily-b'}});
 assert.equal(model.journal.draft,null);assert.equal(recommendDailyWorkout(model.journal,model.date,{selectedPlanId:model.selectedPlanId}).source,'selection');
 reviewAction(model,'pin');assert.deepEqual(model.journal.upgrade.dailyWorkout.selection,{date:model.date,planId:'daily-b'});
 reviewAction(model,'decline');assert.equal(model.journal.draft,null);assert.equal(reviewAction(model,'start'),false);
 reviewAction(model,'clear');reviewAction(model,'select',{dataset:{plan:'daily-b'}});reviewAction(model,'start');validateState(model.journal);
 assert.equal(recommendDailyWorkout(model.journal,model.date).status,'resume');
 reviewAction(model,'select',{dataset:{plan:'daily-a'}});assert.equal(model.journal.draft.planId,'daily-b','an open draft cannot be replaced by an override');
 reviewAction(model,'finish');validateState(model.journal);
 assert.equal(model.journal.draft,null);assert.equal(model.journal.sessions.at(-1).planId,'daily-b');
 assert.notEqual(recommendDailyWorkout(model.journal,model.date).planId,'daily-b');
});
