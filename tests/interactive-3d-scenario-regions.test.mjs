import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeAnatomyGLB,MODEL_ASSET_URL,CANONICAL_MUSCLES} from '../docs/interactive-3d/model.js';
import {ANATOMY_SCENARIOS,anatomyScenario} from '../docs/interactive-3d/scenarios.js';
import {exampleRegionIncluded,exampleRegionFilter} from '../docs/interactive-3d/scenario-regions.js';

const model=decodeAnatomyGLB(await readFile(MODEL_ASSET_URL));
const included=(scenario,key,muscle)=>exampleRegionIncluded(scenario,key,muscle);

test('bench illustrates chest, anterior deltoids and triceps without posterior/lateral deltoid spillover',()=>{
 for(const key of ['pectoralis_major_clavicular','pectoralis_major_sternocostal','pectoralis_major_abdominal'])assert.equal(included('bench',key,'Chest'),true,key);
 assert.equal(included('bench','deltoid_anterior','Shoulders'),true);
 for(const key of ['deltoid_lateral','deltoid_posterior'])assert.equal(included('bench',key,'Shoulders'),false,key);
 for(const key of ['triceps_long','triceps_lateral','triceps_medial'])assert.equal(included('bench',key,'Triceps'),true,key);
});

test('shrug illustrates elevation at upper trapezius with grip support, never lats or all Back meshes',()=>{
 assert.equal(included('shrug','trapezius_upper','Back'),true);
 for(const key of ['latissimus_dorsi','teres_major','rhomboid_major','rhomboid_minor','trapezius_lower','trapezius_middle'])assert.equal(included('shrug',key,'Back'),false,key);
 assert.equal(included('shrug','flexor_digitorum_profundus','Forearms'),true);
});

test('squat keeps quads, hip extensors and already modeled support without inventing hamstrings',()=>{
 for(const key of ['rectus_femoris','vastus_lateralis','vastus_medialis','vastus_intermedius'])assert.equal(included('squat',key,'Quads'),true,key);
 assert.equal(included('squat','gluteus_maximus','Glutes'),true);
 assert.equal(included('squat','adductor_magnus','Adductors'),true);
 assert.equal(included('squat','rectus_abdominis','Core'),true);
 assert.equal(included('squat','longissimus_thoracis','Spinal erectors'),true);
 for(const mesh of model.meshes.filter(mesh=>mesh.muscle==='Hamstrings'))assert.equal(exampleRegionFilter('squat')(mesh),false,mesh.id);
});

test('row illustrates lats, retraction musculature, posterior deltoid, elbow flexors and existing support',()=>{
 for(const key of ['latissimus_dorsi','teres_major','trapezius_middle','trapezius_lower','rhomboid_major','rhomboid_minor'])assert.equal(included('row',key,'Back'),true,key);
 assert.equal(included('row','deltoid_posterior','Shoulders'),true);
 assert.equal(included('row','deltoid_anterior','Shoulders'),false);
 for(const [key,muscle] of [['biceps_brachii_long','Biceps'],['brachialis','Biceps'],['brachioradialis_muscle','Forearms'],['rectus_abdominis','Core'],['longissimus_thoracis','Spinal erectors']])assert.equal(included('row',key,muscle),true,key);
});

test('RDL illustrates hip-crossing hamstrings and existing glute, adductor, erector and grip targets',()=>{
 for(const key of ['biceps_femoris_long','semitendinosus','semimembranosus'])assert.equal(included('hinge',key,'Hamstrings'),true,key);
 assert.equal(included('hinge','biceps_femoris_short','Hamstrings'),false);
 for(const [key,muscle] of [['gluteus_maximus','Glutes'],['adductor_magnus','Adductors'],['longissimus_thoracis','Spinal erectors'],['flexor_digitorum_profundus','Forearms']])assert.equal(included('hinge',key,muscle),true,key);
 for(const mesh of model.meshes)assert.equal(exampleRegionFilter('rdl')(mesh),exampleRegionFilter('hinge')(mesh));
});

test('every known illustration uses real bilateral named meshes and retains every modeled canonical contribution unchanged',()=>{
 const memberships=new Map(model.meshes.filter(m=>m.muscle).map(mesh=>[mesh.anatomicalKey,mesh.muscle]));
 for(const scenario of ANATOMY_SCENARIOS){
  const actual=anatomyScenario(scenario.id),before=structuredClone(actual),filter=exampleRegionFilter(scenario.id),meshes=model.meshes.filter(filter);
  assert.deepEqual(new Set(meshes.map(m=>m.muscle)),new Set(Object.keys(actual.counts)),scenario.id);
  for(const mesh of meshes){
   assert.equal(memberships.get(mesh.anatomicalKey),mesh.muscle);
   assert(model.meshes.some(other=>other.anatomicalKey===mesh.anatomicalKey&&other.side!==mesh.side),mesh.id);
  }
  assert.deepEqual(actual,before,'color gating must not change canonical counts or distribution');
 }
 assert.equal(new Set(CANONICAL_MUSCLES).size,14);
 assert.equal(included('bench','deltoid_anterior','Back'),false,'the supplied canonical category must also match');
 assert.equal(included('bench','invented_mesh','Chest'),false);
});

test('unknown/custom or aggregate-only scenarios have no inferred regional restriction; the neutral example has no training fill',()=>{
 for(const unknown of ['custom','weekly-total','__proto__',null,undefined,{}]){
  assert.equal(included(unknown,'latissimus_dorsi','Back'),null);
  assert.equal(exampleRegionFilter(unknown)({anatomicalKey:'latissimus_dorsi',muscle:'Back'}),true);
 }
 for(const mesh of model.meshes)assert.equal(exampleRegionFilter('none')(mesh),false);
});
