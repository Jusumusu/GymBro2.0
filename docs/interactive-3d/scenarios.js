import {muscleSets,muscleDistribution} from '../../src/analytics.js';
import {EXERCISES} from '../../src/exercises.js';

// Explicit synthetic recordings, recalculated through the production engine.
// The gallery never opens a database or writes to an application journal.
export const ANATOMY_SCENARIOS=Object.freeze([
 {id:'none',label:'No recorded work',exerciseIds:[],note:'An untrained body stays neutral; selection is separate from activity.'},
 {id:'squat',label:'Squat · quads & glutes',exerciseIds:['squat'],note:'Quads are direct; glutes and adductors are secondary. The current squat model does not infer hamstring training.'},
 {id:'bench',label:'Bench · chest & triceps',exerciseIds:['bench'],note:'Chest is direct; triceps and anterior shoulder involvement use the existing weighted secondary classification.'},
 {id:'row',label:'Row · back & biceps',exerciseIds:['row'],note:'Back is an aggregate classification; individual trapezius or lat training totals cannot be reconstructed from it.'},
 {id:'shrug',label:'Shrug · back / traps',exerciseIds:['gb-db-shrug'],note:'The recorded shrug targets canonical Back. Named trapezius geometry remains selectable, but its history is the shared Back total.'},
 {id:'hinge',label:'RDL · hamstrings & glutes',exerciseIds:['rdl'],note:'Unlike the squat model, the Romanian deadlift directly targets hamstrings, with high secondary glute involvement.'}
].map(scenario=>Object.freeze({...scenario,exerciseIds:Object.freeze(scenario.exerciseIds)})));

export function anatomyScenario(id='squat'){
 const scenario=ANATOMY_SCENARIOS.find(item=>item.id===id)||ANATOMY_SCENARIOS[0],date='2026-11-26';
 const state={customExercises:[],upgrade:{weekStartsOn:1},sessions:[{date,exercises:scenario.exerciseIds.map(exerciseId=>({exerciseId,entries:Array.from({length:3},(_,i)=>({id:'demo-'+i,kg:40,reps:8,type:'working',done:true}))}))}]};
 return {...scenario,exercises:scenario.exerciseIds.map(exerciseId=>EXERCISES.find(exercise=>exercise.id===exerciseId)?.name),counts:muscleSets(state,date),distribution:muscleDistribution(state,date)};
}
