// Layout only. The persisted rest deadline and shared alert controller stay authoritative.
export function createFocusViewport({getState=()=>null,window:win=window,document:doc=document}={}){
 let started=false,frame=null,pane=null,observer=null;
 const set=(name,value)=>doc.documentElement.style.setProperty(name,value);
 function revealInput(){
  const input=doc.activeElement,scroll=pane?.querySelector('.focus-viewport-scroll');if(!scroll||!input?.matches?.('.focus-inputs input')||!scroll.contains(input))return;
  const field=input.getBoundingClientRect(),view=scroll.getBoundingClientRect();if(field.bottom>view.bottom-8)scroll.scrollTop+=field.bottom-view.bottom+8;else if(field.top<view.top+8)scroll.scrollTop-=view.top-field.top+8;
 }
 function measure(){
  frame=null;pane=doc.querySelector('.focus-workout');if(!pane||!doc.body.classList.contains('focus-mode'))return;
  const viewport=win.visualViewport,visibleHeight=viewport?.height||win.innerHeight,visibleBottom=(viewport?.offsetTop||0)+visibleHeight,top=pane.getBoundingClientRect().top,height=Math.max(180,Math.floor(Math.min(visibleHeight,visibleBottom-top)-10));
  set('--focus-viewport-height',height+'px');pane.dataset.short=String(height<720);pane.dataset.keyboard=String(visibleHeight<480);
  const nav=pane.querySelector('.focus-carousel-controls'),timer=pane.querySelector('#rest-timer'),navHeight=nav?.getBoundingClientRect().height||44;
  set('--focus-alert-bottom',Math.max(10,win.innerHeight-visibleBottom+navHeight+16)+'px');
  const expired=timer?.dataset.phase==='complete';pane.dataset.restComplete=String(expired);set('--focus-rest-clearance',expired?Math.ceil(timer.getBoundingClientRect().height)+'px':'0px');
  // A reduced visual viewport indicates browser UI/keyboard movement, not new page navigation.
  if(doc.activeElement?.matches?.('.focus-inputs input'))revealInput();
 }
 const schedule=()=>{if(frame===null)frame=win.requestAnimationFrame(measure);};
 const focus=()=>{measure();schedule();};
 function start(){if(started)return;started=true;win.addEventListener('resize',schedule);win.addEventListener('orientationchange',schedule);win.visualViewport?.addEventListener('resize',schedule);win.visualViewport?.addEventListener('scroll',schedule);doc.addEventListener('focusin',focus);if(win.ResizeObserver){observer=new win.ResizeObserver(schedule);observer.observe(doc.body);}}
 function sync(){
  if(getState()?.draft?.focusMode===false||!doc.querySelector('.focus-workout')){stop();return;}
  start();pane=doc.querySelector('.focus-workout');observer?.disconnect();observer?.observe(pane);const timer=doc.querySelector('#rest-timer');if(timer)observer?.observe(timer);measure();
 }
 function stop(){if(frame!==null)win.cancelAnimationFrame(frame);frame=null;started=false;observer?.disconnect();observer=null;win.removeEventListener('resize',schedule);win.removeEventListener('orientationchange',schedule);win.visualViewport?.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('scroll',schedule);doc.removeEventListener('focusin',focus);pane=null;for(const name of ['--focus-viewport-height','--focus-rest-clearance','--focus-alert-bottom'])doc.documentElement.style.removeProperty(name);}
 return {sync,stop};
}
