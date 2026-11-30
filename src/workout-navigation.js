const interactive='input,textarea,select,button,a,summary,[role=slider],[role=menu],[role=dialog],[contenteditable=true],canvas,svg';
const editing='input,textarea,select,[contenteditable=true]';
export function swipeDirection({dx,dy,elapsed=0,width=390}){
 return elapsed<=900&&Math.abs(dx)>=Math.max(56,Math.min(90,width*.16))&&Math.abs(dx)>Math.abs(dy)*1.7?(dx<0?1:-1):0;
}
// Listeners belong to the current Focus surface; inputs and system-edge gestures are untouched.
export function createFocusGestures({navigate,motion,document:doc=document}){
 let surface=null,start=null,busy=false;
 const available=direction=>{const button=surface?.querySelector(`[data-action="focus-nav"][data-offset="${direction}"]`);return !!button&&!button.disabled;};
 const release=id=>{try{if(surface?.hasPointerCapture?.(id))surface.releasePointerCapture(id);}catch{}};
 const cancel=e=>{if(!start||e&&e.pointerId!==start.id)return;const id=start.id;start=null;release(id);motion?.cancelGesture();};
 const down=e=>{
  if(start||busy||e.button>0||e.pointerType==='mouse'||!e.isPrimary||e.target.closest(interactive)||doc.activeElement?.matches(editing)||!e.target.closest('.focus-carousel')||e.clientX<28||e.clientX>doc.documentElement.clientWidth-28||doc.querySelector('dialog[open]'))return;
  start={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),locked:false};
 };
 const move=e=>{
  if(start?.id!==e.pointerId)return;if(start.locked&&surface.hasPointerCapture&&!surface.hasPointerCapture(e.pointerId)){cancel(e);return;}const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(!start.locked){
   if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){cancel(e);return;}
   if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.7)return;
   start.locked=true;motion?.beginGesture();try{surface.setPointerCapture?.(e.pointerId);}catch{}
  }
  motion?.dragGesture({dx,width:surface.clientWidth,available:available(dx<0?1:-1)});
 };
 const go=direction=>{busy=true;Promise.resolve().then(()=>navigate(direction)).catch(()=>{}).finally(()=>{motion?.finishGesture();busy=false;});};
 const up=e=>{
  const from=start;if(!from||from.id!==e.pointerId)return;start=null;release(e.pointerId);
  const direction=swipeDirection({dx:e.clientX-from.x,dy:e.clientY-from.y,elapsed:performance.now()-from.at,width:surface.clientWidth});
  if(!from.locked||!direction||!available(direction)||busy){motion?.cancelGesture();return;}
  motion?.endGesture(direction);go(direction);
 };
 const key=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat||e.target.closest(interactive)||!['ArrowLeft','ArrowRight'].includes(e.key)||doc.querySelector('dialog[open]'))return;
  e.preventDefault();const direction=e.key==='ArrowRight'?1:-1;if(!busy&&available(direction)){cancel();go(direction);}
 };
 // Touch starts with implicit capture on the touched heading. Transferring it
 // to our surface emits a bubbling loss on that child, not a cancelled drag.
 const lost=e=>{if(e.target===surface)cancel(e);};
 const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['lostpointercapture',lost]];
 function detach(){if(!surface)return;cancel();for(const[type,fn]of listeners)surface.removeEventListener(type,fn);surface.removeEventListener('keydown',key);surface=null;}
 function sync(){const next=doc.querySelector('.focus-workout');if(next===surface)return;detach();surface=next;if(surface){surface.tabIndex=-1;for(const[type,fn]of listeners)surface.addEventListener(type,fn,{passive:true});surface.addEventListener('keydown',key);}}
 return {sync,stop:detach};
}
export function createExerciseFollower({document:doc=document}={}){
 let node=null,selected=null,draftId=null,left=0,width=0;
 const remember=()=>{if(node?.isConnected)left=node.scrollLeft;};
 const resize=globalThis.ResizeObserver?new ResizeObserver(()=>{if(node?.isConnected&&Math.abs(node.clientWidth-width)>1)sync(draftId);}):null;
 function sync(id){const next=doc.querySelector('.exercise-jump-nav');if(draftId!==id){left=0;selected=null;draftId=id;}const replaced=next!==node;if(replaced){node?.removeEventListener('scroll',remember);if(node)resize?.unobserve(node);node=next;if(node){node.scrollLeft=left;node.addEventListener('scroll',remember,{passive:true});resize?.observe(node);}}
  if(!node)return;const resized=Math.abs(node.clientWidth-width)>1;width=node.clientWidth;const current=node.querySelector('[aria-current]'),key=current?.dataset.id;if(!current||key===selected&&!resized)return;selected=key;
  const r=current.getBoundingClientRect(),bar=node.getBoundingClientRect();if(r.left>=bar.left+8&&r.right<=bar.right-8)return;
  const target=Math.max(0,Math.min(node.scrollWidth-node.clientWidth,node.scrollLeft+r.left-bar.left-(bar.width-r.width)/2));node.scrollTo({left:target,behavior:replaced||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});left=target;
 }
 return {sync,capture:remember,stop:()=>{node?.removeEventListener('scroll',remember);resize?.disconnect();node=null;}};
}
