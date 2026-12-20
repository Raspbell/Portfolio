'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const media = matchMedia('(max-width: 680px)');
const prefersQuiet = matchMedia('(prefers-reduced-motion: reduce)');
const modal = $('#detail');
const games = $('#games');
let currentGroup = '';
// Only visible gameplay thumbnails run. The original artwork remains the fallback.
const observed=new IntersectionObserver(items=>{
  for(const item of items){
    item.target.inView=item.isIntersecting;
    updateClip(item.target);
  }
});
function updateClip(v){
  if(!v.isConnected||!v.inView||modal.open||document.hidden||prefersQuiet.matches){
    v.pause();return;
  }
  v.play().catch(()=>{ /* A denied autoplay leaves the original poster in place. */ });
}
function updateClips(){all('.cover video').forEach(updateClip)}
document.addEventListener('visibilitychange',updateClips);
prefersQuiet.addEventListener('change',updateClips);
function setGroup(code){
  if (currentGroup === code) return;
  observed.disconnect();
  currentGroup = code;
  all('#groups button').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === code));
  const cards = portfolioWorks.filter(w=>w.group === code);
  games.innerHTML = cards.map(w => {
    const textKey='work.'+w.id+'.';
    return `<article id="work-${w.id}">
      <div class="clip-frame"><button class="cover" type="button" data-id="${w.id}">
        <img src="${w.poster||w.cover}" alt="">
      </button></div>
      <h3><button class="work-link" data-id="${w.id}"><span data-text="${textKey}title"></span><span aria-hidden="true" class="arrow">→</span></button></h3>
      <div class="meta"><time data-text="${textKey}date" data-month></time><span data-text="${textKey}genre" data-optional></span></div>
    </article>`;
  }).join('');
  copyBank.render(games);
  for(const w of cards){
    if(!w.clip)continue;
    const cover=$('#work-'+w.id+' .cover');
    const video=document.createElement('video');
    video.muted=true;video.loop=true;video.playsInline=true;
    video.preload='metadata';video.poster=w.poster||w.cover;
    video.setAttribute('aria-hidden','true');
    video.addEventListener('error',()=>{observed.unobserve(video);video.remove()});
    video.addEventListener('playing',()=>{cover.classList.add('loaded')});
    video.src=w.clip;
    cover.append(video);
    observed.observe(video);
  }
  document.dispatchEvent(new Event("workschange"));
}
function openWork(id,completed=false){
  if(modal.open)return;
  const w = portfolioWorks.find(g=>g.id===id);
  const key='work.'+id+'.';
  $('#work-body').innerHTML = `<div class="source-image"><img src="${w.cover}" alt=""></div>
    <div class="story">
      <div class="meta"><time data-text="${key}date"></time><span data-text="works.${w.group}"></span></div>
      <h2 id="work-title" data-text="${key}title"></h2>
      <div class="jam" data-text="${key}jam" data-optional></div>
      <p data-text="${key}description"></p>
      <p data-text="${key}role" data-optional></p>
      <a class="text-link" href="${w.url}" target="_blank" rel="noopener"><span data-text="works.link"></span> <span class="ext">↗</span></a>
    </div>`;
  copyBank.render(modal);
  $('.source-image img').alt=w.title+'のunityroom掲載画像';
  modal.dataset.id=id;
  modal.dataset.group=w.group;
  modal.dataset.completed=completed?'yes':'no';
  modal.showModal();updateClips();
  modal.scrollTop=0;
  document.body.classList.add('show-dialog');
}
modal.addEventListener('close',()=>{
  updateClips();document.body.classList.remove('show-dialog');
  $('#work-body').replaceChildren();
  if(modal.dataset.completed==='yes')leaveRecap();
});
// A touch release can reach the close control without a subsequent click after dragging.
const closeDetail=$('#detail .close');
closeDetail.addEventListener('touchend',e=>{
  if(e.touches.length||e.changedTouches.length!==1)return;
  const touch=e.changedTouches[0];
  if(!closeDetail.contains(document.elementFromPoint(touch.clientX,touch.clientY)))return;
  e.preventDefault();
  modal.close();
},{passive:false});
modal.addEventListener('click',e=>{
  const rect=modal.getBoundingClientRect();
  if(e.target.closest('.close') || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)modal.close();
});
games.addEventListener('click',e=>{
  const card=e.target.closest('button[data-id]');
  if(card) openWork(card.dataset.id);
});
all('#groups button').forEach(b=>b.addEventListener('click',()=>setGroup(b.dataset.group)));
setGroup('solo');
const sections=all('main>section');
function updateNav(){
  const here=sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.35).pop();
  const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  all('nav a').forEach(el=>{
    if(el.hash==='#'+(bottom?'about':here?.id))el.setAttribute('aria-current','location');
    else el.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',updateNav,{passive:true});
updateNav();
