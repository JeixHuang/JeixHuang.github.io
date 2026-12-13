(()=>{
const poster=$('#posterDialog');
if(!poster)return;
const sheet=poster.querySelector('.sheet'),zoom=$('#zoomPoster');
function size(large,point){
  const r=sheet.getBoundingClientRect();
  const u=point?(point.clientX-r.left+sheet.scrollLeft)/sheet.scrollWidth:.5;
  const v=point?(point.clientY-r.top+sheet.scrollTop)/sheet.scrollHeight:.5;
  poster.classList.toggle('zoom',large);zoom.setAttribute('aria-pressed',String(large));
  zoom.querySelector('.en').textContent=large?'Fit poster':'Zoom in';
  zoom.querySelector('.zh').textContent=large?'适应窗口':'放大';
  if(large){sheet.scrollLeft=u*sheet.scrollWidth-sheet.clientWidth/2;sheet.scrollTop=v*sheet.scrollHeight-sheet.clientHeight/2}
  else sheet.scrollTo(0,0)
}
$('#viewPoster').onclick=()=>{
  const img=sheet.querySelector('img');img.loading='eager';
  poster.showModal();size(false)
};
$('#posterClose').onclick=()=>poster.close();
poster.onclick=e=>{if(e.target===poster)poster.close()};
zoom.onclick=()=>size(!poster.classList.contains('zoom'));
let start=null,dragged=false;
sheet.querySelector('img').draggable=false;
sheet.onpointerdown=e=>{
  dragged=false;start=null;
  if(e.pointerType!=='mouse'||!poster.classList.contains('zoom')||e.button!==0)return;
  start={x:e.clientX,y:e.clientY,l:sheet.scrollLeft,t:sheet.scrollTop};
  sheet.setPointerCapture(e.pointerId)
};
sheet.onpointermove=e=>{
  if(!start)return;
  const x=start.x-e.clientX,y=start.y-e.clientY;
  if(Math.hypot(x,y)>3)dragged=true;
  if(dragged)sheet.scrollTo(start.l+x,start.t+y)
};
sheet.onlostpointercapture=()=>{start=null};
sheet.onclick=e=>{if(!dragged)size(!poster.classList.contains('zoom'),e)};
})();

// Put each group on its own scroller on narrow screens. Desktop CSS
// still lays out four across if the script is delayed or disabled.
(()=>{
  const first=$('#studies');
  if(!first)return;
  const projects=Array.from(first.children),perRow=4;
  const directions=$('#work .paging');
  function enableRow(row,paging){
    const [prev,next]=paging.children;
    const cards=Array.from(row.children);
    row.style.setProperty('--columns',cards.length);
    function refresh(){
      const x=row.scrollLeft,last=row.scrollWidth-row.clientWidth;
      prev.setAttribute('aria-disabled',String(x<=1));
      next.setAttribute('aria-disabled',String(x>=last-1));
      paging.hidden=last<=1
    }
    function move(dir){
      const points=cards.map(c=>c.offsetLeft-cards[0].offsetLeft);
      if(dir<0)points.reverse();
      const x=points.find(v=>(v-row.scrollLeft)*dir>2);
      if(x!==undefined)row.scrollTo({left:x,behavior:still?'instant':'smooth'})
    }
    next.onclick=()=>move(1);prev.onclick=()=>move(-1);
    row.addEventListener('scroll',refresh,{passive:true});
    new ResizeObserver(refresh).observe(row);
    const visibility=new IntersectionObserver(entries=>{
      for(const e of entries)e.target.classList.toggle('partial',e.intersectionRatio<.62)
    },{root:row,threshold:.62});
    for(const article of cards)visibility.observe(article);
    refresh()
  }
  let last=first;
  for(let n=perRow;n<projects.length;n+=perRow){
    const row=document.createElement('div'),nav=directions.cloneNode(true);
    row.className='studies';row.id='studies-'+(1+n/perRow);
    nav.classList.add('rowNav');
    for(const button of nav.children){
      button.removeAttribute('id');button.setAttribute('aria-controls',row.id)
    }
    row.append(...projects.slice(n,n+perRow));last.after(nav,row);
    enableRow(row,nav);
    last=row
  }
  enableRow(first,directions);
  // An in-page link can point to a later row after a new paper is added.
  for(const link of $$('.topics a[href^="#"]')){
    const target=document.getElementById(link.hash.slice(1))?.closest('.studies article');
    if(!target)continue;
    link.addEventListener('click',()=>{
      const row=target.parentElement;
      row.scrollTo({left:target.offsetLeft-row.firstElementChild.offsetLeft,behavior:still?'instant':'smooth'})
    })
  }
})();

// Use one moving rule so a change always has a visible origin and destination.
(()=>{
  for(const group of $$('[data-options]')){
    const stage=group.closest('.plates'),rule=document.createElement('span');
    rule.className='currentChoice';rule.setAttribute('aria-hidden','true');
    stage.append(rule);
    function update(){
      const choice=group.querySelector('[aria-pressed=true]');
      if(!choice)return;
      const r=choice.getBoundingClientRect(),s=stage.getBoundingClientRect();
      const inset=choice.hasAttribute('data-pad')?r.width*.18:0;
      rule.style.transform='translateX('+(r.left-s.left+inset)+'px) scaleX('+(r.width-2*inset)+')'
    }
    new MutationObserver(update).observe(group,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    const observer=new ResizeObserver(update);
    observer.observe(stage);observer.observe(group);
    window.addEventListener('appearance',update);
    update();document.fonts.ready.then(()=>{update();rule.classList.add('ready')});
  }

  // Settle the objects once when a row enters view. No scroll listeners.
  const running=new Set();
  const enter=new IntersectionObserver(entries=>{
    let order=0;
    for(const e of entries){
      if(e.intersectionRatio<.12)continue;
      enter.unobserve(e.target);
      if(still||!e.target.animate)continue;
      const reveal=e.target.animate([
        {opacity:.12,transform:'translateY(13px)'},
        {opacity:1,transform:'translateY(0)'}
      ],{duration:670,delay:order++*68,easing:'cubic-bezier(.21,.74,.2,1)',fill:'backwards'});
      running.add(reveal);
      reveal.onfinish=reveal.oncancel=()=>running.delete(reveal)
    }
  },{threshold:.12});
  for(const stage of $$('.studies .plates, .project-card .plates'))enter.observe(stage);
  window.addEventListener('appearance',()=>{if(still)for(const a of running)a.cancel()})
})();
