// A tabletop simulation. The agent chooses tools based on observations of the pads.
(()=>{
const canvas=$('#arm'),plate=canvas.closest('.plates'),g=canvas.getContext('2d');
g.scale(2,2);
const stations=[93,226,359],base=[538,211],a=214,b=255;
function path(d,fill,line,w){
  const p=typeof d==='string'?new Path2D(d):d;
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(line){g.strokeStyle=line;g.lineWidth=w||1;g.stroke(p)}
}
function box(x,y,w,h,r,fill,line,lw){
  const p=new Path2D();p.roundRect(x,y,w,h,r);path(p,fill,line,lw)
}
function oval(x,y,w,h,fill,line,lw){
  const p=new Path2D();p.ellipse(x,y,w,h,0,0,2*PI);path(p,fill,line,lw)
}
function blend(x1,y1,x2,y2,list){
  const m=g.createLinearGradient(x1,y1,x2,y2);list.forEach((col,i)=>m.addColorStop(i/(list.length-1),col));return m
}
const steel=['#515863','#d4d8dc','#fcfbf8','#c3c9d4','#848996','#eee','#616773'];
const enamel=['#9a9893','#eee9e1','#fffef8','#f1eeea','#d6d5d3','#9a999a','#d2cdc7'];
const joint=['#1c222d','#5a5d69','#141723','#3f4451','#0d111c'];
function disk(x,y,r,blue=false){
  g.save();g.translate(x,y);
  oval(-1,3,r*1.05,r*1.05,'#252a347a');
  for(let [ratio,colors] of [[1.04,joint],[1,enamel],[.84,steel],[.75,joint],[.68,steel],[.58,['#fbfaf6','#ccd0d8','#eee']]]){
    const rad=r*ratio;oval(0,0,rad,rad,blend(-rad*.69,-rad*.74,rad*.73,rad*.68,colors))
  }
  for(let i=0;i<6;i++){
    const x=r*.912*cos(i*PI/3),y=r*.912*sin(i*PI/3);
    oval(x,y,r*.043,r*.043,'#434851','#eeeee6',.5)
  }
  for(let k=0;k<6;k++)oval(0,0,r*(.25+k*.052),r*(.25+k*.052),null,'#39476024',.44)
  if(blue)oval(0,0,r*.21,r*.21,blend(0,-7,0,6,['#89bcff','#234be2','#082895']),'#fff',.7);
  g.restore()
}
function link(from,to,width,upper){
  const vx=to[0]-from[0],vy=to[1]-from[1],len=Math.hypot(vx,vy);
  g.save();g.translate(...from);g.rotate(Math.atan2(vy,vx));
  const r=width*.5;
  const shape=new Path2D();
  shape.moveTo(0,-r);shape.bezierCurveTo(len*.27,-r*1.16,len*.31,-r*.67,len,-r*.74);
  shape.arc(len,0,r*.74,-PI/2,PI/2);shape.bezierCurveTo(len*.6,r*.72,len*.29,r*1.1,0,r);shape.closePath();
  g.save();g.translate(1,-4);path(shape,'#212735');g.restore();
  path(shape,blend(0,-r,0,r,enamel.slice().reverse()),'#4c5565',.73);
  g.save();g.clip(shape);
  const w=len*.28;
  box(w,-r*1.1,10,r*2.3,2,blend(0,-r,0,r,joint));
  box(w+10,-r*1.1,3,r*2.3,1,blend(0,-r,0,r,steel));
  box(w+4,-r,1,r*2,0,'#ebecee88');
  box(len-40,-r,2,r*2,1,'#68748591');
  if(upper){
    for(let i=0;i<7;i++)box(w+29+i*4,-.43*r,2,.44*r,1,'#656872')
  }else{
    box(len-53,-r,9,r*2,1,blend(0,-r,0,r,['#152555','#204fc7','#1c46f2','#79aaff','#162892']))
  }
  g.restore();g.restore()
}
// A satin ceramic rail under the three target pads.
const rail=document.createElement('canvas');
rail.width=1300;rail.height=210;
function makeRail(){
  const p=rail.getContext('2d');p.scale(2,2);
  const stops=(x1,y1,x2,y2,list)=>{
    const gr=p.createLinearGradient(x1,y1,x2,y2);
    list.forEach(([n,c])=>gr.addColorStop(n,c));return gr
  };
  function panel(x,y,w,h,r,style){
    p.fillStyle=style;p.beginPath();p.roundRect(x,y,w,h,r);p.fill()
  }
  p.save();p.shadowBlur=21;p.shadowOffsetY=13;p.shadowColor='rgba(42,37,31,.47)';
  panel(31,43,588,14,6,'#575352');p.restore();
  const metal=stops(18,0,632,0,[[0,'#75777d'],[.012,'#e5e1dd'],[.03,'#a19b93'],[.052,'#636260'],[.19,'#acabab'],[.46,'#c3bfbb'],[.766,'#807b73'],[.966,'#898886'],[.985,'#e3e2de'],[1,'#a8a7a5']]);
  const ceramic=stops(18,0,632,0,[[0,'#bfbbb5'],[.018,'#f4f1ee'],[.039,'#ddd9d5'],[.13,'#f2efed'],[.46,'#fbf9f5'],[.81,'#ece9e5'],[.962,'#e2deda'],[.99,'#ccc8c3'],[1,'#a09b96']]);
  panel(17,17,616,44,18,metal);
  panel(17,14,616,44,18,ceramic);
  panel(17,11,616,20,10,'#fffefc');
  panel(17,9,616,20,10,stops(0,9,0,34,[[0,'#c6c1ba'],[.12,'#dbd9d4'],[.8,'#fffdfa'],[1,'#f8f7f5']]));
  for(let i=0;i<8;i++)panel(506+i*9,39,4.2,11,2,'#797773');
  for(const x of [36,613]){
    panel(x,39,6,6,3,'#a09d99');panel(x+1,40,4,4,2,'#605c55')
  }
}
makeRail();
function pad(x,filled){
  g.save();g.translate(x,266);
  oval(0,9,61,5,night()?'#0003':'#3042701a');
  box(-50,-2,100,8,4,blend(-50,0,52,0,steel));
  oval(0,3,50,6,'#a0a8b5');oval(0,-1,50,6,'#f6f7fb','#8795a5',.7);
  oval(0,-1,39,4.6,filled===1?'#f1aa4f87':filled===0?'#5986ff78':'#a4a8b254','#858f9c',.46);
  g.restore()
}
function block(x,y,amber){
  g.save();g.translate(x,y);g.scale(1.11,1.09);
  path('M-21 0L-22 -39L11 -37L11 2Z',blend(-21,-43,5,1,amber?['#ffd478','#ef952c','#e87d17']:['#1c6dff','#0b41ff','#164ddb']),amber?'#e37f1d':'#0f35c5',.7);
  path('M11 -37L22 -43L22 -4L11 2Z',blend(11,-30,19,0,amber?['#d2771b','#a7470a']:['#123dd5','#051f95']),amber?'#ae580c':'#061ea8',.8);
  path('M-22 -39L-11 -45L22 -43L11 -37Z',amber?'#ffe5a4':'#6fa6ff',amber?'#fff2bd':'#9bc6ff',.8);
  path('M-21 -38L11 -36L11 1',null,amber?'#ffe8ad':'#90b6fd',1);
  g.restore()
}
function arm(x,y,open){
  const [X,Y]=base,vx=x-X,vy=y-Y,d=Math.hypot(vx,vy),
    u=bound((a*a-b*b+d*d)/(2*d*a),-1,1)*a,
    v=Math.sqrt(Math.max(0,a*a-u*u)),
    jointPos=[X+(vx*u-vy*v)/d,Y+(vy*u+vx*v)/d];
  const [jx,jy]=jointPos;
  oval(X,270,94,9,night()?'#08090940':'#333f6221');
  oval(X,264,76,7,night()?'#07080f42':'#6c708854');
  box(X-63,251,126,13,5,blend(X-63,0,X+63,0,steel),'#565965',.7);
  oval(X,252,63,6,blend(X-62,0,X+62,0,enamel),'#757d88',.8);
  g.save();g.translate(X-490,0);
  path('M439 252L451 212H529L541 252Q481 261 439 252Z',blend(435,0,546,0,enamel),'#8a8e98',.75);
  g.restore();
  box(X-44,230,88,6,3,blend(X-42,0,X+42,0,joint));
  path('M'+(X+16)+' '+Y+' Q'+(jx+94)+' '+(jy-60)+' '+jx+' '+jy+' T'+x+' '+y,null,'#282f3d',6);
  path('M'+(X+16)+' '+(Y-2)+' Q'+(jx+94)+' '+(jy-62)+' '+jx+' '+(jy-2)+' T'+x+' '+(y-2),null,'#7f8796',1.7);
  link(base,jointPos,65,true);link(jointPos,[x,y],51,false);
  disk(X,Y,36,true);disk(jx,jy,29);
  g.save();g.translate(x,y);
  box(-14,0,28,25,4,blend(-13,0,14,0,steel));box(-25,18,50,10,4,blend(0,16,0,32,joint));
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    const hand=24+open*10;
    path('M12 23L'+(hand+4)+' 34L'+(hand+4)+' 54',null,'#172234',8);
    path('M12 23L'+(hand+4)+' 34L'+(hand+4)+' 54',null,'#b0b6c3',5);
    box(hand,43,5,15,2,'#1b1c23');oval(13,23,3,3,'#c6cbd2','#141619',.8);
    g.restore()
  }
  disk(0,0,20,true);g.restore();return jointPos
}

// An observed board has two pieces and three distinct pads. Choose exactly
// one transfer, place it, then observe again to handle new instructions.
const buttons=$$('[data-pad]'),status=$('#observation'),letter=n=>'ABC'[n];
let board=[0,2],goal=2,tool=null,mode='look',elapsed=0,handAt=2,hover=-1;
let message=['',''],ready=false;
// Wait for the mechanism to enter the viewport before the first autonomous move.
const inView=new IntersectionObserver(([entry])=>{
  if(entry.intersectionRatio<.42)return;
  ready=true;inView.disconnect();wake(canvas)
},{threshold:.42});
inView.observe(canvas);
function observe(){
  return stations.map((_,pad)=>board.indexOf(pad))
}
function plan(pads,target){
  if(pads[target]===0)return null;
  const piece=pads[target]===1?1:0;
  return {piece,from:pads.indexOf(piece),to:piece===1?pads.indexOf(-1):target}
}
function speak(en,zh){
  message=[en,zh];
  const copy=locale()?zh:en;
  if(copy===status.textContent)return;
  status.textContent=copy;
  if(!still)status.animate([{opacity:.3,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:285,easing:'cubic-bezier(.21,.65,.31,1)'})
}
function report(){
  const G=letter(goal);
  if(mode==='done')return speak('Blue is on '+G+'  ✓','蓝色方块已放到 '+G+'  ✓');
  if(mode==='look')return speak('Checking '+G,'检查 '+G+' 的占用情况');
  if(tool.target!==goal)return speak('Next · Check '+G,'下一步检查 '+G);
  const {piece,from,to}=tool,A=letter(from),B=letter(to);
  if(elapsed<tool.pre){
    if(piece)return speak(A+' occupied · Clear '+A,A+' 已占用，先腾位置');
    return speak(B+' free · Pick blue',B+' 空闲，抓取蓝块')
  }
  if(elapsed<tool.pre+tool.reach+.58)return piece?
    speak('Pick amber · '+A,'抓取 '+A+' 上的橙块'):speak('Pick blue · '+A,'抓取 '+A+' 上的蓝块');
  if(elapsed<tool.duration-.54)return piece?
    speak('Amber → '+B,'将橙块移到 '+B):speak('Blue → '+B,'将蓝块移到 '+B);
  return speak('Verifying '+B,'检查 '+B+' 上的方块')
}
function choose(){
  const next=plan(observe(),goal);
  if(!next){mode='done';tool=null;elapsed=0;return}
  const {from,to,piece}=next;
  const pre=piece ? .96 : .48,reach=Math.abs(from-handAt)*.32+.19,carry=1.37+.26*Math.abs(from-to);
  tool={...next,pre,reach,carry,target:goal,duration:pre+reach+.58+carry+.75};
  mode='move'
}
function complete(){
  board[tool.piece]=tool.to;handAt=tool.to;tool=null;elapsed=0;
  choose()
}
function goalChanged(next){
  ready=true;goal=next;
  buttons.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(next===i));
    b.setAttribute('aria-label',locale()?'把蓝块移到 '+letter(i):'Move blue to '+letter(i))
  });
  // A motion-reduced action resolves the very same planner without tweening.
  if(still){
    for(let i=0;i<3;i++){
      const action=plan(observe(),goal);if(!action)break;
      board[action.piece]=action.to
    }
    tool=null;handAt=goal;mode='done';elapsed=0
  }else if(!tool||elapsed<=tool.pre){
    mode='look';elapsed=0;tool=null
  }
  report();paint(0);wake(canvas)
}
function renderPose(){
  let wrist=stations[handAt],y=141,open=1;
  const cubes=board.map(i=>[stations[i],263]);
  if(tool){
    const {from,to,pre,reach,carry,piece}=tool;
    const S=stations[from],E=stations[to],t=elapsed-pre;
    const approach=smoother(t/reach);
    const local=t-reach,down=smoother(local/.39),closed=smoother((local-.34)/.24);
    const u=bound((local-.58)/carry),transfer=smoother((u-.155)/.69);
    const lift=97*(smoother(u/.34)-smoother((u-.66)/.34));
    const after=local-.58-carry;
    wrist=mix(wrist,S,approach)+(E-S)*transfer;
    y+=65*down-17*sin(PI*approach)-lift-65*smoother((after-.19)/.52);
    open=1-closed+smoother(after/.23);
    cubes[piece]=[mix(S,E,transfer),263-lift]
  }
  return {wrist,y,open,cubes}
}
function spotlight(x,y,amount,c){
  if(amount<.01)return;
  g.save();g.translate(x,y-22);g.globalAlpha*=amount;g.lineCap='round';
  for(const s of [-1,1])for(const t of [-1,1]){
    g.save();g.scale(s,t);path('M-32 -20V-28Q-32 -33 -27 -33H-19',null,c,1.6);g.restore()
  }
  g.restore()
}
// Line drawing and solid share one inverse kinematics solution.
const penLayer=paperLayer(canvas.parentElement,650,375,'tablet');
function labelY(x){
  const distance=Math.hypot(x-base[0],103)/593;
  return 324-23*ease((materialOf(plate)*1.54-distance)/.47)
}
function printArm(joint,x,y,open,cubes){
  const C=penLayer,{circle,path,poly}=plotter(C);
  const {blue,black,pen,glint,light,mid,paper,wash,warm}=inkPalette();
  C.clearRect(0,0,650,375);C.save();C.translate(0,39);
  const midPoint=[x,y];
  const [u,v]=joint;
  // Transverse grid, optical axes and arc swept by the motor.
  for(let j=0;j<7;j++)poly([[14+6*j,238+10*j],[592+6*j,238+10*j]],light,1.05);
  for(let j=0;j<21;j++)poly([[14+28.9*j,238],[50+28.9*j,298]],light,1.05);
  C.setLineDash([5,8]);
  for(let i=0;i<3;i++)poly([[stations[i],250],[stations[i],i===goal?62:177]],i===goal?mid:light,1.25);
  C.beginPath();C.arc(...base,a,PI*1.024,PI*1.606);C.lineWidth=1.45;C.strokeStyle=mid;C.stroke();
  C.setLineDash([]);
  for(let i=1;i<35;i++){
    const t=PI*(1.016+i*.0168),k=a+(i%5===0?13:5);
    poly([[base[0]+a*cos(t),base[1]+a*sin(t)],[base[0]+k*cos(t),base[1]+k*sin(t)]],mid,1.25)
  }
  for(const [i,X] of stations.entries()){
    const active=i===goal||i===hover;
    if(active)circle(X,266,61,blue,2.3,null,15);
    circle(X,268,51,pen,1.7,paper,11);
    circle(X,263,51,pen,1.8,paper,11);
    circle(X,263,40,mid,1.45,active?wash:paper,7.5);
    C.fillStyle=active?blue:pen;C.font=(active?'630':'480')+' 23px DM, sans-serif';
    C.textAlign='center';C.fillText(letter(i),X,labelY(X))
  }
  // When blocked, preview the temporary placement first.
  const planNow=tool||plan(observe(),goal);
  if(planNow){
    const start=stations[planNow.from],end=stations[planNow.to];
    const col=planNow.piece?warm:blue,z=222,h=75;
    C.setLineDash([4,8]);
    const p=new Path2D();p.moveTo(start,z);p.bezierCurveTo(start,h,end,h,end,z);
    path(p,col,2.6);C.setLineDash([]);
    const t=still?.45:bound(elapsed/((tool?.duration||1)*.85));
    circle(mix(start,end,ease(t)),z-3*(z-h)*t*(1-t),5.9,paper,1.8,col);
    poly([[end-7,z-11],[end,z],[end+7,z-11]],col,2.25)
  }
  for(const [id,[X,Y]] of cubes.entries()){
    C.save();C.translate(X,Y);
    const color=id?warm:blue;
    path('M-25 -42L8 -42V0H-25Z',color,1,color);
    path('M8 0V-42L24 -53V-11Z',color,1,id?'#b63815':'#123281');
    path('M-25 -42L-9 -53H24L8 -42Z',color,1,id?'#ffa070':glint);
    path('M-25 -42H8V0','#ffffffbf',1.2);C.restore()
  }
  circle(538,268,75,pen,2,paper,15);
  circle(538,259,75,pen,1.9,wash,15);
  path('M474 257L489 208H587L602 257Q540 278 474 257Z',pen,2.1,paper);
  path('M485 234Q537 249 591 234',blue,4);
  function segment(p,q,w){
    C.save();C.translate(...p);C.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));
    const len=Math.hypot(q[1]-p[1],q[0]-p[0]),pts=[[0,-w],[len,-w*.76],[len,w*.76],[0,w]];
    poly(pts,pen,2.3,paper,true);
    poly([[0,w*.38],[len,w*.31],[len,w*.76],[0,w]],pen,1.35,wash,true);
    for(let j=0;j<5;j++)poly([[55+6*j,w*.91],[55+6*j,0]],pen,1.7);
    poly([[len*.64,-w*.832],[len*.64,w*.85]],blue,6);
    C.setLineDash([3,7]);poly([[0,0],[len,0]],mid,1.25);C.restore()
  }
  function disk(p,r){
    const [X,Y]=p;
    for(const [f,stroke,fill] of [[1.06,black,paper],[.88,pen,wash],[.72,pen,paper],[.58,mid,paper],[.2,blue,blue]])circle(X,Y,f*r,stroke,f>1?2.4:1.6,fill);
    for(let j=0;j<8;j++)circle(X+r*.96*cos(j*PI/4),Y+r*.96*sin(j*PI/4),1.5,pen,.7,pen);
    C.setLineDash([5,4]);poly([[X-r*1.34,Y],[X+r*1.34,Y]],mid,1.1);
    poly([[X,Y-r*1.34],[X,Y+r*1.34]],mid,1.1);C.setLineDash([]);
  }
  path('M572 215Q'+(u+97)+' '+(v-58)+' '+u+' '+v+'T'+x+' '+y,pen,2.45);
  segment(base,joint,34);segment(joint,midPoint,27);
  disk(base,40);disk(joint,30);
  for(const side of [-1,1]){
    const grip=x+(28+10*open)*side;
    const pts=[[x,y+9],[grip,y+31],[grip,y+55]];
    poly(pts,black,9);poly(pts,wash,5);
    poly([[grip,y+44],[grip,y+56]],blue,7)
  }
  disk(midPoint,21);C.restore()
}

function paint(dt){
  if(ready)elapsed+=dt;
  if(mode==='look'&&elapsed>.72){elapsed-=.72;choose()}
  if(tool&&elapsed>=tool.duration)complete();
  report();
  const {wrist,y,open,cubes}=renderPose();
  g.clearRect(0,0,650,375);
  g.save();g.translate(0,39);
  const blue=night()?'#9abaff':'#2853cc';
  g.drawImage(rail,0,249,650,105);
  for(const [i,X] of stations.entries()){
    const fill=cubes.findIndex(([x,cy])=>Math.abs(X-x)<19&&cy>251);
    if(i===goal||i===hover){
      const r=i===goal?1:.5;
      g.save();g.globalAlpha*=r;
      oval(X,266,57,10,null,blue,1.25);
      if(mode!=='done'&&!still){
        const u=(elapsed*.82)%1;
        g.globalAlpha*=1-ease(u);oval(X,266,57+16*u,10+5*u,null,blue,1.15)
      }
      g.restore()
    }
    pad(X,fill);
    g.fillStyle=i===goal||i===hover?'#124bce':'#474746';
    g.font=(i===goal?'625':'495')+' 23px DM, sans-serif';
    g.textAlign='center';g.fillText(letter(i),X,labelY(X))
  }
  if(tool){
    const {from,to}=tool;
    const z=smoother(elapsed/.32)*(1-smoother((elapsed-tool.duration+.73)/.61));
    g.save();g.globalAlpha=z*.82;g.setLineDash([2.6,6]);g.lineCap='round';
    const start=stations[from],end=stations[to],p=new Path2D();
    p.moveTo(start,222);p.bezierCurveTo(start,75,end,75,end,222);
    const ink=tool.piece?'#df8121':blue;
    path(p,null,ink,1.65);
    // Show the proposed transfer before the arm moves.
    const u=bound(elapsed/(tool.duration*.85));
    if(u>0&&u<1){
      g.setLineDash([]);
      oval(mix(start,end,ease(u)),222-441*u*(1-u),5,5,ink,'#fff',2)
    }
    g.restore()
  }
  for(const [n,[x,cy]] of cubes.entries()){
    const size=28+(263-cy)*.18;
    oval(x,264,size,3+(263-cy)*.036,'rgba(20,32,70,'+(.32-(263-cy)*.0024)+')');
    block(x,cy,n===1)
  }
  if(mode==='look')spotlight(stations[goal],263,1,blue);
  if(tool){
    const {pre,reach,piece}=tool;
    const amount=1-ease((elapsed-pre-reach)/.33)+ease((elapsed-tool.duration+.63)/.5);
    spotlight(...cubes[piece],amount,piece?'#cb7111':blue)
  }
  const elbow=arm(wrist,y,open);g.restore();
  printArm(elbow,wrist,y,open,cubes);
  return ready&&mode!=='done'&&!still
}
buttons.forEach((b,i)=>{
  b.onclick=()=>goalChanged(i);
  b.setAttribute('aria-label','Move blue to '+letter(i))
});
function findPad(e){
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*650,y=(e.clientY-r.top)/r.height*375;
  return y>218?stations.findIndex(s=>Math.abs(x-s)<65):-1
}
canvas.onpointermove=e=>{
  const n=findPad(e);if(n===hover)return;
  hover=n;canvas.style.cursor=n<0?'default':'pointer';wake(canvas)
};
canvas.onpointerleave=()=>{hover=-1;wake(canvas)};
canvas.onclick=e=>{const n=findPad(e);if(n>=0)goalChanged(n)};
$('#grab').onclick=()=>{
  board=[0,2];mode='look';tool=null;elapsed=0;handAt=2;
  goalChanged(2)
};
window.addEventListener('appearance',()=>{
  buttons.forEach((b,i)=>b.setAttribute('aria-label',locale()?'把蓝块移到 '+letter(i):'Move blue to '+letter(i)));
  speak(...message);wake(canvas)
});
showDrawing(canvas,paint)
})();
