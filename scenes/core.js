'use strict';
window.scenes.core=({ctx:g,images,win,quiet,sound,time})=>{
  let drag=null,distance=0,pulled=-1,over=false,done=false;
  const onHandle=(x,y)=>Math.abs(y-72)<22&&x>136&&x<230;
  function release(){
    if(distance<43||pulled>=0)return;
    pulled=time();drag=null;sound(150,236);
  }
  function draw(t,dt){
    const elapsed=pulled<0?0:t-pulled;
    if(pulled>=0)distance=Math.min(151,distance+dt*280);
    else if(!drag)distance=Math.max(0,distance-dt*132);
    const gap=pulled<0?5:Math.max(0,5-Math.floor(elapsed*elapsed*65));
    const u=quiet?0:Math.round(2*Math.sin(t*3.6));
    g.drawImage(images.base,-6,116);
    g.save();g.translate(98,72+gap);g.scale(1,-1);
    g.drawImage(images.dome,-43,-42);g.restore();
    g.drawImage(images.dome,55,72-gap-42);
    if(gap>0){
      g.fillStyle='#73d8ff';g.fillRect(60,72-gap,76,2*gap);
      g.fillStyle='#c4fcfb';g.fillRect(73,72-gap,51,2*gap);
    }
    const x=82+Math.round(distance);
    g.drawImage(images.driver,x,62);
    if(pulled<0){
      for(let j=0;j<2;j++){
        g.fillStyle=j===0?'#fff3c2':'#ff839c';
        for(let i=-5;i<=5;i++)g.fillRect(Math.min(236,x+142+u+j*8)-Math.abs(i),72+i,3,1);
      }
      if(drag===null&&!over){
        const phase=quiet?0:(t%2.3)/2.3;
        const offset=Math.round(21*Math.min(1,Math.max(0,phase*2-.27)));
        g.globalAlpha=phase>.78?(1-phase)/.22:1;
        g.drawImage(images.cursor,159+offset,74);
        g.globalAlpha=1;
      }
    }else if(!gap&&!done){done=true;win()}
  }
  function move(x){
    if(!drag)return;
    distance=Math.max(0,Math.min(77,x-drag.start));release();
  }
  return {draw,
    down(x,y){if(onHandle(x,y)&&pulled<0)drag={start:x-distance}},
    move,up(x){move(x);drag=null},cancel(){drag=null},
    hover(x,y){over=onHandle(x,y)},
    cursor:(x,y)=>drag?'grabbing':onHandle(x,y)?'grab':'default',
    key(e){
      if(e.key!=='ArrowRight'||pulled>=0)return;
      e.preventDefault();distance=44;release();
    }
  };
};
