'use strict';
window.scenes.swing=({ctx:g,images,quiet,win,sound,time})=>{
  const stars=[{x:78,y:95,mu:48},{x:157,y:50,mu:89}];
  const target={x:217,y:59};
  const round=Math.round,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const mint='#73f7e0',white='#fff9e5',pink='#ff8caf';
  function launch(){return {x:16,y:70,vx:1,vy:-.5}}
  let rocket=launch(),active=-1,hovered=-1,press=-10,second=false,success=false,fail=-1;
  let path=[],debt=0,started=0;
  // Fixed world-time steps. The clock slows for steering, never the velocity.
  // mu = G * M. Collision ends the flight before r can reach zero.
  function step(p,i){
    const s=stars[i], dx=s.x-p.x,dy=s.y-p.y;
    const k=.1*s.mu/Math.pow(dx*dx+dy*dy,1.5);
    p.vx+=dx*k;p.vy+=dy*k;
    p.x+=p.vx*.1;p.y+=p.vy*.1;
  }
  function check(p){
    if(dist(p,target)<13)return 1;
    if(p.x < -6 || p.x>247 || p.y < -6 || p.y>150 || stars.some(s=>dist(s,p)<14))return -1;
    return 0;
  }
  function trace(i,limit=145){
    const p={...rocket},points=[];
    let n=0,hit=0;
    while(n<limit*10 && !hit){
      step(p,i);
      if(n%41===0)points.push([p.x,p.y]);
      hit=check(p);n++;
    }
    return {points,hit};
  }
  function rect(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(round(x),round(y),w,h);
  }
  function dots(list,c,size=1){for(const [x,y] of list)rect(x,y,size,size,c)}
  function halo(x,y,r,c,angle,n,size){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n+angle;
      rect(x+Math.cos(a)*r,y+Math.sin(a)*r,size,size,c);
    }
  }
  function select(i){
    if(i<0||fail>=0||success||active===i)return;
    if(active<0)started=time();
    active=i;press=time();sound(i===0?440:660,i===0?554:830);
  }
  function update(t,dt){
    if(success||active<0)return;
    if(fail>=0){
      if(t-fail>.65){
        rocket=launch();path=[];fail=-1;active=-1;debt=0;second=false;
      }
      return;
    }
    const slow=active===0&&rocket.x>=108&&rocket.x<=115;
    const speed=slow?1.4:active===0&&rocket.x>99&&rocket.x<108?16:34;
    debt+=dt*speed;
    while(debt>=.1){
      debt-=.1;step(rocket,active);
      if(!path.length||Math.hypot(path.at(-1)[0]-rocket.x,path.at(-1)[1]-rocket.y)>3)path.push([rocket.x,rocket.y]);
      const result=check(rocket);
      if(result===1){success=true;win();break}
      if(result===-1||t-started>13){fail=t;sound(210,147);break}
    }
    if(!second&&active===0&&rocket.x>=108){second=true;sound(740)}
  }
  function draw(t,dt){
    update(t,dt);
    const beat=quiet?0:t;
    const standby=active===-1, steering=active===0&&rocket.x>=107&&rocket.x<=116;
    const guide=standby?0:steering?1:-1;
    const prediction=success||fail>=0?null:standby?trace(hovered<0?0:hovered,58):trace(steering?1:active);
    if(prediction){
      g.globalAlpha=standby?.77:1;
      dots(prediction.points,prediction.hit===1?mint:standby?'#aba9ed':'#a09ad4');
      g.globalAlpha=1;
    }
    dots(path,white);
    const goal=success||prediction?.hit===1;
    if(goal)halo(target.x,target.y,16,mint,beat*.23,24,1);
    g.drawImage(images.finish,target.x-9,target.y-14+round(Math.sin(beat*3)));
    if(success)halo(target.x,target.y,19+5*Math.sin(beat*8),white,beat,9,2);
    stars.forEach((s,i)=>{
      const chosen=active===i&&!success&&fail<0, prompt=guide===i, hot=hovered===i;
      const color=chosen?mint:prompt||hot?white:'#bcb5ee';
      const radius=round(18+Math.sin(beat*4+i)*(prompt||hot?2:1));
      halo(s.x,s.y,radius,color,beat*.5+i,25,1);
      if(prompt||chosen||hot){
        halo(s.x-.5,s.y-.5,radius+2,chosen?mint:'#ffe997',-beat*.88,4,2);
        if(!quiet){
          const f=chosen?1-(beat*1.45)%1:(beat*.83)%1;
          g.globalAlpha=.6*(chosen?f:1-f);
          halo(s.x,s.y,13+13*f,color,0,50,1);
          g.globalAlpha=1;
        }
      }
      if(chosen){
        for(let k=1;k<9;k++){
          const f=(k+beat*4%1)/10;
          const x=rocket.x+(s.x-rocket.x)*f,y=rocket.y+(s.y-rocket.y)*f;
          rect(x,y,f>.65?2:1,1,mint);
        }
      }
      const size=chosen&&t-press<.16?19:hot||prompt||chosen?27:24;
      g.drawImage(images.star,s.x-round(size/2),s.y-round(size/2),size,size);
    });
    if(!success){
      g.save();
      g.translate(round(rocket.x),round(rocket.y)+(standby?round(Math.sin(beat*3)):0));
      g.rotate(Math.atan2(rocket.vy,rocket.vx));
      if(fail>=0)g.globalAlpha=Math.max(0,1-(t-fail)*2);
      const flame=standby?5:9;
      rect(-10-flame,-2,flame+2,4,pink);
      rect(-10-flame-round(Math.sin(beat*28)*2)-2,-1,flame+4,2,'#ffef8a');
      g.drawImage(images.ship,-15,-9);
      g.restore();
    }
    if(guide>=0&&hovered!==guide&&fail<0){
      const s=stars[guide],cycle=beat%1.8;
      const bump=round(7*Math.min(1,Math.abs(.61-cycle)*2.6));
      g.drawImage(images.cursor,s.x+2+bump,s.y+6+bump);
      if(cycle>.49&&cycle<.76)halo(s.x+8,s.y+8,5,white,0,7,1);
    }
  }
  const index=(x,y)=>stars.findIndex(s=>dist(s,{x,y})<25);
  return {draw,down:(x,y)=>select(index(x,y)),hover:(x,y)=>hovered=index(x,y),
    cursor:(x,y)=>index(x,y)<0?'default':'pointer',
    key(e){
      if(!['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)||e.repeat)return;
      e.preventDefault();select(e.key==='ArrowLeft'?0:e.key==='ArrowRight'?1:active===0?1:0);
    }
  };
};
