/* Mounted scenes advance only on the catalogue’s visible-time clock. */
(() => {
  'use strict';
  const text=(en,zh)=>document.documentElement.lang==='zh-CN'?zh:en;
  const dispose=[];
  const moving=el=>!el.closest('[data-still]');
  const paragraph=el=>el.nextElementSibling.querySelector('p');
  function controls(el,hint,values,action){
    el.classList.add('story-plate');
    el.insertAdjacentHTML('beforeend',`<div class="story-controls" role="group" aria-label="${hint}">
      <span role="status">${hint}</span>${values.map(value=>`<button type="button">${value}</button>`).join('')}</div>`);
    const buttons=[...el.querySelectorAll('.story-controls button')];
    buttons.forEach((b,i)=>b.onclick=()=>action(i));
    return buttons;
  }
  function select(buttons,i){
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
  }
  const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const place=(node,x,y,angle=0)=>node.setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`);
  const opacity=(node,v)=>node.setAttribute('opacity',clamp(v).toFixed(3));
  const many=(el,q)=>Array.from(el.querySelectorAll(q));
  // Native mouse focus may outlive the pointer. Keep keyboard users in control.
  const focused=el=>el.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
  // Sample at equal arc lengths on mount. No layout queries during playback.
  function sample(path){
    const length=path.getTotalLength(),n=Math.ceil(length/4);
    const points=Array.from({length:n+1},(_,i)=>path.getPointAtLength(i*length/n));
    function at(s){
      const f=clamp(s/length)*n,k=Math.min(n-1,Math.floor(f)),a=points[k],b=points[k+1];
      return {x:mix(a.x,b.x,f-k),y:mix(a.y,b.y,f-k)};
    }
    return {length,at,d:path.getAttribute('d')};
  }
  function dial(el){
    const tracks=many(el,'.dial-track'),pins=many(el,'.dial-pin'),lanes=tracks.map(sample);
    const car=el.querySelector('.dial-car'),surf=el.querySelector('.dial-surf'),trails=many(el,'.dial-trail,.dial-glow');
    const choices=controls(el,text('Choose a route','选择路线'),[text('Coast','海岸'),text('Hills','山丘')],choose);
    const caption=paragraph(el),desc=caption.textContent;
    let route=0,target=0,pos=196,wait=0,exit=0;
    function label(i){
      target=i;select(choices,i);
      pins.forEach((p,k)=>p.classList.toggle('selected',k===i));
      tracks.forEach((p,k)=>p.classList.toggle('selected',k===i));
      tracks[i].classList.add('sampled');
    }
    function begin(i,s){
      route=i;pos=s;exit=0;
      const lane=lanes[i];
      for(const p of trails){
        p.setAttribute('d',lane.d);
        p.setAttribute('stroke-dasharray',lane.length+' '+lane.length);
      }
    }
    function choose(i){
      wait=10;label(i);
      if(!moving(el))begin(i,lanes[i].length*.66);
      else if(pos<375||i===route)begin(i,pos);
      else if(!exit)exit=.001;
      caption.textContent=i?text('Sample a right turn, and the planner can consider both routes.',
        '采样一次右转，规划器就能同时考虑两条路线。'):
        text('The planner turns left while keeping the other option open.','规划器选择左转，同时保留另一条路线。');
      paint(0);
    }
    function paint(dt){
      wait=Math.max(0,wait-dt);
      pos+=dt*(269-104*Math.exp(-(((pos-583)/167)**2)));
      if(exit){
        exit+=dt;
        if(exit>=.25)begin(target,102);
      }else if(pos>lanes[route].length+38){
        if(!wait&&!focused(el)){label(1-route);caption.textContent=desc}
        begin(target,58);
      }
      const lane=lanes[route],xy=lane.at(pos),front=lane.at(pos+15),back=lane.at(pos-15);
      const angle=Math.atan2(front.y-back.y,front.x-back.x)*180/Math.PI;
      const alpha=(1-smooth(exit/.25))*smooth((pos-58)/110)*(1-smooth((pos-lane.length+132)/155));
      car.setAttribute('transform',`translate(${xy.x} ${xy.y}) rotate(${angle}) scale(2.65)`);
      opacity(car,alpha);
      for(const p of trails){p.setAttribute('stroke-dashoffset',Math.max(0,lane.length-pos+34));opacity(p,alpha)}
    }
    const svg=el.querySelector('svg');
    svg.onclick=e=>{
      const pin=e.target.closest('.dial-pin');
      if(pin)return choose(+pin.dataset.stop);
      const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(tracks[0].getScreenCTM().inverse());
      choose(Number(pt.x>724));
    };
    label(0);begin(0,pos);paint(0);
    return ({dt,t})=>{
      surf.setAttribute('stroke-dashoffset',-t*43);
      surf.setAttribute('transform',`translate(${7*Math.sin(t*1.53)} 0)`);
      paint(dt);
    };
  }
  // Adapted from the site's agent.js. Both finishes share the same kinematics.
  function robot(el){
    const stations=[56,112,168],board=[0,2],letters='ABC';
    const parts=q=>many(el,q);
    const pads=parts('.arm-pad'),blocks=parts('.arm-block'),jaws=parts('.arm-jaw');
    const [upper,lower,elbow,wrist]=parts('.arm-upper,.arm-lower,.arm-elbow,.arm-wrist');
    const path=el.querySelector('.arm-plan');
    const buttons=controls(el,text('Move blue to','蓝块移至'),[...letters],i=>command(i,true));
    const status=el.querySelector('[role=status]');
    status.setAttribute('aria-live','off');
    const scene=el.querySelector('svg');
    const canvas=document.createElement('canvas');
    canvas.width=960;canvas.height=444;canvas.className='arm-solid plate-solid';
    scene.after(canvas);
    const g=canvas.getContext('2d'),{PI,sin,cos}=Math;
    g.scale(3,3);
    function paintPath(d,fill,line,w){
      const p=typeof d==='string'?new Path2D(d):d;
      if(fill){g.fillStyle=fill;g.fill(p)}
      if(line){g.strokeStyle=line;g.lineWidth=w||1;g.stroke(p)}
    }
    function box(x,y,w,h,r,fill,line,lw){
      const p=new Path2D();p.roundRect(x,y,w,h,r);paintPath(p,fill,line,lw)
    }
    function oval(x,y,w,h,fill,line,lw){
      const p=new Path2D();p.ellipse(x,y,w,h,0,0,2*PI);paintPath(p,fill,line,lw)
    }
    function blend(x1,y1,x2,y2,list){
      const m=g.createLinearGradient(x1,y1,x2,y2);list.forEach((col,i)=>m.addColorStop(i/(list.length-1),col));return m
    }
    const steel=['#5280c4','#a4c3ec','#f8fbff','#bdd5f5','#7da6df'];
    const enamel=['#719ada','#d8e7fb','#eff6ff','#ffffff','#dce9fc'];
    const joint=['#193e8a','#4279d2','#1b4da6','#2859a4'];
    function disk(x,y,r,blue=false){
      g.save();g.translate(x,y);
      oval(-1,3,r*1.05,r*1.05,'#345ea643');
      for(let [ratio,colors] of [[1.04,joint],[1,enamel],[.84,steel],[.75,joint],[.68,steel],[.58,['#f9fbff','#c6ddff','#9fbff3']]]){
        const rad=r*ratio;oval(0,0,rad,rad,blend(-rad*.69,-rad*.74,rad*.73,rad*.68,colors))
      }
      for(let i=0;i<6;i++){
        const x=r*.912*cos(i*PI/3),y=r*.912*sin(i*PI/3);
        oval(x,y,r*.043,r*.043,'#194da8','#f3f8ff',.5)
      }
      for(let k=0;k<6;k++)oval(0,0,r*(.25+k*.052),r*(.25+k*.052),null,'#345ba56b',.76)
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
      g.save();g.translate(.5,-3);paintPath(shape,'#294d90');g.restore();
      paintPath(shape,blend(0,-r,0,r,enamel.slice().reverse()),'#193f8b',1.74);
      g.save();g.clip(shape);
      for(let i=0;i<6;i++){
        const edge=-r+i*2.18;
        g.beginPath();g.moveTo(0,edge);g.bezierCurveTo(len*.27,edge*1.16,len*.31,edge*.67,len,edge*.74);
        g.strokeStyle='#4068a7ad';g.lineWidth=1.02;g.stroke();
      }
      const w=len*.28;
      box(w,-r*1.1,10,r*2.3,2,blend(0,-r,0,r,joint));
      box(w+10,-r*1.1,3,r*2.3,1,blend(0,-r,0,r,steel));
      box(w+4,-r,1,r*2,0,'#ebecee88');
      box(len-40,-r,2,r*2,1,'#3161a7ae');
      if(upper){
        for(let i=0;i<7;i++)box(w+29+i*4,-.43*r,2,.44*r,1,'#3261b8')
      }else{
        box(len-53,-r,9,r*2,1,blend(0,-r,0,r,['#152555','#204fc7','#1c46f2','#79aaff','#162892']))
      }
      g.restore();g.restore()
    }
    // Etched reference marks continue around the foot of the arm.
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
      panel(21,34,615,25,12,'#365e9617');
      panel(17,17,616,34,12,'#21488f');
      panel(18,14,614,33,12,stops(0,13,0,51,[[0,'#f1f8ff'],[.57,'#d3e6ff'],[1,'#9cbfee']]));
      panel(17,9,616,21,12,'#345a98');
      panel(19,11,612,17,9,'#f9fcff');
      for(let i=0;i<64;i++)panel(34+i*9.02,37,1.7,i%5===0?10:5,1,'#5985cc');
      for(let i=0;i<8;i++)panel(506+i*9,14,4.2,9,2,'#3c65ad');
    }
    makeRail();
    function block(x,y,amber){
      g.save();g.translate(x,y);g.scale(1.11,1.09);
      paintPath('M-21 0L-22 -39L11 -37L11 2Z',blend(-21,-43,5,1,amber?['#ff9d68','#fc763f','#f4521d']:['#1c6dff','#0b41ff','#164ddb']),amber?'#e37f1d':'#0f35c5',.7);
      paintPath('M11 -37L22 -43L22 -4L11 2Z',blend(11,-30,19,0,amber?['#e45416','#bd330e']:['#123dd5','#051f95']),amber?'#ae580c':'#061ea8',.8);
      paintPath('M-22 -39L-11 -45L22 -43L11 -37Z',amber?'#ffcf9c':'#6fa6ff',amber?'#fff2bd':'#9bc6ff',.8);
      paintPath('M-21 -38L11 -36L11 1',null,amber?'#ffe8ad':'#90b6fd',1);
      g.restore()
    }
    function solid(x,y,open,a,b,carried){
      g.clearRect(0,0,320,148);
      g.save();g.scale(.5,.5);
      g.drawImage(rail,-5,222,650,74);
      for(const [i,s] of stations.entries()){
        g.save();g.translate(2*s,232);g.scale(.96,1.35);
        oval(0,6,52,7,'#3155971e');
        box(-50,-2,100,8,4,blend(-50,0,52,0,steel));
        oval(0,-1,50,6,'#f6f9ff','#3263b7',1.4);
        oval(0,-1,40,5,i===goal?'#688aff99':'#ccdef799',i===goal?'#1742bb':'#5986c4',1.6);
        g.restore();
      }
      for(let i=0;i<2;i++){
        const [cx,cy]=carried[i];
        oval(cx*2,232,27+(116-cy)*.3,5,'#14213d37');
        block(2*cx,cy*2,i);
      }
      box(453,213,126,14,5,blend(453,0,579,0,steel),'#234988',1.5);
      oval(516,213,63,6,blend(454,0,578,0,enamel),'#34599b',1.5);
      g.beginPath();g.moveTo(539,194);g.quadraticCurveTo(a*2+68,b*2-39,2*a,2*b);
      g.quadraticCurveTo(a*2-68,b*2+39,x*2,y*2);g.strokeStyle='#2857a6';g.lineWidth=3.1;g.stroke();
      link([516,192],[2*a,2*b],55,true);
      link([2*a,2*b],[2*x,2*y],43,false);
      disk(516,192,34,true);disk(2*a,2*b,27);
      g.translate(2*x,2*y);
      for(const s of [-1,1]){
        g.save();g.scale(s,1);
        const h=28+open*9;
        g.beginPath();g.moveTo(0,2);g.lineTo(h+3,24);g.lineTo(h+3,49);
        g.lineWidth=9;g.strokeStyle='#173f8c';g.stroke();
        g.lineWidth=5;g.strokeStyle='#bfd8ff';g.stroke();
        box(h-2,39,7,12,1,'#234e9b');g.restore()
      }
      disk(0,0,18,true);g.restore();
    }
    let hand=1,goal=0,step=null,wait=.32,material=0,manual=false;
    function pose(x,y,open,carried){
      const dx=x-258,dy=y-96,d=Math.hypot(dx,dy);
      const along=(d*d+80*80-130*130)/(2*d),height=Math.sqrt(Math.max(0,80*80-along*along));
      const a=258+(dx*along-dy*height)/d,b=96+(dy*along+dx*height)/d;
      const angle=(x,y)=>Math.atan2(y,x)*180/Math.PI;
      place(upper,258,96,angle(a-258,b-96));
      place(lower,a,b,angle(x-a,y-b));
      place(elbow,a,b);place(wrist,x,y);
      jaws.forEach(j=>place(j,open*4,0));
      blocks.forEach((block,k)=>place(block,...carried[k]));
      if(material>0)solid(x,y,open,a,b,carried);
    }
    function command(i,user=false){
      manual=user;wait=user?10:1.23;
      goal=i;select(buttons,i);
      pads.forEach((p,k)=>p.classList.toggle('selected',k===i));
      if(!step||!moving(el)){step=null;plan()}
      draw(0);
    }
    function plan(){
      if(board[0]===goal){
        status.textContent=text('Blue on ','蓝块在 ')+letters[goal]+' ✓';
        path.removeAttribute('d');return;
      }
      const piece=Number(board[1]===goal);
      const from=board[piece],to=piece?stations.findIndex((_,i)=>!board.includes(i)):goal;
      const a=stations[from],b=stations[to];
      status.textContent=(piece?text('Clear ','清障 '):text('Blue ','蓝块 '))+letters[from]+' → '+letters[to];
      path.setAttribute('stroke',piece?'#ef5321':'#2356da');
      path.setAttribute('d',`M${a} 104V79Q${a} 66 ${a+Math.sign(b-a)*13} 66H${b-Math.sign(b-a)*13}Q${b} 66 ${b} 79V104`);
      step={piece,to,a,b,t:0};
      if(!moving(el))finish();
    }
    function finish(){
      board[step.piece]=step.to;hand=step.to;step=null;plan();
    }
    function draw(dt){
      if(manual||!step)wait=Math.max(0,wait-dt);
      if(dt&&!step&&!wait&&!focused(el))return command(board[1]);
      if(step){
        step.t+=dt/(manual?1:1.44);
        if(step.t>=1.88)finish();
      }
      const cubes=board.map(i=>[stations[i],116]);
      if(!step){pose(stations[hand],54,1,cubes);return}
      const {piece,a,b,t}=step;
      const ease=(start,len)=>{const u=clamp((t-start)/len);return u*u*u*(10+u*(6*u-15))};
      const approach=ease(.035,.32),transfer=ease(.802,.546);
      const lift=38*(ease(.66,.328)-ease(1.162,.328));
      const x=mix(stations[hand],a,approach)+(b-a)*transfer;
      const arc=Math.min(5,Math.abs(a-stations[hand])*.06)*Math.sin(Math.PI*approach);
      const y=54+30*(ease(.288,.24)-ease(1.62,.26))-lift-arc;
      cubes[piece]=[mix(a,b,transfer),116-lift];
      pose(x,y,1-ease(.51,.15)+ease(1.49,.145),cubes);
      path.setAttribute('stroke-dashoffset',-t*16);
    }
    buttons.forEach((button,i)=>button.setAttribute('aria-label',text('Move blue to ','蓝块移至 ')+letters[i]));
    function hit(event){
      const rect=scene.getBoundingClientRect();
      const x=(event.clientX-rect.left)*320/rect.width;
      const y=(event.clientY-rect.top)*148/rect.height;
      return y<79?-1:stations.findIndex(cx=>Math.abs(cx-x)<28);
    }
    scene.onpointermove=e=>scene.style.cursor=hit(e)<0?'default':'pointer';
    scene.onclick=e=>{const i=hit(e);if(i!==-1)command(i,true)};
    select(buttons,0);pads[0].classList.add('selected');draw(0);
    return frame=>{material=frame.material;draw(frame.dt)};
  }
  function blog(el){
    const id='blog-margin';
    const copy=text('Writing sharpens an idea. Sharing experiments early gives back to the open-source community.',
      '写作让想法更清晰。尽早分享实验，也是对开源社区的一种回馈。');
    const [button]=controls(el,text('Annotation','注释'),[text('Margin note','旁注')],toggle);
    const note=document.createElement('p');
    note.className='story-note';
    note.id=id;
    note.hidden=true;
    note.textContent=copy;
    paragraph(el).after(note);
    button.setAttribute('aria-expanded',false);
    button.setAttribute('aria-controls',id);
    el.querySelector('svg').onclick=toggle;
    function toggle(){
      note.hidden=!note.hidden;
      button.setAttribute('aria-expanded',!note.hidden);
      el.classList.toggle('note-open',!note.hidden);
      if(!note.hidden && moving(el)){
        el.querySelector('.margin-trace').animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:440});
      }
    }
    return writing(el);
  }
  const {sin,cos,PI}=Math;
  const trace=(path,x)=>{
    path.setAttribute('pathLength',1);
    path.setAttribute('stroke-dasharray','1 1');
    path.setAttribute('stroke-dashoffset',1-clamp(x));
  };
  function writing(el){
    const svg=el.querySelector('svg'),hills=el.querySelector('.folio-hills');
    const sun=svg.querySelector('ellipse:nth-of-type(2)');
    const birds=many(el,'.folio-birds path'),pen=el.querySelector('.folio-pen');
    const lines=many(el,'.folio-copy path'),geometry=lines.map(sample);
    let at=3.16,wait=0;
    el.addEventListener('click',()=>{wait=10;opacity(pen,0)});
    return ({dt})=>{
      wait=Math.max(0,wait-dt);
      if(wait||focused(el)){opacity(pen,0);return}
      at=(at+dt)%11.5;
      const u=at/11.5,sky=.5+.5*cos(2*PI*(u-.28));
      sun.setAttribute('cy',51-23*sky);
      hills.setAttribute('transform',`translate(0 67) scale(1 ${.65+.35*sky}) translate(0 -67)`);
      birds.forEach((bird,i)=>{
        const lift=5*sin(7.5*at+i);
        bird.setAttribute('d',`M0 ${lift}Q6 -2 9 4Q13 -3 18 ${lift-2}`);
        place(bird,18*sin(2*PI*u+i*.1),4*cos(2*PI*u+i));
      });
      const n=8*clamp(at/8.8),i=Math.min(7,Math.floor(n)),f=smooth((n-i)/.84);
      const point=geometry[i].at(f*geometry[i].length);
      const jump=smooth((n-i-.84)/.16),next=geometry[(i+1)%8].at(0);
      const dx=i*2.55,dy=i*2.94;
      place(pen,mix(point.x,next.x+2.55,jump)+dx,mix(point.y,next.y+2.94,jump)+dy-6*sin(PI*jump),31+5*sin(at*3));
      opacity(pen,smooth(at/.3)*(1-smooth((at-8.62)/.24)));
      lines.forEach((p,k)=>trace(p,k<i?1:k>i?0:f));
      opacity(el.querySelector('.folio-copy'),1-smooth((at-10.45)/1.05));
    };
  }
  function tide(el){
    const shots=many(el,'.tide-scene'),dust=many(el,'.tide-dust'),edges=many(el,'.tide-border');
    const tick=el.querySelector('.tide-tick');
    return ({t})=>{
      const s=(t+5.39)%8.3;
      for(let i=0;i<4;i++){
        const start=1.29*i;
        const reveal=smooth((s-start)/1.75)*(1-smooth((s-6.53-i*.22)/1.11));
        const amount=mix(.015*i,[.21,.49,.77,1][i],reveal);
        opacity(shots[i],amount);
        opacity(dust[i],1-amount);
        opacity(edges[i],smooth((s-start)/.35)*(1-smooth((s-start-1.25)/.58)));
        [...dust[i].children].forEach((p,k)=>{
          const q=(1-amount)*.94;
          place(p,q*sin(4*t+k),q*cos(3*t+2*k));
          opacity(p,.82+.18*sin(t*6+k*1.8));
        });
      }
      tick.setAttribute('cx',46+134*smooth(s/5.6));
      opacity(tick,smooth(s/.42)*(1-smooth((s-5.7)/1.1)));
    };
  }
  function omni(el){
    const rings=many(el,'.omni-rings > g'),dot=el.querySelector('.wp-plate > ellipse:last-of-type');
    const floor=el.querySelector('.omni-floor'),guide=el.querySelector('.wp-plate > path:last-of-type');
    return ({t})=>{
      const a=t*.84+3.32,x=158+90*cos(a),y=79+32*sin(a)-.16*(x-158);
      floor.setAttribute('cx',x);floor.setAttribute('cy',y);
      dot.setAttribute('cx',x);dot.setAttribute('cy',y-43);
      guide.setAttribute('d',`M${x} ${y-33}V${y}L158 69`);
      rings.forEach((g,i)=>g.setAttribute('transform',`rotate(${i*60+t*24} 158 69)`));
    };
  }
  function lumina(el){
    const rays=many(el,'.luma-rays path'),scene=el.querySelector('svg > g > g');
    const sun=scene.firstElementChild;
    return ({t})=>{
      const s=t%6.1,light=.5+.5*cos(2*PI*s/6.1);
      sun.setAttribute('cy',17+light*34);
      sun.setAttribute('cx',43+14*sin(2*PI*s/6.1));
      scene.setAttribute('opacity',.55+.45*(1-light));
      rays.forEach((r,i)=>{
        const v=.5+.5*cos(2*PI*s/6.1-i*.58);
        r.setAttribute('stroke-width',.7+v*v*2.43);
        opacity(r,.32+.68*v);
        r.setAttribute('d',`M112 72L230 ${28+i*10+6*sin(2*PI*s/6.1+i*.34)}`);
      });
    };
  }
  function music(el){
    const bars=many(el,'.music-bars ellipse'),notes=el.querySelector('svg > g:last-of-type');
    const scan=el.querySelector('svg > g:nth-last-of-type(2) > g > ellipse');
    const heights=bars.map(p=>+p.getAttribute('ry'));
    return ({t})=>{
      const beat=t*PI*3.4;
      bars.forEach((p,i)=>{
        const v=sin(beat-i*.32)*.5+.5;
        p.setAttribute('ry',3+heights[i]*(.26+.76*v));
        p.setAttribute('fill',v>.97?'#ff5418':'#356ce5be');
      });
      notes.setAttribute('transform',`translate(0 ${-7*Math.pow(.5+.5*cos(beat),3)}) rotate(${-12+4*sin(beat*.5)} 228 52)`);
      scan.setAttribute('cx',39+21*sin(t*.83));
    };
  }
  function black(el){
    const incoming=many(el,'svg > path').slice(0,7),out=many(el,'.box-rays path'),dots=many(el,'.box-rays ellipse');
    const orb=el.querySelector('svg > ellipse:nth-last-of-type(2)');
    return ({t})=>{
      const turn=Math.floor((t+2.29)/3.8),s=(t+2.29)%3.8;
      incoming.forEach((p,i)=>trace(p,smooth((s-.088*i)/.91)*(1-smooth((s-3.21)/.58))));
      orb.setAttribute('cy',32-11*Math.sin(PI*s/3.8)**2);
      out.forEach((p,i)=>{
        const chosen=i===(turn*3+1)%5,c=chosen?'#ef5321':'#2356da';
        p.setAttribute('stroke',c);p.setAttribute('stroke-width',chosen?2.8:.86);
        dots[i].setAttribute('fill',c);
        const v=smooth((s-1.38-.092*i)/.79)*(1-smooth((s-3.19)/.61));
        trace(p,v);opacity(dots[i],.19+.81*v);
        dots[i].setAttribute('rx',chosen?5:3);dots[i].setAttribute('ry',chosen?5:3);
      });
    };
  }
  function medical(el){
    const scan=el.querySelector('.scan'),pulse=scan.previousElementSibling;
    const lines=many(el,'svg > g:nth-child(2) > path').slice(1);
    return ({t})=>{
      const s=(t+3.48)%5.37;
      place(scan,0,42+75*smooth(s/2.8));
      opacity(scan,smooth(s/.28)*(1-smooth((s-2.47)/.35)));
      trace(pulse,smooth((s-1)/1.92)*(1-smooth((s-4.72)/.65)));
      lines.forEach((p,i)=>{const x=smooth((s-2-i*.23)/.37)*(1-smooth((s-4.6)/.77));
        trace(p,.18+.82*x);p.setAttribute('stroke',i===4&&x>.8?'#ef5321':'#2356da')});
    };
  }
  function lab(el){
    const bubbles=many(el,'.bubbles ellipse'),fluid=el.querySelector('.bubbles').previousElementSibling;
    const orbits=many(el,'svg > g:nth-child(-n+4) > ellipse').map(p=>{
      const dot=p.cloneNode(false);
      dot.setAttribute('rx',4.3);dot.setAttribute('ry',4.3);dot.setAttribute('stroke','white');
      p.after(dot);return dot;
    });
    return ({t})=>{
      const d=5*sin(t*3.3);
      fluid.setAttribute('d',`M144 76Q151 ${74+d} 159 74T174 76L181 91H135Z`);
      bubbles.forEach((p,i)=>{
        const q=(t*.53+.33*i)%1;
        p.setAttribute('cy',85-58*q);p.setAttribute('cx',158+5*sin(t*4+i*2));
        opacity(p,sin(PI*q));p.setAttribute('fill',q<.18?'white':'#ee501a');
      });
      orbits.forEach((p,i)=>{
        const a=t*(.9+.21*i)+i*1.5;
        p.setAttribute('cx',158+133*cos(a));p.setAttribute('cy',75+20*sin(a));p.setAttribute('fill',i%2?'#2256dc':'#ff551d');
      });
    };
  }
  const illustrations={tide,omni,lumina,music,black,medical,lab};
  window.storyPlates={
    mount(el,id){
      if(!el.closest('#work.folio'))return;
      const render={dial,blog,robot,...illustrations}[id];
      if(!render)return;
      const draw=render(el);
      let time=0;
      const frame=e=>{
        if(e.type==='plateframe')time=e.detail.t;
        draw?.({dt:0,...e.detail,t:time});
      };
      el.addEventListener('plateframe',frame);
      el.addEventListener('platefinish',frame);
      dispose.push(()=>{
        el.removeEventListener('plateframe',frame);
        el.removeEventListener('platefinish',frame);
        el.getAnimations({subtree:true}).forEach(a=>a.cancel());
      });
    },
    clear(){for(const fn of dispose.splice(0))fn()}
  };
})();
