// The homepage owns the language, motion and rendering preferences in shared.js.
(() => {
'use strict';

const work=$('#work'), works=$('#works'), guide=work.querySelector('.guide'), topicSelect=$('#topics');
const {news,projects,posts=[]}=JSON.parse($('#folio-data').textContent);
const bySlug=Object.fromEntries(projects.map(project=>[project.slug,project]));
const linksOf=project=>Object.fromEntries(project.links.map(link=>[link.label_en,link.url]));
const swe=bySlug['swe-shift'], mind=bySlug.mindrl, omni=bySlug['mind-omni'];
const robot=bySlug['awesome-robot-use-agent'], lumina=bySlug['lumina-mgpt-2-0'];
const music=bySlug['awesome-vision-to-music'], lab=bySlug.aisafetylab;
const refs=news.flatMap(item=>item.references||[]).filter(ref=>ref.url&&ref.title);
const paper=name=>refs.find(ref=>ref.title.startsWith(name+':'));
const dial=linksOf(omni).DIAL;
const text=(en,zh)=>locale()?zh:en;
const esc=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

// Each work has one drawing. Papers and projects can point to the same work.
const entries={
  robot:{
    name:robot.title, topic:'physical', project:'Collection',
    desc:'A collection of papers, code and demos on agents that use robots as tools.',
    zh:robot.home?.zh,
    links:{Collection:linksOf(robot).Website, GitHub:robot.primary_url}
  },
  swe:{
    name:swe.title, topic:'agents', project:'Benchmark', venue:'Preprint · 2026',
    desc:'All 17 coding agents solved fewer tasks when the workspace changed mid-task.',
    zh:swe.home?.zh,
    links:{Paper:swe.primary_url, Code:linksOf(swe).Code, Video:swe.video_url, Results:linksOf(swe).Results}
  },
  mind:{
    name:mind.title, topic:'models', project:'Method', venue:'NeurIPS 2026',
    desc:'How should different generative policies learn from the same reward?',
    zh:'面对同一个奖励，不同的生成策略该如何学习？',
    links:{OpenReview:mind.primary_url, Poster:linksOf(mind).Poster}
  },
  // The blog archive already supplies published posts newest first. Only
  // the introductory essay owns the book animation and its margin note.
  ...Object.fromEntries(posts.map(post=>[
    post.slug==='why-the-blog'?'blog':'post-'+post.slug,
    {name:post.title, topic:'notes', post, desc:post.summary, zh:post.summary_zh, links:{'Read essay':post.permalink}}
  ])),
  dial:{
    name:'DIAL', topic:'physical', venue:'Preprint · 2026',
    desc:'At the same junction, different intentions call for different routes.',
    zh:omni.home?.zh,
    links:{Paper:dial, 'Mind-Omni':omni.primary_url}
  },
  tide:{
    name:'TIDE', topic:'models', venue:'AAAI 2026',
    desc:'What changes inside a diffusion transformer as an image takes shape?',
    zh:'当图像逐渐成形时，扩散模型的 Transformer 内部发生了什么变化？',
    links:{Paper:paper('TIDE').url}
  },
  omni:{
    name:omni.title, topic:'physical', project:'Project series',
    desc:'A family of Physical AI projects, including DIAL for driving.',
    zh:'一组 Physical AI 项目，包括研究驾驶规划的 DIAL。',
    links:{Project:omni.primary_url, 'DIAL paper':dial}
  },
  lumina:{
    name:lumina.title, topic:'models', project:'Model',
    desc:'A model for generating, editing and predicting images.',
    zh:lumina.summary_zh,
    links:{Code:lumina.primary_url}
  },
  black:{
    name:'BlackDAN', topic:'safety', venue:'ICML 2025 · New in ML Workshop',
    desc:'A study of black-box jailbreaks in large language models.',
    zh:'研究大语言模型在黑盒条件下受到的越狱攻击。',
    links:{Workshop:paper('BlackDAN').url}
  },
  medical:{
    name:'Medical MLLM Is Vulnerable', topic:'safety', venue:'AAAI 2025',
    desc:'Testing medical models with mismatched images and text.',
    zh:'用图文不匹配的输入测试医学多模态大模型。',
    links:{Paper:paper('Medical MLLM Is Vulnerable').url}
  },
  music:{
    name:music.title, topic:'models', project:'Collection',
    desc:'Resources for generating music from images and video.',
    zh:'收集从图像和视频生成音乐的相关资源。',
    links:{GitHub:music.primary_url}
  },
  lab:{
    name:lab.title, topic:'safety', project:'Framework',
    desc:'Tools for studying risks and evaluating defenses in language models.',
    zh:lab.summary_zh,
    links:{Code:lab.primary_url}
  }
};
const themes={agents:'Coding agents',physical:'Physical AI',models:'Generative models',safety:'AI safety',notes:'Life & writing'};
const types={all:'All',papers:'Papers',blog:'Blog',code:'Code',projects:'Projects'};
const zh={
  'Coding agents':'编程智能体','Physical AI':'物理智能','Generative models':'生成模型','AI safety':'AI 安全','Life & writing':'生活与写作',
  All:'全部',Papers:'论文',Blog:'博客',Code:'代码',Projects:'项目',Paper:'论文',Project:'项目',
  'Preprint · 2026':'预印本 · 2026',
  'Project series':'系列项目',Collection:'合集',Model:'模型',Framework:'框架',
  Video:'视频',Results:'实验结果',Poster:'海报','Read essay':'阅读原文','DIAL paper':'DIAL 论文',Workshop:'研讨会'
};
const local=label=>text(label,zh[label]||label);
const select={
  all:()=>true,papers:e=>e.venue,blog:e=>e.post,code:e=>e.links.Code,projects:e=>e.project
};
const order=Object.keys(entries),size=10;
// Keep bookmarks to the former homepage sections and individual works usable.
const aliases={publications:'papers',writing:'blog',news:'all',studies:'all','selected-projects':'all'};
const anchors={swe:'swe',mind:'mindrl',dial:'dial',robot:'robot'};
let current,lastRead;
function address({type='all',page=1,topic=''}={}){
  const params=new URLSearchParams();
  if(topic) params.set('topic',topic);
  if(page>1) params.set('page',page);
  return '#'+type+(params.toString()?'?'+params:'');
}
function readLocation(){
  const [path,search]=location.hash.slice(1).split('?');
  const params=new URLSearchParams(search);
  const item=order.find(id=>anchors[id]===path);
  const section=Object.hasOwn(aliases,path)?aliases[path]:path;
  const filter=Object.hasOwn(types,section);
  const type=filter?section:'all';
  const available=order.filter(id=>select[type](entries[id]));
  const topics=new Set(available.map(id=>entries[id].topic));
  const choice=filter&&params.get('topic');
  const topic=topics.has(choice)?choice:'';
  const filtered=available.filter(id=>!topic||entries[id].topic===topic);
  const pages=Math.max(1,Math.ceil(filtered.length/size));
  const requested=item?Math.floor(order.indexOf(item)/size)+1:parseInt(params.get('page'),10)||1;
  const page=Math.min(pages,Math.max(1,requested));
  return {type,topic,page,pages,topics,filtered,item,filter,path};
}

const outbound='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10l8-8M2 2h8v8"/></svg>';
function external(url,label,attrs=''){
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${attrs}>${label}</a>`;
}
function illustration(id,post){
  if(!post || id==='blog'){
    return `<div class="work-art" data-key="${id}">${window.workArt?.(id)||''}</div>`;
  }
  const cover=post.cover_url?`<img loading="lazy" src="${esc(post.cover_url)}" alt="">`:guide.querySelector('.leaves').outerHTML;
  return `<div class="work-art post-cover">${cover}</div>`;
}
function row(id){
  const {type,topic}=current,e=entries[id];
  const links=Object.entries(e.links);
  // Paper titles stay the same even when the Code tab promotes the repository.
  const heading=e.venue?refs.find(ref=>ref.url===links[0][1]).title:text(e.name,e.post?.title_zh||e.name);
  const alias=e.venue && !heading.startsWith(e.name)?`<span>${esc(e.name)}</span>`:'';
  const detail=e.post?text(`${e.post.date_en} · ${e.post.reading_minutes} min`,`${e.post.date_zh} · ${e.post.reading_minutes} 分钟`):local(e.venue||e.project);
  if(type==='code') links.sort(([a],[b])=>Number(b==='Code')-Number(a==='Code'));
  const primary=links[0][1];
  const category=e.post?'Blog':type==='code'?'Code':type==='projects'?'Project':e.venue?'Paper':'Project';
  const tag=topic===e.topic;
  const tagLink=address({...current,topic:tag?'':e.topic,page:1});
  const theme=local(themes[e.topic]);
  const actions=links.map(([label,url])=>{
    const attrs=label==='Poster'?' id="viewPoster" aria-haspopup="dialog"':
      label==='Results'?` data-results aria-label="${text('Results in Table 2','表 2 中的实验结果')}"`:'';
    return external(url,local(label)+outbound,attrs);
  });
  return `<article class="work-row${id===lastRead?' marked':''}" data-id="${esc(id)}"${anchors[id]?' id="'+anchors[id]+'"':''}>
    ${illustration(id,e.post)}
    <div>
      <div class="meta">
        <a class="topic" href="${tagLink}" ${tag?'aria-current="true"':''} aria-label="${tag?text('Clear topic','清除主题'):text('Filter by','按主题筛选')} ${theme}">${theme}</a>
        <span>${local(category)}</span>${alias}<span>${esc(detail)}</span>
      </div>
      <h3${e.venue?' lang="en" class="formal"':''}>${external(primary,esc(heading))}</h3>
      <p>${esc(text(e.desc,e.zh||e.desc))}</p>
      <div class="links">${actions.join('')}</div>
    </div>
  </article>`;
}
function navigation(compact){
  const {page,pages}=current;
  if(pages<2) return '';
  const arrow='<svg class="arrow" viewBox="0 0 19 16" aria-hidden="true"><path d="M1 8h16M11 2l6 6-6 6"/></svg>';
  function edge(prev){
    const next=page+(prev?-1:1);
    const label=prev?text('Previous','上一页'):text('Next','下一页');
    const attr=`class="edge ${prev?'prev':'next'}" aria-label="${text(label+' page',label)}"`;
    const content=compact?arrow:prev?arrow+label:label+arrow;
    return next<1 || next>pages?`<span ${attr} aria-disabled="true">${content}</span>`:
      `<a ${attr} href="${address({...current,page:next})}">${content}</a>`;
  }
  const numbers=[];
  if(!compact){
    for(let n=1;n<=pages;n++){
      if(pages>6 && n>1 && n<pages && Math.abs(n-page)>1){
        if(numbers.at(-1)!=='…') numbers.push('…');
      } else {
        numbers.push(`<a class="number" aria-label="${text('Page '+n,'第 '+n+' 页')}" href="${address({...current,page:n})}" ${n===page?'aria-current="page"':''}>${n}</a>`);
      }
    }
  }
  return edge(true)+numbers.join('')+edge(false);
}
function render(next,changed=false){
  const before=current;
  current=next;
  const {type,topic,topics,filtered,page,pages}=current;
  const start=(page-1)*size,end=Math.min(start+size,filtered.length);
  const focused=document.activeElement;
  $('#types').setAttribute('aria-label',text('Filter by type','按类型筛选'));
  topicSelect.setAttribute('aria-label',text('Filter by topic','按主题筛选'));
  $('#turn').setAttribute('aria-label',text(`Page ${page} of ${pages}`,`第 ${page} 页，共 ${pages} 页`));
  $('#pages').setAttribute('aria-label',text('Pages','选择页码'));
  works.setAttribute('aria-label',text('Works','作品'));
  $('#types').innerHTML=Object.entries(types).map(([key,label])=>{
    const keep=topic && order.some(id=>entries[id].topic===topic && select[key](entries[id]));
    return `<a href="${address({type:key,topic:keep?topic:''})}" ${type===key?'aria-current="page"':''}>${local(label)}</a>`;
  }).join('');
  topicSelect.innerHTML=`<option value="">${text('All topics','所有主题')}</option>`+Object.entries(themes)
    .filter(([key])=>topics.has(key)).map(([key,label])=>`<option value="${key}">${local(label)}</option>`).join('');
  topicSelect.value=topic;
  topicSelect.disabled=!topics.size;
  topicSelect.parentNode.dataset.label=topicSelect.selectedOptions[0].textContent;
  const range=end===start+1?String(end):`${start+1}–${end}`;
  $('#range').innerHTML=filtered.length>1?`<b>${range}</b> ${text('of','/')} ${filtered.length}`:
    filtered.length?text('1 item','1 项'):text('0 items','0 项');
  $('#turn').innerHTML=navigation(true);
  $('#pages').innerHTML=navigation(false);
  $('#turn').hidden=$('#pages').hidden=pages<2;
  const more=work.querySelector('.folio-footer .more');
  const reading=type==='blog'||topic==='notes';
  more.href=reading?'/blog/':'/projects/';
  more.querySelector('.en').textContent=reading?'Blog archive':'All projects';
  more.querySelector('.zh').textContent=reading?'博客归档':'所有项目';
  clearPlayers();
  window.workPlay?.clear();
  window.storyPlates?.clear();
  works.innerHTML=filtered.slice(start,end).map(row).join('')||
    `<p class="empty">${text('No posts yet.','暂无文章。')}</p>`;
  for(const plate of works.querySelectorAll('.work-art[data-key]')){
    window.workPlay?.mount(plate,plate.dataset.key);
    window.storyPlates?.mount(plate,plate.dataset.key);
    addPlayer(plate);
  }
  if(changed){
    if(focused!==topicSelect) works.focus({preventScroll:true});
    const turn=type===before.type && topic===before.topic ? Math.sign(page-before.page) : 0;
    const start=turn?'translateX('+turn*8+'px)':'translateY(5px)';
    for(const p of players.values()) p.enter=start;
  }
  setupMotion();
}

function followLocation(){
  const next=readLocation();
  const {path,item,filter,type,topic,page}=next;
  if(current && path && !filter && !item && path!=='work')return;
  if(!current || type!==current.type || topic!==current.topic || page!==current.page){
    render(next,!!current && filter);
  }
  // Let native anchors and history restoration handle the rest of the homepage.
  if(item) document.getElementById(anchors[item]).scrollIntoView({block:'start'});
  else if(filter) work.scrollIntoView({block:'start',behavior:'instant'});
}

// Time belongs to the visible plate, so returning to a scrolled-off scene
// resumes the frame the reader last saw.
const players=new Map();
let frame=0,away=false,keyboard=false;
const hidden=()=>document.hidden||away;
function paintFinish(p){
  p.el.style.setProperty('--material',String(p.material));
  p.el.dispatchEvent(new CustomEvent('platefinish',{detail:{material:p.material}}));
}
function chooseFinish(p){
  const goal=Number(solid);
  if(goal===p.goal) return;
  p.goal=goal;
  if(still||!p.visible){
    p.material=goal;
    p.velocity=0;
    paintFinish(p);
  }
}
// Only explicit choices change the finish. Keep the critically damped
// transition independent of the illustration's playback clock.
function finishStep(p,dt){
  if(p.material===p.goal && !p.velocity) return;
  const w=p.goal?12.5:11.2, decay=Math.exp(-w*dt);
  const d=p.material-p.goal, b=p.velocity+w*d;
  p.material=p.goal+(d+b*dt)*decay;
  p.velocity=(p.velocity-w*dt*b)*decay;
  if(Math.abs(p.goal-p.material)<.0008 && Math.abs(p.velocity)<.015){
    p.material=p.goal;
    p.velocity=0;
  }
  p.el.style.setProperty('--material',p.material.toFixed(5));
}
function tick(now){
  frame=0;
  if(hidden()||still) return;
  for(const p of players.values()){
    if(!p.playing) continue;
    const dt=p.last===null?0:Math.max(0,Math.min(.05,(now-p.last)/1000));
    p.last=now;
    p.t+=dt;
    finishStep(p,dt);
    const {t,material}=p;
    p.el.dispatchEvent(new CustomEvent('plateframe',{detail:{dt,t,material}}));
  }
  if(!frame && !hidden() && !still) frame=requestAnimationFrame(tick);
}
function playVisible(){
  const canRun=!still&&!hidden();
  let any=false;
  for(const p of players.values()){
    const play=p.visible&&canRun;
    any=any||play;
    if(play===p.playing) continue;
    p.playing=play;
    p.last=null;
    p.row.classList.toggle('is-playing',play);
  }
  if(any&&!frame) frame=requestAnimationFrame(tick);
  if(!any&&frame){cancelAnimationFrame(frame);frame=0}
}
function onVisibility(entries){
  let delay=0;
  for(const entry of entries){
    const p=players.get(entry.target);
    if(!p) continue;
    p.visible=entry.isIntersecting && entry.intersectionRatio>0;
    if(p.enter && p.visible && !still && !hidden()){
      p.row.animate(
        [{opacity:.38,transform:p.enter},{opacity:1,transform:'none'}],
        {duration:260,delay,fill:'backwards',easing:'cubic-bezier(.22,.72,.21,1)'}
      );
      delay+=25;
    }
    p.enter=null;
    // If a transition left the viewport, return with the requested finish.
    if(!p.visible && p.material!==p.goal){
      p.material=p.goal;
      p.velocity=0;
      paintFinish(p);
    }
  }
  playVisible();
}
// Subtract the sticky guide from the area where illustrations can actually play.
let inView;
function measureGuide(){
  const top=getComputedStyle(guide).position==='sticky'?guide.offsetHeight:0;
  work.style.setProperty('--guide-height',top+'px');
  inView?.disconnect();
  inView=new IntersectionObserver(onVisibility,{threshold:[0,.0001],rootMargin:`-${top}px 0px 0px`});
  for(const el of players.keys()) inView.observe(el);
}
measureGuide();
new ResizeObserver(measureGuide).observe(guide,{box:'border-box'});
// One row owns the controls. Revealing it never advances or resets a scene.
const actionGroups='.wp-actions,.story-controls,.wp-pair,.wp-policies';
const playerFor=target=>players.get(target.closest('.work-row')?.querySelector('.work-art'));
const canCheckMenu=CSS.supports('selector(select:open)');
const menuOpen=()=>canCheckMenu && revealed?.row.querySelector('select:open');
let revealed=null,revealTimer;
function reveal(p){
  clearTimeout(revealTimer);
  if(revealed===p) return;
  // An opacity transition leaves its controls focusable, even after a tap.
  const active=document.activeElement;
  if(revealed?.row.contains(active) && active.closest(actionGroups)) active.blur();
  revealed?.row.classList.remove('is-revealed');
  revealed?.toggle?.setAttribute('aria-expanded','false');
  revealed=p;
  p?.row.classList.add('is-revealed');
  p?.toggle?.setAttribute('aria-expanded','true');
}
function delayReveal(p){
  clearTimeout(revealTimer);
  if(revealed===p) return;
  function change(){
    // The native menu can extend outside the row and closes without a
    // change event when the user cancels or selects the same value.
    if(menuOpen()) revealTimer=setTimeout(change,120);
    else reveal(p);
  }
  revealTimer=setTimeout(change,p?110:150);
}
function addDisclosure(p){
  const groups=[...p.row.querySelectorAll(actionGroups)];
  if(!groups.length) return;
  const id=p.row.dataset.id;
  const button=p.toggle=document.createElement('button');
  button.type='button';
  button.className='art-reveal';
  button.setAttribute('aria-label',entries[id].name+text(' illustration controls',' 图示操作'));
  button.setAttribute('aria-controls',groups.map((g,i)=>g.id||=id+'-controls-'+i).join(' '));
  button.setAttribute('aria-expanded','false');
  button.onclick=e=>{
    e.stopPropagation(); // A disclosure isn't an interaction with the artwork.
    reveal(revealed===p?null:p);
    if(!e.detail && revealed===p){
      const controls=groups.flatMap(g=>[...g.querySelectorAll('button,select')]);
      controls.find(c=>c.getClientRects().length)?.focus({preventScroll:true});
    }
    if(revealed===p && document.activeElement===button) button.blur();
  };
  p.el.prepend(button);
  p.el.onclick=()=>reveal(p);
}
function addPlayer(el){
  const row=el.closest('.work-row')||el;
  const p={el,row,t:0,last:null,visible:false,playing:false,material:+solid,goal:+solid,velocity:0};
  players.set(el,p);
  inView.observe(el);
  paintFinish(p);
  addDisclosure(p);
  row.onpointerenter=event=>{
    if(!event.isPrimary || event.pointerType==='touch') return;
    // A passing pointer must not hide the control being used by keyboard.
    if(keyboard && revealed?.row.contains(document.activeElement) && document.activeElement.closest(actionGroups)) return;
    keyboard=false;
    delayReveal(p);
  };
  row.onpointerleave=e=>{
    if(!e.isPrimary || e.pointerType==='touch' || keyboard) return;
    delayReveal(null);
  };
}
works.addEventListener('focusin',e=>{
  if(!e.target.matches(':focus-visible')) return;
  const p=playerFor(e.target);
  if(!p) return;
  if(!e.target.matches('select')) keyboard=true;
  reveal(e.target===p.toggle?null:p);
});
works.addEventListener('focusout',e=>{
  const row=e.target.closest('.work-row');
  if(!keyboard || !row || row.contains(e.relatedTarget)) return;
  if(revealed?.row===row) reveal(null);
});
function clearPlayers(){
  reveal(null);
  for(const [el,p] of players){
    inView.unobserve(el);
    p.row.onpointerenter=p.row.onpointerleave=el.onclick=null;
    if(p.toggle) p.toggle.onclick=null;
    p.row.classList.remove('is-playing');
    players.delete(el);
  }
  playVisible();
}
function setupMotion(){
  works.toggleAttribute('data-still',still);
  if(still){
    for(const animation of works.getAnimations({subtree:true})) animation.cancel();
    for(const p of players.values()){
      p.material=p.goal;
      p.velocity=0;
      paintFinish(p);
    }
  }
  playVisible();
}
window.addEventListener('medium',()=>{
  for(const p of players.values()) chooseFinish(p);
});
window.addEventListener('jeix:motionchange',setupMotion);
window.addEventListener('jeix:localechange',()=>render(current));
window.addEventListener('keydown',e=>{
  if(e.key==='Tab') keyboard=true;
  if(e.key!=='Escape' || menuOpen()) return;
  if(document.activeElement.closest(actionGroups)) document.activeElement.blur();
  reveal(null);
},true);
window.addEventListener('pointerdown',e=>{
  keyboard=false;
  if(e.pointerType!=='touch' && e.button===0) reveal(playerFor(e.target)||null);
  else if(!revealed?.row.contains(e.target) || !e.target.closest('.work-art,'+actionGroups)) reveal(null);
},true);
window.addEventListener('blur',()=>{
  if(!keyboard && !menuOpen()) reveal(null);
});
window.addEventListener('pagehide',()=>{away=true;playVisible()});
window.addEventListener('pageshow',()=>{away=false;playVisible()});
function markRead(event){
  const row=event.target.closest('a[target]')?.closest('.work-row');
  if(!row || event.button>1) return;
  lastRead=row.dataset.id;
  works.querySelector('.marked')?.classList.remove('marked');
  row.classList.add('marked');
}
works.addEventListener('click',markRead);
works.addEventListener('auxclick',markRead);
// Clicking the active filter or page again doesn't fire a hashchange.
work.addEventListener('click',event=>{
  const link=event.target.closest('a[aria-current="page"]');
  if(link?.hash===location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey){
    event.preventDefault();
    work.scrollIntoView({block:'start'});
  }
});
topicSelect.onchange=()=>{location.hash=address({...current,topic:topicSelect.value,page:1})};
document.addEventListener('visibilitychange',playVisible);
window.addEventListener('hashchange',followLocation);
followLocation();
})();
