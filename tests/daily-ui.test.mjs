import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateState} from '../src/model.js';
import {blockPlan,createBlock} from '../src/advanced-data.js';
import {makeDraft} from '../src/planner.js';
import {refinementFixture} from './fixtures/refinement.mjs';
import {dailyWorkoutModel,dailyRecommendationView,dailyPlanPicker,dailyWhyView,dailyStartSelection} from '../src/daily-ui.js';

const date='2026-12-09';
function fixture(){
 const state=refinementFixture(date),base=state.plans[0];
 state.plans=[{...structuredClone(base),id:'a',name:'Upper body A'},{...structuredClone(base),id:'b',name:'Lower body B'}];
 state.sessions=[];state.draft=null;state.photos=[];state.profile.trainingDays=[];
 state.upgrade.schedule=[];state.upgrade.recurring=[];state.upgrade.scheduleExceptions=[];state.upgrade.advanced.blocks=[];
 validateState(state);return state;
}
function completed(state,planId,on=date){
 const workout=makeDraft(state.plans.find(plan=>plan.id===planId),on);
 workout.finishedAt=workout.startedAt+1000;
 for(const exercise of workout.exercises)for(const set of exercise.entries)Object.assign(set,{kg:20,reps:8,rir:2,done:true});
 state.sessions.push(workout);validateState(state);return workout;
}
const start=(state,options={})=>dailyStartSelection(state,{date,expectedDate:date,expectedPlanId:'a',...options});
function frozen(value){Object.values(value).forEach(item=>{if(item&&typeof item==='object')frozen(item);});return Object.freeze(value);}

test('daily B presents an honest saved-plan fallback without starting or changing anything',()=>{
 const state=fixture(),before=structuredClone(state),model=dailyWorkoutModel(state,{date}),html=dailyRecommendationView(state,{date});
 assert.equal(model.recommendation.source,'fallback');assert.equal(model.plan.id,'a');assert.equal(model.metadata,'3 exercises · 9 working sets');
 assert.match(html,/A saved workout, whenever you are ready/);assert.match(html,/data-action="daily-start"[^>]+data-date="2026-12-09"[^>]+data-plan="a"/);
 assert.match(html,/Choose another/);assert.match(html,/Why this\?/);assert.match(html,/Not now/);assert.match(html,/Keep this choice for today/);
 assert.deepEqual(state,before);
});

test('daily view supports resume, completed, preferred rest and empty without a misleading start suggestion',()=>{
 const state=fixture();state.draft=makeDraft(state.plans[1],date);
 let html=dailyRecommendationView(state,{date});assert.match(html,/Resume workout/);assert.doesNotMatch(html,/data-action="daily-start"/);assert.match(html,/Lower body B/);
 state.draft=null;completed(state,'a');html=dailyRecommendationView(state,{date});assert.match(html,/Today’s workout is recorded/);assert.doesNotMatch(html,/data-action="daily-start"/);
 state.sessions=[];state.profile.trainingDays=['Mon'];html=dailyRecommendationView(state,{date});assert.match(html,/Outside your preferred training days/);assert.doesNotMatch(html,/data-action="daily-start"/);
 state.profile.trainingDays=[];state.plans=[];html=dailyRecommendationView(state,{date});assert.match(html,/Start empty workout/);assert.match(html,/Create a program/);assert.doesNotMatch(html,/data-action="daily-start"/);
});

test('declining a suggestion is display-only, restores visibly and does not erase a daily pin',()=>{
 const state=fixture();state.upgrade.dailyWorkout.selection={date,planId:'b'};const before=structuredClone(state);
 const html=dailyRecommendationView(state,{date,declined:true});assert.match(html,/Suggestion hidden for this visit/);assert.match(html,/data-action="daily-restore"/);assert.doesNotMatch(html,/data-action="daily-start"/);
 const restored=dailyRecommendationView(state,{date});assert.match(restored,/Selected for today/);assert.match(restored,/data-action="daily-clear"/);assert.match(restored,/Lower body B/);assert.deepEqual(state,before);
});

test('old and deleted daily choices are ignored for presentation without cleaning up saved references',()=>{
 const state=fixture();state.upgrade.dailyWorkout.selection={date:'2026-12-08',planId:'b'};const before=structuredClone(state);
 assert.equal(dailyWorkoutModel(state,{date}).savedSelection,null);assert.equal(dailyWorkoutModel(state,{date}).plan.id,'a');assert.deepEqual(state,before);
 state.upgrade.dailyWorkout.selection={date,planId:'removed'};assert.equal(dailyWorkoutModel(state,{date}).savedSelection,null);assert.equal(state.upgrade.dailyWorkout.selection.planId,'removed');
});

test('explicit start rechecks the local date, current suggestion and completed records',()=>{
 const state=fixture();assert.equal(start(state).planId,'a');
 assert.throws(()=>start(state,{expectedDate:'2026-12-08'}),/day changed/);assert.throws(()=>start(state,{expectedDate:undefined}),/day changed/);
 state.upgrade.schedule.push({id:'appointment',planId:'b',planName:'Lower body B',date,status:'planned'});
 assert.throws(()=>start(state),/suggestion changed/);
 assert.equal(start(state,{selectedPlanId:'a'}).planId,'a','an explicit current choice can override a new schedule');
 state.upgrade.schedule=[];completed(state,'a');assert.throws(()=>start(state),/suggestion changed/);
});

test('explicit start rejects a removed plan or a newly opened draft rather than starting another workout',()=>{
 const state=fixture();state.plans=state.plans.filter(plan=>plan.id!=='a');assert.throws(()=>start(state),/suggestion changed/);
 state.draft=makeDraft(state.plans[0],date);assert.throws(()=>start(state,{expectedPlanId:'b'}),/already in progress/);
});

test('scheduled starts retain the actual source identity and read-only output cannot mutate the journal',()=>{
 const state=fixture();state.upgrade.schedule.push({id:'appointment',planId:'a',planName:'Upper body A',date,status:'planned',time:'18:30'});const before=structuredClone(state);
 const result=start(frozen(state));assert.equal(result.recommendation.source,'schedule');assert.equal(result.scheduledOccurrenceId,'one:appointment');
 assert.deepEqual(result.schedule,{kind:'single',sourceId:'appointment',occurrenceId:'one:appointment',originalDate:date,seriesId:null,time:'18:30'});
 result.plan.name='Changed only in returned copy';result.plan.exercises[0].sets=10;assert.deepEqual(state,before);
 const html=dailyWhyView(state,{date});assert.match(html,/18:30 · Scheduled/);assert.match(html,/2026-12-09/);assert.doesNotMatch(html,/confidence|probability/i);
});

test('colliding legacy occurrence strings never become a completion link',()=>{
 const state=fixture();state.upgrade.schedule.push({id:'x@'+date,planId:'a',planName:'Upper body A',date,status:'planned'});
 state.upgrade.recurring.push({id:'one:x',planId:'b',planName:'Lower body B',startDate:'2026-12-01',endDate:null,weekdays:[3],time:'18:00'});validateState(state);
 const result=start(state);assert.equal(result.ambiguousSchedule,true);assert.equal(result.scheduledOccurrenceId,null);assert.equal(result.schedule.kind,'single');assert.equal(result.schedule.sourceId,'x@'+date);assert.equal(result.planId,'a');
});

test('picker identifies completed plans by stable identity and escapes saved names',()=>{
 const state=fixture();state.plans[0].name='Same name';state.plans[1].name='Same name';completed(state,'a');
 let html=dailyPlanPicker(state,{date});assert.match(html,/data-plan="a"[^>]*disabled/);assert.doesNotMatch(html,/data-plan="b"[^>]*disabled/);
 assert.match(html,/data-action="start-empty"/);assert.match(html,/separate Start empty action begins a new session/);
 state.sessions=[];state.plans[0].name='<img src=x onerror=alert(1)>';html=dailyRecommendationView(state,{date})+dailyPlanPicker(state,{date});assert.doesNotMatch(html,/<img src=x/);assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('skipped schedules explain their inactive status without implying an active scheduled workout',()=>{
 const state=fixture();state.upgrade.schedule.push({id:'skip',planId:'a',planName:'Upper body A',date,status:'skipped'});
 const html=dailyWhyView(state,{date});assert.match(html,/no pending workout because its entries were skipped/);assert.doesNotMatch(html,/An active workout is scheduled/);
});


test('a temporary override explains the existing pin and permits explicit replacement',()=>{
 const state=fixture();state.upgrade.dailyWorkout.selection={date,planId:'a'};const before=structuredClone(state);
 const html=dailyRecommendationView(state,{date,selectedPlanId:'b'});
 assert.match(html,/Saved for today: Upper body A/);assert.match(html,/Keep this choice instead/);
 assert.match(html,/data-action="daily-pin"[^>]+data-date="2026-12-09"[^>]+data-plan="b"/);assert.deepEqual(state,before);
});


test('daily card and chooser show the actual block-adjusted session count without changing the saved plan',()=>{
 const state=fixture();state.upgrade.schedule=[{id:'scheduled-b',planId:'b',planName:'Lower body B',date,status:'planned'}];
 const block=createBlock({id:'targets',name:'Existing block targets',goal:'hypertrophy',startDate:date,duration:4,planIds:['b']});block.weeks[0].setFactor=.66;state.upgrade.advanced.blocks=[block];
 const before=structuredClone(state),model=dailyWorkoutModel(frozen(state),{date});
 assert.equal(model.recommendation.source,'schedule');assert.equal(model.metadata,'3 exercises · 6 working sets');assert.equal(model.plan.exercises[0].sets,3);
 assert.match(dailyRecommendationView(state,{date}),/3 exercises · 6 working sets/);assert.match(dailyPlanPicker(state,{date}),/3 exercises · 6 working sets/);assert.match(dailyWhyView(state,{date}),/Existing block targets · Week 1/);
 const start=dailyStartSelection(state,{date,expectedDate:date,expectedPlanId:'b'}),prepared=blockPlan(state,start.plan,date);assert.equal(prepared.plan.exercises.reduce((n,e)=>n+e.sets,0),6);assert.deepEqual(state,before);
});
