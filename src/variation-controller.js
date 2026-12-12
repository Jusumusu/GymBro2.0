import {today} from './model.js';
import {addDays} from './calendar.js';
import {variationNode,variationRelations} from './exercise-variation-graph.js';
import {variationPreferences,replacePlanVariation} from './variation-progression.js';
import {emptyVariationChecks,validVariationTargets,variationCurrentRow,variationMapView,variationPlanChooserView,variationPlanRows,variationRecommendation,variationRequiredChecks,VARIATION_REVIEW_CHECKS} from './variation-ui.js';

// Dialog-only review state is deliberately not persisted as training evidence.
export function createVariationController(ctx){
 const state=ctx.state||ctx.getState,save=ctx.save||ctx.commit,on=ctx.today||today;
 let view=null,opener=null,generation=0,token=0,applying=false;
 function enabled(s,id){const p=variationPreferences(s);return p.enabled&&p.exercises[id]!==false;}
 function target(){const edge=view&&variationRelations(state(),view.sourceId).find(x=>x.to===view.selectedId);if(!edge)throw Error('Choose a verified adjacent variation before reviewing a program change.');return edge;}
 function ensure(){if(!view||!variationNode(state(),view.sourceId))throw Error('Open an available exercise variation map first.');return view;}
 function attachClose(version){
  if(typeof document==='undefined')return;
  const dialog=document.querySelector('dialog[open]');dialog?.addEventListener('close',()=>{if(version!==generation)return;view=null;const trigger=opener;opener=null;if(trigger?.isConnected)trigger.focus({preventScroll:true});else document.querySelector('#main')?.focus({preventScroll:true});},{once:true});
 }
 function draw(focus=null){
  const v=ensure();v.on=on();
  if(!variationNode(state(),v.selectedId)){v.selectedId=v.sourceId;v.pending=null;v.panel='map';v.checks=emptyVariationChecks();v.message='That target is no longer an available stock variation. Your records are unchanged.';}
  const version=++generation;ctx.dialog('Exercise progression',variationMapView(state(),v));attachClose(version);
  if(focus&&typeof document!=='undefined'){
   const restore=()=>{const root=document.querySelector('[data-variation-map]'),node=[...(root?.querySelectorAll('[data-action]')||[])].find(n=>n.dataset.action===focus.action&&(!focus.exercise||n.dataset.exercise===focus.exercise));node?.focus({preventScroll:true});};
   if(typeof requestAnimationFrame==='function')requestAnimationFrame(restore);else restore();
  }
 }
 function rememberOpener(el){if(!opener&&el?.isConnected)opener=el;}
 function open(el){
  const id=el?.dataset?.exercise;if(!variationNode(state(),id))throw Error('This exercise has no verified stock variation relationships. Its history stays unchanged.');
  rememberOpener(el);const rows=variationPlanRows(state(),id),given=el.dataset.plan,raw=el.dataset.index,index=raw===undefined?null:Number(raw);
  if(given&&(!Number.isInteger(index)||!rows.some(row=>row.planId===given&&row.index===index)))throw Error('That saved exercise row changed. Open its map again.');
  const row=given?rows.find(row=>row.planId===given&&row.index===index):rows.length===1?rows[0]:null;
  view={sourceId:id,selectedId:id,planId:row?.planId||'',index:row?.index??null,panel:'map',checks:emptyVariationChecks(),targets:{sets:'',min:'',max:''},pending:null,reviewPlans:{},on:on(),message:''};draw();
 }
 function clearPending(){if(!view)return;view.pending=null;view.panel='map';view.checks=emptyVariationChecks();view.targets={sets:'',min:'',max:''};view.reviewPlans={};view.message='';}
 function readChecks(d){return Object.fromEntries([...VARIATION_REVIEW_CHECKS.map(([key])=>[key,d.get(key)==='on'||d.get(key)==='true']),['restrictions',d.get('restrictions')==='on'||d.get('restrictions')==='true']]);}
 function reviewed(v,s){return variationRequiredChecks(s,v).every(key=>v.checks[key])&&(!s.profile.restrictions?.trim()||v.checks.restrictions);}
 function readTargets(d){return Object.fromEntries(['sets','min','max'].map(key=>[key,d.get(key)===''||d.get(key)===null?NaN:Number(d.get(key))]));}
 function selection(value){try{const parsed=JSON.parse(value);if(!Array.isArray(parsed)||parsed.length!==2||typeof parsed[0]!=='string'||!Number.isInteger(parsed[1]))throw Error();return {planId:parsed[0],index:parsed[1]};}catch{throw Error('Choose a saved program and exact exercise row.');}}
 function liveRow(s,v){const row=variationCurrentRow(s,v);if(!row)throw Error('That saved program row changed. Choose it again before confirming.');return row;}
 function refreshForm(form){
  if(!view||!form||form.id!=='variation-review-form')return;
  const button=form.querySelector?.('[data-variation-prepare]');if(button)button.disabled=!reviewed(view,state())||!validVariationTargets(Object.fromEntries(['sets','min','max'].map(k=>[k,view.targets[k]===''?NaN:Number(view.targets[k])])) )||!variationCurrentRow(state(),view);
  const reason=form.querySelector?.('[data-variation-reason]');if(reason)reason.textContent=variationRecommendation(state(),view).reason;
 }
 async function preference(mutator,message,{cancel=false}={}){
  const expected=view;
  await save(s=>{mutator(s.upgrade.variationProgression,s);},{draw:!expected,award:false});
  if(view===expected&&view){if(cancel)clearPending();view.message=message;draw();}else if(!expected)ctx.notify?.(message);
 }
 function chooseEdge(id){const v=ensure(),edge=variationRelations(state(),v.sourceId).find(x=>x.id===id&&x.to===v.selectedId);if(!edge)throw Error('Choose a current verified pathway first.');return edge;}
 const actions={
  'variation-open':open,
  'variation-plan':el=>{const plan=state().plans.find(p=>p.id===el.dataset.plan);if(!plan)throw Error('Choose an existing saved program.');rememberOpener(el);view=null;const version=++generation;ctx.dialog('Choose an exercise pathway',variationPlanChooserView(state(),plan.id));attachClose(version);},
  'variation-select':el=>{const v=ensure(),node=variationNode(state(),el.dataset.exercise),source=variationNode(state(),v.sourceId);if(!node||node.familyId!==source.familyId)throw Error('Choose an exercise from this verified family.');clearPending();v.selectedId=node.exerciseId;draw({action:'variation-select',exercise:node.exerciseId});},
  'variation-explore':el=>open({dataset:{exercise:el.dataset.exercise}}),
  'variation-keep':()=>{const v=ensure();v.message='Keep building your current variation. Changing pathways is optional.';draw();},
  'variation-toggle':async()=>{const next=!variationPreferences(state()).enabled;await preference(p=>{p.enabled=next;},next?'Suggestions are on. Plans still need your explicit review and confirmation.':'Suggestions are off. Existing load, rep and RIR progression continues unchanged.',{cancel:true});},
  'variation-exercise-toggle':async()=>{const id=ensure().sourceId,next=variationPreferences(state()).exercises[id]===false;await preference(p=>{p.exercises[id]=next;},next?'This exercise is included when the global suggestions switch is on.':'Suggestions are off for this exercise.',{cancel:true});},
  'variation-pathway':async el=>{const source=ensure().sourceId,edge=chooseEdge(el.dataset.edge);await preference((p,s)=>{if(!variationRelations(s,source).some(x=>x.id===edge.id))throw Error('The pathway changed. Review it again.');p.pathways[source]=edge.id;},'Preferred pathway saved. Your program is unchanged.');},
  'variation-pathway-clear':async()=>{const source=ensure().sourceId;await preference(p=>{delete p.pathways[source];},'Preferred pathway cleared. Other stored preferences remain intact.');},
  'variation-postpone':async el=>{const edge=chooseEdge(el.dataset.edge),until=addDays(on(),7);await preference(p=>{p.dismissals=[...p.dismissals.filter(x=>x.id!==edge.id),{id:edge.id,until}];},'Suggestion postponed through '+until+'. Your program is unchanged.');},
  'variation-dismiss':async el=>{const edge=chooseEdge(el.dataset.edge);await preference(p=>{p.dismissals=[...p.dismissals.filter(x=>x.id!==edge.id),{id:edge.id,until:null}];},'Suggestion dismissed until you explicitly allow it again.');},
  'variation-allow':async el=>{const edge=chooseEdge(el.dataset.edge);await preference(p=>{p.dismissals=p.dismissals.filter(x=>x.id!==edge.id);},'This pathway can be considered again when the evidence and review permit it.');},
  'variation-review':()=>{const v=ensure();target();if(!enabled(state(),v.sourceId))throw Error('Turn suggestions on for this exercise before reviewing a program change.');v.panel='review';v.pending=null;v.reviewPlans=Object.fromEntries(state().plans.map(plan=>[plan.id,JSON.stringify(plan.exercises)]));v.message='';draw();refreshForm(typeof document==='undefined'?null:document.querySelector('#variation-review-form'));},
  'variation-back':()=>{const v=ensure();v.pending=null;v.panel='map';v.message='';draw();},
  'variation-confirm':async el=>{
   const v=ensure(),pending=v.pending;if(applying)return;
   if(v.panel!=='confirm'||!pending||el.dataset.token!==pending.token)throw Error('Review the exact plan change before confirming.');
   applying=true;
   try{
    await ctx.flush?.();
    await save(s=>{
     if(view!==v||v.pending!==pending||v.panel!=='confirm'||pending.on!==on())throw Error('This review changed or expired. Review the plan change again.');
     if(!enabled(s,pending.fromExerciseId)||!reviewed(v,s))throw Error('Suggestions or the current review changed. Review the choice again.');
     const plan=s.plans.find(p=>p.id===pending.planId);if(!plan||JSON.stringify(plan.exercises)!==pending.planSnapshot)throw Error('This saved program changed after your review. Choose the exact row again.');
     const next=replacePlanVariation(s,{...pending,confirmed:true});s.plans=next.plans;
    },{undo:true,award:false});
    if(view===v){v.sourceId=pending.toExerciseId;v.selectedId=pending.toExerciseId;v.planId=pending.planId;v.index=pending.exerciseIndex;v.panel='applied';v.pending=null;v.checks=emptyVariationChecks();v.message='';draw();}
    ctx.notify?.('Future program updated. Your current workout and separate exercise histories were preserved.');
   }finally{applying=false;}
  }
 };
 async function submit(form,d){
  if(form.id!=='variation-review-form')return false;
  const v=ensure();if(v.panel!=='review')throw Error('Open the variation review first.');
  const edge=target();if(!enabled(state(),v.sourceId))throw Error('Suggestions are now off. Review your choice again.');
  const row=selection(d.get('planRow'));v.planId=row.planId;v.index=row.index;v.checks=readChecks(d);v.targets=readTargets(d);
  if(!reviewed(v,state())||!validVariationTargets(v.targets))throw Error('Complete the comfort/setup review and enter valid whole-number set and rep targets.');
  await ctx.flush?.();
  if(view!==v||v.panel!=='review'||!enabled(state(),v.sourceId))throw Error('The variation review changed. Start the review again.');
  const chosen=liveRow(state(),v),plan=state().plans.find(x=>x.id===chosen.planId);if(v.reviewPlans[chosen.planId]!==JSON.stringify(plan.exercises))throw Error('This saved program changed during the review. Go back to the map and review the exact row again.');target();
  v.on=on();v.pending={token:String(++token),on:v.on,planId:chosen.planId,exerciseIndex:chosen.index,fromExerciseId:v.sourceId,toExerciseId:edge.to,prescription:{...v.targets},planSnapshot:JSON.stringify(plan.exercises)};
  v.panel='confirm';v.message='';draw();return true;
 }
 function input(el){
  const form=el.form;if(!view||form?.id!=='variation-review-form'||!['sets','min','max'].includes(el.dataset?.variationField))return false;
  view.targets[el.dataset.variationField]=el.value;refreshForm(form);return true;
 }
 function change(el){
  const form=el.form,key=el.dataset?.variationField;if(!view||form?.id!=='variation-review-form'||!key)return false;
  if(key==='planRow'){if(el.value){const selected=selection(el.value);view.planId=selected.planId;view.index=selected.index;}else{view.planId='';view.index=null;}}
  else if(Object.hasOwn(view.checks,key))view.checks[key]=el.checked;
  else if(['sets','min','max'].includes(key))view.targets[key]=el.value;
  refreshForm(form);return true;
 }
 return {actions,submit,input,change,snapshot:()=>view?structuredClone(view):null};
}
