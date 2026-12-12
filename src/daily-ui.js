import {blockPlan} from './advanced-data.js';
import {recommendDailyWorkout} from './daily-workout.js';
import {createPlanIdentityResolver} from './workout-plan-identity.js';
import {isAmbiguousOccurrenceId} from './recurrence.js';
import {today} from './model.js';
import {esc,button} from './ui.js';

const sourceLabels={draft:'In progress',selection:'Your choice',schedule:'Scheduled',block:'Training block',weekday:'Your routine',rotation:'Your rotation',fallback:'Saved workout',completed:'Recorded today',preference:'Your preferences',routine:'Your routine'};
const planMetadata=plan=>{
 if(!plan)return '';
 const sets=plan.exercises.reduce((count,exercise)=>count+(exercise.entries?exercise.entries.length:exercise.sets||0),0);
 return `${plan.exercises.length} exercise${plan.exercises.length===1?'':'s'} · ${sets} ${plan.exercises.some(exercise=>exercise.entries)?'sets':'working sets'}`;
};
const attrs=(date,planId)=>`data-date="${esc(date)}"${planId?` data-plan="${esc(planId)}"`:''}`;

// Read-only display model. The recommendation remains the authoritative source;
// neither presentation choices nor opening a dialog can change a workout.
export function dailyWorkoutModel(state,{date=today(),selectedPlanId}={}){
 const recommendation=recommendDailyWorkout(state,date,{selectedPlanId});
 const plan=state.plans.find(item=>item.id===recommendation.planId)||null;
 const stored=state.upgrade?.dailyWorkout?.selection;
 const savedSelection=stored?.date===recommendation.date&&state.plans.some(item=>item.id===stored.planId)?{...stored}:null;
 const draft=recommendation.status==='resume'?state.draft:null;
 const prepared=plan&&!draft?blockPlan(state,plan,recommendation.date):null;
 return {
  recommendation,
  plan:plan?structuredClone(plan):null,
  draft:draft?structuredClone(draft):null,
  name:draft?.name||plan?.name||null,
  metadata:planMetadata(draft||prepared?.plan),
  blockContext:structuredClone(draft?.blockContext||prepared?.context||null),
  sourceLabel:(recommendation.source==='schedule'&&recommendation.evidence.time?recommendation.evidence.time+' · ':'')+(recommendation.source==='schedule'&&recommendation.status==='rest'?'Your schedule':sourceLabels[recommendation.source]),
  savedSelection,
  pinned:!!savedSelection&&savedSelection.planId===recommendation.planId
 };
}

/** Re-evaluate an explicit home-card start inside the app's commit queue. */
export function dailyStartSelection(state,{date=today(),selectedPlanId,expectedPlanId,expectedDate}={}){
 const recommendation=recommendDailyWorkout(state,date,{selectedPlanId});
 if(typeof expectedDate!=='string'||expectedDate!==recommendation.date)throw Error('The day changed. Review today’s workout before starting.');
 if(recommendation.status==='resume')throw Error('A workout is already in progress. Resume it before starting another.');
 if(recommendation.status!=='suggested'||typeof expectedPlanId!=='string'||recommendation.planId!==expectedPlanId)throw Error('Today’s suggestion changed. Review the current workout before starting.');
 const plan=state.plans.find(item=>item.id===recommendation.planId);
 if(!plan)throw Error('This saved workout is no longer available. Choose another workout.');
 const scheduled=recommendation.source==='schedule';
 const ambiguousSchedule=scheduled&&isAmbiguousOccurrenceId(state,recommendation.occurrenceId);
 return {
  recommendation,
  plan:structuredClone(plan),
  planId:plan.id,
  blockId:recommendation.blockId,
  scheduledOccurrenceId:scheduled&&!ambiguousSchedule?recommendation.occurrenceId:null,
  ambiguousSchedule:!!ambiguousSchedule,
  schedule:scheduled?{
   kind:recommendation.evidence.kind,sourceId:recommendation.evidence.sourceId,
   occurrenceId:recommendation.occurrenceId,originalDate:recommendation.evidence.originalDate,
   seriesId:recommendation.evidence.seriesId,time:recommendation.evidence.time
  }:null
 };
}

export function dailyRecommendationView(state,{date=today(),selectedPlanId,declined=false}={}){
 const model=dailyWorkoutModel(state,{date,selectedPlanId}),r=model.recommendation,a=attrs(r.date,r.planId);
 if(declined&&r.status==='suggested')return `<section class="daily-workout daily-workout-declined" data-daily-workout data-date="${esc(r.date)}" data-status="declined"><div class="daily-workout-card"><p class="daily-workout-eyebrow">FOR TODAY</p><h2>Your workouts are here when you’re ready.</h2><p class="daily-workout-reason">Suggestion hidden for this visit. Your plans and routine are unchanged.</p>${button('Show suggestion','daily-restore','secondary',attrs(r.date))}</div></section>`;
 const titles={completed:'Today’s workout is recorded.',rest:'Take today at your pace.',empty:'Make room for your next workout.'};
 const name=model.name||titles[r.status]||'Your next workout';
 let primary='';
 if(r.status==='suggested')primary=button('Start workout','daily-start','primary',a);
 else if(r.status==='resume')primary=button('Resume workout','daily-resume','primary',attrs(r.date));
 else if(r.status==='empty')primary=button('Start empty workout','start-empty','primary');
 else primary=button('Choose a workout','daily-choose','secondary',attrs(r.date));
 const secondary=r.status==='resume'?`${button('Why this?','daily-why','quiet',attrs(r.date))}`:r.status==='empty'?`<a class="quiet daily-workout-link" href="#programs">Create a program</a>${button('Why this?','daily-why','quiet',attrs(r.date))}`:`${r.status==='suggested'?button('Choose another','daily-choose','quiet',attrs(r.date)):''}${button('Why this?','daily-why','quiet',attrs(r.date))}${r.status==='suggested'?button('Not now','daily-decline','quiet',attrs(r.date)):''}`;
 let pin='';
 if(model.pinned)pin=`<div class="daily-workout-pin"><span>Selected for today.</span>${button('Clear choice','daily-clear','quiet',attrs(r.date))}</div>`;
 else if(model.savedSelection)pin=`<div class="daily-workout-pin"><span>Saved for today: ${esc(state.plans.find(plan=>plan.id===model.savedSelection.planId)?.name||'Workout')}.</span>${r.status==='suggested'?button('Keep this choice instead','daily-pin','quiet',a):''}${button('Clear choice','daily-clear','quiet',attrs(r.date))}</div>`;
 else if(r.status==='suggested')pin=`<div class="daily-workout-pin">${button('Keep this choice for today','daily-pin','quiet',a)}</div>`;
 return `<section class="daily-workout" data-daily-workout data-date="${esc(r.date)}" data-status="${r.status}" data-source="${r.source}"><article class="daily-workout-card"><header><p class="daily-workout-eyebrow">${r.status==='resume'?'YOUR CURRENT WORKOUT':r.status==='suggested'?"TODAY’S PICK":'FOR TODAY'}</p></header><span class="daily-workout-source">${esc(model.sourceLabel)}</span><h2>${esc(name)}</h2><p class="daily-workout-reason">${esc(r.reason)}</p>${model.metadata?`<p class="daily-workout-metadata">${esc(model.metadata)}</p>`:''}<div class="daily-workout-primary">${primary}</div><div class="daily-workout-secondary">${secondary}</div></article>${pin}</section>`;
}

export function dailyPlanPicker(state,{date=today(),selectedPlanId}={}){
 const model=dailyWorkoutModel(state,{date,selectedPlanId}),resolve=createPlanIdentityResolver(state.plans);
 const completed=new Set(state.sessions.filter(item=>item.date===model.recommendation.date).map(resolve).filter(Boolean));
 return `<div class="daily-workout-dialog"><p>Choosing a saved workout updates today’s suggestion only; it does not start a workout or change your schedule. The separate Start empty action begins a new session without a saved plan.</p><div class="daily-workout-plan-list">${state.plans.length?state.plans.map(plan=>button(`<span><strong>${esc(plan.name)}</strong><small>${esc(planMetadata(blockPlan(state,plan,model.recommendation.date).plan))}${completed.has(plan.id)?' · Completed today':''}</small></span><span class="daily-workout-plan-state">${completed.has(plan.id)?'Recorded':plan.id===model.recommendation.planId?'Current':''}</span>`,'daily-select','daily-workout-plan',`${attrs(model.recommendation.date,plan.id)} aria-pressed="${plan.id===model.recommendation.planId}"${completed.has(plan.id)?' disabled':''}`)).join(''):'<p class="muted">No saved workouts yet.</p>'}</div><p class="muted">Completed plans are not suggested again today. Programs remains available if you deliberately want additional training.</p><div class="actions">${button('Start an empty workout','start-empty','secondary')}<a class="secondary daily-workout-link" href="#programs" data-action="close">Browse programs</a>${button('Cancel','close','quiet')}</div></div>`;
}

function explanation(state,r){
 if(r.source==='draft')return 'An unfinished workout is already saved on this device. Continue it before starting another workout; a saved plan may have changed or been removed since it began.';
 if(r.source==='selection')return 'You explicitly selected this saved workout for this local date. Clear the choice to return to the automatic suggestion. Selecting does not start a workout.';
 if(r.source==='schedule')return r.status==='rest'?'Today’s schedule has no pending workout because its entries were skipped, canceled or moved. A weaker habit suggestion does not recreate that declined session; you can still explicitly choose another workout.':'An active workout is scheduled for this local date. Explicit schedules take priority over inferred habits; starting remains your choice.';
 if(r.source==='block')return 'This workout belongs to your current active training block. The suggestion respects its surviving saved plans and any recorded day or rotation pattern; it does not invent a dated workout sequence.';
 if(r.source==='weekday')return 'Repeated completed workouts on this day of the week support this suggestion. Recent observations have more influence, so a sustained change in routine can change the suggestion.';
 if(r.source==='rotation')return 'Several recent workouts repeat a consistent saved-plan rotation. This suggests the next plan in that observed sequence; you can choose a different one.';
 if(r.source==='preference')return 'This date falls outside your preferred training days. You can still explicitly choose any available workout; this is not a recovery assessment.';
 if(r.source==='routine')return 'Your recent local history usually leaves this day open or spaces workouts farther apart. This is a routine hint, not a recovery assessment; you can choose a workout if you prefer.';
 if(r.source==='completed')return 'A completed workout is already recorded for this date. The home screen does not repeatedly prompt the same plan. Programs remains available for deliberate additional training.';
 if(r.status==='empty')return 'There are no saved workouts to recommend. Create a program or start an empty workout and choose your movements.';
 return r.evidence.historyDays===0?'There are no completed workouts to establish a routine yet. This is simply the first saved plan, available whenever you are ready.':'The available history does not establish a strong weekday or rotation pattern. This is a neutral saved-workout fallback, not a prediction.';
}

export function dailyWhyView(state,{date=today(),selectedPlanId}={}){
 const model=dailyWorkoutModel(state,{date,selectedPlanId}),r=model.recommendation,rows=[['Local date',r.date],['Source',model.sourceLabel]];
 if(r.source==='schedule'&&r.evidence.pendingCount>1)rows.push(['Pending scheduled workouts',String(r.evidence.pendingCount)]);
 if(r.source==='block'){
  const block=state.upgrade?.advanced?.blocks?.find(item=>item.id===r.blockId);
  if(block)rows.push(['Training block',block.name]);
  if(r.evidence.week)rows.push(['Block week',String(r.evidence.week)]);
 }
 if(r.source==='rotation'&&r.evidence.cycle)rows.push(['Observed rotation',r.evidence.cycle.map(id=>state.plans.find(item=>item.id===id)?.name||'Removed plan').join(' / ')]);
 if(model.blockContext&&r.source!=='block'){rows.push(['Session targets',model.blockContext.blockName+' · Week '+model.blockContext.week]);}
 const dates=r.evidence.matchingDates||r.evidence.observedDates||[];
 return `<div class="daily-workout-dialog"><p class="daily-workout-explanation">${esc(r.reason)}</p><p>${esc(explanation(state,r))}</p><dl class="daily-workout-evidence">${rows.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>${dates.length?`<section class="daily-workout-observations"><h3>Recorded dates used</h3><div>${dates.map(day=>`<span>${esc(day)}</span>`).join('')}</div></section>`:''}${r.evidence.unavailablePlanIds?.length?'<p class="muted">A scheduled plan is no longer available. Your remaining saved workouts are still available.</p>':''}<p class="muted">Computed from this device’s journal. No cloud service is contacted, and no workout starts or plan changes automatically.</p>${button('Done','close','primary')}</div>`;
}
