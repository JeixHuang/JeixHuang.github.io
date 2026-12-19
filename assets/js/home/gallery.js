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
// Each filter or page change replaces the link, not the dialog.
$('#works').addEventListener('click',event=>{
  if(!event.target.closest('#viewPoster')||event.metaKey||event.ctrlKey||
     event.shiftKey||event.altKey||!poster.showModal)return;
  event.preventDefault();
  const img=sheet.querySelector('img');img.loading='eager';
  poster.showModal();size(false)
});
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

// Use one moving rule so a change always has a visible origin and destination.
(()=>{
  if(!$('.project-card'))return;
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
  for(const stage of $$('.project-card .plates'))enter.observe(stage);
  window.addEventListener('appearance',()=>{if(still)for(const a of running)a.cancel()})
})();
