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
// A single scheduler repaints visible canvases, including the covers on reading pages.
const finishes=new Map();
let develop=()=>false,solid=false;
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
function label(id,en,zh){const el=$(id);el.title=locale()?zh:en;el.setAttribute('aria-label',el.title)}
function controls(){
  const {theme,locale:language,motion}=root.dataset;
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
  $('meta[name=theme-color]').content=night()?'#111317':'#ffffff';
  for(const [key,prev] of Object.entries({theme,locale:language,motion})){
    const value=root.dataset[key];
    if(value!==prev)window.dispatchEvent(new CustomEvent('jeix:'+key+'change',{detail:{[key]:value}}))
  }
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
// Keep the alternate print with the reader when navigating within this tab.
const medium=$('#medium');
function restoreMedium(){
  try{solid=sessionStorage.getItem('jeix-medium')==='solid'}catch{}
  root.classList.toggle('solid',solid)
}
function syncMedium(){
  if(!medium)return;
  const writing=medium.classList.contains('print-mode');
  medium.setAttribute('aria-pressed',String(solid));
  medium.querySelector('.en').textContent=solid?'Line art':writing?'ASCII':'3D view';
  medium.querySelector('.zh').textContent=solid?'线稿':writing?'字符画':'立体';
  if(writing){
    label('#medium',solid?'Show line art':'Show ASCII landscape',solid?'显示线稿':'显示字符山景');
  }else if(medium.closest('.folio')){
    label('#medium',solid?'Restore line art':'Show all works in 3D',solid?'恢复线稿':'全部切换为立体渲染')
  }else{
    label('#medium',solid?'Restore line art and hover previews':'Show all works in 3D',
      solid?'恢复线稿，在作品上悬停可单独预览':'全部切换为立体渲染')
  }
}
if(medium)medium.onclick=()=>{
  solid=!solid;
  try{sessionStorage.setItem('jeix-medium',solid?'solid':'paper')}catch{}
  root.classList.toggle('solid',solid);syncMedium();
  window.dispatchEvent(new Event('medium'));repaint()
};
window.addEventListener('appearance',syncMedium);
restoreMedium();
controls();
window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  try{
    const pref=localStorage.getItem('jeix-motion');
    still=pref?pref==='off':reduced.matches;
    root.dataset.tone=localStorage.getItem('jeix-theme-choice')==='dark'?'ink':'paper';
    root.lang=localStorage.getItem('jeix-locale')==='zh'?'zh-CN':'en-US'
  }catch{}
  restoreMedium();controls();window.dispatchEvent(new Event('medium'))
});

// Reusable pen and wash for live illustrations.
function inkPalette(){
  return night()?
    {pen:'#c9d4e8',black:'#eef2fa',blue:'#7aa8ff',light:'#374863',mid:'#5d7db0',paper:'#111317',wash:'#1a2230',glint:'#91c4ff',warm:'#ff7e52'}:
    {pen:'#1c2433',black:'#12161f',blue:'#1a64e8',light:'#c5d2e8',mid:'#6d87b8',paper:'#ffffff',wash:'#edf3ff',glint:'#4d8dff',warm:'#e04e1d'}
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
