import {createAnatomyViewer} from './anatomy-3d-renderer.js';
import {recordedRegionFilter} from './anatomy-3d-regions.js';
import {muscleFacts,muscleInformationView,atlasFigureView} from './muscle-map.js';
import {MUSCLES} from './exercises.js';
import {ANATOMY} from './anatomy.js';
import {today} from './model.js';
import {anatomyGroupLabel} from './anatomy-3d-groups.js';

/** Own one canvas while its route is mounted. UI selections never save state. */
export function createAnatomyMap({getState,getSelection,onSelection,onContentUpdate,document:doc=globalThis.document,viewerFactory=createAnatomyViewer}={}){
 const win=doc.defaultView;
 let root=null,host=null,viewer=null,events=null,themeObserver=null,lastState=null,lastDate=null,lastSelection=null,contentKey=null,fallback=false,fallbackSide='front',fallbackError=null;
 const selection=()=>MUSCLES.includes(getSelection())?getSelection():null;
 const theme=()=>doc.documentElement.dataset.theme==='dark'?'dark':'light';
 function cleanup(){
  events?.abort();events=null;themeObserver?.disconnect();themeObserver=null;viewer?.destroy();viewer=null;root=null;host=null;lastState=null;lastDate=null;lastSelection=null;contentKey=null;fallback=false;fallbackError=null;
 }
 function paintAtlas(){
  if(!root||!host)return;
  const selected=selection(),focusedRegion=host.contains(doc.activeElement)?doc.activeElement.dataset.region:null;
  host.innerHTML=atlasFigureView(getState(),selected,fallbackSide);host.dataset.renderer='fallback';root.dataset.anatomyFallback='true';root.classList.add('atlas-layout');
  root.querySelector('[data-anatomy-legend]').innerHTML=['none','low','moderate','high'].map(level=>`<span><i data-level="${level}"></i>${level==='none'?'No recorded work':level[0].toUpperCase()+level.slice(1)}</span>`).join('')+'<span class="selection-key">Dashed outline: selected</span>';
  root.querySelector('[data-anatomy-legend]').className='muscle-legend anatomy-3d-legend';root.querySelector('[data-anatomy-legend]').setAttribute('aria-label','Weekly muscle intensity legend');
  root.querySelector('[data-anatomy-hint]').textContent='3D is unavailable here. The original Atlas keeps your muscle history accessible.';
  root.querySelector('.anatomy-3d-tools').hidden=true;
  for(const button of root.querySelectorAll('[data-anatomy-view]')){button.disabled=['left','right'].includes(button.dataset.anatomyView);button.setAttribute('aria-pressed',String(button.dataset.anatomyView===fallbackSide));}
  if(focusedRegion)(host.querySelector('[data-region="'+win.CSS.escape(focusedRegion)+'"]')||root.querySelector('[data-anatomy-muscle]')).focus({preventScroll:true});
  // The Atlas preserves its original relative weekly activity display.
  root.querySelector('[data-anatomy-filter]').disabled=true;
 }
 function useAtlas(error,mountedRoot){
  if(root!==mountedRoot||!root?.isConnected)return;
  fallbackError=error?.message||String(error);viewer?.destroy();viewer=null;fallback=true;const selected=selection();if(selected&&!ANATOMY[fallbackSide].some(region=>region.muscle===selected))fallbackSide=ANATOMY.front.some(region=>region.muscle===selected)?'front':'back';paintAtlas();
 }
 function choose(value){
  onSelection?.(MUSCLES.includes(value)?value:null);sync();
 }
 function mount(next){
  root=next;host=root.querySelector('[data-anatomy-viewer]');events=new AbortController();const options={signal:events.signal},mountedRoot=root;
  root.addEventListener('click',event=>{
   const control=event.target.closest('[data-anatomy-view],[data-anatomy-reset],[data-anatomy-zoom]');if(!control||!root.contains(control))return;
   if(control.hasAttribute('data-anatomy-view')){
    const view=control.dataset.anatomyView;
    if(fallback){fallbackSide=view==='back'?'back':'front';paintAtlas();}
    else{viewer?.setView(view);for(const button of root.querySelectorAll('[data-anatomy-view]'))button.setAttribute('aria-pressed',String(button===control));}
   }else if(control.hasAttribute('data-anatomy-reset')){viewer?.reset();for(const button of root.querySelectorAll('[data-anatomy-view]'))button.setAttribute('aria-pressed',String(button.dataset.anatomyView==='front'));}
   else viewer?.zoomBy(control.dataset.anatomyZoom==='in'?.88:1/.88);
  },options);
  root.addEventListener('change',event=>{
   if(event.target.matches('[data-anatomy-muscle]'))choose(event.target.value||null);
   if(event.target.matches('[data-anatomy-filter]'))viewer?.setFilter(event.target.value);
  },options);
  // Dragging leaves the camera between quick views; no preset remains pressed.
  host.addEventListener('pointermove',event=>{if(event.buttons||event.pointerType==='touch')for(const button of root.querySelectorAll('[data-anatomy-view]'))button.setAttribute('aria-pressed','false');},options);
  themeObserver=new win.MutationObserver(()=>viewer?.setTheme(theme()));themeObserver.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const state=getState(),date=today();
  viewer=viewerFactory(host,{concept:'b',theme:theme(),showHint:false,proceduralFallback:false,contributions:muscleFacts(state,date).counts,regionFilter:recordedRegionFilter(state,date),onSelect:region=>{
   // A tap on either side or another head keeps the whole group selected.
   // The explicit Clear selection control avoids toggling paired muscles off.
   choose(region?.muscle||null);
  },onError:error=>queueMicrotask(()=>useAtlas(error,mountedRoot))});
 }
 function sync(){
  const next=doc.querySelector('[data-anatomy-map]');
  if(next!==root){cleanup();if(next)mount(next);}
  if(!root)return;
  const state=getState(),date=today(),selected=selection(),factsChanged=state!==lastState||date!==lastDate;
  if(viewer){
   if(factsChanged){viewer.setContributions(muscleFacts(state,date).counts);viewer.setRegionFilter(recordedRegionFilter(state,date));}
   viewer.setTheme(theme());viewer.selectMuscle(selected,{notify:false});
  }
  if(fallback&&(factsChanged||selected!==lastSelection)){if(selected!==lastSelection&&selected&&!ANATOMY[fallbackSide].some(region=>region.muscle===selected))fallbackSide=ANATOMY.front.some(region=>region.muscle===selected)?'front':'back';paintAtlas();}
  const picker=root.querySelector('[data-anatomy-muscle]');if(picker.value!==(selected||''))picker.value=selected||'';
  const badge=root.querySelector('[data-anatomy-selection]');badge.hidden=!selected;badge.querySelector('strong').textContent=selected?'✓ '+anatomyGroupLabel(selected):'';
  const key=selected;
  if(factsChanged||key!==contentKey){
   const information=root.querySelector('[data-muscle-information]'),trendOpen=information.querySelector('[data-muscle-trend]')?.open,hadFocus=information.contains(doc.activeElement);
   information.innerHTML=muscleInformationView(state,selected);
   if(trendOpen&&information.querySelector('[data-muscle-trend]'))information.querySelector('[data-muscle-trend]').open=true;
   if(hadFocus)(information.querySelector('[data-action="clear-muscle"]')||picker).focus({preventScroll:true});
   contentKey=key;onContentUpdate?.();
  }
  lastState=state;lastDate=date;lastSelection=selected;
 }
 const visible=()=>{if(doc.visibilityState!=='hidden')sync();};doc.addEventListener('visibilitychange',visible);
 return {sync,getViewer:()=>viewer,getDiagnostics:()=>({fallback,fallbackError,mounted:!!root,viewer:viewer?.getDiagnostics()||null}),destroy(){cleanup();doc.removeEventListener('visibilitychange',visible);}};
}
