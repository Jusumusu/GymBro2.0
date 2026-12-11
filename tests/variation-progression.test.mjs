import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXERCISES} from '../src/exercises.js';
import {PREPARED_SPECIAL_EXERCISES} from '../src/exercise-catalog.js';
import {initialState, validateState} from '../src/model.js';
import {migrateState} from '../src/extensions.js';
import {makeDraft} from '../src/planner.js';
import {recommend} from '../src/engine.js';
import {VARIATION_GRAPH, variationNode, variationRelations} from '../src/exercise-variation-graph.js';
import {variationPreferences, recommendVariation, replacePlanVariation} from '../src/variation-progression.js';

const now = '2026-12-09';
const profile = {name:'Alex', goal:'hypertrophy', days:3, minutes:45, experience:'intermediate', unit:'kg', split:'full', incrementKg:2.5, equipment:['bodyweight','dumbbell','kettlebell','barbell'], excluded:[], priorities:[], secondaryGoals:[], trainingDays:[], restrictions:'', auto:true, timer:false, restSeconds:120, targetWeight:null};
const target = {exerciseId:'pushup', sets:3, min:8, max:12};
const review = () => ({date:now, exerciseId:'pushup', comfort:'comfortable', control:'controlled', rangeOfMotion:'comfortable', comparableSetup:true, availableSetup:['stable-foot-platform'], reviewedExerciseIds:['gb-decline-pushup']});
function session(id, date, exerciseId = 'pushup') {
  return {id, name:'Upper body', planId:'upper', date, notes:'', startedAt:Date.parse(date+'T12:00:00Z'), finishedAt:Date.parse(date+'T12:40:00Z'), readiness:null,
    exercises:[{...target, exerciseId, id:id+'-exercise', notes:'', entries:Array.from({length:3}, (_,i) => ({id:id+'-set-'+i, kg:0, reps:12, rir:3, done:true, type:'working'}))}]};
}
function state() {
  const s = migrateState(initialState()); s.profile = structuredClone(profile); s.upgrade.variationProgression.enabled = true;
  s.sessions = [session('one','2026-12-01'), session('two','2026-12-04'), session('three','2026-12-07')];
  s.plans = [{id:'upper', name:'Upper body', suggestedDays:['Mon'], exercises:[{...target, warmups:1, restSeconds:90, strategy:'double', repTargets:[12,11,10], group:'A'}, {exerciseId:'curl', sets:2, min:8, max:12}]}];
  return validateState(s);
}
const rec = (s = state(), extra = {}) => recommendVariation({state:s, exerciseId:'pushup', prescription:target, now, review:review(), ...extra});
function feedback(s, category, exerciseId = 'pushup') {s.upgrade.advanced.feedback.push({id:'feedback', exerciseId, sessionId:'three', date:'2026-12-07', at:1, updatedAt:1, category, text:'', dismissed:false});}
const replacement = (extra = {}) => ({planId:'upper', exerciseIndex:0, fromExerciseId:'pushup', toExerciseId:'gb-decline-pushup', prescription:{sets:2,min:6,max:10}, confirmed:true, ...extra});

test('variation graph uses unique active stock IDs and no prepared assistance or timed identities', () => {
  const ids = new Set(EXERCISES.map(e => e.id)), prepared = new Set(PREPARED_SPECIAL_EXERCISES.map(e => e.id));
  assert.equal(new Set(VARIATION_GRAPH.nodes.map(n => n.exerciseId)).size, VARIATION_GRAPH.nodes.length);
  assert.equal(new Set(VARIATION_GRAPH.edges.map(e => e.id)).size, VARIATION_GRAPH.edges.length);
  for (const node of VARIATION_GRAPH.nodes) {assert.ok(ids.has(node.exerciseId)); assert.ok(!prepared.has(node.exerciseId));}
  for (const edge of VARIATION_GRAPH.edges) {assert.ok(VARIATION_GRAPH.nodes.some(n => n.exerciseId === edge.from)); assert.ok(VARIATION_GRAPH.nodes.some(n => n.exerciseId === edge.to));}
  assert.ok(Object.isFrozen(VARIATION_GRAPH.edges[0].prerequisites));
});

test('graph branches and reverse regressions use stock classifications without declaring a universal ranking', () => {
  const s = state(), squat = variationRelations(s,'body-squat');
  assert.deepEqual(squat.filter(e => e.kind === 'progression').map(e => e.to), ['goblet','gb-kb-goblet-squat']);
  assert.ok(variationRelations(s,'pushup').some(e => e.kind === 'regression' && e.to === 'gb-incline-pushup'));
  assert.ok(variationRelations(s,'pullup').every(e => e.kind === 'alternative'));
  const node = variationNode(s,'gb-hanging-knee-raise'), stock = EXERCISES.find(e => e.id === node.exerciseId);
  for (const key of ['name','equipment','pattern','muscle','difficulty','loadKind']) assert.equal(node[key],stock[key]);
});

test('default opt-out and per-exercise preferences leave the traditional engine unchanged', () => {
  const s = state(); delete s.upgrade.variationProgression;
  assert.equal(variationPreferences(s).enabled,false); assert.equal(rec(s).status,'disabled');
  const before = recommend({exerciseId:'pushup', sessions:s.sessions, prescription:target, now:new Date(now+'T12:00:00Z')});
  s.upgrade.variationProgression = {version:1,enabled:true,exercises:{pushup:false},pathways:{},dismissals:[]};
  assert.equal(rec(s).status,'disabled'); s.upgrade.variationProgression.exercises.pushup = true; assert.equal(rec(s).status,'consider');
  s.upgrade.variationProgression.enabled = false; assert.equal(rec(s).status,'disabled');
  assert.deepEqual(recommend({exerciseId:'pushup', sessions:s.sessions, prescription:target, now:new Date(now+'T12:00:00Z')}),before);
});

test('preference reader returns independent nested values', () => {
  const s = state(); s.upgrade.variationProgression.dismissals = [{id:'pushup-floor-decline',until:null}];
  const copy = variationPreferences(s); copy.exercises.pushup = false; copy.pathways.pushup = 'other'; copy.dismissals[0].until = now;
  assert.deepEqual(s.upgrade.variationProgression,{version:1,enabled:true,exercises:{},pathways:{},dismissals:[{id:'pushup-floor-decline',until:null}]});
});

test('three comparable completed sessions produce a limited-confidence optional suggestion without mutation', () => {
  const s = state(), before = structuredClone(s), r = rec(s);
  assert.equal(r.status,'consider'); assert.equal(r.confidence,'limited'); assert.equal(r.changesPlan,false);
  assert.equal(r.suggestions[0].to,'gb-decline-pushup'); assert.equal(r.evidence.comparableSessions,3);
  assert.match(r.suggestions[0].reason,/Three recent comparable sessions/); assert.match(r.reason,/either.*load\/rep progression/); assert.deepEqual(s,before);
});

test('one session and sessions on the same day cannot establish repeated evidence', () => {
  const s = state(); s.sessions = [s.sessions[2]]; assert.equal(rec(s).status,'insufficient-data');
  s.sessions = [session('one',now),session('two',now),session('three',now)];
  assert.equal(rec(s).evidence.comparableSessions,1); assert.equal(rec(s).status,'insufficient-data');
});

test('duplicate IDs and repeated exercise blocks cannot inflate evidence', () => {
  const s = state(); s.sessions = [s.sessions[0],structuredClone(s.sessions[0]),structuredClone(s.sessions[0])];
  assert.equal(rec(s).evidence.comparableSessions,1);
  s.sessions = [session('one','2026-12-01'),session('two','2026-12-04'),session('three','2026-12-07')];
  const duplicate = structuredClone(s.sessions[2].exercises[0]); duplicate.id = 'second-block'; s.sessions[2].exercises.push(duplicate);
  assert.equal(rec(s).status,'insufficient-data');
});

test('history order and conflicting duplicate records do not change deterministic results', () => {
  const s = state(); assert.deepEqual(rec({...s,sessions:[...s.sessions].reverse()}),rec(s));
  const conflict = structuredClone(s.sessions[2]); conflict.exercises[0].entries[0].reps = 9; s.sessions.push(conflict);
  assert.equal(rec(s).status,'insufficient-data'); assert.deepEqual(rec({...s,sessions:[...s.sessions].reverse()}),rec(s));
});

test('future, active-draft, intentional lighter and old sessions are not readiness evidence', () => {
  for (const change of [
    s => s.sessions[2].date = '2026-12-10', s => delete s.sessions[2].finishedAt,
    s => s.draft = {...makeDraft(s.plans[0],now),editingId:'three'},
    s => s.sessions[2].timeAdaptation = {version:1,intentional:true,at:1,targetMinutes:20},
    s => s.sessions[2].blockContext = {target:{lighter:true}},
    s => s.sessions[2].date = '2026-10-01'
  ]) {const s = state(); change(s); assert.equal(rec(s).status,'insufficient-data');}
});

test('exact Date cutoffs exclude sessions finished later today while a calendar date includes that whole day', () => {
  const s = state(); s.sessions[2] = session('later',now); s.sessions[2].startedAt = Date.parse(now+'T18:00:00Z'); s.sessions[2].finishedAt = Date.parse(now+'T18:30:00Z');
  assert.equal(rec(s).status,'consider'); assert.equal(rec(s,{now:new Date(now+'T12:00:00Z')}).status,'insufficient-data');
});

test('changed targets, per-set targets and partial counts cannot borrow older successes', () => {
  for (const change of [s => s.sessions[2].exercises[0].max = 15, s => s.sessions[2].exercises[0].entries.pop(), s => s.sessions[2].exercises[0].repTargets = [12,12,12]]) {
    const s = state(); change(s); assert.equal(rec(s).status,'insufficient-data');
  }
  const s = state(); s.sessions.unshift(session('old','2026-11-28')); s.sessions[2].exercises[0].max = 15;
  assert.equal(rec(s).status,'insufficient-data');
});

test('unfinished, skipped, deferred, warmup, drop and failure sets cannot qualify as completed working sets', () => {
  for (const change of [set => set.done = false, set => set.skipped = true, set => set.deferred = true, set => set.deferredForTime = true, set => set.type = 'warmup', set => set.type = 'drop', set => set.type = 'failure']) {
    const s = state(); change(s.sessions[2].exercises[0].entries[0]); assert.notEqual(rec(s).status,'consider');
  }
});

test('missing effort evidence, mixed loads, 0 RIR and below-ceiling reps stay conservative', () => {
  for (const [change,status] of [[set => set.rir = null,'insufficient-data'],[set => set.kg = 5,'insufficient-data'],[set => set.rir = 0,'continue'],[set => set.reps = 10,'continue']]) {
    const s = state(); change(s.sessions[2].exercises[0].entries[0]); assert.equal(rec(s).status,status);
  }
  assert.equal(rec(state(),{targetRir:4}).status,'continue');
});

test('reps and RIR cannot infer control, range or comfort; stale reviews and generic good feedback are insufficient', () => {
  for (const missing of ['comfort','control','rangeOfMotion','comparableSetup']) {const r = review(); delete r[missing]; assert.equal(rec(state(),{review:r}).status,'review');}
  assert.equal(rec(state(),{review:null}).status,'review');
  assert.equal(rec(state(),{review:{...review(),date:'2026-12-08'}}).status,'review');
  const s = state(); feedback(s,'good'); assert.equal(rec(s,{review:null}).status,'review');
});

test('current comfort problems and recent negative source or target feedback prevent harder suggestions', () => {
  for (const patch of [{comfort:'discomfort'},{control:'needs-attention'},{rangeOfMotion:'uncomfortable'}]) assert.equal(rec(state(),{review:{...review(),...patch}}).status,'review');
  for (const category of ['difficult','equipment-uncomfortable','equipment-unavailable','technique','discomfort']) {
    const s = state(); feedback(s,category); assert.equal(rec(s).status,'review'); assert.equal(rec(s).suggestions.length,0);
  }
  const s = state(); feedback(s,'discomfort','gb-decline-pushup'); assert.equal(rec(s).status,'review');
});

test('missing equipment, specific setup and unreviewed target are never inferred', () => {
  const s = state(); s.profile.equipment = ['dumbbell']; assert.equal(rec(s).status,'review');
  assert.equal(rec(state(),{review:{...review(),availableSetup:[]}}).status,'review');
  assert.equal(rec(state(),{review:{...review(),reviewedExerciseIds:[]}}).status,'review');
  assert.equal(rec(state(),{review:{...review(),availableSetup:'stable-foot-platform',reviewedExerciseIds:'gb-decline-pushup'}}).status,'review');
  const excluded = state(); excluded.profile.excluded = ['gb-decline-pushup']; assert.equal(rec(excluded).status,'review');
});

test('recorded restrictions and limited experience require review', () => {
  const s = state(); s.profile.restrictions = 'Review shoulder movement'; assert.equal(rec(s).status,'review');
  assert.equal(rec(s,{review:{...review(),restrictionsReviewed:true}}).status,'consider');
  s.profile.restrictions = ''; s.profile.experience = 'beginner';
  s.sessions.forEach(w => w.exercises[0].exerciseId = 'gb-hanging-knee-raise');
  const r = recommendVariation({state:s,exerciseId:'gb-hanging-knee-raise',prescription:{sets:3,min:8,max:12},now,review:{...review(),exerciseId:'gb-hanging-knee-raise',availableSetup:['pull-up-bar'],reviewedExerciseIds:['gb-hanging-leg-raise']}});
  assert.equal(r.status,'review'); assert.match(r.candidates[0].reason,/skill demands/);
});

test('current readiness, stale performance and relevant training-block targets take priority', () => {
  assert.equal(rec(state(),{readiness:2}).status,'review');
  const s = state(); s.sessions = [session('one','2026-11-07'),session('two','2026-11-10'),session('three','2026-11-13')]; assert.equal(rec(s).status,'review');
  s.sessions = state().sessions; s.draft = makeDraft(s.plans[0],now); s.draft.blockContext = {target:{lighter:true}};
  assert.equal(rec(s).status,'continue');
  delete s.draft.blockContext; s.draft.timeAdaptation = {intentional:true}; assert.equal(rec(s).status,'continue');
  s.draft.exercises.forEach(e => e.exerciseId = 'curl'); assert.equal(rec(s).status,'consider');
});

test('pathway selection chooses a branch and stale pathway IDs never silently fall back', () => {
  const s = state(); s.sessions.forEach(w => w.exercises[0].exerciseId = 'body-squat');
  const args = {exerciseId:'body-squat',prescription:{sets:3,min:8,max:12},review:{...review(),exerciseId:'body-squat',availableSetup:[],reviewedExerciseIds:['goblet','gb-kb-goblet-squat']}};
  assert.equal(rec(s,args).suggestions.length,2);
  s.upgrade.variationProgression.pathways['body-squat'] = 'squat-body-kettlebell'; assert.deepEqual(rec(s,args).suggestions.map(e => e.to),['gb-kb-goblet-squat']);
  s.upgrade.variationProgression.pathways['body-squat'] = 'removed-future-path'; assert.equal(rec(s,args).status,'review');
});

test('dismissal is permanent or inclusive until its calendar date and never mutates history', () => {
  const s = state(), before = structuredClone(s.sessions);
  for (const until of [null,now,'2026-12-10']) {s.upgrade.variationProgression.dismissals = [{id:'pushup-floor-decline',until}]; assert.equal(rec(s).status,'dismissed');}
  s.upgrade.variationProgression.dismissals[0].until = '2026-12-08'; assert.equal(rec(s).status,'consider'); assert.deepEqual(s.sessions,before);
});

test('custom collisions inherit neither stock source nor target assumptions', () => {
  const s = state(), custom = structuredClone(EXERCISES.find(e => e.id === 'gb-incline-pushup')); custom.name = 'My different press'; s.customExercises.push(custom);
  assert.equal(variationNode(s,custom.id),null); assert.deepEqual(variationRelations(s,custom.id),[]);
  assert.equal(recommendVariation({state:s,exerciseId:custom.id,prescription:{sets:3,min:8,max:12},now}).status,'unsupported');
  assert.ok(!variationRelations(s,'pushup').some(edge => edge.to === custom.id));
  s.customExercises[0].id = 'gb-decline-pushup'; assert.equal(rec(s).status,'no-progression');
});

test('manual regressions stay optional with no failure or achievement semantics', () => {
  const r = rec(); assert.equal(r.regressions.length,2); assert.ok(r.regressions.every(edge => edge.kind === 'regression'));
  assert.match(r.regressions[0].rationale,/not a failure/); assert.ok(r.regressions.every(edge => edge.status === undefined));
  const s = state(); const next = replacePlanVariation(s,replacement({toExerciseId:'gb-incline-pushup'}));
  assert.equal(next.plans[0].exercises[0].exerciseId,'gb-incline-pushup'); assert.deepEqual(next.sessions,s.sessions);
});

test('plan replacement rejects absent or truthy confirmation without mutating anything', () => {
  const s = state(), before = structuredClone(s);
  for (const confirmed of [undefined,false,'yes',1]) assert.throws(() => replacePlanVariation(s,replacement({confirmed})),/Explicit confirmation/);
  assert.deepEqual(s,before);
});

test('confirmed replacement changes only the reviewed plan row and retains all distinct histories and active work', () => {
  const s = state(); s.sessions.push(session('incline','2026-11-28','gb-incline-pushup'),session('decline','2026-11-29','gb-decline-pushup'));
  s.draft = makeDraft(s.plans[0],now); s.draft.exercises[0].entries[1] = {...s.draft.exercises[0].entries[1],done:true,kg:0,reps:10,rir:2};
  const before = structuredClone(s), next = replacePlanVariation(s,replacement());
  assert.equal(next.plans[0].exercises[0].exerciseId,'gb-decline-pushup'); assert.equal(next.plans[0].exercises[0].sets,2);
  assert.equal(next.plans[0].exercises[0].repTargets,undefined); assert.equal(next.plans[0].exercises[0].group,'A');
  assert.deepEqual(next.plans[0].exercises[1],s.plans[0].exercises[1]); assert.deepEqual(next.sessions,s.sessions); assert.deepEqual(next.draft,s.draft); assert.deepEqual(s,before);
  assert.deepEqual([...new Set(next.sessions.flatMap(w => w.exercises.map(e => e.exerciseId)))],['pushup','gb-incline-pushup','gb-decline-pushup']); validateState(next);
});

test('stale rows, unknown/unrelated targets, custom target shadows and missing reviewed prescription are rejected', () => {
  const s = state(), before = structuredClone(s);
  for (const patch of [{exerciseIndex:4},{fromExerciseId:'bench'},{toExerciseId:'bench'},{toExerciseId:'unknown'},{prescription:undefined},{prescription:{sets:2,min:12,max:6}},{prescription:{sets:2,min:6,max:10,exerciseId:'bench'}}])
    assert.throws(() => replacePlanVariation(s,replacement(patch)));
  const custom = structuredClone(EXERCISES.find(e => e.id === 'gb-decline-pushup')); s.customExercises.push(custom);
  assert.throws(() => replacePlanVariation(s,replacement()),/verified variation/); s.customExercises = []; assert.deepEqual(s,before);
});
