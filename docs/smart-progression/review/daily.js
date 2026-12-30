import {recommendDailyWorkout} from './runtime/daily-workout.js';
import {addDays,calendarDate} from './runtime/calendar.js';
import {initialState} from './runtime/model.js';
import {migrateState} from './runtime/extensions.js';
import {createBlock} from './runtime/advanced-data.js';

export const concepts=[
 {id:'a',title:'Inline Lead',summary:'A useful suggestion woven into your day.',advantage:'The workout and one clear action lead a very compact, open home screen.',tradeoff:'Schedule and explanation details live behind a small “Why this?” action.'},
 {id:'b',title:'Quiet Workout Card',summary:'One modest card, with the reason in view.',advantage:'Workout, source and an easy override sit together without taking over the home screen.',tradeoff:'The card adds a visible boundary around the recommendation.',recommended:true},
 {id:'c',title:'Calendar First',summary:'Your next workout in the context of the week.',advantage:'A day strip and small timeline make schedules, completed work and open days easy to distinguish.',tradeoff:'The calendar context needs more space than the other two concepts.'}
];
const DATE='2026-12-09';
const scenarios=[['schedule','D · Scheduled today'],['weekday','A · Consistent weekdays'],['irregular','B · Irregular training'],['rotation','C · Several-plan rotation'],['completed','E · Workout completed'],['new','F · New journal'],['changing','G · Changing habits'],['block','H · Current training block'],['rest','Preferred day off']];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,action,cls='quiet',attributes='')=>`<button type="button" class="${cls}" data-demo-action="${action}" ${attributes}>${label}</button>`;
const arrow='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12 12 4M4 4h8v8"/></svg>';
const check='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m3 8 3 3 7-7"/></svg>';
const dateLabel=date=>calendarDate(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});

function record(state,planId,date){
 const plan=state.plans.find(p=>p.id===planId),id='fictional-session-'+state.sessions.length,startedAt=Date.parse(date+'T17:00:00Z');
 const session={id,planId,name:plan.name,date,startedAt,finishedAt:startedAt+2700000,notes:'Fictional design review data',readiness:null,exercises:plan.exercises.map((e,i)=>({...e,id:id+'-exercise-'+i,notes:'',entries:Array.from({length:e.sets},(_,j)=>({id:id+'-set-'+i+'-'+j,kg:20,reps:8,rir:2,type:'working',done:true}))}))};
 state.sessions.push(session);return session;
}

function journalFor(scenario){
 const state=migrateState(initialState());
 state.profile={name:'Alex Example',goal:'hypertrophy',days:3,minutes:45,experience:'intermediate',unit:'kg',split:'full',incrementKg:2.5,equipment:['barbell','dumbbell'],excluded:[],priorities:[],secondaryGoals:[],trainingDays:[],restrictions:'',auto:true,timer:false,restSeconds:120,targetWeight:null};
 state.plans=['a','b','c'].map((id,i)=>({id:'daily-'+id,name:'Full body '+id.toUpperCase(),exercises:['bench','squat','row'].slice(i%2).concat(i%2?['curl']:[]).map(exerciseId=>({exerciseId,sets:3,min:6,max:10}))}));
 if(['weekday','schedule','completed','rest','block'].includes(scenario))for(let week=0;week<4;week++)for(const [day,id] of [[0,'a'],[2,'b'],[4,'c']])record(state,'daily-'+id,addDays('2026-11-09',week*7+day));
 if(scenario==='irregular')for(const [date,id] of [['2026-11-04','b'],['2026-11-07','c'],['2026-11-12','a'],['2026-11-16','b'],['2026-11-19','a'],['2026-11-24','c'],['2026-11-27','b'],['2026-12-03','a'],['2026-12-06','b']])record(state,'daily-'+id,date);
 if(scenario==='rotation')['a','b','c','a','b','c'].forEach((id,i)=>record(state,'daily-'+id,addDays('2026-11-27',i*2)));
 if(['schedule','completed'].includes(scenario))state.upgrade.recurring=[{id:'daily-wednesday',planId:'daily-c',planName:'Full body C',startDate:'2026-11-01',endDate:null,weekdays:[3],time:'18:00'}];
 if(scenario==='completed')record(state,'daily-c',DATE).scheduledOccurrenceId='daily-wednesday@'+DATE;
 if(scenario==='changing')for(let i=0;i<8;i++)record(state,i<4?'daily-a':'daily-c',addDays('2026-10-14',i*7));
 if(scenario==='block'){
  state.upgrade.advanced.blocks=[createBlock({id:'daily-foundation',name:'Foundation',goal:'hypertrophy',startDate:'2026-11-30',duration:6,planIds:['daily-a','daily-c']},1000)];
  state.plans.find(p=>p.id==='daily-c').suggestedDays=['Wed'];
 }
 if(scenario==='rest')state.profile.trainingDays=['Tue','Thu','Sat'];
 return state;
}

export const createState=()=>({scenario:'schedule',date:DATE,journal:journalFor('schedule'),selectedPlanId:undefined,sheet:null,declined:false,notice:''});
const recommendation=model=>recommendDailyWorkout(model.journal,model.date,{selectedPlanId:model.selectedPlanId});
const planFor=(model,result)=>model.journal.plans.find(p=>p.id===result.planId);
const planMeta=plan=>`${plan.exercises.length} exercises · ${plan.exercises.reduce((n,e)=>n+e.sets,0)} working sets · 45 min`;
function sourceLabel(result){
 return ({schedule:result.evidence.time?result.evidence.time+' · Scheduled':'Scheduled today',selection:'Your choice',block:'Training block',weekday:'Your weekday rhythm',rotation:'Your recent rotation',fallback:'Saved workout',completed:'Recorded today',preference:'Your preferred days',routine:'Your recent rhythm',draft:'In progress'})[result.source]||'Your day';
}
function title(model,result,plan){
 if(model.declined)return 'Make today your own.';
 if(result.status==='completed')return 'Workout recorded.';
 if(result.status==='rest')return 'Today is open.';
 if(result.status==='resume')return plan?.name||'Your workout';
 return plan?.name||'Start with your own plan.';
}
function reason(model,result){return model.declined?'Your saved plans stay ready when you are.':result.reason;}
function primary(model,result){
 if(model.declined||result.status==='rest'||result.status==='completed'||result.status==='empty')return button('Choose a workout','choose','secondary');
 if(result.status==='resume')return button('Continue demo workout '+arrow,'resume','primary');
 return button('Start demo workout '+arrow,'start','primary');
}
function explanation(result){
 const evidence=result.evidence;
 if(result.source==='weekday')return `${evidence.matchingDates.length} completed ${evidence.weekday} workouts support this suggestion. Most recent: ${dateLabel(evidence.matchingDates.at(-1))}.`;
 if(result.source==='schedule')return `${evidence.kind==='recurring'?'A recurring workout':'A one-time workout'} is pending today${evidence.time?' at '+evidence.time:''}. Your explicit schedule comes before learned habits.`;
 if(result.source==='rotation')return `${evidence.matchingDates.length} completed workouts repeat this saved-plan rotation. No weekday habit is assumed.`;
 if(result.source==='block')return `Week ${evidence.week} of Foundation. This workout belongs to your active block${evidence.selection==='suggested-day'?' and has Wednesday as a saved suggested day':''}.`;
 if(result.source==='selection')return 'You selected this saved workout for today. The automatic suggestion stays available when you clear your choice.';
 if(result.source==='completed')return 'A completed workout is already recorded today. Another workout is always your choice; the same plan is not prompted again.';
 if(result.source==='preference')return 'Wednesday is outside the preferred days in this fictional profile. You can still choose any saved workout.';
 if(result.source==='draft')return 'A workout is already open in this review session. Resume or finish it before choosing a new workout.';
 return evidence.historyDays===0?'This journal has no completed workouts yet. This is simply the first saved plan, with no habit prediction.':'This history does not establish a strong weekday or rotation pattern. This is simply the first saved plan.';
}

function weekStrip(model){
 const start=addDays(model.date,-2);
 return `<div class="daily-week-strip" aria-label="Fictional week of 7 December">${['M','T','W','T','F','S','S'].map((label,i)=>{const date=addDays(start,i),done=model.journal.sessions.some(s=>s.date===date);return `<span class="${date===model.date?'is-today':''} ${done?'is-done':''}" ${date===model.date?'aria-current="date"':''} aria-label="${date}${done?', completed':''}"><small>${label}</small><strong>${done?check:Number(date.slice(-2))}</strong></span>`;}).join('')}</div>`;
}
function secondary(model,result){
 return `<div class="daily-secondary">${result.status==='suggested'&&!model.declined?button('Choose another','choose'):''}${button('Why this?','why')}${result.status==='suggested'&&!model.declined?button('Not now','decline'):''}</div>`;
}
function stateNotes(model,result){
 if(result.status==='resume')return `<div class="daily-demo-active"><span>Demo workout is open.</span>${button('Finish demo','finish','quiet')}</div>`;
 const pin=model.journal.upgrade.dailyWorkout?.selection;
 if(pin?.date===model.date)return `<div class="daily-pin-note"><span>Kept for today</span>${button('Clear choice','clear','quiet')}</div>`;
 if(result.status==='suggested'&&!model.declined)return `<div class="daily-pin-note">${button('Keep this choice for today','pin','quiet')}</div>`;
 return '';
}
function toolkit(model){
 return `<section class="daily-toolkit"><header><h3>Your programs</h3><span>${model.journal.plans.length} saved</span></header>${model.journal.plans.map(plan=>button(`<span>${esc(plan.name)}</span><small>${plan.exercises.length} exercises ${arrow}</small>`,'select','daily-program',`data-plan="${esc(plan.id)}"`)).join('')}</section>`;
}
function sheet(model,result){
 if(!model.sheet)return '';
 let heading='',content='';
 if(model.sheet==='scenarios'){
  heading='Try a fictional day';
  content=scenarios.map(([id,label])=>button(`${esc(label)}${id===model.scenario?check:''}`,'scenario-'+id,'daily-sheet-option',`aria-pressed="${id===model.scenario}"`)).join('');
 }else if(model.sheet==='plans'){
  heading='Your workout, your choice';
  content='<p class="muted">Selecting a plan changes the suggestion. Starting remains a separate action.</p>'+model.journal.plans.map(plan=>button(`<span><strong>${esc(plan.name)}</strong><small>${planMeta(plan)}</small></span>${arrow}`,'select','daily-sheet-option',`data-plan="${esc(plan.id)}"`)).join('');
 }else{
  heading='A reason you can see';
  content=`<p class="daily-explanation">${esc(explanation(result))}</p><p class="muted">Local, deterministic suggestions. No cloud service, automatic starts or plan edits.</p>${result.evidence.matchingDates?`<div class="daily-evidence-dates" aria-label="Completed workout dates">${result.evidence.matchingDates.map(date=>`<span>${dateLabel(date)}</span>`).join('')}</div>`:''}`;
 }
 return `<div class="daily-sheet-scrim"><section class="daily-sheet" role="dialog" aria-modal="true" aria-label="${esc(heading)}"><header><h3>${heading}</h3>${button('Close','close','quiet')}</header>${content}<p class="daily-simulation">Fictional review · no journal writes</p></section></div>`;
}

export function view(model,concept){
 const result=recommendation(model),plan=planFor(model,result),isOpen=model.declined||['rest','completed','empty'].includes(result.status),heading=title(model,result,plan);
 const source=model.declined?'Suggestion set aside':concept==='c'&&result.source==='schedule'?'Scheduled today':sourceLabel(result);
 const metadata=plan&&!isOpen?planMeta(plan):result.status==='completed'?'Saved in this fictional journal.':'Choose a workout whenever you want.';
 const top=`<header class="daily-header"><span class="eyebrow">WEDNESDAY · 9 DECEMBER</span>${button('Try a day ▾','scenarios','daily-scenario-trigger','aria-label="Choose a fictional recommendation scenario"')}<h2>Your training,<br>today.</h2></header>`;
 let content='';
 if(concept==='a')content=`<section class="daily-inline"><span class="daily-source">${esc(source)}</span><h3>${esc(heading)}</h3><p class="daily-reason">${esc(reason(model,result))}</p><p class="daily-metadata">${esc(metadata)}</p><div class="daily-main-action">${primary(model,result)}</div>${secondary(model,result)}${stateNotes(model,result)}</section><section class="daily-rhythm"><header><h3>This week</h3><span>${model.journal.sessions.filter(s=>s.date>='2026-12-07'&&s.date<=model.date).length} / 3 sessions</span></header>${weekStrip(model)}<p class="muted">A little consistency. Room for real life.</p></section>`;
 else if(concept==='b')content=`<section class="daily-pick card"><header><span class="eyebrow">${isOpen?'YOUR DAY':'TODAY’S PICK'}</span><span class="daily-marker" aria-hidden="true">${isOpen?check:arrow}</span></header><span class="daily-source">${esc(source)}</span><h3>${esc(heading)}</h3><p class="daily-reason">${esc(reason(model,result))}</p><p class="daily-metadata">${esc(metadata)}</p><div class="daily-main-action">${primary(model,result)}</div>${secondary(model,result)}</section>${stateNotes(model,result)}${toolkit(model)}`;
 else content=`${weekStrip(model)}<section class="daily-timeline"><div class="daily-timeline-date"><span>${model.declined?'YOUR PACE':result.evidence.time||'TODAY'}</span><i aria-hidden="true"></i></div><div class="daily-timeline-main"><span class="daily-source">${esc(source)}</span><h3>${esc(heading)}</h3><p class="daily-reason">${esc(reason(model,result))}</p><p class="daily-metadata">${esc(metadata)}</p><div class="daily-main-action">${primary(model,result)}</div>${secondary(model,result)}</div></section>${stateNotes(model,result)}<div class="daily-next-date"><span>FRI 11</span><div><strong>Your next open day</strong><p>No workout scheduled.</p>${button('Browse your plans','choose','quiet')}</div></div>`;
 return `<div class="daily-prototype"><div class="daily-content" ${model.sheet?'inert':''}>${top}<div class="daily-layout ${isOpen?'daily-open-state':''}">${content}</div>${model.notice?`<p class="daily-notice" role="status">${esc(model.notice)}</p>`:''}<footer class="daily-simulation">Fictional review · no journal writes</footer></div>${sheet(model,result)}</div>`;
}

export function act(model,action,element){
 if(action.startsWith('scenario-')){
  const scenario=action.slice(9);if(!scenarios.some(([id])=>id===scenario))return false;
  Object.assign(model,createState(),{scenario,journal:journalFor(scenario)});
 }else if(['scenarios','choose','why'].includes(action))model.sheet=action==='choose'?'plans':action==='why'?'why':'scenarios';
 else if(action==='close')model.sheet=null;
 else if(action==='select'){
  const planId=element?.dataset.plan;if(!model.journal.plans.some(p=>p.id===planId))return false;
  if(model.journal.draft){model.sheet=null;model.notice='Finish the open demo workout before selecting another.';return true;}
  model.selectedPlanId=planId;model.declined=false;model.sheet=null;model.notice='Your choice is ready. Tap Start when you want.';
 }else if(action==='pin'){
  const result=recommendation(model);if(result.status!=='suggested')return false;
  model.journal.upgrade.dailyWorkout={selection:{date:model.date,planId:result.planId}};model.notice='Kept for today in this fictional review.';
 }else if(action==='clear'){
  model.journal.upgrade.dailyWorkout={selection:null};model.selectedPlanId=undefined;model.notice='Automatic suggestion restored.';model.declined=false;
 }else if(action==='decline'){model.declined=true;model.notice='Suggestion set aside. Nothing was started.';}
 else if(action==='start'){
  const result=recommendation(model),plan=planFor(model,result);if(result.status!=='suggested'||!plan||model.declined)return false;
  const draft={id:'daily-demo-draft',planId:plan.id,name:plan.name,date:model.date,startedAt:Date.parse(model.date+'T18:00:00Z'),notes:'Fictional review only',readiness:null,exercises:plan.exercises.map((e,i)=>({...e,id:'demo-exercise-'+i,notes:'',entries:Array.from({length:e.sets},(_,j)=>({id:'demo-set-'+i+'-'+j,kg:null,reps:null,rir:null,type:'working',done:false}))}))};
  if(result.source==='schedule')draft.scheduledOccurrenceId=result.occurrenceId;
  model.journal.draft=draft;model.sheet=null;model.notice='Demo workout opened. No real journal was changed.';
 }else if(action==='resume')model.notice='This demo workout is open. Try Finish demo to see the completed state.';
 else if(action==='finish'){
  const draft=model.journal.draft;if(!draft)return false;
  for(const exercise of draft.exercises)for(const entry of exercise.entries)Object.assign(entry,{done:true,kg:20,reps:8,rir:2});
  model.journal.sessions.push({...draft,finishedAt:draft.startedAt+2700000});model.journal.draft=null;model.selectedPlanId=undefined;model.notice='Demo workout recorded. The same plan is not prompted again.';
 }else return false;
 return true;
}
