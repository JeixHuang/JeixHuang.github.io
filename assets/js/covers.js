'use strict';
// The homepage, writing index and article share this exact drawing and clock.
for(const canvas of $$('[data-art="book"] canvas')){
  // The destination snapshot of a view transition must already contain the correct print.
  const box=canvas.getBoundingClientRect();
  if(box.width&&box.top<innerHeight&&box.bottom>0)openBook(canvas);
  else nearby(canvas,()=>openBook(canvas))
}

function openBook(c){
  const g=c.getContext('2d'),w=c.width,h=c.height;
  if(!g)return;
  const images=[];
  let page;
  function sheet(width=w){
    const a=document.createElement('canvas');a.width=width;a.height=h;return a.getContext('2d')
  }

  // The optional ASCII print uses five layers of type at different depths.
  async function preparePrint(immediate=false){
    let seed=6194;
    const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
    page=sheet();
    let sky=page.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#eee7d9');sky.addColorStop(.68,'#fff4d9');sky.addColorStop(1,'#d3d4c5');
    page.fillStyle=sky;page.fillRect(0,0,w,h);
    const ix=665,iy=184;
    page.beginPath();page.arc(ix,iy,86,0,2*PI);page.fillStyle='#f7501d';page.fill();
    let grain=page.getImageData(0,0,w,h);
    for(let i=0;i<grain.data.length;i+=4){
      const f=(rand()-.5)*21;for(let j=0;j<3;j++)grain.data[i+j]+=f
    }
    page.putImageData(grain,0,0);
    const copy=' '+c.dataset.title+'   /   notes on visual coding     data for agents     山  川   while (x < width)     { return y + dy }    #01     ';
    const levels=[
      ['#abb7c1',[145,52,149,127,172,210,188,159,100,54]],
      ['#738b9e',[70,151,104,195,208,280,258,211,147,202]],
      ['#465f7c',[220,167,240,257,295,314,290,229,236,130]],
      ['#194776',[185,279,309,352,373,344,320,270,217,223]],
      ['#0c233e',[278,303,378,409,485,454,419,382,289,310]]
    ];
    function ridge([col,peaks],layer){
      const a=sheet(w+100),start=rand()*9,heights=[];
      const height=x=>{
        const q=bound(x/1195*9,0,8.999),i=Math.floor(q);
        return mix(peaks[i],peaks[i+1],ease(q-i))*1.01 + 11*cos(x/33+start)+5*sin(x/8+start)+3*cos(x/4)+4*rand()+16*sin(x/103+2*start)
      };
      for(let x=0;x<=w+100;x++)heights.push(height(x));
      a.beginPath();a.moveTo(0,h);
      for(let x=0;x<w+100;x+=2)a.lineTo(x,heights[x]);
      a.lineTo(w+100,h);a.closePath();
      const wash=a.createLinearGradient(0,30+layer*66,0,h);
      wash.addColorStop(0,col+'db');wash.addColorStop(1,layer<4?'#baccd9c4':'#07182d');
      a.fillStyle=wash;a.globalAlpha=.77;a.fill();
      a.font='bold 13px Menlo, monospace';
      for(let i=0;i<70;i++){
        const x=Math.floor(rand()*(w+100)),y=heights[x];
        a.fillStyle=col;a.globalAlpha=rand()*.56;
        a.fillText(copy[Math.floor(rand()*copy.length)],x,y-3-rand()*23)
      }
      for(let y=12;y<h+12;y+=12.8){
        let line=Math.floor(copy.length*rand());
        for(let x=0;x<w+100;x+=7){
          const j=x|0;if(y<heights[j])continue;
          const alpha=1-bound((y-heights[j])/144);
          a.globalAlpha=.21+alpha*.58+rand()*.18;
          a.fillStyle=rand()>.83?'#f6f4e199':col;
          a.fillText(copy[line++%copy.length],x,y)
        }
      }
      return a.canvas
    }
    // On a toggle, keep the line drawing live while composing one layer per frame.
    // On a direct visit in ASCII mode, draw the saved medium before the first paint.
    for(const [n,level] of levels.entries()){
      if(!immediate)await new Promise(resolve=>requestAnimationFrame(resolve));
      images.push(ridge(level,n))
    }
    wake(c)
  }

  // Orthographic paper theatre. The spine anchors both page surfaces, and
  // the height of each section approaches zero at the near edge.
  const atlas=sheet(),drawing=plotter(atlas);
  function book(t,dx){
    const {paper,pen,blue,mid,light,warm,wash}=inkPalette();
    const C=atlas,{path,poly,circle}=drawing;
    C.clearRect(0,0,w,h);C.lineJoin='round';
    const sx=623+dx*17,sy=134+5*sin(t*.52);
    circle(sx,sy,89,warm,1,warm);
    C.save();C.clip(new Path2D('M0 146H1080V290H0Z'));
    for(let k=1;k<13;k++)poly([[sx-90,sy+5*k],[sx+90,sy+5*k]],paper,k*.31);
    C.restore();
    const center=541;
    // The covers and page edges splay slightly on both sides.
    for(const side of [-1,1]){
      C.save();C.translate(center,0);C.scale(side,1);
      path('M0 455Q140 376 503 417L416 232H0Z',blue,3.9,blue);
      path('M0 446Q171 366 493 407L401 216H0Z',pen,2,paper);
      for(let i=0;i<7;i++){
        const y=415+i*4;
        path('M0 '+y+' Q134 '+(y-90)+' 486 '+(y-41),i%3?mid:blue,i%3?1.25:2.1)
      }
      C.restore()
    }
    for(let row=0;row<=39;row++){
      const z=row/39,section=[];
      for(let j=-107;j<=107;j++){
        const x=j/107,u=Math.abs(x),d=x-.044*dx*(1-z);
        const peak=(cx,cz,slope,depth)=>Math.exp(-(((d-cx)/slope)**2+((z-cz)/depth)**2));
        const high=118*peak(-.355,.29,.30,.251)+77*peak(-.756,.51,.241,.26)
               +158*peak(.55,.34,.237,.258)+95*peak(.73,.59,.21,.22)
               +64*peak(.03,.34,.22,.355);
        const wind=sin(d*12+z*6+t*.71)*14+sin(29*d-10*z+t*.42)*9+5*cos(d*58+6*z+t*.34);
        const rise=(high*(.91+wind*.00665))*(1-.41*Math.exp(-u*15));
        const depth=245+z*170;
        const y=depth-65*sin(Math.pow(u,.77)*2.47)-rise;
        section.push([center+x*(386+94*z),y])
      }
      poly([...section,[1027,474],[48,474]],null,0,paper,true);
      poly(section,row%6===0||row===39?pen:blue,row===39?2.95:row%6===0?1.84:1.27)
    }
    // Re-ink the page blocks beneath the front ridgeline.
    for(const s of [-1,1]){
      C.save();C.translate(center,0);C.scale(s,1);
      path('M0 450Q153 379 504 417L502 424Q165 397 0 461Z',blue,3,blue);
      for(let j=7;j>=0;j--){
        const pts=[];
        for(let k=0;k<=60;k++){
          const u=k/60;
          pts.push([u*(480+j*2),415+5*j-65*sin(u**.77*2.47)])
        }
        poly(pts,j===0?pen:j%2===0?blue:mid,j===0?2.2:1.32);
        if(j===7)poly([[0,450],[0,415]],pen,2)
      }
      poly([[480,375],[495,410],[458,412]],pen,1.44);
      C.restore()
    }
    path('M516 435Q541 451 566 435V485L541 471L516 485Z',blue,1.4,blue);
  }
  let blendInk=solid?0:1,stamp=-1;
  if(solid)preparePrint(true);

  // Carry the phase of the drawing over a same-tab navigation.
  const clockKey='art-time:'+c.closest('[data-post]').dataset.post;
  let t=0,dx=0,goal=0;
  function restorePhase(){
    try{
      const state=JSON.parse(sessionStorage.getItem(clockKey));
      if(Number.isFinite(state?.t)){t=state.t;dx=state.dx||0}
    }catch{}
  }
  restorePhase();
  window.addEventListener('pageshow',event=>{
    if(event.persisted){restorePhase();goal=0;wake(c)}
  });
  window.addEventListener('pagehide',()=>{
    try{sessionStorage.setItem(clockKey,JSON.stringify({t,dx}))}catch{}
  });
  function paint(dt){
    t+=dt;dx=mix(dx,goal,1-Math.exp(-dt*4.5));
    if(solid&&!page)preparePrint();
    const line=!(solid&&images.length===5);
    blendInk=still?+line:damp(blendInk,+line,8,dt);
    if(blendInk>.002&&(t-stamp>.039||!dt)){book(t,dx);stamp=t}
    g.fillStyle=inkPalette().paper;g.fillRect(0,0,w,h);
    if(blendInk<.998){
      g.drawImage(page.canvas,0,0);
      for(let i=0;i<images.length;i++)g.drawImage(images[i],-50+dx*(i+1)*9,0);
    }
    if(blendInk>.002){
      g.globalAlpha=blendInk;g.drawImage(atlas.canvas,0,0);g.globalAlpha=1
    }
    const x=100+((t*20+318)%1390)-125;
    for(let i=0;i<6;i++){
      g.save();
      const sz=8+(i%3)*3,flap=.55+.38*sin(t*3+i*3);
      g.translate(x-i*34+sin(i*7)*21,125-blendInk*41+sin(i*8+.2*t)*18+cos(t*.7+i*21)*9-i*5);
      g.scale(sz,sz*flap);g.lineWidth=.22;g.lineCap='round';g.strokeStyle=night()&&blendInk>.5?'#dbe8ff':'#15243e';
      g.beginPath();g.moveTo(-1,-.55);g.quadraticCurveTo(-.28,-.61,0,.24);g.quadraticCurveTo(.22,-.54,1,-.63);g.stroke();
      g.restore()
    }
    return true
  }
  c.onpointermove=e=>{goal=(e.offsetX/c.clientWidth-.5)*2;wake(c)};
  c.onpointerleave=()=>{goal=0;wake(c)};
  showDrawing(c,paint);
  c.parentElement.classList.add('ready');
}
