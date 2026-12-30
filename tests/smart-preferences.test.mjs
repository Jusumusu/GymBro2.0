import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,SCHEMA_VERSION,validateState} from '../src/model.js';
import {defaultUpgrade,migrateState} from '../src/extensions.js';
import {exportBackup,parseBackup} from '../src/backup.js';
import {EXERCISES} from '../src/exercises.js';
import {makeDraft} from '../src/planner.js';
import {SMART_PREFERENCE_LIMITS,variationProgressionDefaults,dailyWorkoutDefaults,validateVariationProgression,validateDailyWorkout,migrateSmartPreferences} from '../src/smart-preferences.js';

function journal(){
 const state=migrateState(initialState());
 state.profile={name:'Synthetic',goal:'balanced',days:3,minutes:45,experience:'intermediate',unit:'lb',split:'full',incrementKg:1.25,equipment:['barbell','bodyweight'],excluded:[],priorities:[],secondaryGoals:[],trainingDays:['Mon','Wed','Fri'],restrictions:'Keep this note',auto:false,timer:true,restSeconds:90,restCountdownSound:false,restCompletionSound:true,restVibration:false,keepScreenAwake:false,targetWeight:null};
 const custom={...structuredClone(EXERCISES.find(exercise=>exercise.id==='front-squat')),name:'My custom front squat',id:'front-squat'};
 state.customExercises=[custom,{...structuredClone(custom),id:'custom:kept-0001',name:'My personal movement'}];
 state.plans=[{id:'plan:kept-1',name:'Saved A',suggestedDays:['Mon','Wed'],exercises:[{exerciseId:'pushup',sets:2,min:8,max:12,restSeconds:90,strategy:'double'},{exerciseId:'custom:kept-0001',sets:1,min:6,max:8}]},{id:'plan:kept-2',name:'Saved B',exercises:[{exerciseId:'bench',sets:1,min:6,max:10},{exerciseId:'front-squat',sets:1,min:5,max:8}]}];
 state.sessions=state.plans.map((plan,index)=>{
  const session=makeDraft(plan,`2026-12-0${index+1}`);session.startedAt=1000+index*3000;session.finishedAt=session.startedAt+2000;session.notes='Original notes';
  for(const exercise of session.exercises)for(const entry of exercise.entries)Object.assign(entry,{kg:index?42.125:0,reps:exercise.max,rir:index?null:2,done:true});
  return session;
 });
 state.draft=makeDraft(state.plans[0],'2026-12-09');state.draft.focusMode=true;state.draft.activeSetId=state.draft.exercises[0].entries[0].id;state.draft.notes='An unfinished draft';state.draft.exercises[0].entries[0].kg=1.125;state.draft.exercises[0].entries[0].reps=9;
 state.weights=[{date:'2026-12-01',kg:81.125}];state.measurements=[{date:'2026-12-01',name:'Waist',cm:82.25}];state.unlocks=['kept-achievement'];
 state.upgrade.theme='light';state.upgrade.exerciseRules={pushup:{incrementKg:1.25,restSeconds:90,strategy:'reps'}};
 state.upgrade.coach.memory=[{id:'memory:kept',text:'Keep this preference',source:'explicit'}];state.upgrade.schedule=[{id:'schedule:kept',date:'2026-12-10',planId:'plan:kept-1',status:'planned'}];
 state.unknownPreserved={receipt:'keep this additive data'};
 validateState(state);return state;
}
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const oldUpgrade=state=>{const result=structuredClone(state);delete result.upgrade.variationProgression;delete result.upgrade.dailyWorkout;return result;};
const withPreferences=()=>({variationProgression:{version:1,enabled:true,exercises:{pushup:true,'front-squat':false,'future-stock-id':true},pathways:{pushup:'pushup:future-path','deleted-stock-id':'old-edge:kept'},dismissals:[{id:'forever:kept',until:null},{id:'expired:kept',until:'2020-02-29'},{id:'future:kept',until:'2031-12-31'}]},dailyWorkout:{selection:{date:'2031-12-31',planId:'deleted-plan:kept'}}});

test('smart defaults preserve opt-out and the existing state and backup schema versions',()=>{
 assert.equal(SCHEMA_VERSION,1);
 const state=migrateState(initialState());assert.equal(state.upgrade.version,1);assert.deepEqual(state.upgrade.variationProgression,{version:1,enabled:false,exercises:{},pathways:{},dismissals:[]});assert.deepEqual(state.upgrade.dailyWorkout,{selection:null});validateState(state);
});

test('all mutable smart defaults belong to their own journal',()=>{
 const first=defaultUpgrade(),second=defaultUpgrade();first.variationProgression.exercises.pushup=true;first.variationProgression.pathways.pushup='chosen';first.variationProgression.dismissals.push({id:'chosen',until:null});first.dailyWorkout.selection={date:'2026-12-09',planId:'p'};
 assert.deepEqual(second.variationProgression,variationProgressionDefaults());assert.deepEqual(second.dailyWorkout,dailyWorkoutDefaults());assert.deepEqual(migrateSmartPreferences(undefined),{variationProgression:variationProgressionDefaults(),dailyWorkout:dailyWorkoutDefaults()});
});

test('released journal migration adds only inert preferences and leaves every existing value and ID intact',()=>{
 const old=oldUpgrade(journal()),before=structuredClone(old);freeze(old);
 const migrated=migrateState(old);assert.deepEqual(old,before);assert.deepEqual(oldUpgrade(migrated),before);assert.deepEqual(migrateState(migrated),migrated);assert.equal(migrated.upgrade.variationProgression.enabled,false);assert.equal(migrated.upgrade.dailyWorkout.selection,null);validateState(migrated);
});

test('pre-extension journals still validate and migrate without replacing plans or active workouts',()=>{
 const old=journal();delete old.upgrade;const before=structuredClone(old);validateState(old);
 const migrated=migrateState(old);assert.deepEqual(old,before);for(const key of Object.keys(old))assert.deepEqual(migrated[key],old[key]);validateState(migrated);
});

test('migration clones stored nested preferences and preserves stale, expired and future references',()=>{
 const state=journal();Object.assign(state.upgrade,withPreferences());const before=structuredClone(state);freeze(state);
 const migrated=migrateState(state);assert.deepEqual(migrated,state);validateState(migrated);
 migrated.upgrade.variationProgression.exercises.pushup=false;migrated.upgrade.variationProgression.pathways.pushup='changed';migrated.upgrade.variationProgression.dismissals[0].until='2026-12-09';migrated.upgrade.dailyWorkout.selection.planId='changed';assert.deepEqual(state,before);
});

test('JSON backups with smart preferences round-trip exact history, separate exercise identities and active drafts',async()=>{
 const state=journal();Object.assign(state.upgrade,withPreferences());const before=structuredClone(state),text=await exportBackup(state),envelope=JSON.parse(text);
 assert.equal(envelope.version,2);assert.equal(envelope.state.version,1);const restored=parseBackup(text);assert.deepEqual(restored.photos,[]);assert.deepEqual(restored.state,state);assert.deepEqual(migrateState(restored.state),state);assert.deepEqual(state,before);assert.deepEqual(restored.state.customExercises.map(exercise=>exercise.id),['front-squat','custom:kept-0001']);assert.notEqual(restored.state.sessions[0].exercises[0].exerciseId,restored.state.sessions[1].exercises[0].exerciseId);assert.deepEqual(restored.state.draft,state.draft);
});

test('old backup v1 and v2 without smart fields still import without modifying their source',async()=>{
 for(const version of [1,2])for(const withoutUpgrade of [false,true]){
  const state=oldUpgrade(journal());if(withoutUpgrade)delete state.upgrade;const before=structuredClone(state),envelope=JSON.parse(await exportBackup(state));envelope.version=version;
  const restored=parseBackup(JSON.stringify(envelope));assert.deepEqual(restored.state,before);const migrated=migrateState(restored.state);for(const key of Object.keys(before).filter(key=>key!=='upgrade'))assert.deepEqual(migrated[key],before[key]);if(before.upgrade)assert.deepEqual(oldUpgrade(migrated).upgrade,before.upgrade);assert.equal(migrated.upgrade.variationProgression.enabled,false);assert.equal(migrated.upgrade.dailyWorkout.selection,null);validateState(migrated);assert.deepEqual(state,before);
 }
});

test('independently missing preference fields get only their own defaults',()=>{
 for(const missing of ['variationProgression','dailyWorkout']){
  const state=journal();Object.assign(state.upgrade,withPreferences());delete state.upgrade[missing];validateState(state);const migrated=migrateState(state);const kept=missing==='variationProgression'?'dailyWorkout':'variationProgression';assert.deepEqual(migrated.upgrade[kept],state.upgrade[kept]);assert.deepEqual(migrated.upgrade[missing],defaultUpgrade()[missing]);
 }
});

test('null-prototype plain preference records validate without losing own entries during migration',()=>{
 const variation=variationProgressionDefaults();variation.exercises=Object.assign(Object.create(null),{pushup:true});variation.pathways=Object.assign(Object.create(null),{pushup:'future-edge'});validateVariationProgression(variation);const migrated=migrateSmartPreferences({variationProgression:variation});assert.deepEqual(migrated.variationProgression.exercises,{pushup:true});assert.deepEqual(migrated.variationProgression.pathways,{pushup:'future-edge'});
});

test('variation preferences reject unsupported versions, partial schemas, coercion and malformed IDs',()=>{
 const invalid=[null,[],false,{}, {...variationProgressionDefaults(),version:2},{...variationProgressionDefaults(),enabled:'true'},{...variationProgressionDefaults(),enabled:1},{...variationProgressionDefaults(),exercises:[]},{...variationProgressionDefaults(),exercises:{pushup:null}},{...variationProgressionDefaults(),exercises:{'':true}},{...variationProgressionDefaults(),exercises:{' white-space ':true}},{...variationProgressionDefaults(),pathways:{pushup:''}},{...variationProgressionDefaults(),pathways:{pushup:true}},{...variationProgressionDefaults(),pathways:{pushup:'a'.repeat(SMART_PREFERENCE_LIMITS.edgeIdLength+1)}},{...variationProgressionDefaults(),unexpected:true}];
 for(const value of invalid)assert.throws(()=>validateVariationProgression(value),/preferences/);
});

test('dismissals require unique valid edge IDs and actual calendar dates',()=>{
 for(const dismissals of [null,{},[null],[{id:'edge'}],[{id:'edge',until:undefined}],[{id:'edge',until:''}],[{id:'edge',until:'2026-02-29'}],[{id:'edge',until:'2026-04-31'}],[{id:'edge',until:'2026-12-09T00:00:00Z'}],[{id:'edge',until:null},{id:'edge',until:'2026-12-10'}],[{id:'',until:null}],[{id:'edge',until:null,extra:true}]])assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),dismissals}),/preferences/);
 const holes=Array(1);assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),dismissals:holes}),/preferences/);
});

test('daily selections reject malformed records, dates and plan IDs',()=>{
 for(const value of [null,[],{}, {selection:undefined},{selection:false},{selection:{}},{selection:{date:'2026-02-29',planId:'p'}},{selection:{date:'2026-12-09',planId:''}},{selection:{date:'2026-12-09',planId:1}},{selection:{date:'2026-12-09',planId:'a'.repeat(101)}},{selection:{date:'2026-12-09',planId:'p',autoStart:true}},{selection:null,version:1}])assert.throws(()=>validateDailyWorkout(value),/preferences/);
 validateDailyWorkout({selection:{date:'2024-02-29',planId:'not-currently-saved'}});
});

test('preference record and dismissal limits are enforced without trimming stored choices',()=>{
 const flags=Object.fromEntries(Array.from({length:SMART_PREFERENCE_LIMITS.exerciseFlags},(_,index)=>['exercise-'+index,false]));validateVariationProgression({...variationProgressionDefaults(),exercises:flags});flags.overflow=false;assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),exercises:flags}),/preferences/);
 const pathways=Object.fromEntries(Array.from({length:SMART_PREFERENCE_LIMITS.pathways+1},(_,index)=>['exercise-'+index,'edge-'+index]));assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),pathways}),/preferences/);
 const dismissals=Array.from({length:SMART_PREFERENCE_LIMITS.dismissals+1},(_,index)=>({id:'edge-'+index,until:null}));assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),dismissals}),/preferences/);
});

test('prototype keys, inherited fields, hidden fields, symbols and accessors are rejected without invoking getters',()=>{
 for(const key of ['__proto__','constructor','prototype']){
  const exercises=JSON.parse(`{"${key}":true}`);assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),exercises}),/preferences/);
  assert.throws(()=>validateDailyWorkout({selection:{date:'2026-12-09',planId:key}}),/preferences/);
 }
 assert.throws(()=>validateVariationProgression(Object.create(variationProgressionDefaults())),/preferences/);
 assert.throws(()=>validateVariationProgression({...variationProgressionDefaults(),exercises:Object.create({pushup:true})}),/preferences/);
 const symbol=variationProgressionDefaults();symbol[Symbol('hidden')]=true;assert.throws(()=>validateVariationProgression(symbol),/preferences/);
 const hidden=variationProgressionDefaults();Object.defineProperty(hidden,'invisible',{value:true});assert.throws(()=>validateVariationProgression(hidden),/preferences/);
 let reads=0;const getter=variationProgressionDefaults();Object.defineProperty(getter,'enabled',{enumerable:true,get(){reads++;return true;}});assert.throws(()=>validateVariationProgression(getter),/preferences/);
 const upgrade=defaultUpgrade();Object.defineProperty(upgrade,'variationProgression',{enumerable:true,get(){reads++;return variationProgressionDefaults();}});assert.throws(()=>migrateState({...initialState(),upgrade}),/preferences/);assert.equal(reads,0);
 const inherited=Object.create({dailyWorkout:dailyWorkoutDefaults()});assert.throws(()=>migrateSmartPreferences(inherited),/preferences/);assert.equal({}.polluted,undefined);
});

test('invalid imported smart preferences fail before restoration and are never reset to opt-out',async()=>{
 const state=journal(),before=structuredClone(state),base=JSON.parse(await exportBackup(state));
 for(const invalid of [{variationProgression:{...variationProgressionDefaults(),version:99}},{variationProgression:{...variationProgressionDefaults(),enabled:'yes'}},{dailyWorkout:{selection:{date:'2026-02-30',planId:'p'}}},{variationProgression:JSON.parse('{"version":1,"enabled":true,"exercises":{"__proto__":true},"pathways":{},"dismissals":[]}')}]){
  const backup=structuredClone(base);Object.assign(backup.state.upgrade,invalid);assert.throws(()=>parseBackup(JSON.stringify(backup)),/preferences/);assert.throws(()=>migrateState(backup.state),/preferences/);
 }
 for(const key of ['variationProgression','dailyWorkout']){const invalid=structuredClone(state);invalid.upgrade[key]=undefined;assert.throws(()=>validateState(invalid),/preferences/);assert.throws(()=>migrateState(invalid),/preferences/);}
 assert.deepEqual(state,before);
});
