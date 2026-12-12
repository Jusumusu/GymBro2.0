import {calendarDate} from './calendar.js';

// These are stored preferences, not recommendations or historical exercise data.
export const SMART_PREFERENCE_LIMITS=Object.freeze({exerciseFlags:2000,pathways:2000,dismissals:2000,idLength:100,edgeIdLength:200});
export const variationProgressionDefaults=()=>({version:1,enabled:false,exercises:{},pathways:{},dismissals:[]});
export const dailyWorkoutDefaults=()=>({selection:null});

const reserved=new Set(['__proto__','prototype','constructor']);
const invalid=()=>{throw Error('Invalid smart workout preferences. No records were changed.');};
const identifier=(value,max=SMART_PREFERENCE_LIMITS.idLength)=>typeof value==='string'&&value.length>0&&value.length<=max&&value.trim()===value&&!/[\u0000-\u001f\u007f]/.test(value)&&!reserved.has(value);
function record(value,max){
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))invalid();
 const keys=Reflect.ownKeys(value);
 if(keys.length>max)invalid();
 for(const key of keys){const descriptor=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||reserved.has(key)||!descriptor.enumerable||!Object.hasOwn(descriptor,'value'))invalid();}
 return keys;
}
function fields(value,names){const keys=record(value,names.length);if(keys.length!==names.length||names.some(name=>!Object.hasOwn(value,name)))invalid();}
function calendar(value){try{calendarDate(value);}catch{invalid();}}
function list(value,max){
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>max||Reflect.ownKeys(value).length!==value.length+1)invalid();
 for(let i=0;i<value.length;i++){const descriptor=Object.getOwnPropertyDescriptor(value,String(i));if(!descriptor||!descriptor.enumerable||!Object.hasOwn(descriptor,'value'))invalid();}
}

export function validateVariationProgression(value){
 fields(value,['version','enabled','exercises','pathways','dismissals']);
 if(value.version!==1)throw Error('Unsupported exercise variation preferences version. No records were changed.');
 if(typeof value.enabled!=='boolean')invalid();
 for(const id of record(value.exercises,SMART_PREFERENCE_LIMITS.exerciseFlags))if(!identifier(id)||typeof value.exercises[id]!=='boolean')invalid();
 for(const id of record(value.pathways,SMART_PREFERENCE_LIMITS.pathways))if(!identifier(id)||!identifier(value.pathways[id],SMART_PREFERENCE_LIMITS.edgeIdLength))invalid();
 list(value.dismissals,SMART_PREFERENCE_LIMITS.dismissals);
 const ids=new Set();
 for(const dismissal of value.dismissals){fields(dismissal,['id','until']);if(!identifier(dismissal.id,SMART_PREFERENCE_LIMITS.edgeIdLength)||ids.has(dismissal.id))invalid();ids.add(dismissal.id);if(dismissal.until!==null)calendar(dismissal.until);}
}

export function validateDailyWorkout(value){
 fields(value,['selection']);
 if(value.selection!==null){fields(value.selection,['date','planId']);calendar(value.selection.date);if(!identifier(value.selection.planId))invalid();}
}

// Inspect descriptors before reading values so imported accessors and inherited
// preferences cannot masquerade as ordinary stored data.
function preference(upgrade,key){
 if(upgrade===undefined||upgrade===null)return undefined;
 const descriptor=Object.getOwnPropertyDescriptor(upgrade,key);
 if(!descriptor){if(key in upgrade)invalid();return undefined;}
 if(!descriptor.enumerable||!Object.hasOwn(descriptor,'value')||descriptor.value===undefined)invalid();
 return descriptor.value;
}

export function validateSmartPreferences(upgrade){
 const variation=preference(upgrade,'variationProgression'),daily=preference(upgrade,'dailyWorkout');
 if(variation!==undefined)validateVariationProgression(variation);
 if(daily!==undefined)validateDailyWorkout(daily);
}

export function migrateSmartPreferences(upgrade){
 validateSmartPreferences(upgrade);
 const variation=preference(upgrade,'variationProgression'),daily=preference(upgrade,'dailyWorkout');
 return {
  variationProgression:variation===undefined?variationProgressionDefaults():{...variation,exercises:{...variation.exercises},pathways:{...variation.pathways},dismissals:variation.dismissals.map(item=>({...item}))},
  dailyWorkout:daily===undefined?dailyWorkoutDefaults():{selection:daily.selection===null?null:{...daily.selection}}
 };
}
