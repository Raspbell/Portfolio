'use strict';
window.scenes.typing = ({ ctx, images, win, sound, quiet, time, layer }) => {
  const original=['タイピング','インクリメンタル','ゲーム'];
  const words=original.map((w,i)=>copyBank.text('typing.word'+(i+1)).trim()||w);
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))
    .replace(/[−‐‑–—]/g,'-').replace(/’/g,"'").replace(/\s/g,'');
  const kana = {
    タ:['ta'], イ:['i'], ピ:['pi'], ン:['nn',"n'",'xn','n'], グ:['gu'],
    ク:['ku','cu'], リ:['ri'], メ:['me'], ル:['ru'], ゲ:['ge'], ー:['-','e','エ'], ム:['mu']
  };
  for(const [row,roman] of [
    ['アイウエオ','a i u e o'],['カキクケコ','ka ki ku ke ko'],['サシスセソ','sa shi su se so'],['タチツテト','ta chi tsu te to'],
    ['ナニヌネノ','na ni nu ne no'],['ハヒフヘホ','ha hi fu he ho'],['マミムメモ','ma mi mu me mo'],['ヤユヨワヲ','ya yu yo wa wo'],
    ['ラリルレロ','ra ri ru re ro'],['ガギグゲゴ','ga gi gu ge go'],['ザジズゼゾ','za ji zu ze zo'],['ダヂヅデド','da di du de do'],
    ['バビブベボ','ba bi bu be bo'],['パピプペポ','pa pi pu pe po'],['ァィゥェォ','xa xi xu xe xo'],['ャュョッヴ','xya xyu xyo xtu vu']
  ])Array.from(row).forEach((ch,i)=>{kana[ch]||=[roman.split(' ')[i]]});
  // A custom reading can also supply the keys for kanji or a nonstandard spelling.
  function reading(word){
    const custom=copyBank.text('typing.keys'+(current+1)).trim();
    const chars=Array.from(normalize(word));
    if(custom)return custom.split(/\s+/).map(s=>[normalize(s)]).filter(a=>a[0]);
    return chars.map(c=>[...(kana[c]||[c]),c]);
  }
  const example=options=>options.includes('ン')?'n':options[0];
  // "n" is enough before a consonant. A second "n" belongs to the same worker.
  function read(value,word) {
    const s=normalize(value);
    const tokens=reading(word);
    let offset=0, done=0, rest='';
    for(const options of tokens){
      const match=options.find(o=>s.startsWith(o,offset));
      if(match){
        offset+=match.length;
        done++;
        continue;
      }
      const tail=s.slice(offset);
      const part=options.find(o=>tail && o.startsWith(tail));
      if(part)offset+=tail.length;
      rest=(part?part.slice(tail.length):example(options))+tokens.slice(done+1).map(example).join('');
      break;
    }
    // A single kana is also a valid committed IME character.
    const progress=done+(s.length===offset&&done<tokens.length&&tokens.length===1?offset/tokens[0][0].length:0);
    return {done:Math.floor(progress*Array.from(word).length/tokens.length),rest,value:s.slice(0,offset),wrong:offset!==s.length};
  }

  layer.innerHTML=`
    <div class="factory-entry">
      <div class="factory-word" id="factory-word"></div>
      <div class="factory-box">
        <div class="factory-ghost" aria-hidden="true"><span></span><span></span></div>
        <input type="text" id="factory-input" aria-labelledby="factory-word" autocomplete="off"
          spellcheck="false" autocapitalize="off" autocorrect="off" inputmode="text">
      </div>
    </div>`;
  const input=layer.querySelector('input');
  const label=layer.querySelector('.factory-word');
  const box=layer.querySelector('.factory-box');
  const [before,after]=layer.querySelectorAll('.factory-ghost span');
  const boxClass=(name,yes)=>box.classList.toggle(name,yes);
  let current=0, hired=1, composing=false, finished=false;
  let wrongUntil=-1, nextAt=Infinity, winAt=Infinity, hit=-1;
  // New workstations fill the room from front to back, starting at the middle.
  const seats=[5,7,5].flatMap((count,r)=>Array.from({length:count},(_,i)=>({
    x:120+Math.ceil(i/2)*(i%2?-32:32), y:80-r*25
  })));
  const arrivals=[-10];
  function updateDisplay(result) {
    const word=words[current];
    label.dataset.number=current+1;
    const wide=Math.max(Array.from(word).length,(result.value.length+result.rest.length)*.46);
    label.style.fontSize=wide>9?Math.min(4.6,68/wide)+'cqw':'';
    box.style.fontSize=(result.value.length+result.rest.length)>19?Math.min(4.2,83/(result.value.length+result.rest.length))+'cqw':'';
    label.replaceChildren(...Array.from(word,(c,i)=>{
      const el=document.createElement('span');
      el.textContent=c;
      if(i<result.done)el.className='typed';
      else if(i===result.done)el.className='target';
      return el;
    }));
    before.textContent=result.value;
    after.textContent=result.rest;
  }
  function advance() {
    current++; nextAt=Infinity;
    boxClass('solved',false);
    updateDisplay(read('',words[current]));
  }
  function commit(preview=false) {
    if(finished||Number.isFinite(winAt))return;
    if(Number.isFinite(nextAt)){
      if(!input.value)return;
      advance();
    }
    const word=words[current], result=read(input.value,word);
    const t=time();
    if(!preview&&input.value!==result.value)input.value=result.value;
    updateDisplay(result);
    const count=hired+result.done;
    if(arrivals.length>count)arrivals.length=count;
    const added=arrivals.length<count;
    while(arrivals.length<count){
      arrivals.push(Math.max(t,arrivals.at(-1)+(quiet ? 0 : .105)));
    }
    // Let the IME own the field until confirmation. Kana already formed can
    // bring people in one by one even when the whole word is still composing.
    if(preview){
      if(added)sound(420+count*24);
      return;
    }
    if(result.wrong){
      wrongUntil=t+.22;
      sound(141);
    }else{
      wrongUntil=-1;
      hit=t;
      sound(added?420+count*24:264);
    }
    if(result.done===Array.from(word).length){
      hired=count;
      boxClass('solved',true);
      sound(610,820);
      const settled=arrivals.at(-1)+(quiet ? .2 : .52);
      if(current===words.length-1){
        input.readOnly=true;
        input.blur();
        winAt=settled+.12;
      }else{
        // Keep the completed word visible, but accept the next keystroke immediately.
        input.value='';
        before.textContent='';
        after.textContent=result.value;
        nextAt=Math.max(t+.34,settled-.2);
      }
    }
  }
  input.addEventListener('compositionstart',()=>{
    composing=true;
    boxClass('composing',true);
    if(Number.isFinite(nextAt))advance();
  });
  input.addEventListener('compositionend',()=>{
    composing=false;
    boxClass('composing',false);
    commit();
  });
  input.addEventListener('input',e=>commit(e.isComposing||composing));
  const focus=()=>{if(!input.readOnly)input.focus({preventScroll:true})};
  updateDisplay(read('',words[0]));
  if(window===parent&&!matchMedia('(pointer: coarse)').matches)focus();

  function draw(t){
    if(t>=nextAt)advance();
    boxClass('mistake',t<wrongUntil);
    ctx.drawImage(images.factory,0,0);
    for(const first of [5,12]){
      if(!(arrivals[first]<=t))continue;
      const y=seats[first].y;
      for(let x=0;x<240;x+=80){
        ctx.drawImage(images['factory-workers'],0,96,80,5,x,y-1,80,5);
      }
    }
    const first=Math.max(0,arrivals.length-seats.length);
    for(let i=arrivals.length-1;i>=first;i--){
      const age=t-arrivals[i];
      if(age<0)continue;
      const seat=seats[i%seats.length];
      const phase=t*(i?4+.2*(i%4):3)+i*1.413;
      const frame=quiet?0:phase%16<.36?2:!i&&t-hit<.16?1:Math.floor(phase)%2;
      const progress=quiet?1:Math.min(1,age/.5);
      const jump=Math.round(7*Math.sin(progress*Math.PI));
      const size=Math.min(1,.55+progress*1.4);
      const half=Math.round(15*size),height=Math.round(24*size);
      ctx.drawImage(images['factory-workers'],frame*30,(i%4)*24,30,24,
        seat.x-half,seat.y-height-jump,half*2,height);
    }
    for(let i=0;i<3;i++){
      ctx.fillStyle=i<current||Number.isFinite(winAt)?'#76e8e7':i===current?'#ff89a8':'#544e7a';
      ctx.fillRect(202+i*7,116,4,4);
    }
    if(t-hit<.18){
      ctx.fillStyle='#ff89a8';
      ctx.fillRect(21+(input.value.length%5)*3,115,2,1);
    }
    if(!finished&&t>=winAt){
      finished=true;
      sound(523,659,784,1047);
      win();
    }
  }
  return {
    draw,down:focus,move(){},up(){},cancel(){},
    cursor:()=>input.readOnly?'default':'text',
    key(e){
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        focus();
      }
    },
    previewWord(index){current=index;input.value='';updateDisplay(read('',words[current]))},
    destroy(){input.blur();layer.replaceChildren()}
  };
};
