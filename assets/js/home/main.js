'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement;
const bound=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=bound(t);return t*t*(3-2*t)};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const night=()=>root.dataset.tone==='ink';
const locale=()=>root.lang==='zh-CN';
const {sin,cos,PI}=Math;
const smoother=t=>{t=bound(t);return t*t*t*(10+t*(-15+6*t))};
const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-dt*k));
// Share preferences with Projects and Blog. The head restores them before first paint.
let still=root.dataset.motion==='reduced', raf=0, last=null;
function savePreference(key,value){
  try{localStorage.setItem(key,value)}catch{}
}
function hasMotionChoice(){
  try{return localStorage.getItem('jeix-motion')!==null}catch{return false}
}
// All four figures can also be viewed in the original tactile materials.
let solid=false;
const medium=$('#medium');
function syncMedium(){
  medium.setAttribute('aria-pressed',String(solid));root.classList.toggle('solid',solid);
  medium.querySelector('.en').textContent=solid?'Line art':'3D view';
  medium.querySelector('.zh').textContent=solid?'线稿':'立体';
  medium.title=locale()?(solid?'恢复线稿，在作品上悬停可单独预览':'全部切换为立体渲染'):(solid?'Restore line art and hover previews':'Show all works in 3D');
  medium.setAttribute('aria-label',medium.title);
}
medium.onclick=()=>{
  solid=!solid;syncMedium();window.dispatchEvent(new Event('medium'));repaint()
};
// A plate owns one continuous value. Switching material never restarts a
// simulation, replaces a control or changes the global rendering preference.
const finishes=new Map(),changing=new Set();
const materialOf=plate=>finishes.get(plate)?.value??Number(solid);
let preview=null;
function requestFinish(layer){
  if(!layer)return;
  const goal=Number(solid||layer===preview);
  if(goal===layer.goal)return;
  layer.goal=goal;
  // Ignore a fast pass across the row. Reversals respond immediately.
  layer.wait=(goal&&!solid&&layer.value===0&&!still) ? .068 : 0;
  changing.add(layer);wake()
}
function inspect(layer){
  if(layer===preview)return;
  const prev=preview;preview=layer;
  requestFinish(prev);requestFinish(layer)
}
function develop(dt){
  for(const layer of changing){
    const {plate,goal}=layer;
    let step=dt;
    if(layer.wait&&!still){
      step=Math.max(0,step-layer.wait);layer.wait=Math.max(0,layer.wait-dt);
      if(layer.wait)continue
    }
    // Exact critically damped solution, preserving velocity on reversal.
    const w=goal?12.5:11.2,fall=Math.exp(-w*step),d=layer.value-goal;
    const b=layer.velocity+w*d;
    layer.value=goal+(d+step*b)*fall;
    layer.velocity=(layer.velocity-w*step*b)*fall;
    if(still||Math.abs(goal-layer.value)<.0008&&Math.abs(layer.velocity)<.015){
      layer.value=goal;layer.velocity=0;layer.wait=0;changing.delete(layer)
    }
    plate.style.setProperty('--material',layer.value.toFixed(5));
    for(const job of layer.jobs)job.active=true
  }
  return changing.size>0
}
let keyboard=false;
for(const article of $$('.studies article')){
  const plate=article.querySelector('.plates');
  if(!plate)continue;
  const layer={plate,jobs:[],value:0,velocity:0,goal:0,wait:0};
  finishes.set(plate,layer);
  function point(e){
    if(!e.isPrimary||e.pointerType==='touch')return;
    keyboard=false;inspect(layer)
  }
  article.addEventListener('pointerenter',point);
  article.addEventListener('pointermove',point,{passive:true});
  article.addEventListener('pointerleave',e=>{
    if(e.pointerType!=='touch'&&!keyboard&&preview===layer)inspect(null)
  });
  article.addEventListener('focusin',e=>{
    if(keyboard&&e.target.matches(':focus-visible'))inspect(layer)
  });
  article.addEventListener('focusout',e=>{
    if(keyboard&&preview===layer&&!article.contains(e.relatedTarget))inspect(null)
  })
}
window.addEventListener('keydown',e=>{if(e.key==='Tab')keyboard=true},true);
window.addEventListener('pointerdown',e=>{
  keyboard=false;
  if(e.pointerType==='touch'||!e.target.closest('.studies article'))inspect(null)
},true);
window.addEventListener('pointermove',e=>{
  if(keyboard&&e.pointerType!=='touch'&&!e.target.closest('.studies article')){keyboard=false;inspect(null)}
},{passive:true});
window.addEventListener('blur',()=>inspect(null));
document.addEventListener('visibilitychange',()=>{if(document.hidden)inspect(null)});
window.addEventListener('medium',()=>{for(const layer of finishes.values())requestFinish(layer)});

const drawings=new Map();
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    const job=drawings.get(target);
    job.visible=isIntersecting; job.fresh=true;
    if(isIntersecting)job.active=true;
  }
  wake();
});
function showDrawing(el,paint){
  const job={paint,visible:false,fresh:true,active:true};
  drawings.set(el,job);
  finishes.get(el.closest('.plates'))?.jobs.push(job);
  observer.observe(el);
  paint(0);
}
function wake(el){
  if(drawings.has(el))drawings.get(el).active=true;
  if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);
}
function tick(now){
  raf=0;
  const dt=last===null?0:bound((now-last)/1000,0,.064);last=now;
  let pending=develop(dt);
  for(const job of drawings.values()){
    if(!job.visible||!job.active)continue;
    job.active=job.paint(still||job.fresh?0:dt);
    job.fresh=false;
    pending=job.active||pending;
  }
  if(pending&&!still)wake();else last=null;
}
function repaint(){
  for(const job of drawings.values())job.active=true;
  wake()
}
function nearby(el,init){
  const io=new IntersectionObserver(entries=>{
    if(entries.some(o=>o.isIntersecting)){io.disconnect();init()}
  },{rootMargin:'260px 0px'});
  io.observe(el)
}
// Each announcement is independent. The panel retains keyboard focus on the
// summary, and reverses smoothly even if the reader toggles it mid-animation.
for(const details of $$('.note details')){
  const summary=details.querySelector('summary'),panel=details.querySelector('.references');
  let running=null,expanded=details.open;
  function finish(){
    if(running)running.cancel();
    running=null;details.open=expanded;panel.inert=false;
    details.classList.remove('leaving')
  }
  function display(){
    const from=panel.getBoundingClientRect().height;
    if(running)running.cancel();
    details.open=true;
    details.classList.toggle('leaving',!expanded);
    const to=expanded?panel.firstElementChild.getBoundingClientRect().height:0;
    panel.inert=!expanded;
    if(still||!panel.animate||Math.abs(to-from)<1)return finish();
    const motion=panel.animate([
      {height:from+'px',opacity:from?1:0},
      {height:to+'px',opacity:expanded?1:0}
    ],{duration:expanded?335:235,easing:'cubic-bezier(.22,.71,.24,1)',fill:'both'});
    running=motion;
    motion.onfinish=()=>{if(motion===running)finish()}
  }
  summary.addEventListener('click',e=>{
    e.preventDefault();expanded=!expanded;display()
  });
  details.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&expanded){expanded=false;summary.focus({preventScroll:true});display()}
  });
  window.addEventListener('appearance',()=>{if(running)finish()});
}

function label(id,en,zh){const el=$(id);el.title=locale()?zh:en;el.setAttribute('aria-label',el.title)}
function controls(){
  syncMedium();
  root.dataset.locale=locale()?'zh':'en';
  root.dataset.theme=night()?'dark':'light';
  root.style.colorScheme=root.dataset.theme;
  root.dataset.motion=still?'reduced':'active';
  root.toggleAttribute('data-still',still);
  $('#motion').setAttribute('aria-pressed',String(still));
  $('#tone').setAttribute('aria-pressed',String(night()));
  label('#lang','切换为中文','Switch to English');
  label('#motion',still?'Resume motion':'Pause motion',still?'开启动效':'暂停动效');
  label('#tone',night()?'Light mode':'Dark mode',night()?'浅色模式':'深色模式');
  label('#replay','Replay flight','重播飞行');
  label('#keycap','Press Shift to compare clean and shifted workspaces','按 Shift 切换工作区状态');
  label('#grab','Replay the two-step task','重播两步任务');
  for(const nav of $$('#work .paging')){
    const titles=locale()?['上一个项目','下一个项目']:['Previous project','Next project'];
    Array.from(nav.children).forEach((b,i)=>{b.title=titles[i];b.setAttribute('aria-label',titles[i])})
  }
  $('#tabletop').setAttribute('aria-label',locale()?'机械臂模拟演示':'Robot use simulation');
  $('#road').setAttribute('aria-label',locale()?'路线示意':'Route illustration');
  label('#rewardPlane','Drag the reward or use arrow keys','拖动奖励球或按方向键移动');
  label('#posterClose','Close poster','关闭海报');
  label('#ascii','Switch the hand between ceramic and ASCII','在陶瓷和字符画之间切换');
  $('#stage').setAttribute('aria-label',locale()?'点击重播，或拖动蝴蝶':'Click to replay, or drag the butterfly');
  $('meta[name=theme-color]').content=night()?'#16181c':'#fbfaf7';
  window.dispatchEvent(new Event('appearance'));repaint()
}
$('#lang').onclick=()=>{
  root.lang=locale()?'en-US':'zh-CN';controls();
  savePreference('jeix-locale',root.dataset.locale)
};
$('#tone').onclick=()=>{
  root.dataset.tone=night()?'paper':'ink';controls();
  savePreference('jeix-theme-choice',root.dataset.theme)
};
$('#motion').onclick=()=>{
  still=!still;controls();savePreference('jeix-motion',still?'off':'on')
};
reduced.addEventListener('change',e=>{if(!hasMotionChoice()){still=e.matches;controls()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else{last=null;wake()}});
controls();

// Reusable pen and wash for the four live illustrations.
function inkPalette(){
  return night()?
    {pen:'#bfd0ec',black:'#e8edfe',blue:'#81adff',light:'#3f5c8a',mid:'#6692d4',paper:'#16181c',wash:'#1e2d45',glint:'#91c4ff',warm:'#ff8758'}:
    {pen:'#203959',black:'#16202f',blue:'#174dc8',light:'#b0c2e1',mid:'#7595c9',paper:'#fbfaf7',wash:'#e2ebfd',glint:'#4e89fb',warm:'#f45a27'}
}
function plotter(g){
  function path(d,stroke,width=1.8,fill){
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  function poly(points,col,w,fill,closed=false){
    const p=new Path2D();for(const xy of points)p.lineTo(...xy);
    if(closed)p.closePath();path(p,col,w,fill)
  }
  function circle(x,y,r,col,w,fill,h=r){
    const p=new Path2D();p.ellipse(x,y,r,h,0,0,PI*2);path(p,col,w,fill)
  }
  return {path,poly,circle}
}
function paperLayer(parent,w,h,name){
  const c=document.createElement('canvas');
  c.width=w*2;c.height=h*2;c.setAttribute('aria-hidden','true');
  c.className='draftArt';c.id=name;parent.append(c);
  const g=c.getContext('2d');
  const fit=()=>{
    const width=bound(Math.round(c.clientWidth*devicePixelRatio*1.23),Math.floor(.65*w),w*2);
    if(width!==c.width){
      c.width=width;c.height=Math.round(width*h/w);
      repaint()
    }
    g.setTransform(c.width/w,0,0,c.height/h,0,0);
    g.lineJoin=g.lineCap='round'
  };
  fit();new ResizeObserver(fit).observe(c);
  return g
}
