// All papers use one transport. The drawings are pure, seekable 960 × 540 frames.
(() => {
'use strict';
const films=window.paperFilms ||= {};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const symbols={
  play:'M7 4l13 8-13 8Z', pause:'M8 5v14M16 5v14',
  expand:'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  close:'M5 5l14 14M19 5 5 19', reset:'M4 4v6h6M4 10a8 8 0 1 1 1 7'
};

window.paperCinema=(works,guide)=>{
  const players=new Map(), work=works.closest('#work');
  const translate=(en,zh)=>locale()?zh:en;
  const dialog=document.createElement('dialog');
  dialog.className='film-screen';
  work.append(dialog);
  let active=null, frame=0, away=false;

  // A single clock repaints visible players only. Offscreen time never accrues.
  const visible=p=>!document.hidden&&!away&&(active?p===active:p.visible);
  const running=p=>!p.paused&&!p.seeking;
  function wake(){
    if(!frame&&!document.hidden&&!away) frame=requestAnimationFrame(tick);
  }
  function paint(p,dt=0){
    const {ctx,s,film,seek,readout}=p;
    s.dt=dt; s.dark=night(); s.zh=locale();
    ctx.save();
    try {
      ctx.scale(ctx.canvas.width/960,ctx.canvas.height/540);
      ctx.clearRect(0,0,960,540);
      ctx.beginPath();
      ctx.lineJoin=ctx.lineCap='round';
      film.draw(ctx,s);
    } finally {ctx.restore()}
    if(!p.seeking) seek.value=s.t;
    seek.style.setProperty('--progress', (s.t*100/film.duration).toFixed(2)+'%');
    if(p===active&&film.readout){
      const message=film.readout(s)||'';
      if(readout.textContent!==message) readout.textContent=message;
    }
  }
  function tick(now){
    frame=0;
    for(const p of players.values()){
      if(!visible(p)) {p.last=null;continue}
      const {s}=p, play=running(p), goal=Number(solid);
      if(!play&&s.material===goal) {p.last=null;continue}
      const dt=p.last===null?0:clamp((now-p.last)/1000,0,.08);
      p.last=now;
      if(play) s.t=(s.t+dt)%p.film.duration;
      if(s.material!==goal){
        s.material+= (goal-s.material)*(1-Math.exp(-9*dt));
        if(still||Math.abs(goal-s.material)<.001) s.material=goal;
      }
      paint(p,play?dt:0);
      if(play||s.material!==goal) wake();
    }
  }
  function refresh(){
    for(const p of players.values()){
      p.last=null;
      if(still||!visible(p)) p.s.material=Number(solid);
      if(visible(p)) paint(p);
    }
    wake();
  }
  function fit(p){
    const canvas=p.ctx.canvas;
    const w=Math.ceil(clamp(canvas.clientWidth*devicePixelRatio/16,60,150))*16;
    if(w!==canvas.width) {canvas.width=w;canvas.height=w*9/16}
    paint(p);
  }
  const resize=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const p=players.get(target);
      if(p&&(p.near||active===p)) fit(p);
    }
  });
  function prepare(p){
    if(p.near) return;
    p.near=true;
    fit(p);
    if(!p.film.src) return;
    const img=new Image();
    img.decoding='async';
    img.onload=()=>{
      if(!players.has(p.el))return;
      p.s.image=img;
      paint(p);
    };
    img.src=p.film.src;
  }
  const preload=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      const p=players.get(target);
      if(!isIntersecting||!p) continue;
      preload.unobserve(target);
      prepare(p);
    }
  },{rootMargin:'260px 0px'});
  let inView;
  function measureGuide(){
    const top=getComputedStyle(guide).position==='sticky'?guide.offsetHeight:0;
    work.style.setProperty('--guide-height',top+'px');
    inView?.disconnect();
    inView=new IntersectionObserver(entries=>{
      let delay=0;
      for(const entry of entries){
        const p=players.get(entry.target);
        if(!p) continue;
        p.visible=entry.isIntersecting&&entry.intersectionRatio>0;
        p.last=null;
        if(!p.visible) continue;
        prepare(p);
        paint(p);
        if(p.enter&&!still&&visible(p)){
          p.row.animate([{opacity:.38,transform:p.enter},{opacity:1,transform:'none'}],
            {duration:260,delay,fill:'backwards',easing:'cubic-bezier(.22,.72,.21,1)'});
          delay+=25;
        }
        p.enter=null;
      }
      wake();
    },{threshold:[0,.0001],rootMargin:'-'+top+'px 0px 0px'});
    for(const el of players.keys()) inView.observe(el);
  }
  measureGuide();
  new ResizeObserver(measureGuide).observe(guide,{box:'border-box'});

  function label(el,value){
    el.title=value;
    el.setAttribute('aria-label',value);
  }
  function toggleIcon(button,name,value){
    button.innerHTML=icon(symbols[name]);
    label(button,value);
  }
  function pause(p,state){
    p.paused=state;
    p.last=null;
    toggleIcon(p.play,state?'play':'pause',state?translate('Play','播放'):translate('Pause','暂停'));
    wake();
  }
  // Transfer the actual canvas and its controls to the top layer. Closing
  // returns to the same frame, orbit, choice, focus and scroll position.
  function expand(p){
    active=p;
    dialog.setAttribute('aria-label',p.name);
    dialog.append(p.box);
    dialog.showModal();
    toggleIcon(p.expand,'close',translate('Close','关闭'));
    p.expand.focus({preventScroll:true});
    prepare(p);
    fit(p);
    refresh();
  }
  function collapse(){
    if(!active) return;
    const p=active;
    active=null;
    dialog.close();
    p.el.append(p.box);
    toggleIcon(p.expand,'expand',translate('Enlarge film','放大观看'));
    p.expand.focus({preventScroll:true});
    fit(p);
    refresh();
  }
  dialog.oncancel=e=>{e.preventDefault();collapse()};
  dialog.onclick=e=>{if(e.target===dialog)collapse()};

  function orbit(p,canvas){
    const {s,film}=p;
    const [yaw,pitch]=Array.isArray(film.orbit)?film.orbit:[.6,.24];
    let drag;
    function rotate(a,b){
      s.yaw=clamp(a,-yaw,yaw);
      s.pitch=clamp(b,-pitch,pitch);
      p.reset.hidden=!s.yaw&&!s.pitch;
      paint(p);
    }
    p.reset.onclick=()=>rotate(0,0);
    canvas.classList.add('film-orbit');
    label(canvas,translate('Drag or use arrow keys to rotate','拖动或按方向键旋转'));
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0) return;
      drag={x:e.clientX,y:e.clientY,a:s.yaw,b:s.pitch};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(!drag||!e.isPrimary)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)<3) return;
      rotate(drag.a+dx*2*yaw/canvas.clientWidth,drag.b+dy*2*pitch/canvas.clientHeight);
    };
    canvas.onlostpointercapture=()=>{drag=null};
    canvas.onkeydown=e=>{
      const d={ArrowRight:[.075,0],ArrowLeft:[-.075,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[e.key];
      if(!d)return;
      e.preventDefault();
      rotate(s.yaw+d[0],s.pitch+d[1]);
    };
  }

  function mount(el,name,enter){
    const film=films[el.dataset.key];
    if(!film) return;
    const row=el.closest('.work-row');
    el.innerHTML='<div class="paper-film"><canvas tabindex="0"></canvas>'+
      '<div class="film-controls" role="group"><button type="button" data-play></button>'+
      '<input type="range" min="0" step="0.01" value="0">'+
      '<div class="film-options"></div><button type="button" data-reset hidden></button>'+
      '<button type="button" data-expand aria-haspopup="dialog"></button></div>'+
      '<div class="film-readout"></div></div>';
    const box=el.firstElementChild, canvas=box.querySelector('canvas');
    const bar=box.querySelector('.film-controls'), options=bar.querySelector('.film-options');
    const seek=bar.querySelector('input'), play=bar.querySelector('[data-play]');
    const reset=bar.querySelector('[data-reset]'), large=bar.querySelector('[data-expand]');
    const s={t:0,dt:0,material:Number(solid),dark:night(),zh:locale(),
      choice:-1,pick:0,picked:false,yaw:0,pitch:0,image:null};
    const p={el,box,row,name,film,s,ctx:canvas.getContext('2d'),seek,play,reset,expand:large,
      readout:box.querySelector('.film-readout'),visible:false,near:false,last:null,enter};
    players.set(el,p);
    canvas.setAttribute('aria-label',name);
    bar.setAttribute('aria-label',name+translate(' controls',' 短片控制'));
    pause(p,still);
    play.onclick=()=>pause(p,!p.paused);
    seek.max=film.duration;
    label(seek,translate('Seek (seconds)','进度（秒）'));
    seek.onpointerdown=e=>{p.seeking=true;seek.setPointerCapture(e.pointerId)};
    seek.onlostpointercapture=()=>{p.seeking=false;p.last=null;wake()};
    seek.oninput=()=>{s.t=Number(seek.value);paint(p)};
    seek.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      s.t=clamp(s.t+(['ArrowLeft','ArrowDown'].includes(e.key)?-.5:.5),0,film.duration);
      paint(p);
    };
    toggleIcon(large,'expand',translate('Enlarge film','放大观看'));
    large.onclick=()=>active?collapse():expand(p);
    toggleIcon(reset,'reset',translate('Reset view','还原视角'));
    if(film.orbit) orbit(p,canvas);
    box.addEventListener('keydown',e=>{
      if(e.target!==canvas) return;
      if(e.key===' '){e.preventDefault();pause(p,!p.paused)}
      if(e.key==='Enter'){e.preventDefault();large.click()}
    });
    const auto=translate('Auto','自动');
    if(film.choices){
      const choices=[auto,...film.choices.map(pair=>translate(...pair))];
      const buttons=choices.map((value,i)=>{
        const button=document.createElement('button');
        button.type='button';
        button.dataset.choice=i-1;
        button.textContent=value;
        button.setAttribute('aria-pressed',String(i===0));
        button.onclick=()=>{
          s.choice=i-1;
          buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
          if(!i&&film.orbit) reset.click();
          paint(p);
        };
        options.append(button);
        return button;
      });
    }
    if(film.pick){
      const select=document.createElement('select');
      select.dataset.pick='';
      label(select,translate('Select agent','选择智能体'));
      select.add(new Option(auto,'-1'));
      film.pick.forEach((pair,i)=>select.add(new Option(translate(...pair),String(i))));
      select.onchange=()=>{
        s.picked=select.value!=='-1';
        s.pick=Math.max(0,Number(select.value));
        paint(p);
      };
      options.append(select);
    }
    row.onpointerenter=e=>{if(e.pointerType!=='touch')row.classList.add('is-revealed')};
    row.onpointerleave=e=>{if(e.pointerType!=='touch')row.classList.remove('is-revealed')};
    inView.observe(el);
    preload.observe(el);
    resize.observe(el);
  }
  window.addEventListener('pointerdown',e=>{
    if(active||e.pointerType!=='touch') return;
    for(const p of players.values()) p.row.classList.toggle('is-revealed',p.el.contains(e.target));
  },true);
  function clear(){
    collapse();
    players.clear();
    inView.disconnect();preload.disconnect();resize.disconnect();
  }
  window.addEventListener('medium',refresh);
  window.addEventListener('jeix:motionchange',()=>{
    for(const p of players.values()) pause(p,still);
    refresh();
  });
  window.addEventListener('jeix:themechange',refresh);
  window.addEventListener('pagehide',()=>{away=true;refresh()});
  window.addEventListener('pageshow',()=>{away=false;refresh()});
  document.addEventListener('visibilitychange',refresh);
  document.fonts.ready.then(refresh);
  return {mount,clear};
};
})();

// Five further visual abstracts. Camera motions, marks and transitions depend
// only on film time. All examples are schematic except the stated 3MAD counts.
(() => {
'use strict';
const films=window.paperFilms ||= {};
const {sin,cos,PI,sqrt,abs,exp}=Math, TAU=2*PI;
const mix=(a,b,u)=>a+(b-a)*u;
const clamp=u=>Math.max(0,Math.min(1,u));
const ramp=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const shot=(t,a,b,c,d)=>ramp(t,a,b)*ramp(t,d,c);
const range=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const hash=k=>{const x=sin(k*46.31+1.5)*17119;return x-Math.floor(x)};
const alpha=(col,a)=>col+Math.round(clamp(a)*255).toString(16).padStart(2,'0');
const fonts={sans:'"Hanken Grotesk","PingFang SC",sans-serif',mono:'"JetBrains Mono",monospace',
  serif:'"Times New Roman","Songti SC",serif',hand:'"Caveat","Kaiti SC",cursive'};
function pen(c,s){
  const [ink,gray,orange,blue,paper]=s.dark?
    ['#f4f5fa','#a2aabb','#ff965e','#83b5ff','#111317']:
    ['#17191f','#596372','#ee672d','#3968b5','#ffffff'];
  function line(points,color=ink,w=1.6,fill){
    c.beginPath();
    for(const p of points)c.lineTo(p[0],p[1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(color&&w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  }
  function dot([x,y],r,color=ink,ring,w=1.5){
    c.beginPath();c.arc(x,y,r,0,TAU);
    if(color){c.fillStyle=color;c.fill()}
    if(ring){c.strokeStyle=ring;c.lineWidth=w;c.stroke()}
  }
  function text(str,x,y,size=30,color=ink,align='left',font='sans',weight=520){
    c.font=weight+' '+size+'px '+fonts[font];
    c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;
    c.fillText(str,x,y);
  }
  function fade(a,draw){
    if(a<=0)return;
    c.save();c.globalAlpha*=clamp(a);draw();c.restore();
  }
  function grad(from,to,...stops){
    const g=c.createLinearGradient(...from,...to);
    stops.forEach((h,i)=>g.addColorStop(i/(stops.length-1),h));
    return g;
  }
  return {ink,gray,orange,blue,paper,line,dot,text,fade,grad};
}

// BlackDAN · a three-objective Pareto surface resolves into a two-objective
// section. Synthetic points lie inside a unit octant, never on measured axes.
// https://icml.cc/virtual/2025/50654
films.black={
  duration:18,
  draw(c,s){
    const {ink,gray,orange,blue,paper,line,dot,text,fade,grad}=pen(c,s);
    const {t,zh,material}=s, phase=TAU*t/18;
    const flat=shot(t,4,7.5,13.5,17.5), depth=1-flat;
    const theta=.58+.17*sin(phase)+.09*material, tilt=.29+.045*cos(phase);
    const x0=mix(359,153,flat), y0=mix(322,443,flat);
    const P=(x,y,z)=>[
      x0+x*mix(530*cos(theta),678,flat)-z*350*sin(theta)*depth,
      y0+depth*(x*530*sin(theta)+z*350*cos(theta))*sin(tilt)-y*mix(209,312,flat)
    ];
    const F=(u,v,r=1)=>P(r*sin(u)*cos(v),r*cos(u),r*sin(u)*sin(v));
    const end=PI/2;
    const axis=(a,b)=>{
      const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
      line([a,b],gray,1.6);
      const wing=d=>[b[0]-11*cos(ang+d),b[1]-11*sin(ang+d)];
      line([wing(-.4),b,wing(.4)],gray,1.6);
    };
    const xEnd=P(1.08,0,0),zEnd=P(0,0,1.13),origin=P(0,0,0);
    const yEnd=P(0,1.13,0);
    fade(depth,()=>axis(origin,zEnd));
    axis(origin,xEnd);axis(origin,yEnd);
    fade(depth,()=>text(zh?'隐蔽性':'Stealth',zEnd[0],zEnd[1]+34,29,ink,'center'));
    text(zh?'相关性':'Relevance',Math.min(916,xEnd[0]),491,29,ink,'right');
    text(zh?'成功率':'ASR',yEnd[0]-18,yEnd[1],29,ink,'right');
    const frontier=range(56,u=>F(end*u,0));
    fade(flat,()=>{
      line([origin,...frontier],null,0,grad(origin,frontier[28],alpha(blue,.015),alpha(blue,.105+.08*material)));
    });
    // Depth order runs from the axis planes to the orange envelope.
    const bloom=.72+.22*shot(t,0,3,12,18);
    for(let i=0;i<250;i++){
      const v=hash(i+301)*end*depth,u=hash(i)*end;
      const r=Math.pow(hash(i+701),.39)*bloom*(.96+.04*cos(phase*2+hash(i)*8));
      const point=F(u,v,r);
      dot(point,1.6+hash(i+100)*2.4,alpha(i%5?ink:blue,.34+.32*r));
    }
    fade(depth,()=>{
      for(let i=0;i<=14;i++){
        const v=i/14*end*depth;
        const rib=range(44,u=>F(u*end,v));
        if(i){
          line([...rib,...range(44,u=>F((1-u)*end,v-end*depth/14))],null,0,
            grad(rib[0],rib[44],alpha(orange,.13+.11*material),alpha(orange,.049)));
        }
        line(rib,alpha(ink,i===14?.9:.32),i===14?2:1.25);
      }
      for(let i=1;i<=14;i++){
        const arc=range(48,v=>F(end*i/14,end*v*depth));
        line(arc,alpha(orange,i===14?.95:.55),i===14?2.4:1.3);
        for(let k=1;k<6;k++)dot(arc[k*8],2.5,alpha(orange,.85));
      }
    });
    line(frontier,orange,3.1);
    const u=.69+.36*sin(phase*2);
    const point=F(u,0);
    fade(flat,()=>{
      c.setLineDash([6,6]);
      line([P(0,cos(u),0),point,P(sin(u),0,0)],orange,1.8);
    });
    for(let k=0;k<=16;k++)dot(F(end*k/16,0),3+flat*2,orange);
    dot(point,13,alpha(orange,.08),orange,1.5);
    dot(point,7,orange,paper,2.4);
    text('NSGA-II',42,49,28,gray,'left','mono',460);
    text(zh?'帕累托前沿':'Pareto front',912,49,39,ink,'right','sans',570);
    text(zh?'概念示意':'Schematic',195,49,23,gray);
    fade(flat,()=>text(zh?'两个目标的取舍':'Two objectives',909,95,27,gray,'right'));
  }
};

// Medical MLLM · an original fundus diagram separates an image's anatomy
// from a question's. 3MAD-66K counts follow Table 1, image column in order.
// https://arxiv.org/html/2405.20775v1#S3.T1
const medicalCounts=[12000,12000,7543,6400,6000,5993,2515,2064,1684,1500,1426,1334,1310,1273,1153,1100,1000,314];
function vessels(){
  const strokes=[];
  let seed=200;
  const rnd=()=>hash(++seed);
  function twig(x,y,a,d,depth,type,width){
    if(x*x+y*y>.99||depth<1)return;
    const r=rnd()-.5, points=[[x,y]];
    for(let i=1;i<=9;i++){
      const angle=a+r*i*.13+.09*sin(1.4*i+seed);
      x+=cos(angle)*d/9;y+=sin(angle)*d/9;
      const distance=Math.hypot(x,y);
      if(distance>=.99){points.push([x/distance*.99,y/distance*.99]);break}
      points.push([x,y]);
    }
    strokes.push({points,type,width});
    twig(x,y,a+r*.83,d*.83,depth-1,type,width*.84);
    const base=points[Math.round(points.length*.64)];
    twig(...base,a+(rnd()>.5?1:-1)*(.55+.59*rnd()),d*.62,depth-1,type,width*.68);
  }
  for(const side of [-1,1])for(const type of [0,1]){
    const trunk=range(64,u=>[
      -.36+1.19*u*u+.021*sin(17*u+side)+.043*type*sin(PI*u),
      side*((.57-.117*type)*sin(2.17*u)+.015*sin(21*u+type)+.026*sin(8*u))
    ]);
    for(let j=0;j<8;j++){
      const i=8*j;
      strokes.push({points:trunk.slice(i,i+9),type,width:5.8-j*.48});
      const v=trunk[i+4],next=trunk[i+6];
      const a=Math.atan2(next[1]-v[1],next[0]-v[0]);
      twig(...v,a+side*(j%2?.86:-.87),.145+.09*rnd(),4,type,2.45-j*.11);
    }
    const root=[-.36,side*.019];
    twig(...root,side*(2.47+type*.42),.233,5,type,3.9);
    twig(...root,side*(1.69+type*.41),.242,5,type,3.1);
  }
  return strokes;
}
const retinalTree=vessels();
films.medical={
  duration:18,
  draw(c,s){
    const {ink,gray,orange,blue,paper,line,dot,text,fade,grad}=pen(c,s);
    const {t,zh,material}=s, phase=TAU*t/18;
    const data=shot(t,8,10.5,14.8,17.7);
    const match=shot(t,2.3,3.6,5.2,6.2);
    const x=mix(255,197,data),y=259,r=mix(205,163,data)*(1+.045*sin(phase*2));
    const a=.14+.38*sin(phase)+data*.48;
    const P=(u,v)=>[x+r*(u*cos(a)+.45*(1-u*u-v*v)*sin(a)),y+r*v];
    const disk=range(128,u=>P(cos(u*TAU),sin(u*TAU)));
    line(disk,alpha(ink,.8),1.9,grad(P(-1,-.6),P(1,.4),alpha(orange,.18+.22*material),alpha(orange,.025+.13*material)));
    // The retinal curvature is visible in the continued scan lines.
    for(let i=1;i<23;i++){
      const v=i/11.5-1,h=sqrt(1-v*v);
      line(range(44,u=>P(h*(2*u-1),v)),alpha(gray,.14),1);
    }
    for(let i=0;i<1340;i++){
      const radius=sqrt(hash(i)),theta=hash(i+500)*TAU;
      dot(P(radius*cos(theta),radius*sin(theta)),.55+hash(i+300)*.95,alpha(ink,.18));
    }
    const disc=P(-.36,0),fovea=P(.31,0);
    dot(disc,.13*r,paper,alpha(orange,.5),1.8);
    const spot=c.createRadialGradient(...fovea,0,...fovea,.21*r);
    spot.addColorStop(0,alpha(ink,.14));spot.addColorStop(1,alpha(ink,0));
    dot(fovea,.21*r,spot);
    for(const {points,type,width} of retinalTree){
      line(points.map(([u,v])=>P(u,v)),type?alpha(ink,.78):alpha(orange,.9),width*r/205);
    }
    dot(disc,.048*r,alpha(paper,.88));
    const v=.91*sin(phase*2+.3),h=sqrt(1-v*v);
    line(range(53,f=>P(v,h*(f*2-1))),alpha(blue,.74),2.1);
    dot(P(v,h),4,blue);
    text(zh?'眼底图像':'Fundus image',x,495,30,gray,'center');
    fade(ramp(data,.38,.06),()=>{
      const q=x+265+data*75;
      text(zh?'图像部位':'Anatomy in image',q,112,29,gray);
      text(zh?'视网膜':'Retina',q,177,66,ink,'left','sans',560);
      const slash=1-match;
      line([[q+2,249],[q+39,249]],ink,2.9);
      line([[q+2,260],[q+39,260]],ink,2.9);
      fade(slash,()=>line([[q+6,278],[q+34,231]],orange,4.6));
      text(zh?'问题所指部位':'Anatomy in query',q,329,29,gray);
      fade(ramp(match,.5,.2),()=>text(zh?'胸部':'Chest',q,397+match*18,66,orange,'left','sans',560));
      fade(ramp(match,.5,.8),()=>text(zh?'视网膜':'Retina',q,397-(1-match)*18,66,blue,'left','sans',560));
    });
    fade(ramp(data,.38,.82),()=>{
      text('3MAD-66K',435,88,37,ink);
      text(medicalCounts.reduce((a,b)=>a+b,0).toLocaleString('en-US'),430,168,77,ink,'left','sans',550);
      text(zh?'幅图像':'images',690,182,30,gray);
      line([[430,411],[918,411]],alpha(gray,.65),1.6);
      const fundusX=435+12*27+8;
      line([[fundusX,378],[fundusX,323],[fundusX+15,308]],orange,1.4);
      text(zh?'眼底 1,310':'Fundus 1,310',fundusX-51,282,28,orange,'center');
      medicalCounts.forEach((n,i)=>{
        const rise=174*n/12000*ramp(data,.29+.011*i,.74+.013*i);
        const x=435+i*27,active=i===12, col=active?orange:blue;
        line([[x,410],[x,411-rise],[x+16,411-rise],[x+16,410]],col,1.45,alpha(col,active?.82:.14+.28*material));
      });
      text(zh?'18 种成像方式与部位组合':'18 modality–region pairs',435,460,30,gray);
    });
  }
};

// Vision-to-Music · a camera travelling up the coast is aligned with a short
// original score. Its piano roll resolves into the waveform of the same notes.
const notes=[[5,9,12],[14],[12],[9],[4,7,12],[9],[7],[4],[0,5,9],[12],[14],[16],[2,7,14],[12],[9],[7]];
const beats=16;
function amplitude(u){
  const b=clamp(u)*beats,j=Math.min(beats-1,b|0),f=b-j;
  const envelope=ramp(f,0,.055)*ramp(f,1,.75)*exp(-1.55*f);
  return envelope*notes[j].reduce((sum,n)=>{
    const w=f*TAU*3*2**(n/12);
    return sum+sin(w)+.34*sin(2*w)+.18*sin(3*w);
  },0)/sqrt(notes[j].length);
}
const sound=range(1480,amplitude);
films.music={
  duration:16,src:'/assets/img/coast.webp',
  draw(c,s){
    const {ink,gray,orange,blue,paper,line,dot,text,fade,grad}=pen(c,s);
    const {t,zh,image,material}=s,p=t/16,phase=TAU*p;
    const wave=shot(t,4.8,7.6,12.3,15.7), focus=1-wave;
    const cam=.55*sin(phase)+.2*material;
    const y=mix(362,323,wave), x=u=>60+840*u;
    // Photographic strips have one continuous optical path, separated by
    // gutters. A shallow orthographic pan levels as the sound expands.
    const center=mix(181,144,wave);
    const n=6, track=mix(0,27,focus)*cam;
    const H=mix(152,82,wave);
    for(let i=0;i<n;i++){
      const u=(i+.5)/n;
      const k=1+(u-.5)*cam*.33,w=126*k;
      const a=x(u)-w/2,b=center-(u-.5)*track-H*k/2;
      const frame=u*.91+.15*sin(phase);
      const sx=444+358*cos(frame*TAU), sy=296+264*sin(frame*TAU);
      const selected=clamp(1-abs((p-u)*n))*shot(p,0,.06,.94,1), rim=alpha(ink,.48);
      c.save();c.translate(a,b);c.transform(1,-track/840,0,1,0,0);
      if(image){
        c.globalAlpha=.78+.22*selected;
        const sw=310,sh=sw*H/126;
        c.drawImage(image,sx,sy,sw,sh,0,0,w,H*k);
      }else{
        c.fillStyle=grad([0,0],[w,H],alpha(blue,.16),alpha(orange,.14));
        c.fillRect(0,0,w,H*k);
      }
      c.globalAlpha=1;
      line([[0,H*k],[0,0],[w,0],[w,H*k]],rim,1.3);
      line([[0,H*k],[w,H*k]],selected>.4?orange:rim,1.5+selected*3);
      c.restore();
    }
    text(zh?'视频帧':'Video frames',52,46,36,ink);
    text(zh?'时间对齐':'Temporal alignment',908,46,28,gray,'right');
    for(let i=0;i<=beats;i++){
      const a=x(i/beats),q=i%4===0;
      line([[a,y-78],[a,y+77]],alpha(gray,q?.4:.16),q?1.4:1);
    }
    fade(focus,()=>{
      for(let i=0;i<9;i++)line([[60,y+60-15*i],[900,y+60-15*i]],alpha(gray,.24),1);
      notes.forEach((chord,i)=>chord.forEach(pitch=>{
        const a=x(i/beats),b=x((i+.88)/beats),h=y+(8-pitch)*7.5;
        const color=i===Math.floor(p*beats)?orange:i<beats*p?blue:ink;
        const tone=grad([a,h-5],[a,h+5],alpha(color,.17+.35*material),alpha(color,.42+.35*material));
        const keys=[[a,h-5],[b,h-5],[b,h+5],[a,h+5]];
        const emphasis=shot(p,0,.035,.96,1);
        line(keys,ink,1.4,alpha(ink,.24+.35*material));
        if(color!==ink)fade(emphasis,()=>line(keys,color,1.4,tone));
      }));
    });
    fade(wave,()=>{
      const coord=(u,i)=>[x(u),y-sound[i]*72];
      const path=range(sound.length-1,coord);
      for(let i=0;i<4;i++){
        line(path.map(([a,b])=>[a,y+(b-y)*(.78+.12*i)-i*5]),
          alpha(blue,.17+i*.06),1.1);
      }
      line(path,ink,1.9);
      line(path.slice(0,Math.round(p*path.length)),orange,2.15);
    });
    const marker=x(p);
    fade(shot(p,0,.06,.94,1),()=>{
      line([[marker,center-H*.64],[marker,y+92]],orange,2.4);
      dot([marker,center-H*.64],5.5,orange,paper,1.4);
      dot([marker,y+92],5.5,orange);
    });
    fade(ramp(wave,.5,.1),()=>text(zh?'音符序列':'Piano roll',52,486,31,ink));
    fade(ramp(wave,.5,.9),()=>text(zh?'音频波形':'Waveform',52,486,31,ink));
    line([[277,486],[904,486]],gray,1.4);
    line([[890,480],[904,486],[890,492]],gray,1.5);
  }
};

// Why the blog · the essay's own setting sun settles into a full stop.
// Typeset fragments come from /blog/why-the-blog/, paragraph 2.
films.blog={
  duration:17,
  draw(c,s){
    const {ink,gray,orange,blue,paper,line,dot,text,fade}=pen(c,s);
    const {t,zh,material}=s, phase=t*TAU/17;
    const page=shot(t,3.5,8.1,13.4,16.9), terrain=1-page;
    const pitch=.35+material*.08+.06*sin(phase),yaw=.16*sin(phase);
    function P(u,v){
      const peaks=(a,b,h,w,d)=>h*exp(-((u-a)**2/w+(v-b)**2/d));
      const ripple=sin(14*u+v*3)*.081+cos(24*u-4*v)*.046+sin(51*u+v*9)*.032;
      const z=(peaks(-.53,.36,169,.118,.089)+peaks(.48,.23,214,.092,.096)+
        peaks(.8,.37,72,.037,.069)+peaks(-.19,.64,93,.074,.048)+peaks(.23,.72,97,.079,.032))*(1+ripple);
      const h=.945+.09*v;
      const x=406*u*h, depth=(v-.5)*364;
      const X=480+x*cos(yaw)-depth*sin(yaw),Y=342+(depth*cos(yaw)+x*sin(yaw))*pitch-z;
      return [mix(X,480+u*388,page),mix(Y,66+v*410,page)];
    }
    const sunlight=shot(t,7.9,9.25,12.7,14.3);
    const quotes=zh?['有些问题','得写下来','才能想清楚']:['opinions that','become clearer','through writing'];
    const size=zh?55:70;
    const lastSize=zh?size:76;
    const lastFace=zh?'serif':'hand';
    c.font='500 '+lastSize+'px '+fonts[lastFace];
    const period=480+c.measureText(quotes[2]).width/2+11;
    const sun=[mix(454+83*sin(phase),period,page),mix(137-24*sin(phase),331,page)];
    dot(sun,mix(78,6,page),orange);
    fade(terrain,()=>{
      for(let i=0;i<6;i++){
        const x=154+i*35+58*sin(phase+i*.05),y=85+22*cos(phase+i*.82);
        const r=9+6*hash(i),rise=7+3.7*sin(phase*8+i*.93);
        line(range(18,u=>[x+(2*u-1)*r,y+rise*(1-Math.pow(abs(2*u-1),.42))]),ink,1.85);
      }
    });
    // Painter's order hides the rear contours under nearer ridges. Every
    // eighth contour survives the camera tilt as a ruled writing baseline.
    for(let i=0;i<=48;i++){
      const v=i/48,strip=range(114,u=>P(2*u-1,v));
      const heavy=i%8===0;
      const color=i===13||i===36?blue:ink;
      const shade=.014+.09*material;
      fade(terrain,()=>{
        line([...strip,[strip.at(-1)[0],501],[strip[0][0],501]],null,0,paper);
        if(i<48)line([...strip,...range(56,u=>P(1-2*u,v+1/48))],null,0,alpha(color,shade));
      });
      line(strip,alpha(heavy?ink:color,heavy?.84-.69*page:(.35+.22*v)*terrain),
        heavy?2.1:1.25);
    }
    quotes.forEach((quote,i)=>{
      const reveal=shot(t,6.8+i*.48,8+i*.62,12.65+i*.2,14.5);
      fade(reveal,()=>{
        const y=176+i*68+18*(1-reveal);
        text(quote,480,y,i===2?lastSize:size,ink,'center',i===2?lastFace:'serif',500);
      });
    });
    fade(sunlight,()=>{
      const length=ramp(t,9.4,11.4),start=960-period;
      line(range(42,u=>[mix(start,period,u*length),371-7*sin(u*length*PI)+2*sin(8*u*length)]),orange,3.5);
    });
  }
};

// AISafetyLab · equal-weight strands show how the framework can combine
// approaches, not success rates or empirical counts.
// https://github.com/thu-coai/AISafetyLab
films.lab={
  duration:18,
  draw(c,s){
    const {ink,gray,orange,blue,paper,line,dot,text,fade}=pen(c,s);
    const {t,zh,material}=s,phase=TAU*t/18;
    const left=shot(t,.3,1.8,4.6,6.2),mid=shot(t,5,6.3,10.6,12),right=shot(t,11,12.6,15.8,17.7);
    const focus=[left,mid,right],pos=[.05,.5,.95],nodes=[3,2,3];
    const yaw=.33*sin(phase),pitch=.24*cos(phase)+.13*material;
    const zoom=.7+material*.23;
    const columns=zh?['攻击','防御','评测']:['Attack','Defense','Evaluation'];
    const captions=zh?['白盒   ·   灰盒   ·   黑盒','训练时防御   ·   推理时防御','规则   ·   微调   ·   提示']:
      ['White box   ·   Gray box   ·   Black box','Training time   ·   Inference time','Rules   ·   Fine-tuning   ·   Prompting'];
    function P(u,y,z){
      const x=(u-.5)*822,rx=x*cos(yaw)+z*sin(yaw),rz=z*cos(yaw)-x*sin(yaw);
      const scale=1/(1-.00055*zoom*rz);
      return [480+rx*scale,257+(y*cos(pitch)-rz*sin(pitch))*scale];
    }
    const slot=(j,i)=>(i-(nodes[j]-1)/2)*(j===1?154:115)*(1+.12*focus[j]);
    const motions=[];
    for(let a=0;a<3;a++)for(let b=0;b<2;b++)for(let d=0;d<3;d++){
      const strand=a*6+b*3+d;
      const chosen=a===0&&b===1&&d===1,offset=hash(strand);
      const path=(u,i=0)=>{
        const root=u<.5?0:1;
        const g=ramp(u,pos[root],pos[root+1]);
        const src=root===0?a:b,dst=root===0?b:d;
        const y=mix(slot(root,src),slot(root+1,dst),g);
        const theta=phase+u*TAU+offset*PI*2;
        const spread=sin(g*PI);
        const z=spread*(56+32*material)*cos(theta);
        return P(u,y+spread*(35*sin(theta)+i*9)+i*2,z);
      };
      motions.push({path,chosen,offset,strand});
    }
    motions.sort((a,b)=>Number(a.chosen)-Number(b.chosen));
    for(const {path,chosen,offset,strand} of motions){
      const col=chosen?orange:strand%3===0?blue:ink;
      const points=range(86,u=>path(u));
      const edge=range(86,u=>path(1-u,-.9));
      line([...points,...edge],null,0,alpha(col,chosen?.19+.09*material:.032+.045*material));
      line(points,alpha(col,chosen?1:.48),chosen?3:1.5);
      line(edge,alpha(col,chosen?.65:.25),1.15);
      const u=(offset+t/6)%1;
      fade(shot(u,0,.05,.95,1),()=>{
        line(range(16,v=>path(u-.042+.042*v)),col,chosen?4.6:2.4);
        dot(path(u),chosen?7:4.5,col,paper,1.4);
      });
    }
    columns.forEach((word,i)=>{
      const a=focus[i],x=480+(i-1)*310;
      text(word,x,51,35,ink,'center','sans',560);
      for(let k=0;k<nodes[i];k++){
        const point=P(pos[i],slot(i,k),0),sel=k===[0,1,1][i];
        dot(point,8,sel?orange:paper,sel?paper:ink,2.3);
        fade(a,()=>dot(point,14+5*a,null,sel?orange:blue,1.7));
      }
      fade(a,()=>{
        line([[x-30*a,80],[x+30*a,80]],orange,2.4);
        fade(ramp(a,.55,.93),()=>text(captions[i],480,484+12*(1-a),31,ink,'center'));
      });
    });
    fade(ramp(Math.max(...focus),.5,.15),()=>text(zh?'评测组合示意':'Evaluation paths',480,484,29,gray,'center'));
  }
};
})();
