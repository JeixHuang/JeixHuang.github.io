// A blue morpho. The four wings are drawn once, then hinged in 3D around the thorax.
(()=>{
const stage=$('#stage'),canvas=$('#sky'),g=canvas?.getContext('2d'),scene=$('.scene');
const W=976,H=608,anchor=[223,205],rig=$('.rig');
let seed=422889;
function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function resize(){
  const scale=bound(canvas.clientWidth/W*Math.max(1.8,devicePixelRatio),.96,2.5);
  for(const layer of [trace,canvas]){
    // The wing tips extend above the 608-unit stage at the top of the loop.
    const top=layer===canvas?48:0,total=H+top;
    layer.width=Math.round(scale*W);layer.height=Math.round(scale*total);
    const factor=layer.height/total;
    layer.getContext('2d').setTransform(layer.width/W,0,0,factor,0,top*factor)
  }
  lastTrace=-1;prior=null;
  g.imageSmoothingQuality='high';wake(stage)
}

function texture(hind){
  const t=document.createElement('canvas'),s=5,c=t.getContext('2d');
  t.width=s*115;t.height=s*151;c.scale(s,s);c.translate(5,83);
  const edge=new Path2D(hind?
    'M1 1 Q30 -9 76 -10 C84 9 77 21 71 26 Q70 34 62 37 Q60 44 52 44 Q47 51 39 49 Q30 54 25 50 Q14 51 10 43 Q0 33 1 1Z':
    'M1 1 C8 -20 43 -64 82 -70 C105 -74 103 -59 101 -47 Q103 -39 98 -34 Q99 -25 94 -21 Q95 -13 89 -10 Q89 -4 82 -2 Q80 5 73 6 C62 17 34 12 3 7Z');
  const field=new Path2D(hind?
    'M2 2L70 -6Q78 9 66 21 Q62 32 51 34 Q46 40 38 39 Q31 45 24 41Q5 46 2 2Z':
    'M3 -1 Q34 -48 72 -56 C81 -53 77 -43 84 -41 Q82 -34 88 -31 Q83 -26 87 -22 Q81 -17 83 -13 Q76 -10 77 -5 Q66 -2 67 4 Q44 12 3 4Z');
  c.fillStyle='#0b111e';c.fill(edge);
  c.save();c.clip(edge);
  let grad=c.createRadialGradient(31,0,1,46,-11,66);
  ['#123777','#112364','#0526aa','#090e24','#080e17'].forEach((color,i)=>grad.addColorStop(i/4,color));
  c.fillStyle=grad;c.fillRect(-4,-80,124,152);
  c.save();c.clip(field);
  grad=c.createLinearGradient(-2,15,80,-45);
  [[0,'#090e1d'],[.14,'#11184e'],[.29,'#182db7'],[.46,'#0757ff'],[.61,'#169bfc'],[.69,'#29ceff'],[.8,'#176cf5'],[.9,'#1635d0'],[1,'#101659']].forEach(([u,q])=>grad.addColorStop(u,q));
  c.fillStyle=grad;c.fillRect(-4,-80,124,152);
  const tips=hind?[[8,44],[24,51],[38,50],[52,44],[62,37],[71,26],[84,6]]:[[86,-72],[98,-50],[100,-35],[96,-22],[90,-10],[84,-2],[73,6],[52,14]];
  for(let i=1;i<tips.length;i++){
    let [x1,y1]=tips[i-1],[x,y]=tips[i];
    let crease=c.createLinearGradient(x1,y1,x,y);
    crease.addColorStop(0,'#01093991');crease.addColorStop(.22,'#03073500');crease.addColorStop(.6,'#8bf6ff4a');crease.addColorStop(1,'#03144b45');
    c.fillStyle=crease;c.beginPath();c.moveTo(1,1);c.lineTo(x1,y1);c.lineTo(x,y);c.closePath();c.fill()
  }
  c.restore();
  // Irregular scales follow the radius, never an opaque noise layer.
  for(let i=0;i<12000;i++){
    const x=rand()*106,y=(hind?0:-71)+rand()*(hind?56:85),len=.12+rand()*1.16;
    const a=Math.atan2(y,x);
    c.strokeStyle=rand()>.47?'#c0edff':'#030421';c.globalAlpha=.085+rand()*.45;c.lineWidth=rand()*.46+.05;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+len*cos(a),y+len*sin(a));c.stroke()
  }
  c.globalAlpha=1;
  for(let i=0;i<tips.length;i++){
    const [x,y]=tips[i];
    c.beginPath();c.moveTo(2,1);
    if(hind)c.bezierCurveTo(9,7,x*.76,y*.59,x,y);
    else c.bezierCurveTo(18,-4+(i-4)*4,43,y*.62,x,y);
    c.strokeStyle='#071128a8';c.lineWidth=1.32;c.stroke();c.strokeStyle='#092865';c.lineWidth=.5;c.stroke();
    if(i){
      const tx=tips[i-1][0],ty=tips[i-1][1],xx=.47*(tx+x),yy=.47*(ty+y);
      c.beginPath();c.ellipse(xx,yy,1.45,1.08,0,0,2*PI);c.fillStyle='#9dc4ec';c.fill()
    }
  }
  if(!hind){
    for(const [x,y,rx,ry,a] of [[85,-63,3.3,1.4,-.45],[91,-60,2.4,1.6,-.22],[96,-55,2.8,1.7,.24],[92,-47,2.3,1.5,.32],[94,-39,1.6,1.1,.28],[88,-48,1.2,1,.3],[94,-62,1,.7,0],[83,-59,1.1,.7,0]]){
      c.beginPath();c.ellipse(x,y,rx,ry,a,0,PI*2);c.fillStyle='#fffcf0';c.fill()
    }
  }
  c.restore();c.strokeStyle='#0a0d18';c.lineWidth=.76;c.stroke(edge);
  return t
}
function darkenWing(source){
  const layer=document.createElement('canvas');
  layer.width=source.width;layer.height=source.height;
  const c=layer.getContext('2d');c.drawImage(source,0,0);
  c.globalCompositeOperation='source-atop';
  c.fillStyle='rgba(18,8,80,.085)';c.fillRect(0,0,layer.width,layer.height);
  return layer
}
const fore=texture(false),hindWing=texture(true);
const wings=[fore,hindWing,darkenWing(fore),darkenWing(hindWing)];
function butterfly(x,y,sc,fold,heading,bank,flight,resting,g=canvas.getContext("2d"),beat=wingbeat){
  g.save();g.translate(x,y);g.rotate(bank);g.scale(sc,sc);
  const el=.21+1.018*flight,depth=sin(el),up=cos(el);
  const axis=[sin(heading),cos(heading)*depth+.045],across=[cos(heading),-sin(heading)*depth];
  const pt=(a,b,z)=>[a*axis[0]+b*across[0],a*axis[1]+b*across[1]-z*up];
  function wing(side,hind,angle){
    const lag=flight*.14*sin(beat);
    const a=angle+(hind?-.095+lag:0),w=wings[(side===1?0:2)+(hind?1:0)];
    const fx=side*across[0]*cos(a),fy=side*across[1]*cos(a)-up*sin(a);
    g.save();g.transform(fx,fy,axis[0],axis[1],axis[0]*(hind?5:0),axis[1]*(hind?5:0));
    g.drawImage(w,-5,-83,115,151);
    g.restore()
  }
  const far=cos(heading)>0?1:-1;
  g.lineJoin='round';g.lineCap='round';
  if(resting>.005){
    g.strokeStyle='#111722';
    for(let i of [-1,1])for(let j=0;j<3;j++){
      let root=pt((j-1)*4,1,0),knee=[(j-1)*10+i*3,1.2+j],toe=[(j-1)*13+i*3.2,8.6+.65*i-.4*j];
      g.beginPath();g.moveTo(...root);g.lineTo(...knee);g.lineTo(toe[0],mix(knee[1],toe[1],resting));g.lineWidth=i===1?.85:1.15;g.stroke()
    }
  }
  for(const s of [-1,1]){
    const twitch=sin(2.48*clock+s*1.2);
    const a=pt(-11,s*1,1),b=pt(-22,s*3,7),c=pt(-31,s*10,15+twitch),d=pt(-54,s*15,15+(s===1?0:2)+2.7*twitch);
    g.beginPath();g.moveTo(...a);g.bezierCurveTo(...b,...c,...d);g.strokeStyle='#121622';g.lineWidth=.77;g.stroke();
    g.lineWidth=1.75;g.beginPath();g.moveTo(...d);g.lineTo(d[0]*.943,d[1]*.962);g.stroke()
  }
  function body(){
    g.save();g.rotate(Math.atan2(axis[1],axis[0]));
    let len=Math.hypot(...axis);g.scale(len,1);
    const grad=g.createLinearGradient(0,-5,0,6);
    grad.addColorStop(0,'#646885');grad.addColorStop(.31,'#111b36');grad.addColorStop(.67,'#070a16');grad.addColorStop(1,'#19254b');
    g.fillStyle=grad;
    for(const [a,b,c,d] of [[20,0,19,3.1],[-.1,0,11,5.4],[-12,-.5,6,4.4]]){g.beginPath();g.ellipse(a,b,c,d,0,0,PI*2);g.fill()}
    g.fillStyle='#91b5dc';g.beginPath();g.ellipse(-14,-2,1.3,.8,0,0,PI*2);g.fill();
    for(let i=0;i<6;i++){g.fillStyle='#8297cc';g.fillRect(10+i*4,-1,1.1,1.2)}g.restore()
  }
  wing(far,true,fold+.07);wing(far,false,fold+.06);body();
  wing(-far,true,fold-.045);wing(-far,false,fold);g.restore()
}
let clock=0,wingbeat=0;
// The index and the archive's robot share the hero's wing textures and hinges.
const mark=$('#agentMark').getContext('2d');
let flutter=0,landed=false;
showDrawing(mark.canvas,dt=>{
  if(stage&&!landed)return false;
  flutter+=dt;
  mark.clearRect(0,0,160,132);
  butterfly(80,77,.74,.38+.46*Math.cos(6.3*flutter),.04,-.24,1,0,mark,flutter*6.3);
  return !still
});

// Project pages only use the wing model inside the robot illustration.
if(!stage)return;

// Uniform cubic B-spline. Integrate the distance and curvature of the curve
// once. Each unit of arc takes more time when the turn is tight.
const trace=$('#trace'),tr=trace.getContext('2d');
function spline(control){
  const pts=[control[0],control[0],...control,control.at(-1),control.at(-1)];
  const route=[];
  for(let i=0;i<pts.length-3;i++)for(let j=0;j<60;j++){
    const u=j/60,v=1-u,w=[v*v*v,4-6*u*u+3*u*u*u,4-6*v*v+3*v*v*v,u*u*u];
    route.push([0,1].map(dim=>w.reduce((a,b,k)=>a+b*pts[i+k][dim]/6,0)))
  }
  route.push(control.at(-1));
  let units=0,length=0;
  const weights=[0],distances=[0];
  for(let k=1;k<route.length;k++){
    const a=route[k-1],b=route[k],c=route[k+1]||b;
    const vx=b[0]-a[0],vy=b[1]-a[1],ux=c[0]-b[0],uy=c[1]-b[1];
    const ds=Math.hypot(vx,vy);
    const turn=Math.abs(Math.atan2(vx*uy-vy*ux,vx*ux+vy*uy));
    length+=ds;units+=ds+Math.min(5*ds,23*turn);
    distances.push(length);weights.push(units)
  }
  function sample(p,along=weights){
    const d=bound(p)*along.at(-1);
    let a=0,b=along.length-1;
    while(b>a+1){const k=(a+b)>>1;if(along[k]<d)a=k;else b=k}
    const h=(d-along[a])/(along[b]-along[a]||1);
    return [mix(route[a][0],route[b][0],h),mix(route[a][1],route[b][1],h),mix(distances[a],distances[b],h)/length]
  }
  return {sample,length,byDistance:d=>sample(d,distances)}
}
const track=spline([[842,104],[755,68],[660,113],[574,172],[481,158],[438,103],[492,60],[548,93],[511,162],[438,144],[354,83],[279,106],[229,143],anchor]);
const inkDots=Array.from({length:Math.floor(track.length/6.4)},(_,i)=>track.byDistance(i*6.4/track.length));
const dust=Array.from({length:51},()=>[rand()*2-1,rand()*2-1,rand(),rand()]);
let lastTrace=-1,lastNight;
function trail(progress){
  const dark=night(),n=Math.round(progress*(inkDots.length+6));
  if(lastTrace===n&&lastNight===dark)return;
  lastTrace=n;lastNight=dark;
  tr.clearRect(0,0,W,H);
  tr.fillStyle=dark?'#99bfff':'#154abc';
  for(let i=0;i<Math.min(n,inkDots.length-7);i++){
    const [x,y,d]=inkDots[i];
    tr.globalAlpha=(.25+.28*sin(Math.PI*bound(d*1.13)))*smoother((n-i)/6)*ease((.95-d)*12);
    tr.beginPath();tr.arc(x,y,.98,0,PI*2);tr.fill()
  }
  for(const [a,b,c,d] of dust.slice(0,20)){
    const q=1.4+c**3*4.3;
    tr.globalAlpha=(.13+d*.52)*ease(progress*8);
    tr.fillRect(842+54*a,105+31*b-4*a,q,q)
  }
  tr.globalAlpha=1
}
function cursor(x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);g.rotate(-.28);g.translate(-10,-12);
  g.fillStyle=night()?'#a7c5ff':'#174cea';g.strokeStyle=night()?'#102454':'#fff';g.lineWidth=1.25;g.lineJoin='round';
  const p=new Path2D('M0 0V34L8 26L14 39L21 35L14 23L26 23Z');g.fill(p);g.stroke(p);g.restore()
}
const duration=4.45;
let elapsed=still?duration:0;
let px=0,py=0,aimX=0,aimY=0,air=still?0:1,wind=0,near=0;
let pointer=null,drag=null,home=null,fade=-1,prior=null;
const location={x:223,y:196,bank:-.1,scale:1.2};
// Time domain acceleration and deceleration with a steady middle.
function progressAt(s){
  const inT=.19,outT=.265,area=1-(inT+outT)*.5;
  const ramp=(t,k)=>.5*(t-k/PI*sin(PI*t/k));
  return s<inT?ramp(s,inT)/area:s>1-outT?1-ramp(1-s,outT)/area:(s-inT*.5)/area
}
function replay(){
  clearPassage();
  if(still){still=false;controls()}
  pointer=drag=home=null;fade=0;wake(stage)
}
function local(e){
  const r=stage.getBoundingClientRect();
  return [bound((e.clientX-r.left)/r.width*W,152,884),bound((e.clientY-r.top)/r.height*H,101,510)]
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  const [x,y]=local(e);pointer={x,y,id:e.pointerId};
  stage.setPointerCapture(e.pointerId)
});
stage.addEventListener('pointermove',e=>{
  const [x,y]=local(e);
  if(pointer&&e.pointerId===pointer.id){
    if(!drag&&Math.hypot(x-pointer.x,y-pointer.y)>5){
      drag={...location,vx:0,vy:0,goalX:x,goalY:y};
      elapsed=duration;home=null;fade=-1
    }
    if(drag){drag.goalX=x;drag.goalY=y}
  }else if(e.pointerType==='mouse'){
    aimX=(W-x)*.007;aimY=(y-H*.4)*.02;
    near=1-ease((Math.hypot(x-anchor[0]-px,y-anchor[1]-py)-18)/144)
  }
  wake(stage)
});
function release(e){
  if(!pointer||e.pointerId!==pointer.id)return;
  if(drag){
    const dist=Math.hypot(drag.x-223,drag.y-196);
    if(!still)home={...drag,startAir:air,t:0,travel:bound(.74+dist/560,.8,1.92),arch:Math.min(115,dist*.37,drag.y-82)};
  }else if(e.type==='pointerup')replay();
  drag=null;pointer=null;wake(stage)
}
stage.addEventListener('pointerup',release);
stage.addEventListener('pointercancel',release);
stage.addEventListener('lostpointercapture',release);
stage.addEventListener('pointerleave',()=>{aimX=aimY=near=0;wake(stage)});
stage.addEventListener('click',e=>{if(!e.detail)replay()});
$('#replay').onclick=replay;
$$('[data-do=cursor]').forEach(btn=>btn.onclick=()=>{
  if(innerWidth<=760)stage.scrollIntoView({block:'center'});
  replay()
});
// Exact critically damped integration, independent of display refresh rate.
function follow(d,k,dt){
  const target=d[k==='x'?'goalX':'goalY'],key='v'+k;
  if(still){d[k]=target;d[key]=0;return}
  const w=23,v=d[key],delta=d[k]-target,b=v+w*delta,r=Math.exp(-w*dt);
  d[k]=target+(delta+b*dt)*r;d[key]=(v-w*b*dt)*r
}
function frame(dt){
  clock+=dt;
  if(fade>=0){
    fade+=dt;
    if(fade>=.23){fade=-1;elapsed=0;air=1;lastTrace=-1;trace.style.opacity='1'}
    else trace.style.opacity=String(1-ease(fade/.23))
  }
  elapsed=Math.min(duration,elapsed+dt);
  const f=elapsed/duration,u=progressAt(f);
  const beforeX=px,beforeY=py;
  px=damp(px,aimX,5,dt);py=damp(py,aimY,5,dt);
  if(beforeX!==px||beforeY!==py){
    rig.style.translate=(px/8).toFixed(3)+'% '+(py/5.33333).toFixed(3)+'%'
  }
  wind=damp(wind,near,4.8,dt);
  let [x,y,d]=track.sample(u),bank=-.105,lift=1-smoother((f-.749)/.242),theta=.97;
  if(drag){
    follow(drag,'x',dt);follow(drag,'y',dt);
    x=drag.x;y=drag.y;
    air=still?1:damp(air,1,8.5,dt);
    const target=-.17+bound(drag.vx/910,-.5,.5);
    drag.bank=damp(drag.bank,target,7,dt);bank=drag.bank;
  }else if(home){
    home.t=bound(home.t+dt/home.travel);
    const s=home.t,w=smoother(s),tail=home.travel*s*(1-s)**4;
    x=mix(home.x,anchor[0]+px,w)+bound(home.vx,-520,520)*tail;
    y=mix(home.y,anchor[1]+py,w)+bound(home.vy,-285,285)*tail-home.arch*sin(PI*w);
    air=mix(home.startAir,1,smoother(s/.34))*(1-smoother((s-.52)/.48));
    bank=mix(home.bank,-.105,ease(s))-.29*sin(PI*s);
    if(s===1)home=null
  }else{
    air=lift;
    const a=track.sample(u-.024),b=track.sample(u+.024);
    const dir=Math.atan2(a[1]-b[1],a[0]-b[0])-.733;
    const turn=Math.atan2(sin(dir+.105),cos(dir+.105));
    bank+=turn*(1-smoother((f-.727)/.227));
    x+=px*(1-air);y+=py*(1-air)
  }
  theta-=.13*air;
  const downbeat=sin(clock*3.47-.57);
  wingbeat+=dt*(17.2+2.7*downbeat+.9*sin(clock*7.1));
  const breath=.048*sin(clock*1.78)+.028*sin(clock*2.75+.2)-.02;
  const shut=Math.max(0,sin(clock*.94-1.8))**12;
  const amplitude=.51+.09*downbeat+.055*sin(4.2*clock);
  const flying=.327+amplitude*cos(wingbeat),temper=1.057+.31*shut+breath+.246*wind;
  const fold=mix(temper,flying,smoother((air-.33)/.67));
  x+=.77*air*sin(wingbeat-.48);
  y+=air*(1.9*sin(wingbeat-.33)+1.17*sin(7.2*clock))-8.8*(1-air);
  const scale=1.24*mix(1,.63+.072*sin(PI*u*3.12),air);
  Object.assign(location,{x,y:y+8.8*(1-air),scale,bank});
  trail(d);
  anatomy.advance(dt,f,clock);
  // The trace stays cached. Only redraw the area occupied by the wings.
  if(prior)g.clearRect(prior[0]-183,prior[1]-178,366,355);
  prior=[x,y];
  const opacity=fade>=0?1-ease(fade/.23):1;
  const morph=smoother((f-.047)/.173);
  g.globalAlpha=opacity;
  if(morph<1)cursor(x,y,(1-morph)*1.22);
  if(morph>0&&morph<1){
    for(let [a,b,c,v] of dust){
      const n=bound((f-.048-.047*v)/.142),disp=sin(PI*n),r=disp*(17+c*50),q=1+3.6*v;
      g.fillStyle=c>.6?'#0e3cb7':'#2194e8';g.globalAlpha=opacity*disp*v;
      g.fillRect(x+a*r+(1-n)*10,y+b*r,q,q)
    }
  }
  if(air<.95){
    g.save();g.translate(223+px,209+py);g.rotate(-.063);g.scale(1,.19);
    const shade=g.createRadialGradient(0,0,0,0,0,37);
    shade.addColorStop(0,'#11214f73');shade.addColorStop(.44,'#1e3d8738');shade.addColorStop(1,'#04106a00');
    g.globalAlpha=opacity*(1-air);g.fillStyle=shade;g.fillRect(-40,-40,80,80);g.restore()
  }
  if(morph>.001){
    g.globalAlpha=opacity*morph;
    butterfly(x,y,scale*Math.sqrt(morph),fold,theta,bank,air,1-air);
  }
  g.globalAlpha=1;
  return true
}
resize();new ResizeObserver(resize).observe(canvas);showDrawing(stage,frame);

// Sample the transparent product render into a separate typographic plate.
const ascii=$('#asciiHand'),hand=$('.hand');
let stamped='';
function sampleHand(){
  if(!hand.naturalWidth)return;
  const paper=night()?'ink':'paper';if(stamped===paper)return;
  const analysis=document.createElement('canvas'),c=analysis.getContext('2d',{willReadFrequently:true});
  const cols=238,rows=109;
  analysis.width=cols;analysis.height=rows;
  let pixels;
  try{c.drawImage(hand,0,0,cols,rows);pixels=c.getImageData(0,0,cols,rows).data}
  catch(err){
    // An unpacked file: preview can use the same precomputed luminance matrix.
    if(!window.handGrid)return;
    pixels=new Uint8Array(cols*rows*4);
    const luma=atob(window.handGrid);
    for(let i=0;i<luma.length;i++){const v=luma.charCodeAt(i);pixels.fill(v,4*i,4*i+3);pixels[4*i+3]=v?255:0}
  }
  const ctx=ascii.getContext('2d'),w=ascii.width/cols,h=ascii.height/rows;
  ctx.clearRect(0,0,ascii.width,ascii.height);ctx.font='650 15px Menlo,monospace';
  ctx.textBaseline='middle';ctx.textAlign='center';
  const chars='..-~=+/*i23nmw%#@@';
  const sample=i=>.21*pixels[i]+.71*pixels[i+1]+.08*pixels[i+2];
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<86)continue;
    let tone=sample(i)/255,diff=Math.abs(sample(i-4)-sample(i+4))+Math.abs(sample(i-cols*4)-sample(i+cols*4));
    let edge=pixels[i-cols*4+3]<100||pixels[i+cols*4+3]<100||diff>115;
    const id=bound(Math.floor((1-tone)*19)+(edge?6:1),0,chars.length-1);
    ctx.fillStyle=night()?(edge?'#f3f7ff':'#75aeff'):(edge?'#111a54':'#0039cc');ctx.globalAlpha=.79+.21*(1-tone);
    ctx.fillText(chars[id],(i/4%cols+.5)*w,(Math.floor(i/4/cols)+.5)*h,w*1.15)
  }
  stamped=paper
}
function ink(){
  sampleHand();
  const on=scene.classList.toggle('ascii');
  $('#ascii').setAttribute('aria-pressed',String(on));
  $$('[data-do=ascii]').forEach(e=>{e.classList.toggle('on',on);e.setAttribute('aria-pressed',String(on))});
  if(!stamped)hand.addEventListener('load',sampleHand,{once:true})
}
$('#ascii').onclick=ink;
$$('[data-do=ascii]').forEach(btn=>btn.onclick=()=>{
  if(innerWidth<=760)stage.scrollIntoView({block:'center'});ink()
});
window.addEventListener('appearance',()=>{if(scene.classList.contains('ascii'))sampleHand()});
const prepare=()=>{if('requestIdleCallback' in window)requestIdleCallback(sampleHand,{timeout:1800})};
if(hand.complete)prepare();else hand.addEventListener('load',prepare,{once:true});
// The wing model passes from the fingertip to the index. Only a short
// section of the path is traced, leaving all text clickable underneath.
const passage=document.createElement('canvas');
passage.id='passage';passage.setAttribute('aria-hidden','true');document.body.append(passage);
passage.width=passage.height=1;
const ctx=passage.getContext('2d'),workTitle=$('#work-heading');
let journey=null,checking=false;
function clearPassage(atMark=false){
  journey=null;landed=atMark;
  passage.width=passage.height=1;
  canvas.style.opacity=atMark?'0':'';
  mark.canvas.style.opacity=atMark?'1':'0';
  if(atMark)wake(mark.canvas)
}
function travel(back){
  const a=stage.getBoundingClientRect(),b=mark.canvas.getBoundingClientRect();
  const tx=b.x+b.width*.5,ty=b.y+b.height*77/132;
  const startX=a.x+location.x*a.width/W,startY=a.y+(location.y-8)*a.height/H;
  if(ty<18||tx<0||tx>innerWidth||startY<0||ty>innerHeight+44||pointer||drag||home||still||elapsed<duration*.65){
    clearPassage();return
  }
  const band=workTitle.getBoundingClientRect().top;
  const narrow=innerWidth<=760,width=a.width/W;
  const gap=narrow?innerWidth*.93:Math.min(startX-73,innerWidth*.475);
  const guide=narrow?[
    [startX,startY],[startX+31,startY-52],[gap-72,startY-32],[gap,startY+49],
    [gap-20,band-148],[gap,band-72],[tx+140,band-36],[tx+16,band-28],[tx-22,ty-28],[tx,ty]
  ]:[
    [startX,startY],[startX-6,startY-39],[gap+13,startY-37],[gap-4,startY+57],
    [gap,band-69],[gap-105,band-41],[gap-149,band-95],[gap-52,band-135],
    [gap-37,band-37],[tx+235,ty-17],[tx+67,ty-23],[tx,ty]
  ];
  const resolution=Math.min(devicePixelRatio,2);
  passage.width=Math.round(innerWidth*resolution);passage.height=Math.round(innerHeight*resolution);
  ctx.setTransform(resolution,0,0,resolution,0,0);
  journey={back,t:0,duration:narrow?1.72:2.08,initialY:scrollY,points:spline(guide),width,
    origin:width*location.scale,finish:b.width*.74/160,beat:wingbeat,scroll:0};
  canvas.style.opacity=mark.canvas.style.opacity='0';wake(document.body)
}
function fly(dt){
  if(still){if(journey||landed)clearPassage();return false}
  if(!journey)return false;
  const j=journey;
  j.t=bound(j.t+dt/j.duration);j.beat+=dt*(18+2*sin(j.t*PI*4));
  const p=progressAt(j.t),u=j.back?1-p:p;
  const place=f=>{
    const [x,y]=j.points.sample(f);
    const amount=j.back?1-f:f;
    return [x,y+(j.initialY-scrollY)*ease(amount)]
  };
  const [x,y]=place(u);
  ctx.clearRect(0,0,innerWidth,innerHeight);
  for(let i=1;i<53;i++){
    const step=u+(j.back?1:-1)*i*.007;
    if(step<=0||step>=1)break;
    const [a,b]=place(step);
    ctx.globalAlpha=.68*((1-i/53)**1.35)*smoother((1-j.t)*7);
    ctx.fillStyle=night()?'#a6beff':'#2759c3';
    ctx.beginPath();ctx.arc(a,b,1.2-.45*i/53,0,2*PI);ctx.fill()
  }
  ctx.globalAlpha=1;
  const lift=smoother(u/.147),rest=1-lift;
  const scale=mix(j.origin,j.finish,smoother(u**.79));
  const turn=(j.back?-1:1)*(.32*sin(PI*3*u)+.32*sin(PI*u));
  const wave=.39+.5*cos(j.beat);
  butterfly(x,y,scale,mix(1.057,wave,lift),mix(.97,.04,u),turn-.14,lift,rest,ctx,j.beat);
  if(j.t>=1){clearPassage(!j.back);return false}
  return true
}
showDrawing(document.body,fly);
function consider(){
  checking=false;if(still)return;
  const down=scrollY>Math.min(innerHeight*.17,126),up=scrollY<48;
  if(journey){
    if((up&&!journey.back)||(down&&journey.back))clearPassage();
    return
  }
  if(landed&&up)travel(true);
  else if(!landed&&down&&scrollY<innerHeight*.35)travel(false)
}
window.addEventListener('scroll',()=>{
  if(checking||still||(!journey&&landed&&scrollY>48))return;
  checking=true;requestAnimationFrame(consider)
},{passive:true});
for(const event of ['resize','appearance'])window.addEventListener(event,()=>clearPassage());
stage.addEventListener('pointerdown',()=>clearPassage());
stage.addEventListener('pointermove',e=>{if(landed&&e.pointerType==='mouse'&&!journey&&e.movementY!==0)clearPassage()});


})();
