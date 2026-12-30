import {initialState} from './runtime/model.js';
import {migrateState} from './runtime/extensions.js';
import {addDays} from './runtime/calendar.js';
import {variationNode} from './runtime/exercise-variation-graph.js';
import {recommendVariation, replacePlanVariation} from './runtime/variation-progression.js';

export const concepts = [
  {id:'a',title:'Progression Tree',summary:'A small branching tree keeps your current variation in the center.',advantage:'Clear relationships and simpler alternatives at a glance.',tradeoff:'Larger families need more vertical space.'},
  {id:'b',title:'Exercise Journey',summary:'A compact horizontal journey pairs one next option with its explanation.',advantage:'The clearest daily review on a phone; details stay close to the action.',tradeoff:'Branches take a second tap to explore.',recommended:true},
  {id:'c',title:'Progression Network',summary:'Tap connected variations to explore the family without a fixed ladder.',advantage:'Makes alternative pathways and separate histories easy to discover.',tradeoff:'Needs more attention than the compact journey.'}
];

const ON = '2026-12-09';
const IDS = ['gb-incline-pushup','gb-knee-pushup','pushup','gb-decline-pushup'];
const checks = [
  ['comfort','Current variation feels comfortable'], ['control','Current repetitions stay controlled'],
  ['range','Current range feels comfortable'], ['comparable','Recent sessions used a comparable setup'], ['setup','Target setup is available and stable'],
  ['target','I reviewed the target’s setup']
];
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (label, action, className = 'secondary', attributes = '') => `<button type="button" class="${className}" data-demo-action="pv-${action}" ${attributes}>${label}</button>`;
const emptyChecks = () => Object.fromEntries(checks.map(([key]) => [key,false]));
const validTargets = targets => Number.isInteger(targets.sets) && targets.sets>=1 && targets.sets<=12 && Number.isInteger(targets.min) && targets.min>=1 && Number.isInteger(targets.max) && targets.max>=targets.min && targets.max<=100;
const actions = new Set(['pv-toggle','pv-select','pv-network','pv-review','pv-check','pv-prepare','pv-confirm','pv-postpone','pv-keep','pv-back','pv-reset']);

function workout(id, date, exerciseId, completed = 3) {
  return {id,date,name:'Push session',planId:'demo-push',notes:'',startedAt:Date.parse(date+'T12:00:00Z'),finishedAt:Date.parse(date+'T12:30:00Z'),readiness:null,
    exercises:[{id:id+'-exercise',exerciseId,sets:3,min:8,max:12,notes:'',entries:Array.from({length:3},(_,i) => ({id:id+'-set-'+i,type:'working',kg:i < completed?0:null,reps:i < completed?12:null,rir:i < completed?3:null,done:i < completed,skipped:i >= completed}))}]};
}

export function createState() {
  const journal = migrateState(initialState());
  journal.profile = {name:'Demo',goal:'hypertrophy',days:3,minutes:45,experience:'intermediate',unit:'kg',split:'full',incrementKg:2.5,equipment:['bodyweight'],excluded:[],priorities:[],secondaryGoals:[],trainingDays:[],restrictions:'',auto:true,timer:false,restSeconds:120,targetWeight:null};
  journal.plans = [{id:'demo-push',name:'Upper body',exercises:[{exerciseId:'pushup',sets:3,min:8,max:12,restSeconds:90}]}];
  journal.sessions = [workout('incline','2026-11-20','gb-incline-pushup'),workout('floor-one','2026-12-01','pushup'),workout('floor-two','2026-12-04','pushup'),workout('floor-three','2026-12-07','pushup'),workout('decline-attempt','2026-11-27','gb-decline-pushup',1)];
  return {journal,on:ON,selected:'gb-decline-pushup',panel:'map',checks:emptyChecks(),targets:{sets:2,min:6,max:10},message:'',network:'all'};
}

const current = model => model.journal.plans[0].exercises[0];
const node = (model,id) => variationNode(model.journal,id);
const ownHistory = (model,id) => model.journal.sessions.filter(w => w.exercises.some(e => e.exerciseId === id));
function recommendation(model) {
  return recommendVariation({state:model.journal,exerciseId:current(model).exerciseId,prescription:current(model),now:model.on,
    review:{date:model.on,exerciseId:current(model).exerciseId,comfort:model.checks.comfort?'comfortable':'unknown',control:model.checks.control?'controlled':'unknown',rangeOfMotion:model.checks.range?'comfortable':'unknown',comparableSetup:model.checks.comparable,availableSetup:model.checks.setup?['stable-raised-surface','stable-foot-platform']:[],reviewedExerciseIds:model.checks.target?[model.selected]:[]}});
}
function status(model,id,r) {
  if (id === current(model).exerciseId) return {kind:'current',label:'In your plan'};
  if (r.suggestions.some(edge => edge.to === id)) return {kind:'suggested',label:'Suggested option'};
  if (id === 'gb-incline-pushup' && ownHistory(model,id).length) return {kind:'previous',label:'Previously logged'};
  if (ownHistory(model,id).length) return {kind:'attempted',label:'Tried once'};
  return {kind:'optional',label:'Optional setup'};
}
const shortName = id => ({'gb-incline-pushup':'Incline','gb-knee-pushup':'Kneeling',pushup:'Floor','gb-decline-pushup':'Feet elevated'}[id]);
function exerciseButton(model,id,r,extra='') {
  const info = status(model,id,r), active = model.selected === id;
  return button(`<span class="pv-node-marker" aria-hidden="true">${info.kind === 'current'?'●':info.kind === 'previous'?'✓':info.kind === 'attempted'?'◌':'○'}</span><strong>${shortName(id)}</strong><small>${info.label}</small>`, 'select', `pv-node pv-${info.kind}${active?' pv-selected':''} ${extra}`, `data-exercise="${id}" aria-pressed="${active}" aria-label="${escape(node(model,id).name+' · '+info.label)}"`);
}
function tree(model,r) {
  return `<div class="pv-tree" aria-label="Push-up variation tree"><div class="pv-tree-pair">${exerciseButton(model,IDS[0],r)}${exerciseButton(model,IDS[1],r)}</div><div class="pv-tree-join" aria-hidden="true"></div>${exerciseButton(model,IDS[2],r,'pv-tree-center')}<span class="pv-tree-stem" aria-hidden="true"></span>${exerciseButton(model,IDS[3],r,'pv-tree-center')}</div><p class="pv-map-caption">Two simpler setups. One optional next branch.</p>`;
}
function journey(model,r) {
  return `<div class="pv-journey" data-review-scroll="journey" aria-label="Swipe to explore the push-up journey">${[IDS[0],IDS[2],IDS[3]].map((id,i) => `<div class="pv-stage"><span class="pv-stage-label">${['Earlier setup','Current setup','Explore next'][i]}</span>${exerciseButton(model,id,r)}${i<2?'<span class="pv-journey-link" aria-hidden="true">→</span>':''}</div>`).join('')}</div><div class="pv-branch-line"><span>Another simpler setup</span>${button('Kneeling ↗','select','quiet',`data-exercise="gb-knee-pushup" aria-pressed="${model.selected === 'gb-knee-pushup'}"`)}</div><div class="pv-journey-note"><span aria-hidden="true">↔</span><p>Move between setups when they suit you. Each keeps its own history.</p></div>`;
}
function network(model,r) {
  const nextOnly = model.network === 'next';
  return `<div class="pv-network-tools"><span class="pv-map-caption">Tap a variation to explore</span>${button(nextOnly?'Show all branches':'Focus on next','network','quiet',`aria-pressed="${nextOnly}"`)}</div><div class="pv-network ${nextOnly?'pv-network-next':''}" aria-label="Connected push-up variations"><svg class="pv-network-lines" viewBox="0 0 300 258" aria-hidden="true"><path class="pv-simpler-edge" d="M74 63 Q77 129 150 139 M226 63 Q223 129 150 139"/><path d="M150 139 L150 212"/><circle cx="150" cy="139" r="10"/></svg>${IDS.map((id,i) => exerciseButton(model,id,r,`pv-network-node pv-network-node-${i}`)).join('')}</div><p class="pv-map-caption">Connected options, not a universal difficulty ranking.</p>`;
}

function mapView(model,concept,r) {
  const selected = node(model,model.selected), history = ownHistory(model,model.selected), selectedStatus = status(model,model.selected,r);
  const enabled = model.journal.upgrade.variationProgression.enabled;
  const reason = r.status === 'disabled' ? 'Browse freely. Suggestions start only when you turn them on.' : r.status === 'consider' ? r.suggestions.find(edge => edge.to === model.selected)?.reason || 'A reviewed option is available; choose the setup that suits you.' : r.reason;
  return `<div class="pv-map-body">${concept === 'a'?tree(model,r):concept === 'c'?network(model,r):journey(model,r)}<section class="pv-detail card"><div class="pv-detail-heading"><p class="eyebrow">${selectedStatus.label}</p><span class="badge">Own history · ${history.length}</span></div><h3>${escape(selected.name)}</h3><p class="pv-consideration">${escape(selected.considerations)}</p><p class="pv-history">${history.length?`${history.length} separately saved session${history.length===1?'':'s'}. Performance is never combined with another variation.`:'No sessions logged for this variation yet.'}</p></section><div class="pv-reason"><span class="pv-reason-dot" aria-hidden="true"></span><p>${escape(reason)}</p></div>${model.message?`<p class="pv-message" role="status">${escape(model.message)}</p>`:''}<div class="pv-actions">${model.selected === current(model).exerciseId?button('Keep this variation','keep','secondary'):button(enabled?'Review this variation':'Turn suggestions on',enabled?'review':'toggle','primary')}${enabled&&model.selected === 'gb-decline-pushup'?button('Postpone','postpone','quiet'):''}</div></div>`;
}

function reviewView(model,r) {
  const selected = node(model,model.selected), isSimpler = model.selected === 'gb-incline-pushup' || model.selected === 'gb-knee-pushup';
  const canConfirm = checks.every(([key]) => model.checks[key]) && validTargets(model.targets);
  return `<section class="pv-review"><div class="pv-sheet-heading">${button('← Map','back','quiet')}<span class="badge">Your choice</span></div><h3>Review ${escape(selected.name)}</h3><p class="pv-review-intro">${isSimpler?'A simpler setup can suit today’s needs. It is not a failure.':'Reps alone cannot establish technique or comfort. Check these yourself before choosing.'}</p><div class="pv-checks">${checks.map(([key,label]) => button(`<span class="pv-check-box" aria-hidden="true">${model.checks[key]?'✓':''}</span><span>${label}</span>`,'check',`pv-check${model.checks[key]?' pv-checked':''}`,`data-check="${key}" aria-pressed="${model.checks[key]}"`)).join('')}</div><div class="pv-targets"><p class="eyebrow">Review this variation’s own targets</p><div>${[['sets','Sets'],['min','Min reps'],['max','Max reps']].map(([key,label]) => `<label>${label}<input type="number" inputmode="numeric" min="1" max="${key==='sets'?12:100}" value="${escape(model.targets[key])}" data-field="pv-${key}" aria-label="${label} for the new variation"></label>`).join('')}</div></div><p class="pv-review-evidence">${escape(r.status === 'consider'?r.suggestions.find(edge=>edge.to===model.selected)?.reason || r.reason:r.reason)}</p>${model.message?`<p role="status" class="pv-message">${escape(model.message)}</p>`:''}${button('Review plan change','prepare','primary',canConfirm?'':'disabled')}<p class="pv-footnote">Demo self-report. A suggestion is not a physical readiness assessment.</p></section>`;
}

function confirmation(model) {
  const from = node(model,current(model).exerciseId), to = node(model,model.selected);
  return `<section class="pv-confirm"><div class="pv-confirm-icon" aria-hidden="true">↔</div><p class="eyebrow">Confirm future plan change</p><h3>Use ${escape(to.name)}?</h3><div class="pv-swap card"><span>${escape(from.name)}</span><span aria-hidden="true">↓</span><strong>${escape(to.name)}</strong><small>${model.targets.sets} sets · ${model.targets.min}–${model.targets.max} reps · own starting load</small></div><p>This changes one exercise in your <strong>Upper body</strong> plan. Saved sessions and personal records keep their original exercise IDs.</p><p class="pv-confirm-detail">Your current workout and previous loads are unchanged.</p>${model.message?`<p class="pv-message" role="status">${escape(model.message)}</p>`:''}<div class="pv-confirm-actions">${button('Confirm plan change','confirm','primary')}${button('Keep my plan','back','secondary')}</div></section>`;
}
function applied(model) {
  return `<section class="pv-confirm"><div class="pv-confirm-icon" aria-hidden="true">✓</div><p class="eyebrow">Demo change confirmed</p><h3>Your future plan is updated</h3><p>${escape(node(model,current(model).exerciseId).name)} now appears in Upper body with the targets you reviewed.</p><div class="pv-history-safety card"><strong>${model.journal.sessions.length} sessions preserved</strong><p>Incline, floor and feet-elevated push-ups still have separate histories. No old sets were relabeled.</p></div>${button('Back to map','back','primary')}${button('Reset demo','reset','quiet')}</section>`;
}

export function view(model,concept) {
  const r = recommendation(model), enabled = model.journal.upgrade.variationProgression.enabled;
  return `<div class="pv-app"><header class="pv-header"><div><p class="eyebrow">Exercise pathways</p><h2>Your push-up family</h2></div>${button(enabled?'On':'Off','toggle',`pv-toggle ${enabled?'pv-toggle-on':''}`,`aria-pressed="${enabled}" aria-label="Exercise variation suggestions ${enabled?'on':'off'}"`)}</header><p class="pv-demo-label">Synthetic journal · optional suggestions</p>${model.panel === 'review'?reviewView(model,r):model.panel === 'confirm'?confirmation(model):model.panel === 'applied'?applied(model):mapView(model,concept,r)}</div>`;
}

export function act(model,action,element) {
  if (!actions.has(action) || action === 'pv-select' && !IDS.includes(element?.dataset?.exercise) || action === 'pv-check' && !Object.hasOwn(model.checks,element?.dataset?.check)) return false;
  model.message = '';
  switch (action) {
    case 'pv-toggle': model.journal.upgrade.variationProgression.enabled = !model.journal.upgrade.variationProgression.enabled; if(!model.journal.upgrade.variationProgression.enabled){model.panel='map';model.checks=emptyChecks();} model.message = model.journal.upgrade.variationProgression.enabled?'Suggestions are on. Review your comfort and setup before a recommendation.':'Suggestions are off. Confirmed plan choices stay as you chose them.'; break;
    case 'pv-select': if (!IDS.includes(element?.dataset?.exercise)) return false; model.selected = element.dataset.exercise; model.panel = 'map'; model.checks.target = false; break;
    case 'pv-network': model.network = model.network === 'all'?'next':'all'; break;
    case 'pv-review': model.panel = 'review'; break;
    case 'pv-check': if (!Object.hasOwn(model.checks,element?.dataset?.check)) return false; model.checks[element.dataset.check] = !model.checks[element.dataset.check]; break;
    case 'pv-prepare': if (checks.some(([key]) => !model.checks[key]) || !validTargets(model.targets)) {model.message = 'Review each comfort/setup check and valid set/rep targets before changing the plan.'; break;} model.panel = 'confirm'; break;
    case 'pv-confirm':
      if (model.panel !== 'confirm' || checks.some(([key]) => !model.checks[key])) {model.message = 'Review the exact variation before confirming.'; break;}
      try {model.journal = replacePlanVariation(model.journal,{planId:'demo-push',exerciseIndex:0,fromExerciseId:current(model).exerciseId,toExerciseId:model.selected,prescription:{...model.targets},confirmed:true}); model.panel = 'applied'; model.checks = emptyChecks();}
      catch (error) {model.message = error.message;} break;
    case 'pv-postpone': {
      const prefs = model.journal.upgrade.variationProgression;
      prefs.dismissals = [...prefs.dismissals.filter(item => item.id !== 'pushup-floor-decline'),{id:'pushup-floor-decline',until:addDays(model.on,7)}];
      model.message = 'Suggestion postponed for seven days. Your plan is unchanged.'; break;
    }
    case 'pv-keep': model.message = 'Keep building your current variation. Changing pathways is optional.'; break;
    case 'pv-back': model.panel = 'map'; break;
    case 'pv-reset': Object.assign(model,createState()); break;
    default: return false;
  }
  return true;
}

export function input(model,field,value) {
  const key = field.replace(/^pv-/,'');
  if (!['sets','min','max'].includes(key)) return false;
  model.targets[key] = value === ''?'':Number(value);
  return true;
}

// Refresh derived validation while preserving the focused numeric input/caret.
export function refreshInput(model,host) {
  const prepare=host.querySelector('[data-demo-action="pv-prepare"]');
  if(prepare)prepare.disabled=checks.some(([key])=>!model.checks[key])||!validTargets(model.targets);
  for(const input of host.querySelectorAll('input[data-field^="pv-"]')) {
    const key=input.dataset.field.slice(3),value=model.targets[key];
    const invalid=!Number.isInteger(value)||value<1||value>(key==='sets'?12:100)||(key!=='sets'&&model.targets.min>model.targets.max);
    input.setAttribute('aria-invalid',String(invalid));
  }
}
