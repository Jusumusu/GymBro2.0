import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordedRegionFilter,recordedRegionExtents} from '../src/anatomy-3d-regions.js';
import {muscleFacts,muscleInformationView,muscleMapView} from '../src/muscle-map.js';
import {muscleSets} from '../src/analytics.js';
import {EXERCISES,MUSCLES} from '../src/exercises.js';
import {today} from '../src/model.js';
import {weekStartFor,addDays} from '../src/calendar.js';
import {ANATOMY_GROUPS} from '../src/anatomy-3d-groups.js';
const date=today();
const entries=()=>Array.from({length:3},(_,i)=>({id:'set-'+i,type:'working',kg:60,reps:8,done:true,skipped:false}));
const fixture=(...ids)=>({customExercises:[],upgrade:{weekStartsOn:1},sessions:[{id:'session',date,exercises:ids.map(exerciseId=>({id:exerciseId,exerciseId,entries:entries()}))}]});
const mesh=(key,muscle)=>({anatomicalKey:key,muscle});

test('actual saved squat and bench work retain canonical totals and conservative visible extents',()=>{
 const state=fixture('squat','bench'),before=structuredClone(state),filter=recordedRegionFilter(state,date),facts=muscleFacts(state,date);
 assert.deepEqual(facts.counts,muscleSets(state,date));assert.equal(facts.counts.Glutes.indirect,2.25);assert.equal(facts.counts.Hamstrings,undefined);
 assert.equal(filter(mesh('gluteus_maximus','Glutes')),true);assert.equal(filter(mesh('gluteus_medius','Glutes')),false);
 assert.equal(filter(mesh('deltoid_anterior','Shoulders')),true);assert.equal(filter(mesh('deltoid_posterior','Shoulders')),false);
 assert.deepEqual(state,before);
});

test('different actual exercises union regional illustration without assigning head workloads',()=>{
 const state=fixture('bench','row','gb-db-shrug'),filter=recordedRegionFilter(state,date),counts=muscleSets(state,date);
 for(const key of ['deltoid_anterior','deltoid_posterior'])assert.equal(filter(mesh(key,'Shoulders')),true);
 assert.equal(filter(mesh('deltoid_lateral','Shoulders')),false);
 for(const key of ['trapezius_upper','trapezius_middle','latissimus_dorsi'])assert.equal(filter(mesh(key,'Back')),true);
 assert.equal(counts.Back.direct,6);assert.equal(Object.keys(counts).some(key=>key.startsWith('trapezius')),false);
 const shrug=recordedRegionFilter(fixture('gb-db-shrug'),date);assert.equal(shrug(mesh('trapezius_upper','Back')),true);assert.equal(shrug(mesh('latissimus_dorsi','Back')),false);
});

test('unknown custom exercises and ID collisions never inherit stock anatomical assumptions',()=>{
 const state=fixture('bench','custom','gb-db-shrug');
 state.customExercises=[{id:'custom',name:'My shoulder exercise',muscle:'Shoulders',secondary:[]},{...EXERCISES.find(e=>e.id==='gb-db-shrug'),name:'My retained Back exercise'}];
 const extents=recordedRegionExtents(state,date),filter=recordedRegionFilter(state,date);
 assert.equal(extents.get('Shoulders'),null);assert.equal(extents.get('Back'),null);assert.equal(filter(mesh('deltoid_posterior','Shoulders')),true);assert.equal(filter(mesh('latissimus_dorsi','Back')),true);
 assert.equal(filter(mesh('pectoralis_major_clavicular','Chest')),true);
});

test('only saved valid working sets in the chosen week supply extents and recent exercises',()=>{
 const state=fixture('bench'),start=weekStartFor(state,date),invalid=fixture('row').sessions[0];
 invalid.exercises[0].entries=[{type:'warmup',kg:40,reps:8,done:true},{type:'working',kg:40,reps:8,done:true,skipped:true},{type:'working',kg:40,reps:8,done:false},{type:'working',kg:null,reps:8,done:true}];
 state.sessions.push(invalid,{...fixture('gb-db-shrug').sessions[0],date:addDays(start,-1)},{...fixture('rdl').sessions[0],date:addDays(date,1)});
 state.draft=fixture('squat').sessions[0];
 const extents=recordedRegionExtents(state,date),facts=muscleFacts(state,date);assert.equal(extents.has('Back'),false);assert.equal(extents.has('Quads'),false);assert.equal(extents.has('Hamstrings'),false);
 assert.equal(facts.recent.has('Hamstrings'),false);assert.equal(facts.recent.get('Chest').length,1);assert.equal(facts.recent.get('Back').length,1,'past valid history remains accessible');
 const filter=recordedRegionFilter(state,date);assert.equal(filter(mesh('deltoid_posterior','Shoulders')),false);
});

test('Sunday preference and missing metadata preserve canonical data and no invented subdivision totals',()=>{
 const state=fixture('rdl','deleted-exercise');state.upgrade.weekStartsOn=0;
 const before=structuredClone(state),facts=muscleFacts(state,date),filter=recordedRegionFilter(state,date);
 assert.equal(filter(mesh('biceps_femoris_long','Hamstrings')),true);assert.equal(filter(mesh('biceps_femoris_short','Hamstrings')),false);
 assert.deepEqual(facts.counts,muscleSets(state,date));assert.equal(facts.weeks.length,6);assert.deepEqual(state,before);
 assert.match(muscleInformationView(state,'Hamstrings'),/One training total for the whole group, including both sides/);
 const view=muscleMapView(state);assert.match(view,/data-anatomy-model="B"/);for(const muscle of MUSCLES)assert(view.includes('value="'+muscle+'"'));assert(!view.includes('<svg'),'Atlas is created only if 3D fails');
});

test('familiar anatomy groups preserve all canonical categories and do not expose tiny mesh selections',()=>{
 const state=fixture('bench');assert.deepEqual(Object.keys(ANATOMY_GROUPS),MUSCLES);
 for(const [muscle,group] of Object.entries(ANATOMY_GROUPS)){
  const view=muscleInformationView(state,muscle,{id:'small-left-mesh',label:'Unnecessary subdivision name'});
  assert(view.includes('<h2>'+group.label+'</h2>'));assert(view.includes(group.description));assert(!view.includes('Unnecessary subdivision name'));
  assert.match(view,/Selected · Both sides/);
 }
 const view=muscleMapView(state);assert.match(view,/value="Adductors"[^>]*>Inner thighs/);assert.match(view,/value="Obliques"[^>]*>Side abs/);
 assert.equal((view.match(/<option value="/g)||[]).length,MUSCLES.length+3,'only existing groups, empty choice and the two training filters');
 assert(!/data-anatomy-(reset|zoom|view)=?\b/.test(view),'camera toolbars and angle buttons are absent');
});
