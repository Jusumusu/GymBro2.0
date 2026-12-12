import {activeSet} from './active-workout.js';
import {workoutProgress} from './workout-progress.js';

const duration=360,easing='cubic-bezier(.2,.72,.24,1)';
// Decorative motion observes committed state. It never reads or writes storage.
export function createWorkoutMotion({document:doc=document,window:win=window}={}){
 const reduced=win.matchMedia('(prefers-reduced-motion:reduce)'),running=new Set();
 let plane=null,target=null,gesture=null,stopped=false,viewportRevision=0;
 const row=id=>id?doc.querySelector(`[data-set-row="${CSS.escape(id)}"]`):null;
 const rect=node=>{if(!node)return null;const r=node.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
 const visible=r=>{const v=win.visualViewport,top=v?.offsetTop||0,left=v?.offsetLeft||0;return r&&r.width>0&&r.height>0&&r.top>=top&&r.bottom<=top+(v?.height||win.innerHeight)&&r.left>=left&&r.right<=left+(v?.width||win.innerWidth);};
 const pickerVisible=node=>{const bounds=rect(node);return visible(bounds)&&['.focus-set-picker','.focus-viewport-scroll'].every(selector=>{const clip=rect(node?.closest(selector));return !clip||bounds.top>=clip.top-.5&&bounds.bottom<=clip.bottom+.5&&bounds.left>=clip.left-.5&&bounds.right<=clip.right+.5;});};
 function cancelAnimations(){for(const animation of running)animation.cancel();running.clear();plane?.remove();plane=null;target?.classList.remove('workout-motion-target','workout-motion-focus-target');target=null;}
 function clearGesture(){if(gesture){for(const property of ['transform','opacity','will-change'])gesture.node.style.removeProperty(property);gesture=null;}}
 function cancel(){cancelAnimations();clearGesture();}
 function play(node,frames,options){
  if(!node?.animate||reduced.matches||stopped)return null;
  const animation=node.animate(frames,options);running.add(animation);
  // Filled effects still own pixels after finishing, until the next commit or cancellation.
  animation.finished.catch(()=>{}).finally(()=>{if(options.fill!=='forwards')running.delete(animation);});return animation;
 }
 function beginGesture(){cancel();const node=doc.querySelector('[data-focus-exercise]');if(!node||stopped)return;gesture={node,exerciseId:node.dataset.focusExercise,offset:0,opacity:1,direction:0};}
 function dragGesture({dx,width,available=true}){
  if(!gesture||gesture.direction||!gesture.node.isConnected)return;
  gesture.offset=Math.sign(dx)*Math.min(Math.abs(dx)*(available?0.6:0.18),width*.7);
  gesture.opacity=1-Math.min(Math.abs(gesture.offset)/Math.max(1,width),1)*.24;
  if(reduced.matches)return;
  Object.assign(gesture.node.style,{transform:`translate3d(${gesture.offset}px,0,0)`,opacity:String(gesture.opacity),willChange:'transform,opacity'});
 }
 function endGesture(direction){
  if(!gesture)return;gesture.direction=direction;
  // The outgoing surface settles from its exact release position while storage commits.
  // apply() consumes that exact gesture once; pointer-capture loss cannot reset it.
  play(gesture.node,[{transform:`translate3d(${gesture.offset}px,0,0)`,opacity:gesture.opacity},{transform:`translate3d(${-direction*Math.max(96,Math.abs(gesture.offset)+36)}px,0,0)`,opacity:.38}],{duration:180,easing,fill:'forwards'});
 }
 function cancelGesture(){
  if(!gesture)return;const {node,offset,opacity}=gesture;cancelAnimations();clearGesture();
  if(offset&&node.isConnected)play(node,[{transform:`translate3d(${offset}px,0,0)`,opacity},{transform:'translate3d(0,0,0)',opacity:1}],{duration:180,easing});
 }
 function capture(state,{setId=null,setsOnly=false}={}){
  if(stopped||!state.draft||!doc.querySelector('.workout-list,.focus-workout'))return null;
  const active=activeSet(state.draft),source=row(active?.set.id),focus=doc.querySelector('[data-focus-exercise]'),clicked=row(setId),picker=doc.querySelector('.focus-set-picker .selected');
  return {draftId:state.draft.id,activeId:active?.set.id||null,focus:!!focus,exerciseId:focus?.dataset.focusExercise,exerciseIndex:focus?state.draft.exercises.findIndex(e=>e.id===focus.dataset.focusExercise):-1,source:rect(source),picker:rect(picker),pickerVisible:pickerVisible(picker),pickerId:picker?.dataset.set,clickedId:setId,setsOnly,clickedColor:clicked?win.getComputedStyle(clicked).backgroundColor:null,percent:workoutProgress(state.draft).percent,width:win.innerWidth,scrollX:win.scrollX,scrollY:win.scrollY,viewportRevision,gesture:gesture?.direction&&gesture.exerciseId===focus?.dataset.focusExercise?{direction:gesture.direction,offset:gesture.offset}:null};
 }
 function moveHighlight(source,destination,node,{focus=false}={}){
  if(!visible(source)||!visible(destination)||!node)return;
  target=node;target.classList.add(focus?'workout-motion-focus-target':'workout-motion-target');
  plane=doc.createElement('span');plane.className='workout-motion-plane'+(focus?' workout-motion-focus-plane':'');plane.setAttribute('aria-hidden','true');
  Object.assign(plane.style,{left:source.left+'px',top:source.top+'px',width:source.width+'px',height:source.height+'px',borderRadius:win.getComputedStyle(node).borderRadius});doc.body.append(plane);
  const overlay=plane,marked=target;
  const animation=play(overlay,[{transform:'translate(0,0) scale(1,1)'},{transform:`translate(${destination.left-source.left}px,${destination.top-source.top}px) scale(${destination.width/source.width},${destination.height/source.height})`}],{duration,easing,fill:'forwards'});
  if(animation)animation.finished.catch(()=>{}).finally(()=>{overlay.remove();if(plane===overlay){plane=null;marked.classList.remove('workout-motion-target','workout-motion-focus-target');if(target===marked)target=null;}});else cancelAnimations();
 }
 function apply(before,state){
  cancelAnimations();clearGesture();if(!before||before.draftId!==state.draft?.id||reduced.matches||stopped)return;
  const active=activeSet(state.draft),focus=doc.querySelector('[data-focus-exercise]'),sameMode=before.focus===!!focus;
  const percent=workoutProgress(state.draft).percent,fill=doc.querySelector('.workout-progress-fill');
  if(fill&&before.percent!==percent)play(fill,[{transform:`scaleX(${before.percent/100})`},{transform:`scaleX(${percent/100})`}],{duration:240,easing:'ease-out'});
  if(!sameMode||before.viewportRevision!==viewportRevision||(!before.viewportPreserved&&(Math.abs((before.scrollX??win.scrollX)-win.scrollX)>1||Math.abs((before.scrollY??win.scrollY)-win.scrollY)>1)))return;
  if(focus&&before.exerciseId!==focus.dataset.focusExercise){
   const index=state.draft.exercises.findIndex(e=>e.id===focus.dataset.focusExercise),direction=before.gesture?.direction||(index>=before.exerciseIndex?1:-1),distance=Math.max(48,Math.min(96,Math.abs(before.gesture?.offset||0)));
   play(focus,[{transform:`translate3d(${direction*distance}px,0,0)`,opacity:.55},{transform:'translate3d(0,0,0)',opacity:1}],{duration,easing});return;
  }
  const picker=doc.querySelector('.focus-set-picker .selected');
  if(focus&&picker&&!focus.closest?.('.focus-performance-b')&&before.pickerVisible&&pickerVisible(picker)&&before.pickerId&&before.pickerId!==picker.dataset.set)moveHighlight(before.picker,rect(picker),picker,{focus:true});
  const next=row(active?.set.id),destination=rect(next);
  if(!focus&&before.activeId!==active?.set.id&&next&&Math.abs(before.width-win.innerWidth)<2){
   if(visible(before.source)&&visible(destination))moveHighlight(before.source,destination,next);
   else if(visible(destination))play(next,[{opacity:.7},{opacity:1}],{duration:150});
  }
  const clicked=row(before.clickedId);if(clicked&&visible(rect(clicked))&&before.clickedColor){const color=win.getComputedStyle(clicked).backgroundColor;if(color!==before.clickedColor)play(clicked,[{backgroundColor:before.clickedColor},{backgroundColor:color}],{duration:160,easing:'ease-out'});}
 }
 const invalidate=()=>{viewportRevision++;cancel();};
 const scroll=event=>{if(event.target===doc||event.target===doc.scrollingElement||event.target===win||event.target?.matches?.('.focus-viewport-scroll,.focus-set-picker'))invalidate();};
 doc.addEventListener('scroll',scroll,{capture:true,passive:true});win.addEventListener('resize',invalidate);win.visualViewport?.addEventListener('resize',invalidate);win.visualViewport?.addEventListener('scroll',invalidate);if(reduced.addEventListener)reduced.addEventListener('change',invalidate);else reduced.addListener(invalidate);
 return {capture,apply,beginGesture,dragGesture,endGesture,cancelGesture,finishGesture:cancelGesture,stop(){stopped=true;cancel();doc.removeEventListener('scroll',scroll,true);win.removeEventListener('resize',invalidate);win.visualViewport?.removeEventListener('resize',invalidate);win.visualViewport?.removeEventListener('scroll',invalidate);if(reduced.removeEventListener)reduced.removeEventListener('change',invalidate);else reduced.removeListener(invalidate);}};
}
