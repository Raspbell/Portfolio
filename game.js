'use strict';
const canvas = $('#sky'), ctx = canvas.getContext('2d'), stage = $('#stage');
ctx.imageSmoothingEnabled=false;
const images={};
const storageKey='malen-foxhunt-v1';
const previewMode=window!==parent&&new URLSearchParams(location.search).has('edit-preview');
let saved={};
try{if(!previewMode)saved=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
const end=arcade.length;
let step=Number.isInteger(saved.step)&&saved.step>=0&&saved.step<=end?saved.step:0;
let daylight=step===end, unlocked=daylight||!!saved.unlocked, audible=!!saved.sound, synth;
let queued=false, current=-1, scene, activePointer=null, t=0, stamp=0, finishAt=Infinity, finished=false, locked=false, ready=false;
function saveProgress(){
  if(previewMode)return;
  try{localStorage.setItem(storageKey,JSON.stringify({step,unlocked,sound:audible}))}catch{}
}
function sound(...notes){
  if(!audible||!window.AudioContext)return;
  synth ||= new AudioContext();
  if(synth.state==='suspended')synth.resume();
  notes.forEach((hz,i)=>{
    const at=synth.currentTime+i*.087,amp=synth.createGain(),voice=synth.createOscillator();
    voice.type='square';voice.frequency.value=hz;
    amp.gain.setValueAtTime(.0001,at);amp.gain.linearRampToValueAtTime(.028,at+.01);
    amp.gain.exponentialRampToValueAtTime(.0001,at+.14);
    voice.connect(amp).connect(synth.destination);voice.start(at);voice.stop(at+.15);
  });
}
const stamps=arcade.map(entry=>{
  const badge=document.createElement('span');
  badge.className='stamp';
  badge.dataset.id=entry.id;
  badge.innerHTML=stageIcon(entry);
  $('#selector').append(badge);
  return badge;
});
function refresh(){
  stamps.forEach((badge,i)=>{
    badge.dataset.current=i===current;
    badge.dataset.done=i<step;
  });
  $('#selector').setAttribute('aria-label',step+' / '+end);
  $('#selector').hidden=stage.hidden||daylight;
  $('#hide-game').hidden=stage.hidden||daylight;
  $('#game').classList.toggle('complete',daylight);
  document.documentElement.classList.toggle('day',daylight);
  $('#day').hidden=!daylight&&!(unlocked&&step===0&&stage.hidden);
  $('#day').setAttribute('aria-pressed',daylight);
  $('meta[name=theme-color]').content=daylight?'#fffcef':'#0b0b21';
  $('#sound').setAttribute('aria-pressed',audible);
  hunt.place(step,stage.hidden);
}
document.addEventListener('workschange',()=>hunt.place(step,stage.hidden));
$('#sound').onclick=()=>{audible=!audible;refresh();sound(523,784);saveProgress()};
$('#day').onclick=()=>{
  if(locked||!ready||!unlocked||modal.open)return;
  if(daylight&&Number.isFinite(finishAt)){
    finishAt=Infinity;
    openWork(arcade[current].id,true);
  }else if(daylight)nightfall();
  else if(step===0&&stage.hidden){
    showMorning();
    saveProgress();sound(523,659,784);
  }
};
$('#game').onclick=()=>{
  if(locked||stage.hidden)return;
  window.scrollTo({top:0,behavior:'instant'});
  ($('#factory-input')||canvas).focus({preventScroll:true});
};
function forgetPointer(){
  if(activePointer!==null && canvas.hasPointerCapture(activePointer))canvas.releasePointerCapture(activePointer);
  activePointer=null;
  scene?.cancel?.();
}
function showArcade(visible){
  for(const id of ['#stage','#game','#sound'])$(id).hidden=!visible;
  $('#universe').classList.toggle('revealed',visible);
  refresh();
}
function hideArcade(){
  if(locked||stage.hidden||daylight||modal.open)return;
  if(finished&&Number.isFinite(finishAt)){
    finishAt=Infinity;
    openWork(arcade[current].id,true);
    return;
  }
  forgetPointer();
  if(step===end){showMorning();return}
  showArcade(false);
  window.scrollTo({top:0,behavior:'instant'});
  if(finished)hunt.depart(step);
  else $('.brand').focus({preventScroll:true});
}
function leaveRecap(){
  if(daylight){
    window.scrollTo({top:0,behavior:'instant'});
    $('#day').focus({preventScroll:true});
  }else hideArcade();
}
$('#hide-game').onclick=hideArcade;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.isComposing&&!modal.open&&!stage.hidden)hideArcade();
});
function discover(){
  if(!ready){queued=true;return}
  if(!stage.hidden||locked||step===end||hunt.fox.hidden)return;
  sound(523,784,1047);
  if(current===step&&!finished&&scene){
    showArcade(true);
    window.scrollTo({top:0,behavior:'instant'});
    ($('#factory-input')||canvas).focus({preventScroll:true});
  }else playScene(step);
}
hunt.fox.onclick=discover;
function playScene(index,jump=true){
  if(!ready||locked||!arcade[index])return;
  if(!previewMode&&index!==step)return;
  forgetPointer();
  scene?.destroy?.();
  $('#layer').replaceChildren();
  current=index;t=0;finishAt=Infinity;finished=false;daylight=false;
  const {id,work}=arcade[index];
  canvas.style.cursor='';
  stage.dataset.id=id;
  canvas.setAttribute('aria-label',work.title);
  showArcade(true);
  if(jump)window.scrollTo({top:0,behavior:'instant'});
  scene=window.scenes[id]({ctx,images,win,sound,time:()=>t,layer:$('#layer'),quiet:prefersQuiet.matches});
  if(jump&&id!=='typing')canvas.focus({preventScroll:true});
  paint(0);
}
function win(){
  if(finished)return;
  finished=true;
  if(arcade[current].id==='core'){
    dawn();
  }else{
    step=current+1;
    refresh();saveProgress();
    finishAt=t+.94;
    if(arcade[current].id!=='typing')sound(523,659,784);
  }
}
function showMorning(){
  forgetPointer();
  scene?.destroy?.();
  scene=null;
  step=end;current=end-1;finished=true;finishAt=Infinity;
  daylight=true;unlocked=true;t=0;
  stage.dataset.id='morning';
  canvas.setAttribute('aria-label','星、ねこ、タイピング中の人、１ボタン、デーモンコア、きつね');
  canvas.style.cursor='default';
  showArcade(true);
  paint(0);
}
// One expanding disk, centred on the closed halves, hides the palette swap.
async function dawn(){
  locked=true;
  const flash=$('#flash'),r=canvas.getBoundingClientRect();
  const x=r.left+r.width*98/240, y=r.top+r.height*72/144;
  const edge=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+6;
  const disk=size=>'circle('+size+'px at '+x+'px '+y+'px)';
  const quiet=prefersQuiet.matches;
  flash.hidden=false;
  sound(196,293,392,587,784);
  const spread=flash.animate(quiet?[{opacity:0},{opacity:1}]:[{clipPath:disk(2)},{clipPath:disk(edge)}],
    {duration:quiet?500:860,easing:'cubic-bezier(.63,.02,.54,.77)',fill:'forwards'});
  await spread.finished;
  showMorning();saveProgress();
  spread.cancel();
  const fade=flash.animate([{opacity:1},{opacity:0}],{duration:950,delay:150,fill:'forwards'});
  await fade.finished;
  flash.hidden=true;fade.cancel();locked=false;
  finishAt=t+1.45;
}
async function nightfall(){
  locked=true;
  const curtain=$('#dusk'), quiet=prefersQuiet.matches;
  curtain.hidden=false;
  const page=[$('header'),$('main'),$('footer')];
  page.forEach(el=>el.inert=true);
  sound(784,659,523);
  const sky=$('.night-sky').animate(quiet?[{opacity:0},{opacity:1}]:
    [{transform:'translateY(-100%)'},{transform:'translateY(0)'}],
    {duration:quiet?180:920,fill:'both',easing:quiet?'linear':'steps(55)'});
  const moon=$('.moonride').animate(quiet?[{opacity:0},{opacity:1}]:[
    {transform:'translate(-18vw,55vh) rotate(-16deg)'},
    {transform:'translate(-7vw,6vh) rotate(-6deg)',offset:.63},
    {transform:'translate(0,-1vh) rotate(3deg)',offset:.87},
    {transform:'none'}
  ],{duration:quiet?180:1050,delay:quiet?0:300,fill:'both',easing:quiet?'linear':'steps(54)'});
  await sky.finished;
  const atTop=scrollY<$('#universe').offsetHeight;
  const anchor=$('#works').getBoundingClientRect().top;
  daylight=false;step=0;current=-1;finished=false;finishAt=Infinity;
  showArcade(false);saveProgress();
  window.scrollTo({top:atTop?0:scrollY+$('#works').getBoundingClientRect().top-anchor,behavior:'instant'});
  await moon.finished;
  sound(392,262);
  const fade=curtain.animate([{opacity:1},{opacity:0}],{duration:quiet?180:560,delay:quiet?0:400,fill:'forwards'});
  await fade.finished;
  curtain.hidden=true;
  for(const animation of [sky,moon,fade])animation.cancel();
  page.forEach(el=>el.inert=false);
  locked=false;
  $('#day').focus({preventScroll:true});
}
function parade(){
  const skyRect=$('#universe').getBoundingClientRect(), b=canvas.getBoundingClientRect();
  const mobileSky=matchMedia('(max-width:730px) and (orientation:portrait),(max-width:680px)').matches;
  const horizon=Math.round((skyRect.top+skyRect.height*(mobileSky ? .892 : .853)-b.top)*144/b.height)+3;
  const base=Math.min(horizon,142);
  const beat=prefersQuiet.matches?0:t;
  const bounce=lag=>beat?Math.round(Math.max(0,3*Math.sin(beat*4-lag))):0;
  ctx.drawImage(images.star,11,base-31-bounce(0),28,28);
  ctx.drawImage(images.piece3,48,base-15);
  const typing=beat%4>3.79?2:Math.floor(beat*5)%2;
  ctx.drawImage(images['factory-workers'],typing*30,0,30,24,86,base-24,30,24);
  ['parade-one','parade-core'].forEach((name,i)=>{
    const frame=Math.floor(beat*2.6+i)%2;
    ctx.drawImage(images[name],frame*32,0,32,32,123+38*i,base-32-bounce(2.1+i*.7),32,32);
  });
  ctx.drawImage(beat%4>3.84?images['malen-4']:images.malen,197,base-32-bounce(3.5),36,32);
}
function paint(dt){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  if(daylight)parade();
  else scene.draw(t,dt);
  ctx.restore();
}
function loop(now){
  const dt=Math.max(0,Math.min((now-stamp)/1000,.06));
  stamp=now;
  const bounds=stage.hidden?null:stage.getBoundingClientRect();
  if((scene||daylight)&&!stage.hidden&&!modal.open&&!document.hidden&&bounds.bottom>0&&bounds.top<innerHeight){
    t+=dt;paint(dt);
    if(t>=finishAt){
      finishAt=Infinity;
      openWork(arcade[current].id,true);
    }
  }
  requestAnimationFrame(loop);
}
document.addEventListener('keydown',()=>canvas.classList.add('keyboard'),true);
document.addEventListener('pointerdown',()=>canvas.classList.remove('keyboard'),true);
function point(e){
  const b=canvas.getBoundingClientRect();
  return [(e.clientX-b.left)*240/b.width,(e.clientY-b.top)*144/b.height];
}
function cursor(e){canvas.style.cursor=finished?'default':scene?.cursor?.(...point(e))||'default'}
canvas.addEventListener('pointerdown',e=>{
  if(!scene||finished||activePointer!==null||!e.isPrimary||e.button!==0)return;
  e.preventDefault();
  activePointer=e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  if(current!==3)canvas.focus({preventScroll:true});
  scene.down?.(...point(e),e);
  cursor(e);
});
canvas.addEventListener('pointermove',e=>{
  if(!scene||finished||(activePointer!==null&&activePointer!==e.pointerId))return;
  if(e.pointerId===activePointer)scene.move?.(...point(e),e);
  else scene.hover?.(...point(e),e);
  cursor(e);
});
canvas.addEventListener('pointerleave',()=>{if(activePointer===null)scene?.hover?.(-50,-50)});
canvas.addEventListener('pointerup',e=>{
  if(activePointer!==e.pointerId)return;
  activePointer=null;
  if(!finished)scene.up?.(...point(e),e);
  cursor(e);
});
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
  if(activePointer===e.pointerId)forgetPointer();
});
canvas.addEventListener('keydown',e=>{
  if(!scene||finished||e.altKey||e.ctrlKey||e.metaKey)return;
  scene.key?.(e);
});
window.addEventListener('blur',()=>{if(activePointer!==null)forgetPointer()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
refresh();
const sprites='space space-m morning morning-m cursor malen malen-4 parade-one parade-core star ship finish fox monkey seal buddy bowl classroom piece0 piece1 piece2 piece3 factory factory-workers ones driver dome base';
Promise.all(sprites.split(' ').map(name=>{
  const image=images[name]=new Image();
  image.src='assets/pixel/'+name+'.png';
  return image.decode();
})).then(()=>{
  ready=true;
  if(daylight)showMorning();
  else if(queued)discover();
  requestAnimationFrame(loop);
});
