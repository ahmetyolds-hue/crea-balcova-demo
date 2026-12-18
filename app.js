(()=>{'use strict';
const v=document.getElementById('film'), hero=v.closest('.hero'), button=document.getElementById('film-control'), status=document.getElementById('film-status'),icon=document.getElementById('film-icon'), err=document.getElementById('film-error');
const motion=matchMedia('(prefers-reduced-motion: reduce)'), network=navigator.connection;
const playLabel='Kort videosunu oynat',pauseLabel='Kort videosunu duraklat';
let inView=!('IntersectionObserver' in window), userPaused=false, manual=false, started=false, attempting=false;
function update(){
 const on=started&&!v.paused&&!v.error;
 button.setAttribute('aria-label',on?pauseLabel:playLabel);
 status.textContent=on?'Duraklat':'Oynat';
 icon.setAttribute('d',on?'M5 4h3v12H5zm7 0h3v12h-3z':'M7 4l9 6-9 6z');
}
function prepare(){
 if(v.hasAttribute('src'))return;
 v.defaultMuted=true;v.muted=true;v.playsInline=true;
 v.src=v.dataset.src;
}
function playManually(){
 if(attempting)return;
 attempting=true;
 try{
  prepare();
  Promise.resolve(v.play()).catch(()=>update()).finally(()=>{attempting=false});
 }catch{attempting=false;update()}
}
function autoAllowed(){return inView&&!document.hidden&&!userPaused&&!motion.matches&&!network?.saveData&&!v.error}
function mayPlay(){return inView&&!document.hidden&&!userPaused&&(manual||autoAllowed())&&!v.error}
function sync(){
 // Native autoplay gets the first attempt; do not wait for the full page load.
 v.autoplay=Boolean(autoAllowed()&&!manual);
 if(!mayPlay()){if(!v.paused)v.pause();return}
 if(!v.hasAttribute('src'))prepare();
 else if(started&&v.paused)playManually();
}
button.addEventListener('click',()=>{
 if(started&&!v.paused){userPaused=true;manual=false;v.autoplay=false;v.pause();update();return}
 manual=true;userPaused=false;v.autoplay=false;playManually();
});
v.addEventListener('playing',()=>{
 if(!mayPlay()){v.pause();return}
 started=true;v.classList.add('ready');v.classList.remove('film-unavailable');update();
});
v.addEventListener('pause',update);
v.addEventListener('error',()=>{
 err.classList.add('show');v.classList.remove('ready');v.classList.add('film-unavailable');update();
});
v.addEventListener('timeupdate',()=>{
 if(Number.isFinite(v.duration))document.querySelector('.bar').style.setProperty('--progress',(100*v.currentTime/v.duration)+'%');
 v.classList.toggle('serve',v.currentTime<4.75||v.currentTime>10.65);
});
const preferenceChanged=()=>{manual=false;sync()};
motion.addEventListener('change',preferenceChanged);
network?.addEventListener?.('change',preferenceChanged);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pageshow',sync);
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting&&entry.intersectionRatio>=0.05;sync()},{threshold:0.05}).observe(hero);
}else sync();
const d=document.getElementById('mobil-menu'),m=document.querySelector('.menu-open');m.addEventListener('click',()=>{d.showModal();m.setAttribute('aria-expanded','true')});d.addEventListener('close',()=>{m.setAttribute('aria-expanded','false');if(!document.activeElement?.matches('[tabindex="-1"]'))m.focus()});d.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{d.close();if(a.hash){const t=document.querySelector(a.hash);t?.setAttribute('tabindex','-1');t?.focus({preventScroll:true})}}));

})();
