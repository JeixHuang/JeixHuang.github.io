'use strict';
// A plate owns one continuous value. Switching material never restarts a
// simulation, replaces a control or changes the global rendering preference.
const changing=new Set();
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
develop=function(dt){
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
};
let keyboard=false;
for(const article of $$('.studies article, .project-card')){
  const plate=article.querySelector('.plates');
  if(!plate)continue;
  const layer={plate,jobs:[],value:+solid,velocity:0,goal:+solid,wait:0};
  if(solid)plate.style.setProperty('--material','1');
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
  if(e.pointerType==='touch'||!e.target.closest('.studies article, .project-card'))inspect(null)
},true);
window.addEventListener('pointermove',e=>{
  if(keyboard&&e.pointerType!=='touch'&&!e.target.closest('.studies article, .project-card')){keyboard=false;inspect(null)}
},{passive:true});
window.addEventListener('blur',()=>inspect(null));
document.addEventListener('visibilitychange',()=>{if(document.hidden)inspect(null)});
window.addEventListener('medium',()=>{for(const layer of finishes.values())requestFinish(layer)});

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

function galleryLabels(){
  label('#keycap','Press Shift to compare clean and shifted workspaces','按 Shift 切换工作区状态');
  label('#grab','Replay the two-step task','重播两步任务');
  for(const nav of $$('#work .paging')){
    const titles=locale()?['上一个项目','下一个项目']:['Previous project','Next project'];
    Array.from(nav.children).forEach((b,i)=>{b.title=titles[i];b.setAttribute('aria-label',titles[i])})
  }
  $('#tabletop').setAttribute('aria-label',locale()?'机械臂模拟演示':'Robot use simulation');
  $('#road').setAttribute('aria-label',locale()?'路线示意':'Route illustration');
  label('#rewardPlane','Drag the reward or use arrow keys','拖动奖励球或按方向键移动');
  if(!$('#stage'))return;
  label('#replay','Replay flight','重播飞行');
  label('#posterClose','Close poster','关闭海报');
  label('#ascii','Switch the hand between ceramic and ASCII','在陶瓷和字符画之间切换');
  $('#stage').setAttribute('aria-label',locale()?'点击重播，或拖动蝴蝶':'Click to replay, or drag the butterfly');
}
window.addEventListener('appearance',galleryLabels);
galleryLabels();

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
