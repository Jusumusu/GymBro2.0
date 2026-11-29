import {muscleLabel} from './muscle-contributions.js';

// Presentation names only. These keys retain the existing training categories;
// the original anatomical meshes and contribution totals are never combined.
export const ANATOMY_GROUPS=Object.freeze({
 Chest:{label:'Chest',description:'The chest muscles, including the upper and lower portions of the pecs.'},
 Back:{label:'Back',description:'The lats, traps and other upper- and mid-back muscles. Lower back is a separate group.'},
 Quads:{label:'Quads',description:'The four quadriceps muscles at the front of each thigh.'},
 Hamstrings:{label:'Hamstrings',description:'The muscles along the back of each thigh.'},
 Glutes:{label:'Glutes',description:'The large glute muscles and the smaller glute muscles at the sides of the hips.'},
 Shoulders:{label:'Shoulders',description:'The front, side and rear portions of the deltoids.'},
 Biceps:{label:'Biceps',description:'The biceps and nearby brachialis at the front of the upper arms, which help bend the elbows.'},
 Triceps:{label:'Triceps',description:'All three portions of the triceps at the back of each upper arm.'},
 Calves:{label:'Calves',description:'The larger surface calf muscles and the deeper soleus in the lower legs.'},
 Core:{label:'Abs',description:'The front abdominal muscles and the deeper transverse abdominals. Side abs are a separate group.'},
 Adductors:{label:'Inner thighs',description:'The adductor muscles along the inner thighs, which help bring the legs together.'},
 'Spinal erectors':{label:'Lower back',description:'The muscles supporting the spine, grouped under your existing lower-back training category.'},
 Forearms:{label:'Forearms',description:'The smaller forearm muscles that move the wrists, fingers and forearms, grouped together.'},
 Obliques:{label:'Side abs',description:'The internal and external obliques along the sides of the abdomen.'}
});
export const anatomyGroupLabel=muscle=>ANATOMY_GROUPS[muscle]?.label||muscleLabel(muscle);
export const anatomyGroupDescription=muscle=>ANATOMY_GROUPS[muscle]?.description||'';
