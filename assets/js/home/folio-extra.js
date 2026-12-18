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
    const shadows=parts('.arm-shadow'),target=el.querySelector('.arm-target');
    const shoulder=[247,98],humerus=78,forearm=130;
    let hand=1,goal=0,step=null,wait=.32,manual=false;
    function pose(x,y,open,carried){
      const [sx,sy]=shoulder;
      const dx=x-sx,dy=y-sy,d=Math.hypot(dx,dy);
      const along=(d*d+humerus*humerus-forearm*forearm)/(2*d);
      const height=Math.sqrt(Math.max(0,humerus*humerus-along*along));
      const a=sx+(dx*along-dy*height)/d,b=sy+(dy*along+dx*height)/d;
      const angle=(x,y)=>Math.atan2(y,x)*180/Math.PI;
      place(upper,sx,sy,angle(a-sx,b-sy));
      place(lower,a,b,angle(x-a,y-b));
      place(elbow,a,b);place(wrist,x,y);
      jaws.forEach(j=>place(j,open*4,0));
      blocks.forEach((block,k)=>{
        const [px,py]=carried[k],lift=(116-py)/38;
        place(block,px,py);
        const shadow=shadows[k];
        shadow.setAttribute('cx',px+lift*3);
        shadow.setAttribute('rx',15+lift*3);
        shadow.setAttribute('ry',3+lift);
        opacity(shadow,1-lift*.62);
      });
    }
    // Minimum-jerk interpolation for approach, grasp, lift and release.
    const ease=t=>{const u=clamp(t);return u*u*u*(10+u*(6*u-15))};
    function transfer(a,b,t){
      const advance=ease((t-.802)/.546);
      const lift=38*(ease((t-.66)/.328)-ease((t-1.162)/.328));
      return [mix(a,b,advance),116-lift];
    }
    function preview(a,b,piece){
      const color=piece?'#ea5c23':'#3062c7';
      const route=Array.from({length:37},(_,i)=>{
        const [x,y]=transfer(a,b,.66+i*.83/36);
        return x.toFixed(2)+' '+(y-12).toFixed(2);
      });
      path.setAttribute('stroke',color);
      path.setAttribute('d','M'+route.join('L'));
      target.style.color=color;
      place(target,b,116);
      opacity(target,1);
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
        path.removeAttribute('d');opacity(target,0);return;
      }
      const piece=Number(board[1]===goal);
      const from=board[piece],to=piece?stations.findIndex((_,i)=>!board.includes(i)):goal;
      const a=stations[from],b=stations[to];
      status.textContent=(piece?text('Clear ','清障 '):text('Blue ','蓝块 '))+letters[from]+' → '+letters[to];
      preview(a,b,piece);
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
      const approach=ease((t-.035)/.32);
      const [cx,cy]=transfer(a,b,t);
      const x=mix(stations[hand],a,approach)+cx-a;
      const arc=Math.min(5,Math.abs(a-stations[hand])*.06)*Math.sin(Math.PI*approach);
      const y=54+30*(ease((t-.288)/.24)-ease((t-1.62)/.26))+(cy-116)-arc;
      cubes[piece]=[cx,cy];
      pose(x,y,1-ease((t-.51)/.15)+ease((t-1.49)/.145),cubes);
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
    if(moving(el))preview(stations[2],stations[1],1);
    return frame=>draw(frame.dt);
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
    const rays=many(el,'.luma-rays path'),scene=el.querySelector('.pane-scene');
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
    const scan=el.querySelector('.pane-scene > ellipse');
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
    const lines=many(el,'.medical-report > path');
    return ({t})=>{
      const s=(t+3.48)%5.37;
      place(scan,0,42+75*smooth(s/2.8));
      opacity(scan,smooth(s/.28)*(1-smooth((s-2.47)/.35)));
      const progress=smooth((s-1)/1.92)*(1-smooth((s-4.72)/.65));
      trace(pulse.previousElementSibling,progress);trace(pulse,progress);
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
