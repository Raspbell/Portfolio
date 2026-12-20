'use strict';
window.scenes.beastack = ({ctx:g, images, win, sound, quiet, time}) => {
  const {bowl,fox,monkey,seal} = images;
  const cyan='#6bf8ec', pink='#ff789a', gold='#ffe36b', ink='#11132c', cream='#fffbee';
  const round=Math.round, clamp=n=>Math.max(0,Math.min(1,n));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const animal=(img,x,y)=>({img,x,y,ox:x,oy:y});
  let animals=[],chain=[],evolving=null,drag=null,focus=null,level=0,finished=false;
  const begin=time(), mergeDuration=quiet ? .24 : .75;
  const ready=begin+(quiet ? 0 : .56);
  let last=begin;
  for(const y of [100,68,36]) for(const x of [80,120,160]) animals.push(animal(fox,x,y));

  // Find the least disruptive way to pack the remaining heads into the bowl.
  // Seven heads at most, so every possible assignment is inexpensive.
  function pack(list,places) {
    let best=Infinity,result;
    function assign(i,cost,slots,used){
      if(cost>=best)return;
      if(i===list.length){best=cost;result=used;return}
      slots.forEach((s,j)=>{
        const [x,y]=s, a=list[i];
        assign(i+1,cost+(x-a.x)**2+(y-a.y)**2,slots.filter((_,k)=>k!==j),[...used,s]);
      });
    }
    assign(0,0,places,[]);
    list.forEach((a,i)=>{
      a.ox=a.x; a.oy=a.y;
      [a.x,a.y]=result[i];
    });
  }

  function evolve(){
    const removed=chain;
    const tail=removed[2];
    const next=animal(level===3?seal:monkey,tail.x,tail.y);
    animals=animals.filter(a=>!removed.includes(a));
    animals.push(next);
    chain=[];drag=null;focus=null;
    level++;
    if(level===1){
      pack(animals,[[80,100],[120,100],[160,100],[80,68],[120,68],[160,68],[120,36]]);
    }else if(level===2){
      pack(animals,[[80,100],[120,100],[160,100],[100,70],[140,70]]);
    }else if(level===3){
      pack(animals,[[80,100],[120,100],[160,100]]);
    }else pack([next],[[120,95]]);
    evolving={start:time(),removed,next};
    sound(659,830,988);
  }
  function connect(a){
    if(!a||a===chain.at(-1))return;
    if(a===chain.at(-2)){chain.pop();return}
    if(chain.includes(a)||chain.length&&a.img!==chain[0].img)return;
    chain.push(a);last=time();
    sound([392,494,587][chain.length-1]);
    if(chain.length===3)evolve();
  }
  function near(x,y){
    let best=null,d=21;
    for(const a of animals){
      const r=dist(a,{x,y});
      if(r<d){best=a;d=r}
    }
    return best;
  }
  function enabled(){return !finished&&!evolving&&time()>=ready}
  function down(x,y){
    if(!enabled())return;
    focus=null;
    const a=near(x,y);
    if(!a){cancel();return}
    if(a===chain.at(-1)){
      drag={x,y,same:true,origin:{x,y}};
      return;
    }
    if(chain.length&&chain[0].img!==a.img)chain=[];
    drag={x,y,origin:{x,y}};
    connect(a);
  }
  function move(x,y){
    if(!drag||!enabled())return;
    const from=drag;
    const n=Math.max(1,Math.ceil(dist(from,{x,y})/4));
    for(let j=1;j<=n;j++){
      const u=from.x+(x-from.x)*j/n, v=from.y+(y-from.y)*j/n;
      const a=near(u,v);
      if(a&&dist(a,{x:u,y:v})<15)connect(a);
      if(!drag)return;
    }
    drag={...drag,x,y,moved:drag.moved||dist(drag.origin,{x,y})>9};
  }
  function up(x,y){
    if(!drag)return;
    move(x,y);
    if(!drag)return;
    if(drag.moved)chain=[];
    else if(drag.same)chain.pop();
    drag=null;
  }
  function cancel(){chain=[];drag=null;focus=null;last=time()}
  function key(e){
    if(!enabled()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;
    e.preventDefault();
    if(!focus)focus=animals.find(a=>a.img===fox)||animals[0];
    if(e.key===' '||e.key==='Enter'){
      if(chain.at(-1)===focus)chain.pop();
      else connect(focus);
      return;
    }
    const {x,y}=focus;
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    const weight=a=>dist(focus,a)+Math.abs(dx*(a.y-y)+dy*(a.x-x))*.5;
    focus=animals.filter(a=>(a.x-x)*dx+(a.y-y)*dy>0)
      .sort((a,b)=>weight(a)-weight(b))[0]||focus;
  }

  function rect(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(round(x),round(y),w,h);
  }
  function sprite(a,x,y,k=2){
    const w=round(a.img.width*k),h=round(a.img.height*k);
    if(w>0&&h>0)g.drawImage(a.img,round(x-w/2),round(y-h/2),w,h);
  }
  function link(x,y,X,Y,c,w=2){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
    for(let j=0;j<=n;j++)rect(x+(X-x)*j/n-1,y+(Y-y)*j/n-1,w,w,c);
  }
  function halo(x,y,c){
    for(const i of [-1,1])for(const j of [-1,1]){
      rect(x+i*18-1,y+j*10-4,2,8,c);
      rect(x+i*15-3,y+j*14-1,6,2,c);
    }
  }
  function guide(t){
    // This is the only prompt. It disappears on the first successful trio.
    const u=quiet?1:clamp(((t-last-.44)%2.25)/1.25), x=round(80+80*u);
    for(let i=80;i<160;i+=5)rect(i,47,3,2,cream);
    rect(80,46,x-80,4,ink);
    rect(80,47,x-80,2,cyan);
    for(const n of [80,120,160]){
      rect(n-4,44,8,8,ink);
      rect(n-3,45,6,6,n<=x?cyan:cream);
      rect(n-1,47,2,2,ink);
    }
    for(let j=0;j<6;j++)rect(x+2-j,47-j,2,2*j+2,ink);
    for(let j=0;j<4;j++)rect(x+1-j,47-j,1,2*j+2,cream);
  }
  function draw(t){
    g.save();
    g.imageSmoothingEnabled=false;
    g.drawImage(bowl,0,0);
    const ease=quiet?1:clamp((t-begin)/.56);
    if(evolving){
      const {start,removed,next}=evolving;
      const u=(t-start)/mergeDuration;
      const v=quiet?1:clamp((u-.25)/.6);
      const collapse=quiet?1:clamp((u-.07)/.24)**2;
      if(u<.31&&!quiet){
        removed.forEach(a=>{
          sprite(a,a.x+(next.ox-a.x)*collapse,a.y+(next.oy-a.y)*collapse,
            2-.9*collapse);
        });
      }
      for(const a of animals){
        const born=a===next;
        if(born&&u<.27&&!quiet)continue;
        const dx=1-(1-v)**3;
        const dy=quiet?1:v<.8?(v/.8)**2:1-.065*Math.sin((v-.8)*5*Math.PI);
        const x=a.ox+(a.x-a.ox)*dx, y=a.oy+(a.y-a.oy)*dy;
        const pop=quiet||!born?0:Math.sin(v*Math.PI);
        sprite(a,x,y-pop*(level===4?28:9),(level===4?3:2)+pop*.45);
        if(pop>.05){
          for(let j=0;j<8;j++){
            const angle=j*Math.PI/4;
            const s=round(3*pop);
            const p=x+Math.cos(angle)*(19+14*v), q=y-pop*(level===4?28:9)+Math.sin(angle)*(18+10*v);
            if(q<10||q>117)continue;
            rect(p-s,q,2*s+1,1,j%2?cream:gold);rect(p,q-s,1,2*s+1,j%2?cream:gold);
          }
        }
      }
      if(u>=1){
        evolving=null;
        if(level===4){finished=true;win()}
      }
    }else{
      animals.forEach((a,i)=>{
        const selected=chain.includes(a);
        const f=clamp((ease-i*.045)/.64);
        const drop=f<.84?(f/.84)**2:1-.03*Math.sin((f-.84)*Math.PI/.16);
        const y=-18+(a.y+18)*drop-(selected&&!quiet?2:0);
        if(chain.length&&chain[0].img!==a.img)g.globalAlpha=.55;
        sprite(a,a.x,y,finished?3:2);
        g.globalAlpha=1;
        if(a===focus||selected)halo(a.x,y,selected?cyan:pink);
      });
      if(level===0&&!chain.length&&t>=ready)guide(t);
      if(chain.length){
        const path=[...chain];
        if(drag&&drag.moved)path.push({x:drag.x,y:drag.y-8});
        for(let k=1;k<path.length;k++){
          const a=path[k-1],b=path[k];
          link(a.x,a.y+8,b.x,b.y+8,ink,4);
          link(a.x,a.y+8,b.x,b.y+8,cyan);
        }
        chain.forEach(a=>{rect(a.x-4,a.y+4,8,8,ink);rect(a.x-3,a.y+5,6,6,cyan)});
      }
    }
    g.restore();
  }
  return {draw,down,move,up,cancel,key,cursor:(x,y)=>enabled()&&near(x,y)?'pointer':'default'};
};
