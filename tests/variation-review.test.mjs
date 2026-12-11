import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateState} from '../src/model.js';
import {concepts,createState,view,act,input} from '../docs/smart-progression/review/progression.js';

const element = dataset => ({dataset});
test('three progression review concepts render distinct structures against a valid opt-out fixture', () => {
  const model = createState(); validateState(model.journal);
  assert.equal(model.journal.upgrade.variationProgression.enabled,false);
  assert.deepEqual(concepts.map(c=>c.id),['a','b','c']);
  for (const [id,structure] of [['a','pv-tree'],['b','pv-journey'],['c','pv-network']]) {
    const html = view(model,id); assert.ok(html.includes(structure)); assert.match(html,/Suggestions start only when you turn them on/); assert.match(html,/Tried once/);
    assert.ok(!html.includes('Suggested option')); assert.ok(!html.includes('locked'));
  }
});

test('prototype review requires explicit comfort/setup checks and final plan confirmation', () => {
  const model = createState(), sessions = structuredClone(model.journal.sessions), original = structuredClone(model.journal.plans);
  act(model,'pv-toggle'); act(model,'pv-review'); act(model,'pv-prepare');
  assert.equal(model.panel,'review'); assert.deepEqual(model.journal.plans,original);
  for (const check of ['comfort','control','range','comparable','setup','target']) act(model,'pv-check',element({check}));
  assert.match(view(model,'b'),/Three recent comparable sessions/);
  input(model,'pv-sets','2'); input(model,'pv-min','6'); input(model,'pv-max','10');
  act(model,'pv-prepare'); assert.equal(model.panel,'confirm'); assert.deepEqual(model.journal.plans,original);
  act(model,'pv-confirm'); assert.equal(model.panel,'applied'); assert.equal(model.journal.plans[0].exercises[0].exerciseId,'gb-decline-pushup');
  assert.deepEqual(model.journal.sessions,sessions); validateState(model.journal);
});

test('gallery cannot confirm from map, preserves plan on postpone and browses every simpler branch', () => {
  const model = createState(), original = structuredClone(model.journal.plans);
  act(model,'pv-confirm'); assert.deepEqual(model.journal.plans,original);
  act(model,'pv-toggle'); act(model,'pv-postpone'); assert.deepEqual(model.journal.plans,original);
  assert.deepEqual(model.journal.upgrade.variationProgression.dismissals,[{id:'pushup-floor-decline',until:'2026-12-16'}]);
  for (const exercise of ['gb-incline-pushup','gb-knee-pushup','pushup','gb-decline-pushup']) {act(model,'pv-select',element({exercise})); assert.equal(model.selected,exercise);}
  act(model,'pv-network'); assert.equal(model.network,'next');
  assert.equal(act(model,'another-area-action'),false);
});

test('gallery reset affects only the synthetic model and returns suggestions to opt-out', () => {
  const model = createState(); act(model,'pv-toggle'); act(model,'pv-reset');
  assert.equal(model.journal.upgrade.variationProgression.enabled,false); assert.equal(model.panel,'map'); validateState(model.journal);
});

test('switching suggestions off cancels a pending confirmation without changing the plan',()=>{
 const model=createState(),before=structuredClone(model.journal.plans);act(model,'pv-toggle');act(model,'pv-review');
 for(const check of ['comfort','control','range','comparable','setup','target'])act(model,'pv-check',element({check}));
 act(model,'pv-prepare');assert.equal(model.panel,'confirm');act(model,'pv-toggle');assert.equal(model.panel,'map');
 act(model,'pv-confirm');assert.deepEqual(model.journal.plans,before);assert.equal(model.journal.upgrade.variationProgression.enabled,false);
});
