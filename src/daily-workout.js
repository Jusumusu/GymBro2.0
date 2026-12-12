import {calendarDate,addDays} from './calendar.js';
import {blockWeek} from './advanced-data.js';
import {createPlanIdentityResolver} from './workout-plan-identity.js';
import {isAmbiguousOccurrenceId} from './recurrence.js';

const DAY_MS=86400000;
const DAY_NAMES=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DAY_LABELS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const compare=(a,b)=>a<b?-1:a>b?1:0;
const daysBetween=(a,b)=>Math.round((calendarDate(b)-calendarDate(a))/DAY_MS);
const isDate=value=>{try{calendarDate(value);return true;}catch{return false;}};

// The caller supplies the day: no wall clock, storage, network or writes are used.
function localDay(value){
 if(value instanceof Date){
  if(!Number.isFinite(value.getTime()))throw Error('Choose a valid local calendar date.');
  value=`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
 }
 calendarDate(value);return value;
}

function historyFor(state,date,plans){
 const ids=new Set(),resolvePlan=createPlanIdentityResolver(plans.values());
 return (state.sessions||[]).filter(s=>{
  if(ids.has(s.id)||!isDate(s.date)||s.date>date)return false;
  ids.add(s.id);return true;
 }).map(s=>{const planId=resolvePlan(s);return {id:s.id,date:s.date,planId:plans.has(planId)?planId:null,startedAt:s.startedAt||0,occurrenceId:s.scheduledOccurrenceId||null,blockId:s.blockContext?.blockId||null};})
  .sort((a,b)=>compare(a.date,b.date)||a.startedAt-b.startedAt||compare(a.id,b.id));
}

const withinRule=(rule,date)=>date>=rule.startDate&&(!rule.endDate||date<=rule.endDate)&&(!rule.stoppedFrom||date<rule.stoppedFrom);

// Keep source kind separate from IDs. Arbitrary user IDs may contain "one:" or "@";
// combining those into a Map key can overwrite a different calendar occurrence.
function scheduleFor(state,date){
 const upgrade=state.upgrade||{},items=[],moved=[];
 for(const item of upgrade.schedule||[])if(item.date===date)items.push({...item,kind:'single',sourceId:item.id,occurrenceId:'one:'+item.id,status:item.canceled?'canceled':item.status,originalDate:item.date});
 const exceptions=new Map((upgrade.scheduleExceptions||[]).map(x=>[JSON.stringify([x.seriesId,x.originalDate]),x]));
 const relevant=new Map();
 for(const exception of upgrade.scheduleExceptions||[])if(exception.date===date||exception.originalDate===date){if(!relevant.has(exception.seriesId))relevant.set(exception.seriesId,[]);relevant.get(exception.seriesId).push(exception);}
 const generated=new Map();
 for(const rule of upgrade.recurring||[]){
  const seriesId=rule.seriesKey||rule.id;
  const originals=new Set();
  if(withinRule(rule,date)&&rule.weekdays.includes(calendarDate(date).getUTCDay()))originals.add(date);
  for(const exception of relevant.get(seriesId)||[])if(withinRule(rule,exception.originalDate))originals.add(exception.originalDate);
  for(const originalDate of originals){
   const exception=exceptions.get(JSON.stringify([seriesId,originalDate]));
   if(!rule.weekdays.includes(calendarDate(originalDate).getUTCDay())&&!exception)continue;
   const item={...rule,date:originalDate,status:'planned',...exception,kind:'recurring',sourceId:rule.id,seriesId,originalDate,occurrenceId:seriesId+'@'+originalDate};
   generated.set(JSON.stringify([seriesId,originalDate]),item);
  }
 }
 for(const item of generated.values()){
  if(item.date===date)items.push(item);
  else if(item.originalDate===date)moved.push(item);
 }
 items.sort((a,b)=>compare(a.time||'',b.time||'')||compare(a.kind,b.kind)||compare(a.occurrenceId,b.occurrenceId)||compare(a.sourceId,b.sourceId));
 return {items,moved};
}

function weekdayPattern(history,date,allowed){
 const weekday=calendarDate(date).getUTCDay(),start=addDays(date,-56),byDate=new Map();
 for(const item of history)if(item.date>=start&&item.date<date&&calendarDate(item.date).getUTCDay()===weekday){
  if(!byDate.has(item.date))byDate.set(item.date,new Set());
  byDate.get(item.date).add(item.planId&&allowed.has(item.planId)?item.planId:null);
 }
 const observations=[...byDate].sort(([a],[b])=>compare(a,b));
 if(observations.length<3)return null;
 const scores=new Map();let total=0;
 for(const [day,planIds] of observations){
  const weight=2**(-daysBetween(day,date)/14)/planIds.size;
  total+=weight*planIds.size;
  for(const planId of planIds){
   if(planId===null)continue;
   const score=scores.get(planId)||{planId,count:0,weight:0,dates:[]};
   score.count++;score.weight+=weight;score.dates.push(day);scores.set(planId,score);
  }
 }
 const winner=[...scores.values()].sort((a,b)=>b.weight-a.weight||b.count-a.count||compare(a.planId,b.planId))[0];
 if(!winner)return null;
 const recent=observations.slice(-3).filter(([,plans])=>plans.has(winner.planId)).length;
 if(winner.count<3||winner.count/observations.length<.5||winner.weight/total<.7||recent<2||daysBetween(winner.dates.at(-1),date)>21||daysBetween(winner.dates[0],winner.dates.at(-1))<14)return null;
 return {planId:winner.planId,evidence:{weekday:DAY_NAMES[weekday],matchingDates:winner.dates,observedDates:observations.map(([day])=>day),lookbackDays:56}};
}

function recentRotation(history,date,allowed){
 const start=addDays(date,-56),days=new Map();
 for(const item of history)if(item.date>=start&&item.date<date){
  if(!days.has(item.date))days.set(item.date,new Set());
  days.get(item.date).add(item.planId&&allowed.has(item.planId)?item.planId:null);
 }
 // Unknown plans or multiple different workouts on one day break the sequence.
 // Dropping them would manufacture a cleaner rotation than was actually logged.
 let sequence=[];
 for(const [day,ids] of days){if(ids.size!==1||ids.has(null))sequence=[];else sequence.push({date:day,planId:[...ids][0]});}
 sequence=sequence.slice(-18);
 if(sequence.length<6||daysBetween(sequence.at(-1).date,date)>14)return null;
 for(let length=2;length<=6;length++){
  const count=length*Math.max(2,Math.ceil(6/length));
  if(sequence.length<count)continue;
  const sample=sequence.slice(-count),cycle=sample.slice(0,length).map(x=>x.planId);
  if(new Set(cycle).size<2||sample.some((item,i)=>item.planId!==cycle[i%length]))continue;
  return {planId:cycle[0],evidence:{cycle,matchingDates:sample.map(x=>x.date),lastPlanId:sample.at(-1).planId}};
 }
 return null;
}

function routineRest(history,date){
 const start=addDays(date,-28),dates=[...new Set(history.filter(x=>x.date>=start&&x.date<date).map(x=>x.date))];
 if(dates.length<6||daysBetween(dates[0],dates.at(-1))<21||daysBetween(dates.at(-1),date)>7)return null;
 const weekday=calendarDate(date).getUTCDay(),counts=new Map();
 for(const day of dates){const key=calendarDate(day).getUTCDay();counts.set(key,(counts.get(key)||0)+1);}
 const regular=[...counts].filter(([,count])=>count>=3);
 if(!counts.has(weekday)&&regular.length>=1&&regular.length<=4&&regular.reduce((n,[,count])=>n+count,0)/dates.length>=.8)return {kind:'weekday',observedDates:dates};
 const gaps=dates.slice(1).map((day,i)=>daysBetween(dates[i],day)).slice(-5),frequencies=new Map();
 for(const gap of gaps)frequencies.set(gap,(frequencies.get(gap)||0)+1);
 const common=[...frequencies].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];
 if(common&&common[0]>=2&&common[0]<=7&&common[1]>=4&&daysBetween(dates.at(-1),date)<common[0])return {kind:'spacing',observedDates:dates,gaps,usualGapDays:common[0]};
 return null;
}

/**
 * Advisory, local daily workout selection. Pass a local YYYY-MM-DD (preferred)
 * or a Date whose local getters specify the requested day. Does not start,
 * change, migrate or persist anything. See docs/smart-progression/DAILY.md.
 */
export function recommendDailyWorkout(state,date,{selectedPlanId}={}){
 date=localDay(date);
 const plans=new Map((state.plans||[]).map(p=>[p.id,p])),history=historyFor(state,date,plans),today=history.filter(s=>s.date===date),weekday=calendarDate(date).getUTCDay();
 const result=(status,source,reason,fields={})=>({date,status,planId:null,source,reason,occurrenceId:null,draftId:null,blockId:null,evidence:{},...fields});
 const suggestion=(planId,source,reason,fields={})=>result('suggested',source,reason,{planId,...fields});
 if(state.draft)return result('resume','draft','Continue your in-progress workout.',{planId:plans.has(state.draft.planId)?state.draft.planId:null,draftId:state.draft.id,evidence:{draftDate:state.draft.date,savedPlanAvailable:plans.has(state.draft.planId)}});

 const stored=state.upgrade?.dailyWorkout?.selection;
 const selected=selectedPlanId===undefined?(stored?.date===date?stored.planId:null):selectedPlanId;
 const completedPlans=new Set(today.map(s=>s.planId).filter(Boolean));
 if(plans.has(selected)&&!completedPlans.has(selected))return suggestion(selected,'selection','Selected for today.',{evidence:{selection:selectedPlanId===undefined?'saved':'caller'}});

 const {items,moved}=scheduleFor(state,date);
 const keyCounts=new Map();
 for(const item of items)keyCounts.set(item.occurrenceId,(keyCounts.get(item.occurrenceId)||0)+1);
 const linkedOccurrences=new Set(history.map(s=>s.occurrenceId).filter(Boolean)),unlinkedPlans=new Set(today.filter(s=>!s.occurrenceId).map(s=>s.planId).filter(Boolean));
 const completed=item=>{
  // An ambiguous legacy occurrence key cannot identify which source completed.
  if(keyCounts.get(item.occurrenceId)===1&&!isAmbiguousOccurrenceId(state,item.occurrenceId)&&linkedOccurrences.has(item.occurrenceId))return true;
  return unlinkedPlans.has(item.planId);
 };
 const pending=items.filter(item=>item.status==='planned'&&!completed(item)&&!completedPlans.has(item.planId)&&plans.has(item.planId));
 if(pending.length){
  const item=pending[0];
  return suggestion(item.planId,'schedule','Scheduled for today.',{occurrenceId:item.occurrenceId,evidence:{kind:item.kind,sourceId:item.sourceId,seriesId:item.seriesId||null,originalDate:item.originalDate,time:item.time||null,pendingCount:pending.length}});
 }
 if(today.length||items.some(completed))return result('completed','completed',"Today's workout is recorded. Choose another if you want.",{evidence:{sessionIds:today.map(s=>s.id),completedPlanIds:[...completedPlans]}});
 const inactive=items.filter(item=>['skipped','canceled'].includes(item.status));
 if(inactive.length||moved.length)return result('rest','schedule','No pending workout from today’s schedule.',{evidence:{skipped:inactive.filter(x=>x.status==='skipped').map(x=>x.occurrenceId),canceled:inactive.filter(x=>x.status==='canceled').map(x=>x.occurrenceId),moved:moved.map(x=>({occurrenceId:x.occurrenceId,date:x.date}))}});

 const preferred=(state.profile?.trainingDays||[]).filter(day=>DAY_NAMES.includes(day));
 if(preferred.length&&!preferred.includes(DAY_NAMES[weekday]))return result('rest','preference','Outside your preferred training days.',{evidence:{preferredDays:[...new Set(preferred)]}});
 const blocks=state.upgrade?.advanced?.blocks||[];
 for(const block of blocks){
  if(block.status!=='active')continue;
  const week=blockWeek(block,date);if(week===null)continue;
  const members=new Map(block.planIds.filter(id=>plans.has(id)).map(id=>[id,plans.get(id)]));
  if(!members.size)continue;
  const matchingDays=[...members.values()].filter(plan=>plan.suggestedDays?.includes(DAY_NAMES[weekday]));
  const pattern=weekdayPattern(history,date,members),rotation=recentRotation(history.filter(s=>s.date>=block.startDate),date,members);
  const planId=matchingDays.length===1?matchingDays[0].id:pattern?.planId||rotation?.planId||members.keys().next().value;
  const selection=matchingDays.length===1?'suggested-day':pattern?'weekday':rotation?'rotation':'first-member';
  return suggestion(planId,'block','From your current training block.',{blockId:block.id,evidence:{week,selection,planIds:[...members.keys()],...(selection==='weekday'?pattern.evidence:selection==='rotation'?rotation.evidence:{})}});
 }
 const rest=routineRest(history,date);
 if(rest)return result('rest','routine',rest.kind==='weekday'?'Usually a day without a recorded workout.':'Your recent routine usually spaces workouts apart.',{evidence:rest});
 const pattern=weekdayPattern(history,date,plans);
 if(pattern)return suggestion(pattern.planId,'weekday',`Usually your ${DAY_LABELS[weekday]} workout.`,{evidence:pattern.evidence});
 const rotation=recentRotation(history,date,plans);
 if(rotation)return suggestion(rotation.planId,'rotation','Based on your recent workout rotation.',{evidence:rotation.evidence});
 const first=plans.keys().next().value;
 if(first===undefined)return result('empty','fallback','Create a saved workout or choose your movements.');
 return suggestion(first,'fallback','A saved workout, whenever you are ready.',{evidence:{historyDays:new Set(history.map(s=>s.date)).size,...(items.some(x=>x.status==='planned'&&!plans.has(x.planId))?{unavailablePlanIds:[...new Set(items.filter(x=>x.status==='planned'&&!plans.has(x.planId)).map(x=>x.planId))]}:{})}});
}
