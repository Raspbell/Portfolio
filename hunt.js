'use strict';
// One real button moves between hiding places. The works list can be rebuilt at any time.
const hunt=(()=>{
  const fox=$('#peek'), sky=$('#universe');
  const stops=[
    {nest:'#universe'},
    {nest:'#games article:first-child .clip-frame',area:'works'},
    {nest:'#atmos .hiding-picture',area:'research'},
    {nest:'.calling-card',area:'about'},
    {nest:'#work-speed .clip-frame',area:'works'},
    {nest:'footer',area:'about'}
  ];
  const nav=area=>$('nav a[href="#'+area+'"]');
  function place(i,searching){
    const spot=searching&&stops[i];
    const nest=spot&&$(spot.nest);
    for(const a of all('nav a'))a.classList.toggle('trailhead',!!spot?.area&&a.hash==='#'+spot.area);
    $('#atmos').classList.toggle('tracks',!!spot&&i===2);
    $('#groups').classList.toggle('tracks',!!spot&&i===4&&!nest);
    fox.hidden=!nest;
    fox.setAttribute('aria-expanded',!searching);
    fox.dataset.stop=i;
    const host=nest||sky;
    if(fox.parentNode!==host){
      fox.classList.remove('near');
      fox.dataset.gaze='front';
      host.append(fox);
    }
    if(!searching)clearRoute();
  }
  let clearRoute=()=>{};
  function depart(i){
    const area=stops[i]?.area;
    if(!area)return;
    const hint=nav(area);
    hint.focus({preventScroll:true});
    if(prefersQuiet.matches)return;

    // Stop below the actual link, even when labels or the viewport change size.
    const route=document.createElement('div');
    route.className='fox-route';
    route.setAttribute('aria-hidden','true');
    const runner=document.createElement('div');
    runner.className='runaway';
    route.append(runner);
    sky.append(route);
    const {width,height,left}=sky.getBoundingClientRect();
    const link=hint.getBoundingClientRect();
    const {width:w,height:h}=runner.getBoundingClientRect();
    const target=Math.min(width-w/2-3,link.left+link.width/2-left);
    const start=width<720 ? width*(target<width*.79 ? .85 : .71) : Math.max(width*.5,target-height);
    const dx=target-start, climb=height-h-7;
    runner.style.setProperty('--look','url(assets/pixel/malen-'+(dx<0?2:3)+'.png)');

    // The feet land on the line connecting the seam and the section marker.
    function pose(offset,progress,lift=0,squash=1){
      const x=Math.round(start+dx*progress-w/2);
      const y=Math.round(height-climb*progress-h*(1+lift));
      return {offset,transform:'translate('+x+'px,'+y+'px) scale('+ (2-squash)+','+squash+')'};
    }
    const frames=[pose(0,0,-.38),pose(.07,0,.2),pose(.14,0,0,.9),pose(.17,0),pose(.27,0),pose(.30,0,0,.83)];
    for(let n=0;n<3;n++){
      const t=.30+n*.15;
      frames.push(pose(t+.065,(n+.55)/3,.28,1.07),pose(t+.12,(n+1)/3,0,.88),pose(t+.15,(n+1)/3));
    }
    frames.push(pose(.87,1),pose(.91,1,-.03,.83),pose(1,1,1.22,1.06));
    const duration=3400;
    const hop=runner.animate(frames,{duration,easing:'steps(68)',fill:'both'});
    const angle=Math.atan2(dx,climb)*180/Math.PI;
    for(let n=0;n<6;n++){
      const point=(n+.4)/6, side=n%2?1:-1;
      const paw=document.createElement('i');
      paw.className='paw-step';
      paw.style.left=Math.round(start+dx*point+side*6)+'px';
      paw.style.top=Math.round(height-climb*point-11)+'px';
      paw.style.rotate=(angle+side*13)+'deg';
      route.prepend(paw);
      paw.animate([{opacity:0,scale:'.5'},{opacity:1,scale:'1',offset:.08},
        {opacity:1,offset:.69},{opacity:0}],{duration:2100,delay:duration*(.33+n*.074),easing:'steps(16)',fill:'both'});
    }
    // Scrolling straight to the section should never force a wait for the animation.
    function skipIfAway(){
      if(scrollY>height/2)clearRoute();
    }
    const tidy=setTimeout(()=>clearRoute(),duration+1150);
    clearRoute=()=>{
      clearTimeout(tidy);
      window.removeEventListener('scroll',skipIfAway);
      route.remove();
      clearRoute=()=>{};
    };
    window.addEventListener('scroll',skipIfAway,{passive:true});
    hop.onfinish=()=>runner.remove();
  }
  document.addEventListener('pointermove',e=>{
    if(fox.hidden||prefersQuiet.matches||e.pointerType==='touch'||modal.open)return;
    const rect=fox.getBoundingClientRect();
    if(!rect.width)return;
    const dx=e.clientX-rect.x-rect.width/2, dy=e.clientY-rect.y-rect.height/2;
    fox.classList.toggle('near',Math.hypot(dx,dy)<rect.width*1.85);
    const side=fox.dataset.stop==='4'?-dx:fox.dataset.stop==='3'?dy:dx;
    const gaze=Math.abs(side)<rect.width*.55?'front':side<0?'left':'right';
    if(fox.dataset.gaze!==gaze)fox.dataset.gaze=gaze;
  },{passive:true});
  document.addEventListener('pointerleave',()=>{fox.classList.remove('near');fox.dataset.gaze='front'});
  return {place,depart,fox};
})();
