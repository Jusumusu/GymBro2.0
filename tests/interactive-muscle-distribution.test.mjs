import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/model.js';
import {migrateState} from '../src/extensions.js';
import {EXERCISES} from '../src/exercises.js';
import {muscleSets,muscleDistribution} from '../src/analytics.js';
import {contributionSummary,formatContribution,CONTRIBUTION_MUSCLES} from '../src/muscle-contributions.js';
import {ANATOMY_SCENARIOS,anatomyScenario} from '../docs/interactive-3d/scenarios.js';

const date='2026-11-26',entry=(id,changes={})=>({id,kg:60,reps:8,rir:2,type:'working',done:true,...changes});
const session=(exerciseId,entries=Array.from({length:3},(_,i)=>entry(String(i))))=>({id:exerciseId,date,exercises:[{exerciseId,entries}]});
const fixture=(...ids)=>{const state=migrateState(initialState());state.sessions=ids.map(id=>session(id));return state;};
const row=(distribution,muscle)=>distribution.rows.find(item=>item.muscle===muscle);

test('squat distribution includes secondary glutes/adductors and separate subtle stabilizers without inventing hamstrings',()=>{
 const state=fixture('squat'),before=JSON.stringify(state),distribution=muscleDistribution(state,date);
 assert.deepEqual(distribution.trained.map(r=>r.muscle),['Quads','Glutes','Core','Adductors','Spinal erectors']);
 assert.equal(row(distribution,'Quads').direct,3);assert.equal(row(distribution,'Glutes').indirect,2.25);assert.equal(row(distribution,'Glutes').weighted,2.25);
 assert.equal(row(distribution,'Glutes').role,'secondary');assert.equal(row(distribution,'Hamstrings').weighted,0);
 assert.equal(row(distribution,'Core').stabilizing,.3);assert.equal(row(distribution,'Core').intensity,'low');
 assert.equal(JSON.stringify(state),before);
});

for(const [id,expected] of [
 ['rdl',{Hamstrings:[3,0,0],Glutes:[0,2.25,0],'Spinal erectors':[0,0,.45]}],
 ['bench',{Chest:[3,0,0],Triceps:[0,1.5,0],Shoulders:[0,1.5,0]}],
 ['row',{Back:[3,0,0],Biceps:[0,1.5,0],Shoulders:[0,.75,0],Forearms:[0,0,.3]}],
 ['pullup',{Back:[3,0,0],Biceps:[0,1.5,0],Core:[0,0,.3]}],
 ['ohp',{Shoulders:[3,0,0],Triceps:[0,1.5,0],Chest:[0,.75,0]}],
 ['curl-leg',{Hamstrings:[3,0,0]}],
 ['gb-db-shrug',{Back:[3,0,0],Forearms:[0,0,.3]}]
])test(`${id} distribution and canonical map counts retain each modeled role`,()=>{
 const state=fixture(id),counts=muscleSets(state,date),distribution=muscleDistribution(state,date);
 for(const [muscle,values]of Object.entries(expected)){
  const actual=row(distribution,muscle);assert.deepEqual([actual.direct,actual.indirect,actual.stabilizing],values);
  assert.deepEqual([actual.direct,actual.indirect,actual.stabilizing],[counts[muscle].direct,counts[muscle].indirect,counts[muscle].stabilizing]);
 }
 assert.ok(distribution.rows.every(r=>CONTRIBUTION_MUSCLES.includes(r.muscle)));
});

test('warmups, planned work, skipped sets, future sessions and the active draft cannot inflate the saved distribution',()=>{
 const state=fixture('bench');state.sessions[0].exercises[0].entries.push(entry('warm',{type:'warmup'}),entry('planned',{done:false}),entry('skip',{done:false,skipped:true}),entry('null',{kg:null}),entry('zero',{reps:0}));
 state.sessions.push({...session('squat'),date:'2026-11-27'});state.draft=session('rdl');
 const distribution=muscleDistribution(state,date);assert.equal(row(distribution,'Chest').direct,3);assert.equal(row(distribution,'Hamstrings').weighted,0);assert.equal(row(distribution,'Quads').weighted,0);
});

test('historical week cutoffs and Sunday preference match the existing map without rewriting history',()=>{
 const state=fixture('squat');state.sessions[0].date='2026-11-22';state.sessions.push({...session('bench'),date:'2026-11-23'});const before=structuredClone(state.sessions);
 assert.equal(row(muscleDistribution(state,'2026-11-28'),'Quads').weighted,0);
 state.upgrade.weekStartsOn=0;assert.equal(row(muscleDistribution(state,'2026-11-28'),'Quads').direct,3);
 assert.deepEqual(state.sessions,before);
});

test('legacy declared metadata and custom catalog-ID collisions keep their actual mapping; missing metadata stays unknown',()=>{
 const state=fixture('gb-db-shrug','legacy-custom','removed-id');
 state.customExercises=[{id:'gb-db-shrug',name:'My old custom movement',muscle:'Quads',secondary:['Glutes']},{id:'legacy-custom',name:'Legacy declared targets',muscle:'Chest',secondary:['Triceps','Legacy target']}];
 const before=structuredClone(state),distribution=muscleDistribution(state,date);
 assert.equal(row(distribution,'Back').weighted,0);assert.equal(row(distribution,'Quads').direct,3);assert.equal(row(distribution,'Glutes').indirect,1.5);
 assert.equal(row(distribution,'Chest').direct,3);assert.equal(row(distribution,'Triceps').indirect,1.5);
 assert.ok(!distribution.rows.some(r=>r.muscle==='Legacy target'));assert.deepEqual(state,before);
});

test('a canonical summary preserves precision, keeps roles distinct and never hides tiny positive contribution values',()=>{
 const source={Chest:{direct:2,indirect:.012345,stabilizing:.025},Core:{direct:0,indirect:0,stabilizing:.025}},before=structuredClone(source),summary=contributionSummary(source);
 assert.equal(row(summary,'Chest').indirect,.012345);assert.equal(row(summary,'Core').weighted,.025);assert.equal(row(summary,'Core').role,'stabilizer');assert.equal(row(summary,'Core').intensity,'low');
 assert.equal(formatContribution(.025,'en-US'),'<0.1');assert.equal(formatContribution(.025,'de-DE'),'<0,1');assert.equal(formatContribution(2,'en-US'),'2');assert.equal(formatContribution(2.25,'en-US'),'2.3');assert.equal(formatContribution(-0,'en-US'),'0');
 assert.deepEqual(source,before);
});

test('gallery highlight scenarios use production aggregation and existing exercise identities without storage access',()=>{
 for(const scenario of ANATOMY_SCENARIOS){
  assert.ok(scenario.exerciseIds.every(id=>EXERCISES.some(e=>e.id===id)));
  const actual=anatomyScenario(scenario.id),state=fixture(...scenario.exerciseIds);
  assert.deepEqual(actual.counts,muscleSets(state,date));assert.deepEqual(actual.distribution,muscleDistribution(state,date));
 }
 assert.equal(anatomyScenario('none').distribution.trained.length,0);
 assert.equal(anatomyScenario('squat').counts.Hamstrings,undefined);assert.equal(anatomyScenario('hinge').counts.Hamstrings.direct,3);
});
