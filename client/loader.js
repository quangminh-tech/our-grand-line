// Short-lived icon voyage; no full-screen static artwork or network dependency.
(() => {
  const splash=document.getElementById('voyage-loader');
  const start=performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||voyagePrefs.motion===false;
  let closing=false;
  function finish(){
    if(closing||!splash)return;
    closing=true;
    const delay=reduce?0:Math.max(0,850-(performance.now()-start));
    setTimeout(()=>{splash.classList.add('is-ready');setTimeout(()=>{splash.hidden=true;document.dispatchEvent(new Event('voyage:ready'))},260)},delay);
  }
  if(document.readyState==='complete')finish();
  else window.addEventListener('load',finish,{once:true});
  setTimeout(finish,3200);
})();
