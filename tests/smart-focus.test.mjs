import {test} from 'node:test';
import assert from 'node:assert/strict';
import {focusView} from '../src/advanced-ui.js';
import {createAdvancedController} from '../src/advanced-controller.js';
import {makeDraft} from '../src/planner.js';
import {EXERCISES} from '../src/exercises.js';
import {refinementFixture} from './fixtures/refinement.mjs';

function fixture(){const s=refinementFixture('2026-12-11');s.photos=[];s.draft=makeDraft(s.plans[0],'2026-12-11');s.draft.focusMode=true;return s;}
const frozen=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(frozen);Object.freeze(value);}return value;};

test('approved Focus B keeps the editor and prior performance in one surface without mutating a journal',()=>{
 const state=fixture(),before=structuredClone(state),view=focusView(frozen(state));
 assert.match(view,/data-focus-design="B"/);assert.match(view,/focus-training-panel performance-surface/);
 assert(view.indexOf('focus-previous')>view.indexOf('focus-training-panel'));
 assert(view.indexOf('focus-previous')<view.indexOf('focus-set-picker'));
 assert(!view.includes('exercise-jump-nav'));assert.match(view,/data-action="focus-choose"/);
 for(const action of ['toggle-set','focus-set','focus-nav','rest-settings','focus-exit','feedback-open'])assert(view.includes('data-action="'+action+'"'));
 assert.deepEqual(state,before);
});

test('Focus B retains canonical zero load, blank optional RIR and independent warm-up, drop and failure rows',()=>{
 const s=fixture(),e=s.draft.exercises[0];
 e.entries=[{id:'warm',type:'warmup',kg:0,reps:12,rir:null,done:true},{id:'work',type:'working',kg:63.75,reps:8,rir:null,done:false},{id:'drop',type:'drop',kg:50,reps:10,rir:1,done:false},{id:'failure',type:'failure',kg:40,reps:12,rir:0,done:false}];
 s.draft.focusExerciseId=e.id;s.draft.focusSetId='work';const before=structuredClone(s),view=focusView(s);
 for(const id of ['warm','work','drop','failure'])assert(view.includes('data-set="'+id+'"'));
 for(const label of ['Warm-up','Working','Drop set','To failure'])assert(view.includes(label));
 assert.match(view,/data-field="kg"[^>]*value="63\.75"/);assert.match(view,/data-field="rir"[^>]*value=""/);
 assert(view.includes('0 kg × 12'));assert.deepEqual(s,before);
});

test('reviewing a completed set retains the uncheck action and isolates prior-performance identity',()=>{
 const s=fixture(),e=s.draft.exercises[0];e.entries[0]={...e.entries[0],kg:20,reps:9,rir:null,done:true};s.draft.focusExerciseId=e.id;s.draft.focusSetId=e.entries[0].id;
 const view=focusView(s);assert.match(view,/aria-pressed="true" aria-label="Set complete\. Activate to uncheck"/);
 assert.match(view,/Last session/);assert.match(view,/RIR 2/);
 s.draft.editingId=s.sessions.at(-1).id;assert(!focusView(s).includes('undefined'));
});

test('exercise chooser lists exact draft identities, escapes names and does not modify active work',()=>{
 const s=fixture();s.customExercises.push({...EXERCISES.find(e=>e.id==='bench'),id:'focus-custom',name:'My <press> & hold'});s.draft.exercises[0].exerciseId='focus-custom';const before=structuredClone(s);let dialog;
 const ctx={getState:()=>s,commit:()=>{throw Error('Opening the chooser must not save');},dialog:(title,html)=>dialog={title,html}};
 const controller=createAdvancedController(ctx);controller.actions['focus-choose']();
 assert.equal(dialog.title,'Choose an exercise');assert(dialog.html.includes('My &lt;press&gt; &amp; hold'));assert(!dialog.html.includes('My <press>'));for(const e of s.draft.exercises)assert(dialog.html.includes('data-id="'+e.id+'"'));
 assert.equal((dialog.html.match(/data-action="focus-choose-go"/g)||[]).length,s.draft.exercises.length);assert.deepEqual(s,before);
});

test('choosing an exercise uses the existing focus selection transaction and preserves history and all entered set values',async()=>{
 let state=fixture(),closed=0;state.draft.exercises[0].entries[0].kg=17.375;
 const original=structuredClone(state),id=state.draft.exercises[2].id;
 const controller=createAdvancedController({getState:()=>state,commit:async apply=>{const next=structuredClone(state);apply(next);state=next;},close:()=>closed++});
 await controller.actions['focus-choose-go']({dataset:{id}});
 assert.equal(state.draft.focusExerciseId,id);assert.equal(state.draft.focusMode,true);assert.equal(closed,1);
 assert.deepEqual(state.sessions,original.sessions);assert.deepEqual(state.plans,original.plans);assert.deepEqual(state.draft.exercises,original.draft.exercises);
 assert.equal(state.draft.activeSetId,state.draft.exercises[2].entries[0].id);
 await assert.rejects(controller.actions['focus-choose-go']({dataset:{id:'missing'}}),/Choose a current exercise/);assert.equal(closed,1);
});
