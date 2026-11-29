// Approved Menu A — Simple Dropdown. Menu visibility is local DOM state only.
// Keep the existing action names so the application owns every journal change.
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const WORKOUT_MENU_ACTIONS=Object.freeze([
 {action:'time-dialog',symbol:'◷',label:'Shorten workout',group:'Session'},
 {action:'rest-settings',symbol:'◴',label:'Rest timer',group:'Session'},
 {action:'pick-exercise',symbol:'+',label:'Add exercise',group:'Session'},
 {action:'session-details',symbol:'≡',label:'Session details',group:'Session'},
 {action:'recovery-dialog',symbol:'♡',label:'Recovery check-in',group:'Tools'},
 {action:'plates-dialog',symbol:'⊞',label:'Plate calculator',group:'Tools'},
 {action:'discard',symbol:'×',label:'Discard workout',group:'Finish'},
 {action:'finish',symbol:'✓',label:'Finish workout',group:'Finish'}
].map(Object.freeze));

export function workoutToolbar(state,{focus=false,exerciseId}={}){
 const workout=state?.draft;if(!workout)return '';
 const id='workout-options-'+(focus?'focus':'session'),actions=WORKOUT_MENU_ACTIONS.map(item=>({...item,label:item.action==='finish'&&workout.editingId?'Save changes':item.label}));
 if(focus){if(exerciseId)actions.push({action:'focus-skip',symbol:'→',label:'Skip exercise',group:'Focus',exerciseId});actions.push({action:'focus-exit',symbol:'≡',label:'View full workout / Exit focus',group:'Focus'});}
 const groups=['Session','Tools','Finish',...(focus?['Focus']:[])].map(group=>`<div role="group" aria-label="${group}"><p class="workout-menu-group" role="presentation">${group}</p>${actions.filter(item=>item.group===group).map(item=>`<button type="button" role="menuitem" tabindex="-1" class="workout-menu-item${item.action==='discard'?' destructive':''}" data-workout-menu-item data-action="${item.action}"${item.exerciseId?` data-id="${esc(item.exerciseId)}"`:''}><span class="workout-menu-symbol" aria-hidden="true">${item.symbol}</span><span>${item.label}</span></button>`).join('')}</div>`).join('');
 return `<div class="workout-toolbar workout-options-toolbar${focus?' focus-options-toolbar':''}" data-workout-toolbar><button type="button" class="secondary workout-focus-toggle" data-action="${focus?'focus-exit':'focus-enter'}" aria-pressed="${focus}">${focus?'Focus on':'Focus Mode'}</button><button type="button" class="secondary workout-menu-toggle" data-workout-menu-toggle aria-label="Workout options" aria-haspopup="menu" aria-expanded="false" aria-controls="${id}"><span aria-hidden="true"><i></i><i></i><i></i></span></button><section class="workout-menu-panel" data-workout-menu-panel hidden><header class="workout-menu-heading"><strong>Workout options</strong><button type="button" data-workout-menu-close aria-label="Close workout options">×</button></header><div id="${id}" role="menu" aria-label="Workout options">${groups}</div></section></div>`;
}

export function createWorkoutMenu({root=globalThis.document}={}){
 const doc=root?.ownerDocument||root,win=doc?.defaultView;
 let opened=null,stopped=false,frame=null;
 const items=()=>opened?[...opened.panel.querySelectorAll('[role="menuitem"]')].filter(item=>!item.disabled):[];
 function close({restoreFocus=false}={}){
  if(!opened)return;const {trigger,panel}=opened;opened=null;
  panel.hidden=true;trigger.setAttribute('aria-expanded','false');
  if(restoreFocus&&trigger.isConnected)trigger.focus({preventScroll:true});
 }
 function position(){
  frame=null;if(!opened)return;const {trigger,panel}=opened;
  if(!trigger.isConnected||!root.contains(trigger)){close();return;}
  const viewport=win.visualViewport,margin=10,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||win.innerWidth,height=viewport?.height||win.innerHeight,r=trigger.getBoundingClientRect();
  if(r.bottom<=top||r.top>=top+height||r.right<=left||r.left>=left+width){close();return;}
  panel.style.width=Math.max(1,Math.min(292,width-margin*2))+'px';
  panel.style.maxHeight=Math.max(1,height-margin*2)+'px';
  const below=Math.max(0,top+height-margin-r.bottom-8),above=Math.max(0,r.top-top-margin-8),desired=panel.scrollHeight,placeAbove=below<Math.min(desired,240)&&above>below,available=Math.max(1,placeAbove?above:below),menuHeight=Math.min(desired,available);
  panel.style.maxHeight=available+'px';
  panel.style.left=Math.max(left+margin,Math.min(r.right-panel.getBoundingClientRect().width,left+width-margin-panel.getBoundingClientRect().width))+'px';
  panel.style.top=Math.max(top+margin,Math.min(placeAbove?r.top-8-menuHeight:r.bottom+8,top+height-margin-menuHeight))+'px';
 }
 function reposition(event){if(!opened||(event?.target?.nodeType&&opened.panel.contains(event.target)))return;if(frame===null)frame=win.requestAnimationFrame(position);}
 function open(trigger,{last=false}={}){
  close();const panel=trigger.closest('[data-workout-toolbar]')?.querySelector('[data-workout-menu-panel]');if(!panel)return;
  opened={trigger,panel};panel.hidden=false;panel.scrollTop=0;trigger.setAttribute('aria-expanded','true');position();
  const list=items();(last?list.at(-1):list[0])?.focus({preventScroll:true});
 }
 function click(event){
  const target=event.target?.closest?.('button');if(!target){outside(event);return;}
  if(target.matches('[data-workout-menu-toggle]')&&root.contains(target)){event.preventDefault();event.stopPropagation();if(opened?.trigger===target)close({restoreFocus:true});else open(target);return;}
  if(!opened)return;
  if(target.matches('[data-workout-menu-close]')&&opened.panel.contains(target)){event.preventDefault();event.stopPropagation();close({restoreFocus:true});return;}
  // Capture phase is essential: the existing delegated handler may open a
  // dialog or synchronously replace the entire workout. Retain this button and
  // its action/id attributes for that handler, but hide the menu first.
  if(target.matches('[data-workout-menu-item]')&&opened.panel.contains(target)){close({restoreFocus:true});return;}
  if(!opened.panel.contains(target))close();
 }
 function outside(event){if(opened&&!opened.panel.contains(event.target)&&!opened.trigger.contains(event.target))close();}
 function focus(event){if(opened&&!opened.panel.contains(event.target)&&event.target!==opened.trigger)close();}
 function key(event){
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  const trigger=event.target?.closest?.('[data-workout-menu-toggle]');
  if(trigger&&root.contains(trigger)&&['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();event.stopPropagation();open(trigger,{last:event.key==='ArrowUp'});return;}
  if(!opened)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close({restoreFocus:true});return;}
  if(!opened.panel.contains(event.target))return;
  if(event.key==='Tab'){close({restoreFocus:true});return;}
  if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
   const list=items(),at=list.indexOf(doc.activeElement),next=event.key==='Home'?0:event.key==='End'?list.length-1:(at+(event.key==='ArrowDown'?1:-1)+list.length)%list.length;
   event.preventDefault();event.stopPropagation();list[next]?.focus({preventScroll:true});list[next]?.scrollIntoView({block:'nearest'});
  }
 }
 function sync(){if(stopped)return;if(opened&&(!opened.trigger.isConnected||!root.contains(opened.trigger)||opened.trigger.closest('[data-workout-toolbar]')?.querySelector('[data-workout-menu-panel]')!==opened.panel))close();if(opened)position();}
 root?.addEventListener('click',click,true);root?.addEventListener('pointerdown',outside,true);root?.addEventListener('touchstart',outside,{capture:true,passive:true});root?.addEventListener('focusin',focus,true);root?.addEventListener('keydown',key,true);root?.addEventListener('scroll',reposition,true);
 win?.addEventListener('resize',reposition);win?.addEventListener('hashchange',outsideRoute);win?.visualViewport?.addEventListener('resize',reposition);win?.visualViewport?.addEventListener('scroll',reposition);
 function outsideRoute(){close();}
 return {sync,stop(){if(stopped)return;stopped=true;close();if(frame!==null)win.cancelAnimationFrame(frame);root?.removeEventListener('click',click,true);root?.removeEventListener('pointerdown',outside,true);root?.removeEventListener('touchstart',outside,true);root?.removeEventListener('focusin',focus,true);root?.removeEventListener('keydown',key,true);root?.removeEventListener('scroll',reposition,true);win?.removeEventListener('resize',reposition);win?.removeEventListener('hashchange',outsideRoute);win?.visualViewport?.removeEventListener('resize',reposition);win?.visualViewport?.removeEventListener('scroll',reposition);}};
}
