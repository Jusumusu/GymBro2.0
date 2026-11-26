// This worker controls only the synthetic design gallery, never a workout page.
const status=document.querySelector('[data-gallery-offline]');
window.galleryOfflineReady=(async()=>{
 if(!('serviceWorker' in navigator)){if(status)status.textContent='Offline review caching is unavailable in this browser.';return false;}
 try{
  const registration=await navigator.serviceWorker.register(new URL('./sw.js',import.meta.url),{scope:new URL('./',import.meta.url).pathname,updateViaCache:'none'});
  await new Promise((resolve,reject)=>{
   if(registration.active&&!registration.installing&&!registration.waiting){resolve();return;}
   const worker=registration.installing||registration.waiting;
   if(!worker){reject(Error('Review worker not ready'));return;}
   const changed=()=>{if(worker.state==='activated'){worker.removeEventListener('statechange',changed);resolve();}else if(worker.state==='redundant'){worker.removeEventListener('statechange',changed);reject(Error('Review caching failed'));}};
   worker.addEventListener('statechange',changed);changed();
  });
  if(status)status.textContent='This design review is cached for offline reopening.';
  return true;
 }catch{if(status)status.textContent='Open this review online to refresh its offline copy.';return false;}
})();
