/* Visible time comes from the shared plate clock. The simulations own their input and pause states. */
(() => {
  'use strict';
  const cleanups = [];
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const text=(en,zh)=>document.documentElement.lang==='zh-CN'?zh:en;

  // SWE-Shift, Table 2. Clean and Shifted are matched continuations,
  // expressed in hundredths of a percentage point, in the paper's order.
  const results=[
    ['GPT-6 Astra',6735,2479],['Claude Fable 5.1',6201,1833],['Claude Opus 5',5376,1609],
    ['GPT-5.6 Sol',4622,1256],['Kimi-K3',3141,1209],['DeepSeek V4-Pro',2937,1029],
    ['DeepSeek V4-Flash',2365,863],['Kimi-K2.6',2050,797],['MiniMax-M3',1984,597],
    ['GLM-5.3-Flash',1950,675],['MiniMax-M2.7',1947,591],['Devstral 2-123B',1944,529],
    ['Agents-A1',1463,572],['Qwen3.8-27B',1317,543],['MiMo V2.5-Pro',1203,361],
    ['Qwen3-30B-A3B',1123,116],['Qwen3-Coder-Next',1071,412]
  ];
  const percent=n=>(n/100).toFixed(2)+'%';

  const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const still=el=>!!el.closest('[data-still]');
  // A pointer click can leave a button focused long after the pointer
  // leaves. Reserve indefinite control for keyboard users and open menus.
  const supportsOpen=CSS.supports('selector(select:open)');
  function handling(row){
    const active=document.activeElement;
    return row.contains(active)&&(active.matches('button:focus-visible,select:focus-visible')||
      (supportsOpen&&active.matches('select:open')));
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  function listen(el,name,handler){
    el.addEventListener(name,handler);
    cleanups.push(()=>el.removeEventListener(name,handler));
  }
  // The studio key is rendered in two registered layers. Cache the fine
  // stippling and 126-section enamel bevel once, across all page turns.
  let keyLayers;
  function makeKey(){
    const [base,top,lineBase,lineTop]=Array.from({length:4},()=>{
      const layer=document.createElement('canvas');
      layer.width=560;layer.height=505;
      return layer;
    });
    const B=base.getContext('2d'),T=top.getContext('2d');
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
        rect(B,2,19,288+spread*1.49,124+spread*1.21,18+spread*.64,'rgba(39,44,77,'+(.008*(1-i/34))+')')
      }
      const rim=mat(B,-167,22,149,-56,[[0,'#727784'],[.033,'#c9cdd4'],[.13,'#e4e2da'],[.18,'#838691'],[.21,'#f6f6f2'],[.44,'#b8bcbd'],[.74,'#626574'],[.94,'#d6d3c6'],[1,'#787f8a']]);
      for(let i=9;i>=0;i--)rect(B,-i*.78,i*1.26,309,146,18,rim);
      rect(B,0,0,309,146,18,'#eceae5','#f8f6f2',1.4);
      rect(B,0,0,295,132,15,'#75829a','#acaeb1',2.6);
      rect(B,0,7,283,114,12,'#102956','#88ecff',4.6);
      rect(B,0,7,264,102,10,'#2f73cf','#102751',4.1);
      rect(B,0,7,252,93,8,'#133263','#83edff',2.5);
      B.restore()
    }
    function cap(){
      // Extrude a rounded rectangle through a profile with two bevels.
      const cobalt=mat(T,84,236,480,272,[[0,'#0f3566'],[.08,'#2362bc'],[.12,'#5eaae4'],[.145,'#aff6ff'],
        [.17,'#3775b3'],[.22,'#0c3267'],[.49,'#173971'],[.88,'#0a2152'],[.96,'#225c9b'],[1,'#83e3ef']]);
      T.save();plane(T);rect(T,0,0,302,140,16,'#0f216d','#092170',1.4);T.restore();
      for(let i=0;i<=126;i++){
        let u=i/126,z=64*1.12*u;
        const inset=1+Math.pow(u,.82)*16+5.2*(1-Math.sqrt(1-Math.pow(u,13)))+(u<.06?(1-u/.06)**3*3:0);
        T.save();
        T.translate(0,-z);
        T.transform(1,0,0,1,0,0);
        T.beginPath();
        T.save();plane(T);T.roundRect((-304+inset*2)/2,(-142+inset*1.6)/2,304-inset*2,142-inset*1.6,17-inset*.27);T.restore();
        T.fillStyle=(i===9||i===10)?'#63e7ff':cobalt;T.fill();
        T.fillStyle=u>.89?'rgba(255,255,255,'+(.44*((u-.89)/.11)**1.5)+')':'rgba(30,35,68,'+(.27*(1-u)**2)+')';
        T.fill();
        T.restore()
      }
      T.save();plane(T,64);
      rect(T,0,0,260,106,12,mat(T,-86,-102,-43,118,[[0,'#85d9ff'],[.27,'#2774d4'],[.6,'#1547a1'],[.91,'#142b70'],[1,'#3c78c5']]),'#97f3ff',3.9);
      rect(T,0,0,246,92,10,null,'#c4faff7f',1.9);
      T.save();T.clip();
      let seed=7149;const noise=()=>((seed=Math.imul(16807,seed)>>>0)%32767)/32767;
      for(let i=0;i<5800;i++){T.fillStyle=noise()>.5?'#fff2':'#0001';T.fillRect(noise()*264-132,noise()*116-58,.76,.85)}
      T.restore();
      legend(T);T.restore()
    }
    function legend(T){
      const paint=T.canvas===lineTop?'#1545ac':'#fcfcfa';
      T.strokeStyle=paint;T.lineWidth=4.8;T.lineJoin='round';
      T.stroke(new Path2D('M-80 -20L-60 2H-71V19H-89V2H-100Z'));
      T.font='540 49px DM, Arial';T.textBaseline='middle';T.fillStyle=paint;T.fillText('Shift',-41,2)
    }
    // The sketch uses the very same projection and lettering as the enamel cap.
    // The silhouette therefore stays registered through the entire change of scale.
    function outline(){
      const blue='#1539a6',wash='#ddedff',mid='#7798d8',black='#102e80',pen='#173d99',paper='#fbfaf7';
      const b=lineBase.getContext('2d'),t=lineTop.getContext('2d');
      for(const c of [b,t])c.clearRect(0,0,560,505);
      b.save();plane(b);
      b.setLineDash([7,8]);rect(b,0,0,339,176,21,null,mid,2.4);b.setLineDash([]);
      rect(b,-5,10,309,146,18,wash,pen,3);
      rect(b,0,0,309,146,18,paper,pen,3);
      rect(b,0,0,289,123,16,wash,blue,3);
      b.restore();
      t.save();plane(t);rect(t,0,0,302,140,16,blue,black,3.4);t.restore();
      const side=mat(t,80,200,473,270,[[0,'#81abed'],[.14,'#b9dafa'],[.21,'#ecf4ff'],[.84,'#deedff'],[1,'#aaccff']]);
      for(let i=0;i<=44;i++){
        const u=i/44;
        t.save();plane(t,64*u);
        const cut=i%7===0;
        rect(t,0,0,302-42*u,140-34*u,16-4*u,i<6?pen:cut?blue:side,cut?pen:null,1.9);
        t.restore()
      }
      t.save();plane(t,64);
      rect(t,0,0,260,106,12,mat(t,-120,-55,125,50,[[0,'#f5fbff'],[.34,'#deedff'],[.72,'#f2f8ff'],[1,'#bdd9ff']]),blue,3);
      rect(t,0,0,244,90,8,null,'#8eb5ed',1.45);
      legend(t);t.restore()
    }

    baseplate();cap();outline();
    return (g,height,press,material)=>{
      const finish=ease(material);
      g.clearRect(0,0,448,348);
      g.save();
      g.translate(-55,-63);
      if(finish<1){g.globalAlpha=1-finish;g.drawImage(lineBase,0,0)}
      g.globalAlpha=finish;
      if(finish>0)g.drawImage(base,0,0);
      g.save();g.globalAlpha=.36+.64*finish;plane(g);
      for(let i=0;i<16;i++){
        const s=i*3;
        rect(g,3+height*.12-s*.25,8+height*.36,260+s*1.59,87+s*1.37,24+s*.5,'rgba(5,12,67,'+(0.018+.007*press)+')')
      }
      g.restore();
      // A translucent switch socket is visible only while the key is lifted.
      g.save();plane(g);
      const light=mat(g,-105,0,105,0,[[0,'#1c418c'],[.28,'#69d6ff'],[.45,'#eafdff'],[1,'#184eae']]);
      for(let j=0;j<3;j++){
        const y=4-j*height*.17;
        rect(g,0,y,202,76,7,finish>.5?light:'#c4d9f8',finish>.5?'#93eeff':'#1539a6',2);
      }
      rect(g,0,4-height*.33,173,58,6,'#163879','#ff9b50',3.5);
      g.restore();
      g.save();g.globalAlpha=1;g.setLineDash([3,5]);g.strokeStyle='#6888c9';g.lineWidth=2-finish;
      for(let x of [-142,142])for(let y of [-60,60]){
        const xx=279+1.12*(.9*x+.53*y),yy=287+1.12*(-.332*x+.571*y);
        g.beginPath();g.moveTo(xx,yy);g.lineTo(xx,yy-height);g.stroke()
      }g.restore();
      if(finish<1){g.globalAlpha=1-ease((finish-.16)/.84);g.drawImage(lineTop,0,-height,560,505)}
      if(finish>0){g.globalAlpha=ease(finish/.84);g.drawImage(top,0,-height,560,505)}
      g.restore();

    };
  }

  function rack(){
    // The front of each prism starts at y=0, without a minimum bar height.
    const h=n=>n*.012;
    const bars=results.map(([name,a,b],i)=>{
      const y=h(a);
      return `<g transform="translate(${25+i*12} 91)" data-agent="${i}">
        <path class="wp-ghost" d="M0 0V-${y}h6l3 -2V-2M0 -${y}l3 -2h6"/>
        <g clip-path="url(#wp-crop)">
          <g class="wp-level">
            <path d="M0 -${y}h6V3H0Z" class="wp-front"/>
            <path d="M0 -${y}h6V3H0Z" fill="url(#wp-polish)" class="wp-glaze" stroke="none"/>
            <path d="M6 -${y}l3 -2V3H6Z" class="wp-side"/>
            <g class="plate-solid" stroke="none">
              <path d="M6 -${y}l3 -2V3H6Z" fill="url(#wp-reflection)"/>
              <path d="M.7 -${y}V0" stroke="#b8fcff" stroke-width=".74"/>
            </g>
            <path d="M0 -${y}l3 -2h6l-3 2Z" class="wp-top"/>
            <path d="M0 -${y}h6" class="plate-solid" stroke="#93f5ff" stroke-width="1"/>
          </g>
        </g>
        <path d="M0 0h6l3 -2" fill="none"/>
        <circle class="wp-pin" cx="3" cy="5.2" r="2.15"/>
        <rect x="-1.5" y="-86" width="12" height="95" fill="transparent" stroke="none"/>
      </g>`;
    }).join('');
    return `<svg class="wp-rack" viewBox="0 0 246 101" aria-hidden="true">
      <defs>
        <linearGradient id="wp-polish" x1="0%" x2="100%">
          <stop stop-color="#164693"/><stop offset=".2" stop-color="#296aba"/>
          <stop offset=".36" stop-color="#a9f9ff"/><stop offset=".54" stop-color="#5aacf7"/>
          <stop offset="1" stop-color="#173d7d"/>
        </linearGradient>
        <linearGradient id="wp-reflection" x2=".2" y2="1">
          <stop stop-color="#185599"/><stop offset=".17" stop-color="#356cb0"/>
          <stop offset=".51" stop-color="#122a63"/><stop offset=".85" stop-color="#235488"/>
          <stop offset="1" stop-color="#77deff"/>
        </linearGradient>
        <linearGradient id="wp-contact" x2="0" y2="1">
          <stop stop-color="#bde7ff"/><stop offset="1" stop-color="#123e7c"/>
        </linearGradient>
        <clipPath id="wp-crop"><path d="M-1 -86H10V-2L6 0H-1Z"/></clipPath>
        <pattern id="wp-hatch" patternUnits="userSpaceOnUse" width="3" height="3">
          <path d="M0 3L3 0" stroke="#537ed7" stroke-width=".7"/>
        </pattern>
      </defs>
      <g transform="matrix(1 -.049 0 1 0 3)">
      <g class="plate-solid">
        <path d="M20 97h212l10 -9H30Z" fill="url(#wp-contact)" opacity=".52"/>
        <path d="M20 97h212l10 -9" stroke="#2052a3" stroke-width=".88" fill="none"/>
        <path d="M20 96h212" stroke="#78edff" stroke-width="1.4"/>
      </g>
      <g fill="none" stroke="#aac0e4" stroke-width=".56">
        ${Array.from({length:18},(_,i)=>`<path d="M${23+i*12} 97l14 -10"/>`).join('')}
        <path d="M20 97h212m-208-3h212m-205-5h211m-208-3h211M20 91H237M20 5V91"/>
        <path d="M20 19H129M20 55H118" stroke-dasharray="2 3"/>
        <path d="M16 19h5M16 55h5M16 91h5" stroke="#1c4599"/>
      </g>
      <g fill="#405c8c" font-size="10" text-anchor="end">
        <text x="14" y="22">60</text><text x="14" y="58">30</text><text x="14" y="94">0</text>
      </g>
      <g class="wp-signal" fill="none" stroke-linecap="round">
        <path stroke="#6e9dd4" stroke-width=".52"/>
        <path stroke="#5589d7" stroke-width=".74"/>
        <path stroke="#a5c1e3" stroke-width=".62"/>
        <path pathLength="1" stroke="#f06a2b" stroke-width="1.8" stroke-dasharray=".04 1"/>
      </g>
      <g stroke="#194696" stroke-linejoin="round" stroke-width=".71">${bars}</g></g>
    </svg>`;
  }

  function swe(el){
    const row=el.closest('.work-row'), links=row.querySelector('.links');
    el.classList.add('wp-swe');
    el.innerHTML=`${rack()}
      <button type="button" class="wp-key" aria-pressed="false" aria-label="${text('Toggle a mid-task workspace change','切换任务执行期间的工作区变更')}"><canvas width="448" height="348" aria-hidden="true"></canvas></button>
      <div class="wp-actions">
        <label class="wp-agent"><select aria-label="${text('Coding agent','编程智能体')}">
          ${results.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}
        </select></label>
      </div>`;
    links.insertAdjacentHTML('beforeend',`
      <div class="wp-pair" role="group" aria-label="${text('Success rates from the same saved state','从同一保存状态继续执行的成功率')}">
        <button type="button" data-state="clean">${text('Clean','原始')} <b></b></button>
        <span aria-hidden="true">→</span>
        <button type="button" data-state="shifted">${text('Shifted','变更后')} <b></b></button>
        <output class="wp-announcement" aria-live="polite"></output>
      </div>`);
    const select=el.querySelector('select'), key=el.querySelector('.wp-key');
    const bars=el.querySelectorAll('[data-agent]');
    const pair=links.querySelector('.wp-pair'), values=pair.querySelectorAll('button');
    const keyCtx=key.querySelector('canvas').getContext('2d');
    keyLayers ||= makeKey();
    const signal=el.querySelectorAll('.wp-signal path');
    let stacked=false;
    const columns=[...bars].map((bar,i)=>({
      level:bar.querySelector('.wp-level'),ghost:bar.querySelector('.wp-ghost'),
      drop:.012*(results[i][1]-results[i][2]),z:0,start:0
    }));
    let shifted=false,time=0,cycle=1.8,at=2,hold=0,pressDepth=0,velocity=0,material=0;
    // Route the key signal behind the rack to the selected bar only.
    // The endpoint lies on the actual measured height throughout a drop.
    function wiring(i){
      const x=29+12*i,y=89-.012*results[i][1]+columns[i].z*columns[i].drop;
      const bend=Math.min(23,Math.abs(172-x)*.29+4);
      signal.forEach((wire,k)=>{
        const j=k===3?0:k-1;
        const lead=stacked?`M114 -43C${74-6*j} -31`:`M169 ${39+2*j}C${150-5*j} ${39+3*j}`;
        wire.setAttribute('d',`${lead} ${x+5*j} ${y-bend+5*j} ${x} ${y}`);
      });
    }
    function sync(manual){
      const i=Number(select.value), [name,a,b]=results[i];
      wiring(i);
      key.setAttribute('aria-pressed',String(shifted));
      el.classList.toggle('wp-shifted',shifted);
      bars.forEach((bar,j)=>bar.classList.toggle('wp-picked',j===i));
      values.forEach((btn,j)=>{
        btn.setAttribute('aria-pressed',String(j===Number(shifted)));
        btn.querySelector('b').textContent=percent(j?b:a);
      });
      if(manual)pair.querySelector('output').textContent=text(
        `${name}. Clean ${percent(a)}. Shifted ${percent(b)}. Showing ${shifted?'Shifted':'Clean'}.`,
        `${name}。原始 ${percent(a)}，变更后 ${percent(b)}。当前显示${shifted?'变更后':'原始'}。`);
    }
    function paint(dt,finish,snap=false){
      const target=+shifted;
      if(snap){pressDepth=target;velocity=0}
      else for(let j=0;j<5;j++){
        const k=dt/5;
        velocity+=((target-pressDepth)*345-velocity*28)*k;
        pressDepth+=velocity*k;
      }
      if(material!==finish){
        material=finish;
        el.style.setProperty('--wp-gloss',String(material));
      }
      const lift=(1-pressDepth)*(35+12*Math.sin(time*2.05)+6*material)+3;
      keyLayers(keyCtx,lift,pressDepth,material);
      if(at<1.2||snap){
        at+=dt;
        columns.forEach((col,j)=>{
          const f=snap?1:ease((at-.026*j)/.64);
          const level=mix(col.start,target,f);
          if(level===col.z)return;
          col.z=level;
          col.level.setAttribute('transform',`translate(0 ${level*col.drop})`);
          col.ghost.style.opacity=String(.72*ease(level*5));
        });
        wiring(+select.value);
        signal[3].setAttribute('stroke-dashoffset',-.96*ease(at/.53));
        signal[3].setAttribute('opacity',1-ease((at-.44)/.24));
      }
    }
    function set(value,manual=true){
      if(value!==shifted){
        shifted=value;
        cycle=at=0;
        columns.forEach(col=>col.start=col.z);
      }
      if(manual){hold=10;cycle=shifted?3.85:4.35}
      sync(manual);
      if(manual&&(still(el)||!row.classList.contains('is-playing')))paint(0,material,true);
    }
    select.onchange=()=>set(shifted);
    key.onclick=()=>set(!shifted);
    values.forEach((btn,j)=>btn.onclick=()=>set(!!j));
    bars.forEach((bar,i)=>bar.addEventListener('click',()=>{select.value=i;set(shifted)}));
    listen(el,'plateframe',({detail:{dt,material}})=>{
      hold=Math.max(0,hold-dt);
      if(!hold&&!handling(row)){
        time+=dt;cycle+=dt;
        if(cycle>(shifted?3.85:4.35))set(!shifted,false);
      }
      paint(dt,material);
    });
    listen(el,'platefinish',e=>paint(0,e.detail.material));
    const observer=new ResizeObserver(([{contentRect:r}])=>{
      // In the compact layout the key floats above the entire rack.
      stacked=r.height>r.width*.7;
      wiring(+select.value);
    });
    observer.observe(el);
    cleanups.push(()=>observer.disconnect());
    sync(false);paint(0,0);
  }

  const width=320, height=124, radius=.205;
  const initial=()=>({yaw:.283,tilt:.39,u:.24,v:.13});
  // Adapted from the live MindRL relief shader. Camera-independent wave
  // coordinates keep the selected reward fixed when the model rotates.
  function geometry(view,small,scene){
    const c=Math.cos(view.yaw),s=Math.sin(view.yaw),a=Math.cos(view.tilt),b=Math.sin(view.tilt);
    const points=[],faces=[],cols=small?48:72,rows=small?14:26;
    const xScale=1.72,zScale=.78;
    const depth=Math.abs(s)*xScale+Math.abs(c)*zScale;
    const breadth=Math.abs(c)*xScale+Math.abs(s)*zScale;
    const top=Math.max(.72,depth*b+.18*a),bottom=depth*b+.36*a;
    const zoom=Math.min(150/breadth,114/(top+bottom));
    const cy=4+zoom*top;
    function wave(u,v){
      const {time:t,ar,blocks}=scene;
      const X=.94*u+.17*v,Z=.84*v-.57*u;
      const x=1.52*(X-scene.x),z=Z-scene.z;
      const d=2.8*(x+.22*z)**2+4.6*(z-.028)**2;
      const focus=Math.exp(-d);
      const hills=.089*Math.sin(6.27*X-2.2*Z+.47*t)*Math.cos(3.3*Z+t*.32)
        +.057*Math.sin(4.96*X+3.7*Z+1.4+.43*t)+.044*Math.cos(2.04*X-5.4*Z+t*.56);
      const ripple=.061*Math.sin(5.8*Math.sqrt(d+.01)-t*.98)*Math.sqrt(focus);
      const h=-.152+.331*focus+hills*(1-focus)+ripple-.005*Z;
      const flow=h+.04*Math.sin(5.8*u+3.3*v+.77*t);
      const freq=6*u+6;
      const step=Math.floor(freq)+ease((freq%1-.29)/.42);
      const serial=.91*h-.017+.05*Math.cos(step*2.37+v*1.1+t*.96);
      // Ease across terraces. A hard round here makes every block pop
      // between two levels as the reward travels over a boundary.
      const level=h/.092, floor=Math.floor(level);
      const block=.092*(floor+ease((level-floor-.19)/.62));
      return clamp(flow+(serial-flow)*ar+(block-flow)*blocks,-.34,.20);
    }
    function project(p,h){
      const x=p.u*xScale,z=p.v*zScale,d=z*c-x*s;
      p.depth=d*a+h*b;p.h=h;
      p.size=zoom*18/(18-p.depth);
      p.x=width/2+(x*c+z*s)*p.size;
      p.y=cy+(d*b-h*a)*p.size;
      return p;
    }
    const at=(u,v,h=wave(u,v))=>project({u,v},h);
    // The topology and paint order only change when the camera moves.
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const p=at(2*i/cols-1,2*j/rows-1);
      points.push(p);
      if(i&&j){
        const k=points.length-1;
        const q=[points[k-cols-2],points[k-cols-1],p,points[k-1]];
        faces.push({q,depth:(q[0].depth+p.depth)/2});
      }
    }
    faces.sort((x,y)=>x.depth-y.depth);
    const ribbons=Array.from({length:rows+1},(_,i)=>points.slice(i*(cols+1),(i+1)*(cols+1)));
    if(c<0)ribbons.reverse();
    function refresh(){
      for(const p of points)project(p,wave(p.u,p.v));
    }
    // Follow the actual plate under the path, even on the stepped relief.
    // Evaluating the discrete height function between vertices would jump
    // when a token crossed a cell boundary.
    function surface(u,v){
      const x=(1+u)*cols/2,z=(1+v)*rows/2;
      const i=Math.min(cols-1,Math.floor(x)),j=Math.min(rows-1,Math.floor(z));
      const k=j*(cols+1)+i;
      const row=n=>mix(points[n].h,points[n+1].h,x-i);
      return at(u,v,mix(row(k),row(k+cols+1),z-j));
    }
    return {faces,at,surface,refresh,cols,ribbons};
  }

  function pick(faces,x,y){
    let best=Infinity, point;
    for(let i=faces.length-1;i>=0;i--){
      const q=faces[i].q;
      for(const p of q){
        const dist=(p.x-x)**2+(p.y-y)**2;
        if(dist<best){ best=dist;point=p }
      }
      // Two barycentric triangles per cell for continuous dragging.
      for(let j=1;j<=2;j++){
        const A=q[0],B=q[j],C=q[j+1];
        const bx=B.x-A.x,by=B.y-A.y,cx=C.x-A.x,cy=C.y-A.y;
        const det=bx*cy-by*cx;
        if(Math.abs(det)<1e-6) continue;
        const t=((x-A.x)*cy-(y-A.y)*cx)/det;
        const r=((y-A.y)*bx-(x-A.x)*by)/det;
        if(t>=0 && r>=0 && t+r<=1) return {
          u:A.u*(1-t-r)+B.u*t+C.u*r,v:A.v*(1-t-r)+B.v*t+C.v*r
        };
      }
    }
    return point;
  }

  // Draw silk-thin cross sections from back to front. Each opaque strip
  // masks the previous contour on a fold. The second set of lines follows
  // the projected slope and becomes lighter where the lines bunch up.
  const washes=Array.from({length:33},(_,m)=>Array.from({length:65},(_,n)=>{
    const t=m/32,v=n/64;
    const sheen=Math.exp(-((v-.28)**2)*32);
    return 'rgb('+[mix(253-v*21,234-220*v,t),mix(253-v*10,251-199*v+53*sheen,t),
      mix(250+v*4,255-138*v*v+17*sheen,t)].map(Math.round).join(',')+')';
  }));
  function drawMesh(ctx,geo,finish,small,scene){
    const {ribbons,cols}=geo,rows=ribbons.length-1;
    const palette=washes[Math.round(finish*32)],k=small?1.52:1;
    const sweep=(scene.time*.265+.08)%1*14-1;
    const up=1-2*Number(ribbons[0][0].v>0);
    const shadeWire='rgba(22,78,190,'+(.40-.22*finish)+')';
    const thread='rgba(26,78,179,'+(.66-.42*finish)+')';
    const cross=small?4:3;
    function arc(row,back=false,path=ctx){
      const step=back?-1:1;
      for(let i=back?cols-1:1;i>0&&i<cols;i+=step){
        const a=row[i],b=row[i+step];
        path.quadraticCurveTo(a.x,a.y,(a.x+b.x)*.5,(a.y+b.y)*.5);
      }
      const end=row[back?0:cols];
      path.lineTo(end.x,end.y);
    }
    ctx.lineJoin='round';ctx.lineCap='round';
    if(finish>.005){
      // Fold a thin glass edge around the moving surface. Trace the same
      // perimeter twice to reveal the refracted depth without a drop shadow.
      const outline=new Path2D(),back=ribbons[0];
      outline.moveTo(back[0].x,back[0].y);arc(back,false,outline);
      for(const row of ribbons)outline.lineTo(row[cols].x,row[cols].y);
      arc(ribbons[rows],true,outline);
      for(let j=rows-1;j>=0;j--)outline.lineTo(ribbons[j][0].x,ribbons[j][0].y);
      outline.closePath();
      ctx.save();
      ctx.translate(.4,3.2);ctx.globalAlpha=.7*finish;
      ctx.fillStyle='#315897';ctx.fill(outline);
      ctx.strokeStyle='#122e6a';ctx.lineWidth=1.22;ctx.stroke(outline);
      ctx.translate(-.1,-1.48);ctx.strokeStyle='#95f9ff';ctx.stroke(outline);
      ctx.restore();
    }
    for(let j=0;j<=rows;j++){
      const p=ribbons[j],prev=ribbons[j-1];
      const first=p[0],last=p[cols];
      if(prev){
        const wash=ctx.createLinearGradient(first.x,first.y,last.x,last.y);
        for(let i=0;i<=cols;i+=cross){
          const q=p[i],dx=p[Math.min(i+1,cols)].h-p[Math.max(0,i-1)].h;
          const dz=q.h-prev[i].h;
          const drift=12*i/cols;
          const pulse=scene.ar*Math.exp(-3*(Math.round(drift)-sweep)**2)
            +scene.blocks*Math.exp(-1.35*(Math.floor(drift/3)*3+1.5-sweep)**2);
          const slope=dx*(cols/72)*2.9+dz*up*(rows/26)*4.3;
          const shade=clamp(.37-.69*q.h-slope+.26*pulse,.015,.98);
          wash.addColorStop(i/cols,palette[Math.round(64*shade)]);
        }
        ctx.beginPath();ctx.moveTo(first.x,first.y);arc(p);
        ctx.lineTo(prev[cols].x,prev[cols].y);arc(prev,true);ctx.closePath();
        ctx.fillStyle=wash;ctx.fill();
        ctx.beginPath();
        for(let i=cross;i<cols;i+=cross){
          ctx.moveTo(prev[i].x,prev[i].y);ctx.lineTo(p[i].x,p[i].y);
        }
        ctx.lineWidth=.41*k;ctx.strokeStyle=shadeWire;ctx.stroke();
        ctx.beginPath();ctx.moveTo(prev[0].x,prev[0].y);ctx.lineTo(first.x,first.y);
        ctx.moveTo(prev[cols].x,prev[cols].y);ctx.lineTo(last.x,last.y);
        ctx.strokeStyle='#224eaa';ctx.lineWidth=.91*k;ctx.stroke();
      }
      if(!prev)continue;
      // Ink the shared edge after both strips are laid down. Offset the
      // thread of reflected light along the near side of the same cut.
      const contour=new Path2D();
      contour.moveTo(prev[0].x,prev[0].y);arc(prev,false,contour);
      if(finish>.01&&j%3===0){
        ctx.save();ctx.translate(0,.67*k);ctx.globalAlpha=.75*finish;
        ctx.strokeStyle='#b0ffff';ctx.lineWidth=.68*k;ctx.stroke(contour);ctx.restore();
      }
      ctx.lineWidth=k*(j===1?1:j%5===0?.79:.46);
      ctx.strokeStyle=j===1?'#133e97':j%5===0?'#1b4da7ac':thread;
      ctx.stroke(contour);
    }
    const front=ribbons[rows];
    ctx.beginPath();ctx.moveTo(front[0].x,front[0].y);arc(front);
    ctx.strokeStyle='#133e97';ctx.lineWidth=1.18*k;ctx.stroke();
  }

  // Reward contours are sampled on the real displaced sheet under the
  // ball. Clip at the edge of the sheet when the reader moves the target.
  function rewardField(ctx,geo,state,finish,time){
    ctx.save();
    for(let i=0;i<3;i++){
      const radius=.18+.125*i+.012*Math.cos(time*3-i);
      ctx.beginPath();
      let connect=false;
      for(let j=0;j<=64;j++){
        const a=j*Math.PI/32;
        const u=state.u+radius*.61*Math.cos(a),v=state.v+radius*1.27*Math.sin(a);
        if(Math.abs(u)>1||Math.abs(v)>1){connect=false;continue}
        const p=geo.surface(u,v);
        if(connect)ctx.lineTo(p.x,p.y);
        else ctx.moveTo(p.x,p.y);
        connect=true;
      }
      ctx.globalAlpha=(.76+.22*finish)/(1+.46*i);
      ctx.strokeStyle=i===0?'#ee6629':finish>.5?'#9fffff':'#3164c0';
      ctx.lineWidth=(i? .65 : 1.14)+.24*finish;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Studio strip lights, a warm reflected floor and turning longitude lines.
  function drawBall(ctx,p,base,r,finish,time){
    ctx.save();ctx.translate(base.x+2,base.y);ctx.scale(1,.45);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1.9*r);
    shadow.addColorStop(0,'#7e3c207b');shadow.addColorStop(.48,'#ff773057');shadow.addColorStop(1,'#ff733000');
    ctx.fillStyle=shadow;ctx.fillRect(-2*r,-2*r,4*r,4*r);ctx.restore();
    ctx.save();
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(base.x,base.y);
    ctx.strokeStyle='#fa812f';ctx.lineWidth=.96;ctx.setLineDash([2,2.2]);ctx.stroke();
    ctx.restore();
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(r,r);
    ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.clip();
    const ball=ctx.createLinearGradient(-.16,-1,.15,1);
    for(const [t,color] of [[0,'#ffc05c'],[.26,'#ff7c24'],[.47,'#eb430b'],[.57,'#852514'],[.8,'#fa611e'],[1,'#ffb238']]){
      ball.addColorStop(t,color);
    }
    ctx.fillStyle=ball;ctx.fillRect(-1,-1,2,2);
    const gloss=ctx.createRadialGradient(-.37,-.51,.015,-.37,-.51,.55);
    gloss.addColorStop(0,'#ffcf79');gloss.addColorStop(.38,'#ffa439aa');gloss.addColorStop(1,'#ff824200');
    ctx.fillStyle=gloss;ctx.fillRect(-1,-1,2,2);
    const rim=ctx.createRadialGradient(0,0,.83,0,0,1);
    rim.addColorStop(0,'#fff09100');rim.addColorStop(1,'#ffd381b5');
    ctx.fillStyle=rim;ctx.fillRect(-1,-1,2,2);
    if(finish>.01){
      ctx.save();ctx.globalAlpha=finish;
      ctx.rotate(-.38);ctx.lineWidth=.047;ctx.strokeStyle='#fff1c3';
      ctx.beginPath();ctx.arc(0,0,.924,0,Math.PI*.73);ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,.012,1.01,.197,0,0,Math.PI);ctx.strokeStyle='#feb345';ctx.stroke();
      ctx.restore();
    }
    if(finish<1){
      ctx.save();ctx.rotate(-.22);
      ctx.globalAlpha=(1-finish)*.78;ctx.strokeStyle='#ffe5a6';ctx.lineWidth=.037;
      for(let i=0;i<7;i++){
        const dx=Math.cos(time*.32+i*Math.PI/7);
        ctx.beginPath();ctx.moveTo(0,-1);
        for(let j=1;j<=18;j++){
          const a=j*Math.PI/18;ctx.lineTo(Math.sin(a)*dx,-Math.cos(a));
        }
        ctx.stroke();
      }
      for(const y of [-.77,-.42,0,.42,.77]){
        const x=Math.sqrt(1-y*y);
        ctx.beginPath();ctx.moveTo(-x,y);ctx.quadraticCurveTo(0,y+.31*x,x,y);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.translate(-.36+.023*Math.sin(time),-.49);ctx.rotate(-.46);
    ctx.fillStyle='#fffef6';ctx.fillRect(-.128,-.068,.256,.136);ctx.fillRect(-.10,.108,.20,.026);
    ctx.beginPath();ctx.ellipse(1.02,.60,.045,.11,-.33,0,Math.PI*2);ctx.fillStyle='#ffdeae94';ctx.fill();
    ctx.restore();
  }

  // Sample the current shaded scene. Keep the lightest slopes legible on paper.
  function ascii(ctx,src,small){
    const pixels=src.getImageData(0,0,width,height).data;
    const dx=small?6:4,dy=small?9:6;
    ctx.font=`bold ${dy+1}px monospace`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(let y=dy/2|0;y<height;y+=dy){
      for(let x=dx/2;x<width;x+=dx){
        const k=(y*width+x)*4;
        if(pixels[k+3]<64)continue;
        const red=pixels[k]>pixels[k+2];
        const ramp=red?'O@#*':'·:+ox%#@';
        const value=red?pixels[k+1]/220:(255-pixels[k])/210;
        ctx.fillStyle=red?'#e2390a':'#17439d';
        ctx.fillText(ramp[clamp(Math.floor(value*ramp.length),0,ramp.length-1)],x,y);
      }
    }
  }

  // One projected path through the selected reward. The marks illustrate
  // update granularity only. Distances and heights carry no measured values.
  const policies=[
    ['AR','Use the exact probability ratio for each token, given its prefix.','给定前缀，逐个计算词元的精确概率比。'],
    ['Parallel','Shrink parallel blocks when tokens depend more on each other.','词元之间的依赖越强，并行更新的块就越小。'],
    ['Flow','As the flow policy drifts, anchor it more strongly to the reference.','流策略偏移越大，与参考策略的约束就越强。']
  ];
  function trace(ctx,geo,state,policy,progress,small,phase){
    const {u,v,yaw}=state;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    // Sweep along the more visible axis, through the ball even after rotation.
    const across=Math.abs(c)>Math.abs(s)*.55;
    function at(t,offset=0){
      const x=(t*2-1)*Math.sign(across?c:s);
      const phase=across?x-u:x-v;
      const y=clamp((across?v:u)+.18*Math.sin(phase*3.25)+offset,-1,1);
      return across?geo.surface(x,y):geo.surface(y,x);
    }
    ctx.save();
    ctx.lineCap='round'; ctx.lineJoin='round';
    const k=small?1.48:1;
    function line(a,b,color,weight,offset=0){
      ctx.strokeStyle=color;ctx.lineWidth=weight*k;
      ctx.beginPath();
      const n=Math.ceil((b-a)*112)||1;
      for(let i=0;i<=n;i++){
        const p=at(a+(b-a)*i/n,offset);
        ctx.lineTo(p.x,p.y);
      }
      ctx.stroke();
    }
    function token(t,r,ink){
      const p=at(t);
      ctx.beginPath();ctx.arc(p.x,p.y,r*k,0,Math.PI*2);
      ctx.fillStyle=ink;ctx.fill();ctx.lineWidth=.98*k;ctx.strokeStyle='#fffdf6';ctx.stroke();
    }
    const ink='#092e91',warm='#ea4a13',paper='#fffcf5';
    ctx.setLineDash([1,3.2]);
    line(0,1,'#123f9dac',1,policy===2?.28:0);
    ctx.setLineDash([]);
    if(policy===2){
      line(0,progress,paper,3.7);
      line(0,progress,ink,1.48);
      if(progress<1)token(progress,2.8,warm);
      else for(let i=0;i<2;i++){
        const t=(phase+i/2)%1;
        const f=ease(Math.min(t,1-t)*12);
        if(f>0)token(t,2.8*f,warm);
      }
    }else{
      // More tightly coupled positions use smaller blocks.
      const groups=policy===0?Array(12).fill(1):[4,3,2,2,1];
      let start=0;
      groups.forEach((count,j)=>{
        const f=ease((progress*groups.length-j)*1.1);
        const a=(start+.5)/12, b=(start+count-.5)/12;
        const pulse=progress<1?0:Math.exp(-1.7*(j-phase*(groups.length+1)+1)**2);
        if(f&&count>1){
          line(a,b,paper,4.9*f);
          line(a,b,ink,(3.15+.83*pulse)*f);
        }
        for(let i=0;i<count;i++){
          if(f){
            token(a+i/12,(count===1?2.73:1.46)*f*(1+.25*pulse),f<1?warm:count===1?ink:paper);
            if(pulse>.01)token(a+i/12,(count===1?2.8:1.5)*pulse,warm);
          }
        }
        start+=count;
      });
    }
    ctx.restore();
  }

  function mind(el){
    const links=el.nextElementSibling.querySelector('.links');
    // The caption stays put. Only the legend and the drawing change,
    // so unattended cycles never announce a new paragraph.
    function option(i){
      const [name,en,zh]=policies[i];
      return `<button type="button" data-policy="${i}" aria-pressed="${i===2}" aria-description="${text(en,zh)}">${name}</button>`;
    }
    links.insertAdjacentHTML('beforeend',`
      <div class="wp-policies" role="group" aria-label="${text('Policy updates for the same reward, schematic','相同奖励下的策略更新示意')}">
        <div role="group" aria-label="${text('Discrete','离散')}"><span aria-hidden="true">${text('Discrete','离散')}</span>${option(0)}${option(1)}</div>
        <div role="group" aria-label="${text('Continuous','连续')}"><span aria-hidden="true">${text('Continuous','连续')}</span>${option(2)}</div>
      </div>`);
    const choices=links.querySelectorAll('[data-policy]');
    let policy=2, previous=2, progress=1, cycle=1.7;
    function choose(i,manual=true){
      previous=policy;
      policy=i;
      progress=0;
      choices.forEach((btn,j)=>{
        btn.setAttribute('aria-pressed',String(j===i));
      });
      if(manual)update();
    }
    choices.forEach((btn,i)=>btn.onclick=()=>choose(i));
    const instructions=text('MindRL ball. Drag the shared reward ball or click the surface to move it. Drag the grid to rotate. Arrow keys move the ball. Shift + arrows rotate. Home resets.',
      'MindRL 奖励球。拖球或点击曲面移动，拖动网格旋转。用方向键移动球，按住 Shift 加方向键旋转，Home 复位。');
    el.classList.add('wp-mind');
    el.innerHTML=`
      <div class="wp-field">
        <canvas aria-hidden="true"></canvas>
        <button type="button" class="wp-grip" aria-label="${instructions}"></button>
      </div>
      <div class="wp-actions" role="group" aria-label="${text('MindRL view','MindRL 视图')}">
        ${['Ink','3D','ASCII'].map(name=>`<button type="button" data-view="${name}" aria-pressed="false">${name==='Ink'?text('Ink','线稿'):name}</button>`).join('')}
        <button type="button" class="wp-reset" aria-label="${text('Reset view and ball','重置视图和奖励球')}">
          <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.4"><path d="M2 3v4h4M2.3 6.5a5.8 5.8 0 1 1 1 5"/></svg>
        </button>
      </div>`;
    const field=el.querySelector('.wp-field'), grip=el.querySelector('.wp-grip');
    const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d');
    const sample=document.createElement('canvas');
    sample.width=width;sample.height=height;
    const src=sample.getContext('2d',{willReadFrequently:true});
    const modes=[...el.querySelectorAll('[data-view]')];
    const row=el.closest('.work-row');
    let needsPaint=true;
    let state=initial(),mode='Ink',geo,drag,base,small,explicit=false,material=0,finish=0;
    let hold=0,resuming=1,anchor={...state},goal=null,travel=0;
    const speed={u:0,v:0};
    const scene={time:0,ar:0,blocks:0,x:.94*state.u+.17*state.v,z:.84*state.v-.57*state.u};
    function aim(u,v){
      goal={u:clamp(u,-1,1),v:clamp(v,-1,1)};
      update();
    }
    function advance(dt,snap){
      if(!goal)return;
      const w=drag?.ball?118:27,decay=Math.exp(-w*dt);
      for(const axis of ['u','v']){
        const offset=state[axis]-goal[axis];
        const b=speed[axis]+w*offset;
        const next=(offset+b*dt)*decay;
        if(snap || next*offset<=0 || (Math.abs(next)<.00025 && Math.abs(speed[axis])<.01)){
          state[axis]=goal[axis];speed[axis]=0;
        }else{
          state[axis]=clamp(goal[axis]+next,-1,1);
          speed[axis]=(speed[axis]-w*b*dt)*decay;
        }
      }
      if(state.u===goal.u && state.v===goal.v)goal=null;
    }
    function paint(dt=0,snap=false){
      hold=Math.max(0,hold-dt);
      const playing=dt>0&&!drag&&!handling(row);
      const auto=playing&&!hold;
      const target=explicit?Number(mode!=='Ink'):material;
      if(!playing&&dt&&!needsPaint&&!goal&&progress===1&&Math.abs(finish-target)<.0001){
        resuming=0;
        return;
      }
      if(playing)scene.time+=dt;
      if(auto){
        // Stop at the same reward on both sides of each policy change.
        // Hold the camera fixed and let the new path write itself in.
        const period=6.4;
        cycle+=dt;
        if(cycle>=period){
          cycle-=period;
          choose((policy+1)%choices.length,false);
        }
        travel+=dt*ease((cycle-1.06)/.74)*ease((period-.32-cycle)/.74);
        if(!resuming)anchor={...state};
        resuming=Math.min(1,resuming+dt/1.35);
        const u=.10+.56*Math.sin(.73*travel+.253);
        state.u=mix(anchor.u,u,ease(resuming));
        state.v=mix(anchor.v,u*.54+.09*Math.sin(travel*.53),ease(resuming));
      }else if(dt)resuming=0;
      advance(dt,snap);
      if(!geo)geo=geometry(state,small,scene);
      const {u,v}=state;
      const k=snap?1:1-Math.exp(-dt*8);
      scene.ar=mix(scene.ar,+(policy===0),k);
      scene.blocks=mix(scene.blocks,+(policy===1),k);
      scene.x=mix(scene.x,.94*u+.17*v,k);
      scene.z=mix(scene.z,.84*v-.57*u,k);
      finish=explicit?mix(finish,target,k):target;
      const error=Math.abs(scene.x-(.94*u+.17*v))+Math.abs(scene.z-(.84*v-.57*u))
        +Math.abs(scene.ar-+(policy===0))+Math.abs(scene.blocks-+(policy===1));
      needsPaint=auto||error>.0001;
      geo.refresh();
      base=geo.surface(u,v);
      const lift=.571+.024*Math.sin(travel*1.54)+.009*Math.cos(4*u);
      const ball=geo.at(u,v,lift);
      const r=ball.size*radius*(1+.14*finish)*(small?1.17:1);
      ball.x=clamp(ball.x,r+1,width-r-1);
      ball.y=clamp(ball.y,r+1,height-r-1);
      const paper=mode==='ASCII'?src:ctx;
      ctx.clearRect(0,0,width,height);
      if(paper===src)src.clearRect(0,0,width,height);
      drawMesh(paper,geo,finish,small,scene);
      if(paper!==src)rewardField(ctx,geo,state,finish,scene.time);
      progress=snap?1:Math.min(1,progress+dt/1.45);
      if(paper===src)ascii(ctx,src,small);
      const beat=(scene.time*.32+.18)%1;
      if(progress<.32){
        ctx.globalAlpha=1-ease(progress/.32);
        trace(ctx,geo,state,previous,1,small,beat);
        ctx.globalAlpha=1;
      }
      trace(ctx,geo,state,policy,progress,small,beat);
      if(paper===src)src.clearRect(0,0,width,height);
      drawBall(paper,ball,base,r,finish,scene.time);
      if(paper===src)ascii(ctx,src,small);
      grip.style.left=100*ball.x/width+'%';
      grip.style.top=100*ball.y/height+'%';
      if(!auto){
        const grid=`${Math.round(50+u*50)}%, ${Math.round(50+v*50)}%`;
        const position=text(`Grid position ${grid}. ${mode} view.`,`网格位置 ${grid}。${mode==='Ink'?'线稿':mode}视图。`);
        if(position!==grip.getAttribute('aria-description'))grip.setAttribute('aria-description',position);
      }
    }
    function update(){
      needsPaint=true;
      hold=10;resuming=0;cycle=2;
      if(still(el)||!row.classList.contains('is-playing'))paint(0,true);
    }
    function resize(){
      const w=field.clientWidth;
      small=w<155;
      const scale=Math.max(2,Math.min(3,Math.ceil(w*devicePixelRatio/width)));
      canvas.width=width*scale;canvas.height=height*scale;
      ctx.setTransform(scale,0,0,scale,0,0);
      geo=null;
      paint();
    }
    const medium=el.closest('#work.folio').querySelector('#medium');
    function showMode(name){
      mode=name;
      modes.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===mode)));
    }
    function syncMedium(){
      if(!explicit)showMode(medium?.getAttribute('aria-pressed')==='true'?'3D':'Ink');
    }
    if(medium)listen(window,'medium',syncMedium);
    function changeMode(name){
      explicit=true;
      showMode(name);
      update();
    }
    function reset(){
      drag=null;goal=null;speed.u=speed.v=0;scene.time=travel=0;
      state=initial();geo=null;changeMode('Ink');
    }
    function orbit(yaw,tilt){
      state.yaw=yaw; state.tilt=clamp(tilt,.23,.91);
      geo=null; update();
    }
    function move(x,y){
      const {u,v}=pick(geo.faces,x,y);
      aim(u,v);
    }
    for(const btn of modes)btn.addEventListener('click',()=>changeMode(btn.dataset.view));
    el.querySelector('.wp-reset').addEventListener('click',reset);
    grip.addEventListener('keydown',e=>{
      const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft');
      const dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
      if(dx||dy){
        if(e.shiftKey)orbit(state.yaw+dx*.13,state.tilt+dy*.055);
        else{
          const c=Math.cos(state.yaw),s=Math.sin(state.yaw);
          const {u,v}=goal||state;
          aim(u+.078*(c*dx-s*dy),v+.13*(s*dx+c*dy));
        }
      }else if(e.key==='Home')reset();
      else return;
      e.preventDefault();
    });
    grip.addEventListener('click',e=>{
      if(e.detail===0){
        const {u,v}=goal||state;
        aim(-u,-v);choose(policy);
      }
    });
    const relative=e=>{
      const b=field.getBoundingClientRect();
      return {x:width*(e.clientX-b.left)/b.width,y:height*(e.clientY-b.top)/b.height};
    };
    field.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag) return;
      hold=10;resuming=0;
      if(!geo)resize();
      drag={...relative(e),id:e.pointerId,ball:e.target===grip,base,...state};
      if(drag.ball){goal=null;speed.u=speed.v=0}
      field.setPointerCapture(e.pointerId);
    });
    field.addEventListener('pointermove',e=>{
      if(!drag) return;
      if(drag.id!==e.pointerId) return;
      const p=relative(e),dx=p.x-drag.x,dy=p.y-drag.y;
      if(!drag.moved&&Math.hypot(dx,dy)<4)return;
      drag.moved=true;
      if(drag.ball) move(drag.base.x+dx,drag.base.y+dy);
      else orbit(drag.yaw+dx*.012,drag.tilt+dy*.0045);
    });
    field.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      if(!drag.moved&&!drag.ball)move(drag.x,drag.y);
      if(drag.moved&&drag.ball){
        const p=relative(e);
        move(drag.base.x+p.x-drag.x,drag.base.y+p.y-drag.y);
      }
      drag=null;
    });
    const cancel=e=>{if(drag?.id===e.pointerId)drag=null};
    field.addEventListener('lostpointercapture',cancel);
    field.addEventListener('pointercancel',cancel);
    listen(el,'plateframe',({detail:e})=>{material=e.material;paint(e.dt)});
    listen(el,'platefinish',({detail:e})=>{material=e.material;paint()});
    resize();
    syncMedium();
    const observer=new ResizeObserver(resize);
    observer.observe(field);
    cleanups.push(()=>observer.disconnect());
  }

  window.workPlay={
    mount(el,id){
      if(!el.closest('#work.folio'))return;
      if(id==='mind')mind(el);
      else if(id==='swe')swe(el);
    },
    clear(){for(const dispose of cleanups.splice(0))dispose()}
  };
})();
