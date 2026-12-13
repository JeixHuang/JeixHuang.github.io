// Measured success rates in hundredths of one percent, SWE-Shift Table 2.
(()=>{
const results=[
  ['GPT-6 Astra',6735,2479],['Claude Fable 5.1',6201,1833],['Claude Opus 5',5376,1609],
  ['GPT-5.6 Sol',4622,1256],['Kimi-K3',3141,1209],['DeepSeek V4-Pro',2937,1029],
  ['DeepSeek V4-Flash',2365,863],['Kimi-K2.6',2050,797],['MiniMax-M3',1984,597],
  ['GLM-5.3-Flash',1950,675],['MiniMax-M2.7',1947,591],['Devstral 2-123B',1944,529],
  ['Agents-A1',1463,572],['Qwen3.8-27B',1317,543],['MiMo V2.5-Pro',1203,361],
  ['Qwen3-30B-A3B',1123,116],['Qwen3-Coder-Next',1071,412]
];
const key=$('#key'),g=key.getContext('2d'),trigger=$('#keycap'),desk=$('#desk'),model=$('#model'),score=$('#score');
model.replaceChildren(...results.map(([m],i)=>new Option(m,i)));
let changed=false,index=0,press=0,speed=0,t=0,hover=0,raise=0,ready=false;
const [base,top,lineBase,lineTop]=Array.from({length:4},()=>{
  const c=document.createElement('canvas');c.width=key.width;c.height=key.height;
  c.getContext('2d').scale(2,2);return c
});
const B=base.getContext('2d'),T=top.getContext('2d');
g.scale(2,2);
function plane(c,z=0){
  c.translate(279,287-z*1.12);c.scale(1.12,1.12);
  c.transform(.9,-.332,.53,.571,0,0)
}
function rect(c,x,y,w,h,r,fill,stroke,width=1){
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function mat(c,x,y,u,v,colors){
  const f=c.createLinearGradient(x,y,u,v);colors.forEach(([p,col])=>f.addColorStop(p,col));return f
}
function baseplate(){
  // The open socket sits on the same surface as the other objects.
  B.save();plane(B);
  for(let i=0;i<34;i++){
    const spread=i*1.6;
    rect(B,2,19,288+spread*1.49,124+spread*1.21,18+spread*.64,'rgba(39,44,77,'+(.013*(1-i/34))+')')
  }
  const rim=mat(B,-167,22,149,-56,[[0,'#727784'],[.033,'#c9cdd4'],[.13,'#e4e2da'],[.18,'#838691'],[.21,'#f6f6f2'],[.44,'#b8bcbd'],[.74,'#626574'],[.94,'#d6d3c6'],[1,'#787f8a']]);
  for(let i=9;i>=0;i--)rect(B,-i*.78,i*1.26,309,146,18,rim);
  rect(B,0,0,309,146,18,'#eceae5','#f8f6f2',1.4);
  rect(B,0,0,295,132,15,'#2d3351','#acaeb1',2.6);
  rect(B,0,7,283,114,12,'#9299ae');
  B.restore()
}
function cap(){
  // Extrude a rounded rectangle through a profile with two bevels.
  const cobalt=mat(T,84,236,480,272,[[0,'#11297b'],[.08,'#244ed0'],[.128,'#416ced'],[.145,'#789dff'],[.172,'#3356ce'],[.23,'#163bb0'],[.53,'#0d33ad'],[.88,'#0c277d'],[.97,'#122785'],[1,'#3046aa']]);
  T.save();plane(T);rect(T,0,0,302,140,16,'#0f216d','#092170',1.4);T.restore();
  for(let i=0;i<=126;i++){
    let u=i/126,z=64*1.12*u;
    const inset=1+Math.pow(u,.82)*16+5.2*(1-Math.sqrt(1-Math.pow(u,13)))+(u<.06?(1-u/.06)**3*3:0);
    T.save();
    T.translate(0,-z);
    T.transform(1,0,0,1,0,0);
    T.beginPath();
    T.save();plane(T);T.roundRect((-304+inset*2)/2,(-142+inset*1.6)/2,304-inset*2,142-inset*1.6,17-inset*.27);T.restore();
    T.fillStyle=cobalt;T.fill();
    T.fillStyle=u>.89?'rgba(255,255,255,'+(.44*((u-.89)/.11)**1.5)+')':'rgba(30,35,68,'+(.27*(1-u)**2)+')';
    T.fill();
    T.restore()
  }
  T.save();plane(T,64);
  rect(T,0,0,260,106,12,mat(T,5,-56,-8,59,[[0,'#527bff'],[.29,'#3161ef'],[.74,'#2a54df'],[1,'#2d53cf']]),'#9ab2ff',1.4);
  T.save();T.clip();
  let seed=7149;const noise=()=>((seed=Math.imul(16807,seed)>>>0)%32767)/32767;
  for(let i=0;i<17500;i++){T.fillStyle=noise()>.5?'#fff2':'#0001';T.fillRect(noise()*264-132,noise()*116-58,.76,.85)}
  T.restore();
  legend(T);T.restore()
}
function legend(T){
  T.strokeStyle='#fcfcfa';T.lineWidth=3.8;T.lineJoin='round';
  T.stroke(new Path2D('M-80 -20L-60 2H-71V19H-89V2H-100Z'));
  T.font='540 43px DM, Arial';T.textBaseline='middle';T.fillStyle='#fcfcfa';T.fillText('Shift',-41,2)
}
// The sketch uses the very same projection and lettering as the enamel cap.
// The silhouette therefore stays registered through the entire change of scale.
function outline(){
  const {blue,wash,mid,black,pen,paper}=inkPalette();
  const b=lineBase.getContext('2d'),t=lineTop.getContext('2d');
  for(const c of [b,t])c.clearRect(0,0,560,505);
  b.save();plane(b);
  b.setLineDash([7,8]);rect(b,0,0,339,176,21,null,mid,2.4);b.setLineDash([]);
  rect(b,-5,10,309,146,18,wash,pen,3);
  rect(b,0,0,309,146,18,paper,pen,3);
  rect(b,0,0,289,123,16,wash,blue,3);
  b.restore();
  t.save();plane(t);rect(t,0,0,302,140,16,blue,black,3.4);t.restore();
  for(let i=0;i<=44;i++){
    const u=i/44;
    t.save();plane(t,64*u);
    rect(t,0,0,302-42*u,140-34*u,16-4*u,night()?'#2148bc':'#1943c5');
    t.restore()
  }
  t.save();plane(t,64);
  rect(t,0,0,260,106,12,night()?'#3465db':'#295cee',blue,3);
  legend(t);t.restore()
}
// The clear outline retains the baseline as each measured bar moves.
// All 17 prisms use the same linear scale, in Table 2 order.
const chart=paperLayer(trigger,560,505,'rack'),{poly,path,circle}=plotter(chart);
const levels=results.map(()=>0);
let automatic=true,at=0,previous=-1;
function chartFrame(dt,material){
  const {blue,pen,light,mid,wash,glint,paper,black,warm}=inkPalette(),G=chart;
  G.clearRect(0,0,560,505);
  // Fold the full chart into the small histogram beside the score. The same
  // points keep tracking each model, even during a simultaneous Shift press.
  const k=1-Math.pow(1-material,1.62),mini=ease((k-.67)/.33);
  const project=(u,v,z=0)=>[
    mix(9+.952*(37+u*25.15+v*.64),304+u*6.94,k),
    mix(282-u*4.81+v*.66-z,53-z*.005/.0272,k)
  ];
  G.save();G.globalAlpha=1-ease(k/.59);
  for(let j=-1;j<=9;j++){
    const p=project(-.35,20*j),q=project(16.73,20*j);
    poly([p,q],light,j===0||j===9?1.15:.72)
  }
  for(let i=0;i<=17;i++)poly([project(i,-23),project(i,174)],light,.75);
  for(const i of [0,17]){
    const p=project(i,0);
    poly([project(i,-9),project(i,0),project(i+.23,0)],pen,1.2);
    if(!i){
      for(let j=0;j<8;j++)poly([[p[0]-7,p[1]-j*27.2],[p[0]-2,p[1]-j*27.2]],mid,1.2)
    }
  }
  G.restore();
  const pillar=(i,h,ghost)=>{
    const x=i+.12,a=project(x,0,h),b=project(x+.68,0,h),c=project(x+.68,39,h),d=project(x,39,h);
    const e=project(x,39),f=project(x+.68,39),k=project(x,0);
    const selected=index===i;
    const line=ghost?mid:selected?blue:pen,weight=ghost?1.2:selected?1.95:1.42;
    if(ghost){
      G.setLineDash([4,5]);
      poly([k,a,b,c,d,e],line,weight);
      poly([a,d],line,weight);poly([c,f],line,weight);
      G.setLineDash([]);return
    }
    poly([k,a,d,e],line,weight,selected?(night()?wash:'#608bf0'):paper,true);
    for(let j=3;j<h-1;j+=6.2){
      poly([project(x,1,j),project(x,38,Math.min(h,j+14))],selected?glint:light,1.1)
    }
    poly([d,c,f,e],line,weight,selected?blue:wash,true);
    poly([a,b,c,d],line,weight,selected?(changed?warm:glint):paper,true);
    if(selected){
      G.setLineDash([4,4]);poly([project(i+.48,43),project(i+.48,73)],blue,1.6);G.setLineDash([]);
      circle(...project(i+.48,79),4,blue,1,blue,2.5);
    }
  };
  for(let i=16;i>=0;i--){
    const [,a,b]=results[i],base=a*.0272;
    const goal=still?+changed:mix(previous<0?+changed:previous,+changed,smoother((at-.027*i)/.64));
    levels[i]=still?+changed:damp(levels[i],goal,17,dt);
    const val=mix(a,b,levels[i])*.0272;
    if(mini===1)continue;
    G.globalAlpha=1-mini;
    if(levels[i]>.045)pillar(i,base,true);
    pillar(i,val,false)
  }
  if(mini>0)for(const [i,row] of results.entries()){
    const [x,y]=project(i+.12,23),h=mix(.0272,.005,k);
    const a=row[1]*h,b=mix(row[1],row[2],levels[i])*h;
    G.globalAlpha=mini;
    G.fillStyle=night()?'#658afb4a':'#3553a128';
    G.fillRect(x,y-a,4,a);
    G.fillStyle=i===index?blue:mid;
    G.fillRect(x,y-b,4,b);
    if(i===index)circle(x+2,y+6,2,null,0,blue)
  }
  G.globalAlpha=1
}
function setShift(value,auto=false){
  if(!auto)automatic=false;
  $('#success').setAttribute('aria-live',auto?'off':'polite');
  if(changed!==value){previous=Number(changed);at=0}
  changed=value;syncData()
}

function paint(dt){
  if(!ready)return false;
  t+=dt;at+=dt;
  if(automatic&&!still&&at>(changed?3.85:4.9)&&!desk.matches(":focus-within"))setShift(!changed,true);
  const goal=Number(changed);
  // The key has a short, lightly damped return. Hover pressure stays subtle.
  for(let j=0;j<5;j++){
    const k=dt/5;
    speed+=((goal-press)*345-speed*28)*k;
    press+=speed*k
  }
  hover=damp(hover,raise,10,dt);
  const height=(1-press)*(29+2.5*sin(t*1.62)+hover*5.6)+3;
  g.clearRect(0,0,560,505);
  const material=materialOf(desk),u=material*material*(2-material),finish=ease((material-.1)/.82);
  const arc=u*(1-u);
  g.save();
  g.translate(mix(350,279,u)-25*arc,mix(337,287,u)+24*arc);
  g.transform(mix(.5393,1,u),.076*(1-u),.0232*(1-u),mix(.4939,1,u),0,0);
  g.translate(-279,-287);
  if(finish<1){g.globalAlpha=1-finish;g.drawImage(lineBase,0,0,560,505)}
  g.globalAlpha=finish;
  if(finish>0)g.drawImage(base,0,0,560,505);
  g.save();plane(g);
  for(let i=0;i<16;i++){
    const s=i*3;
    rect(g,3+height*.12-s*.25,8+height*.36,260+s*1.59,87+s*1.37,24+s*.5,'rgba(5,12,67,'+(0.033+.012*press)+')')
  }
  g.restore();
  g.save();g.globalAlpha=1;g.setLineDash([3,5]);g.strokeStyle=inkPalette().mid;g.lineWidth=2-u;
  for(let x of [-142,142])for(let y of [-60,60]){
    const xx=279+1.12*(.9*x+.53*y),yy=287+1.12*(-.332*x+.571*y);
    g.beginPath();g.moveTo(xx,yy);g.lineTo(xx,yy-height);g.stroke()
  }g.restore();
  if(finish<1){g.globalAlpha=1-ease((finish-.16)/.84);g.drawImage(lineTop,0,-height,560,505)}
  if(finish>0){g.globalAlpha=ease(finish/.84);g.drawImage(top,0,-height,560,505)}
  g.restore();
  chartFrame(dt,material);
  return automatic||at<1.9||!changed||Math.abs(press-1)>.0001||Math.abs(speed)>.001||Math.abs(raise-hover)>.001
}
function syncData(){
  index=Number(model.value);desk.classList.toggle('changed',changed);trigger.setAttribute('aria-pressed',String(changed));
  desk.querySelectorAll('[data-state]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.state===Number(changed))));
  const val=(results[index][changed?2:1]/100).toFixed(2);
  if(score.textContent!==val){
    if(!still&&score.animate){
      score.getAnimations().forEach(a=>a.cancel());
      score.animate([{opacity:.27,transform:'translateY('+(changed?-.11:.11)+'em)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.19,.64,.23,1)'})
    }
    score.textContent=val
  }
  $('#success').setAttribute('aria-label',results[index][0]+' '+(changed?'Shifted':'Clean')+' '+val+'%');
  if(still){press=+changed;speed=0;paint(0)}
  wake(key)
}
function toggle(){setShift(!changed)}
const announce=()=>{if(still){press=+changed;speed=0;paint(0)}};
model.onchange=()=>{automatic=false;$('#success').setAttribute('aria-live','polite');at=2;syncData()};trigger.onclick=toggle;
desk.querySelector('.press').onclick=toggle;
desk.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>setShift(!!+b.dataset.state));
let shiftDown=false;
window.addEventListener('keydown',e=>{
  if(!e.repeat)shiftDown=e.key==='Shift'&&e.target.tagName!=='SELECT'&&!e.altKey&&!e.ctrlKey&&!e.metaKey;
});
window.addEventListener('keyup',e=>{
  if(e.key!=='Shift'||!shiftDown)return;
  shiftDown=false;
  let r=desk.getBoundingClientRect();
  if(r.bottom>innerHeight*.21&&r.top<innerHeight*.79)toggle()
});
window.addEventListener('appearance',announce);
window.addEventListener('appearance',()=>{if(ready){outline();wake(key)}});
trigger.onpointerenter=e=>{if(e.pointerType!=='touch'){raise=1;wake(key)}};
trigger.onpointerleave=()=>{raise=0;wake(key)};
nearby(key,async()=>{
  await document.fonts.ready;
  baseplate();cap();outline();ready=true;showDrawing(key,paint)
});
})();

// Drawn on an illustrative road, separate from DIAL's measured results.
// Cache samples at regular arc distances, avoiding per-frame SVG layout reads.
(()=>{
const road=$('#road'),car=$('.car'),trail=[$('.actual'),$('.glow')],buttons=[$('#coast'),$('#hills')];
const lanes=[$('#sea'),$('#pine')].map(path=>{
  const length=path.getTotalLength(),count=Math.ceil(length/4);
  const samples=Array.from({length:count+1},(_,i)=>path.getPointAtLength(i*length/count));
  function at(s){
    const idx=bound(s/length)*count,i=Math.min(count-1,Math.floor(idx)),a=samples[i],b=samples[i+1];
    return {x:mix(a.x,b.x,idx-i),y:mix(a.y,b.y,idx-i)}
  }
  return {length,at,d:path.getAttribute('d')}
});
let timed=true,route=0,next=0,pos=still?lanes[0].length*.48:206,exit=0,appear=1;
function begin(i,distance){
  route=i;pos=distance;exit=0;appear=still||pos>220?1:0;
  const lane=lanes[route];
  for(const s of trail){
    s.setAttribute('d',lane.d);
    s.style.strokeDasharray=lane.length+' '+lane.length;
  }
}
function place(dt){
  let lane=lanes[route];
  // Reduce the speed through the turn and accelerate back out of it.
  const corner=Math.exp(-(((pos-562)/161)**2));
  pos+=dt*(176-46*corner);
  if(exit>0){
    exit+=dt;
    if(exit>=.27)begin(next,136)
  }else if(pos>lane.length+108){
    if(timed&&!road.matches(':focus-within')){
      next=1-route;routeLabel(next)
    }
    begin(next,0)
  }
  lane=lanes[route];
  appear=bound(appear+dt*3.1);
  const alpha=ease(appear)*(1-ease(exit/.27))*(1-smoother((pos-lane.length+70)/168));
  const xy=lane.at(pos),front=lane.at(pos+12),back=lane.at(pos-12);
  const angle=Math.atan2(front.y-back.y,front.x-back.x)*180/PI;
  car.setAttribute('transform','translate('+xy.x+' '+xy.y+') rotate('+angle+') scale(2.03)');
  car.style.opacity=alpha;
  for(const s of trail){
    s.style.strokeDashoffset=lane.length-bound(pos-24,0,lane.length);
    s.style.opacity=alpha
  }
  return true
}
function routeLabel(i){
  road.classList.toggle('right',!!i);
  buttons.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===i)));
}
function choose(i){
  timed=false;next=i;routeLabel(i);
  if(still)begin(i,lanes[i].length*.57);
  else if(pos<365)begin(i,pos);
  else if(!exit)exit=.001;
  place(0);wake(road)
}
buttons.forEach((btn,i)=>btn.onclick=()=>choose(i));
road.addEventListener('click',e=>{
  if(e.target.closest('button'))return;
  if(e.target.closest('.waypoint'))return choose(+e.target.classList.contains('hillPin'));
  const map=road.querySelector('.drive'),screen=map.getScreenCTM();
  if(!screen)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(screen.inverse());
  choose(p.x>724?1:0)
});
begin(0,pos);appear=1;
showDrawing(road,place)
})();
