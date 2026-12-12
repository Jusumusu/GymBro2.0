// Stable plan IDs are authoritative, including references to removed plans.
// Original imports can omit an ID; a name alone is never enough to attach one.
function snapshotKey(record){
 if(typeof record.name!=='string'||!record.name||!Array.isArray(record.exercises)||!record.exercises.length)return null;
 if(record.exercises.some(e=>typeof e.exerciseId!=='string'||!e.exerciseId||![e.sets,e.min,e.max].every(Number.isFinite)))return null;
 return JSON.stringify([record.name,record.exercises.map(e=>[e.exerciseId,e.sets,e.min,e.max])]);
}

export function createPlanIdentityResolver(plans=[]){
 const legacy=new Map();
 for(const plan of plans){const key=snapshotKey(plan);if(key!==null)legacy.set(key,legacy.has(key)?null:plan.id);}
 return session=>{
  if(session.planId!==null&&session.planId!==undefined)return session.planId;
  const key=snapshotKey(session);return key===null?null:legacy.get(key)??null;
 };
}
