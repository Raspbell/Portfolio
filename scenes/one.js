'use strict';
window.scenes.one=({ctx:g,images,win,sound,quiet,time})=>{
  const centers=[[44,36],[104,36],[44,96],[104,96]];
  // All five glyphs start on a common 12-unit lattice. Snap its pitch
  // to physical pixels so the same "1" rasterizes identically in every cell.
  const el=g.canvas;
  let k=1;
  const glyphs=[];
  const fit=()=>{
    const d=window.devicePixelRatio||1;
    const pitch=Math.max(1,Math.floor(el.parentElement.getBoundingClientRect().width*d/20));
    const w=pitch*20/d;
    el.style.width=w+'px';el.style.height=(w*.6)+'px';
    el.width=pitch*20;el.height=pitch*12;
    k=pitch/12;
    // Rasterize each glyph once and stamp the exact same bitmap on both sides.
    for(let i=0;i<12;i++){
      const tile=document.createElement('canvas');
      tile.width=Math.round(30*k);tile.height=Math.round(36*k);
      const ink=tile.getContext('2d');ink.imageSmoothingEnabled=false;
      ink.drawImage(images.ones,(i%4)*30,Math.floor(i/4)*36,30,36,0,0,tile.width,tile.height);
      glyphs[i]=tile;
    }
  };
  const observer=new ResizeObserver(fit);
  observer.observe(el.parentElement);fit();
  function destroy(){
    observer.disconnect();el.style.removeProperty('width');el.style.removeProperty('height');
    el.width=240;el.height=144;g.imageSmoothingEnabled=false;
  }
  const cream='#fffbea',mint='#77f9df',rose='#ff80a2',ink='#171630';
  let turn=0, sample=-1, focus=-1, over=-1, wrong=-1, locked=-1, tap=-1, done=false, rejected=new Set();
  function pick(){
    const choice=Math.floor(Math.random()*(sample<0?4:3));
    sample=sample>=0&&choice>=sample?choice+1:choice;
    rejected.clear();wrong=-1;locked=-1;
  }
  pick();
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
  function panel(x,y,w,h,c,n=3){
    box(x+n,y,w-n*2,h,c);box(x,y+n,w,h-2*n,c);
  }
  function mark(x,y,n){
    g.save();g.resetTransform();
    g.drawImage(glyphs[turn*4+n],Math.round((x-15)*k),Math.round((y-18)*k));
    g.restore();
  }
  function press(n){
    if(n<0||locked>=0||rejected.has(n))return;
    tap=time();
    if(n===sample){
      locked=n;sound(622,784);
    }else{
      wrong=n;rejected.add(n);sound(196,139);
    }
  }
  function draw(t){
    g.scale(k,k);
    const dt=t-tap;
    if(!done&&locked>=0&&dt>.59){
      if(turn<2){turn++;pick()}else {done=true;win()}
    }
    centers.forEach(([cx,cy],i)=>{
      const correct=locked===i, failed=rejected.has(i), miss=i===wrong&&dt<.35;
      const x=cx+(miss&&!quiet?Math.round(2*Math.sin(dt*45)):0);
      const hot=over===i||focus===i;
      const y=cy+(correct||failed?3:0);
      panel(x-26,cy-26,52,55,ink);
      panel(x-24,cy-24,48,51,hot||correct?mint:'#8375bd');
      panel(x-24,y-24,48,47,miss?rose:failed?'#8e8eab':correct?mint:hot?'#d4fff4':cream);
      mark(x,y,i);
      if(correct){
        for(let j=0;j<3;j++)box(x+9+j*2,y+14+j*2,3,3,ink);
        for(let j=0;j<5;j++)box(x+14+j*2,y+18-j*2,3,3,ink);
      }
    });
    for(const y of [60,68])box(137,y,14,3,locked>=0?mint:cream);
    // The sample has no button depth, just viewfinder corners.
    panel(159,31,58,58,ink);
    panel(164,36,48,48,locked>=0?mint:cream);
    mark(188,60,sample);
    for(const a of [-1,1])for(const b of [-1,1]){
      const x=188+a*30,y=60+b*30;
      box(x-(a>0?10:0),y,12,2,mint);box(x,y-(b>0?10:0),2,12,mint);
    }
    for(let i=0;i<3;i++){
      const col=i<turn||i===turn&&locked>=0?mint:i===turn?rose:'#918bb6';
      box(174+i*13,109,7,3,col);box(176+i*13,107,3,7,col);
    }
  }
  const index=(x,y)=>centers.findIndex(([a,b])=>Math.abs(x-a)<26&&Math.abs(y-b)<27);
  return {draw,destroy,down:(x,y)=>press(index(x,y)),cursor:(x,y)=>index(x,y)<0?'default':'pointer',
    hover(x,y){over=index(x,y);focus=-1},
    key(e){
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;
      e.preventDefault();
      if(focus<0)focus=0;
      else if(e.key==='Enter'||e.key===' ')press(focus);
      else focus^=e.key==='ArrowUp'||e.key==='ArrowDown'?2:1;
    }
  };
};
