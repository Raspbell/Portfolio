'use strict';
window.scenes.scenery = ({ctx:g, images, sound, time, win, quiet}) => {
  const pieces = [[122,11],[24,48],[216,43],[120,83]].map(([x,y],i)=>({
    x, y, start:36+56*i, image:images['piece'+i], placed:false, landed:-1
  }));
  let held=null, hover=null, focus=null, px=0, py=0, offset=0, returning=null, started=time();
  const tray=(x,y)=>pieces.find(p=>!p.placed && Math.abs(p.start-x)<26 && y>=112 && y<=147);
  const close=(x,y)=>held && Math.hypot(x-held.x,y-held.y)<14;
  const overTarget=()=>close(px,py) || close(px,py-offset);
  const round=Math.round;
  function paint(img,x,y,alpha=1){
    g.globalAlpha=alpha;
    g.drawImage(img,round(x)-Math.floor(img.width/2),round(y)-Math.floor(img.height/2));
    g.globalAlpha=1;
  }
  function rect(c,x,y,w,h){
    g.fillStyle=c;
    g.fillRect(round(x),round(y),w,h);
  }
  function draw(t){
    const age=t-started;
    g.drawImage(images.classroom,0,0);
    rect('#141635',0,112,240,32);
    rect('#594982',0,112,240,1);
    for(const p of pieces){
      const tint=p===held||p===hover||p===focus?'#85f8e3':'#625793';
      const x=p.start;
      rect(tint,x-20,115,40,27);
      rect(tint,x-22,117,44,23);
      rect('#2c2851',x-20,116,40,25);
      rect('#2c2851',x-21,117,42,23);
      if(p.placed){
        const dt=t-p.landed;
        paint(p.image,p.x,p.y);
        for(let i=0;i<4;i++)rect('#7bf9d6',x-6+i,127+i,2,2);
        for(let i=0;i<8;i++)rect('#7bf9d6',x-2+i,131-i,2,2);
        if(dt<.53){
          const r=quiet?13:10+dt*21;
          for(let i=0;i<6;i++){
            const a=i*Math.PI/3, sx=p.x+r*Math.cos(a), sy=p.y+r*Math.sin(a);
            const n=dt<.34?2:1;
            rect('#753f72',sx-n-1,sy-1,3+2*n,3);
            rect('#753f72',sx-1,sy-n-1,3,3+2*n);
            rect('#fffa70',sx-n,sy,1+2*n,1);
            rect('#fffa70',sx,sy-n,1,1+2*n);
            rect('#fff',sx,sy,1,1);
          }
        }
      }else if(held===p){
        paint(p.image,x,128,.22);
      }else if(returning?.piece===p){
        const f=Math.min(1,(t-returning.t)*5);
        paint(p.image,returning.x+(x-returning.x)*f,returning.y+(128-returning.y)*f);
        if(f>=1)returning=null;
      }else paint(p.image,x,128);
    }
    if(held){
      if(overTarget()) paint(held.image,held.x,held.y);
      else paint(held.image,px,py-offset);
    }else if(!returning && !pieces.some(p=>p.placed)){
      const first=pieces[0], u=age%4;
      if(quiet || u<2.9){
        paint(first.image,first.x,first.y,.28);
        const f=quiet?0:Math.min(1,Math.max(0,(u-.65)/1.6));
        const x=first.start+(first.x-first.start)*f,y=128+(first.y-128)*f;
        if(f>0)paint(first.image,x,y,.66);
        paint(images.cursor,x+6,y+6);
      }
    }
  }
  function down(x,y,event){
    const p=tray(x,y);
    if(!p)return;
    held=p;
    hover=focus=returning=null;
    px=x;py=y;
    const touch=event?.pointerType==='touch' || event==='touch' || window.matchMedia('(pointer: coarse)').matches;
    offset=touch?19:0;
    sound(488);
  }
  function move(x,y){
    if(!held){hover=tray(x,y);return}
    px=x;py=y;
  }
  function up(x,y){
    if(!held)return;
    move(x,y);
    const p=held;
    const good=overTarget();
    held=hover=null;offset=0;
    if(good){
      p.placed=true;p.landed=time();
      sound(784,1047);
      if(pieces.every(item=>item.placed))win();
    }else{
      if(!quiet)returning={piece:p,x:px,y:py,t:time()};
      sound(260,195);
    }
  }
  function cancel(){held=hover=focus=returning=null;offset=0}
  function key(e){
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;
    e.preventDefault();
    const left=pieces.filter(p=>!p.placed);
    if(!left.length)return;
    if(e.key==='Enter'||e.key===' '){
      if(e.repeat)return;
      if(held){up(px,py);focus=pieces.find(p=>!p.placed)}
      else{down((focus||left[0]).start,128);offset=0}
    }else if(!held){
      const step=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
      focus=left[(left.indexOf(focus)+step+left.length)%left.length];
    }else{
      if(e.key==='ArrowLeft')px=Math.max(0,px-6);
      if(e.key==='ArrowRight')px=Math.min(239,px+6);
      if(e.key==='ArrowUp')py=Math.max(0,py-6);
      if(e.key==='ArrowDown')py=Math.min(128,py+6);
    }
  }
  return {draw,down,move,up,cancel,key,hover:move,cursor:(x,y)=>held?'grabbing':tray(x,y)?'grab':'default'};
};
