'use strict';
// Defaults live next to their HTML elements and work records. Overrides are plain text.
const copyBank=(()=>{
  const base=Object.create(null),current=Object.create(null),bindings=new Map();
  function add(key,initial,element,attribute){
    base[key]=initial;
    if(element)bindings.set(key,{element,attribute});
  }
  document.querySelectorAll('[data-text]').forEach(el=>add(el.dataset.text,el.textContent));
  add('page.title',document.title,document.querySelector('title'));
  const meta=document.querySelector('meta[name="description"]');
  add('page.description',meta.content,meta,'content');
  for(const id of ['atmos','film','ar']){
    const img=document.querySelector('#'+id+' .paper img');
    add(id+'.alt',img.alt,img,'alt');
  }
  add('works.link','unityroom で遊ぶ');
  for(const [i,word] of ['タイピング','インクリメンタル','ゲーム'].entries()){
    add('typing.word'+(i+1),word);
    add('typing.keys'+(i+1),'');
  }
  for(const w of portfolioWorks){
    const prefix='work.'+w.id+'.';
    for(const key of ['title','date','genre','description'])add(prefix+key,w[key]);
    add(prefix+'jam',w.jam?'unityroom 1週間ゲームジャム「'+w.jam+'」投稿作品':'');
    add(prefix+'role',w.role?'担当　'+w.role:'');
  }
  for(const key of Object.keys(base)){
    if(typeof window.publishedText[key]==='string')base[key]=window.publishedText[key];
    current[key]=base[key];
  }
  function render(root=document){
    for(const el of root.querySelectorAll('[data-text]')){
      const key=el.dataset.text;
      let value=current[key];
      if(value===undefined)continue;
      if(el.hasAttribute('data-month'))value=value.replace(/^(\d{4}\.\d{2})\.\d{2}$/,'$1');
      if(el.textContent!==value)el.textContent=value;
      if(el.hasAttribute('data-optional'))el.hidden=!value;
    }
    if(root===document){
      for(const [key,{element,attribute}] of bindings){
        if(attribute)element.setAttribute(attribute,current[key]);
        else element.textContent=current[key];
      }
      const title=document.querySelector('.identity h1');
      const normal=current['top.logo']==='鈴木周平';
      const alias=document.querySelector('.alias');
      alias.querySelector('img').hidden=current['about.name']!=='まーれん';
      alias.querySelector('span').hidden=current['about.name']==='まーれん';
      title.querySelector('img').hidden=!normal;
      title.querySelector('span').hidden=normal;
      document.querySelector('.brand').setAttribute('aria-label',current['top.logo']+' トップへ');
      document.querySelector('#universe').setAttribute('aria-label',current['top.logo']+'のポートフォリオ');
    }
    for(const el of root.querySelectorAll('.cover[data-id]'))el.setAttribute('aria-label',current['work.'+el.dataset.id+'.title']+'の詳細');
  }
  function update(draft={}){
    for(const key of Object.keys(base))current[key]=typeof draft[key]==='string'?draft[key]:base[key];
    for(const w of portfolioWorks){
      for(const key of ['title','date','genre','description'])w[key]=current['work.'+w.id+'.'+key];
    }
    render();
    document.querySelectorAll('#selector button').forEach(b=>b.setAttribute('aria-label',current['work.'+b.dataset.id+'.title']));
  }
  update();
  return {base,render,update,text:key=>current[key]};
})();
