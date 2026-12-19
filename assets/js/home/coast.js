// Small coastal pines and two map pins. Geometry is in map coordinates.
// Project once into the same orthographic camera used by the road surface.
nearby($('#road'),async()=>{
  const canvas=$('#grove'),land=canvas.parentElement;
  const buffer=document.createElement('canvas');
  buffer.width=canvas.width;buffer.height=canvas.height;
  const g=buffer.getContext('2d');
  const tilt=.69,theta=24*PI/180,c=cos(theta),s=sin(theta),rise=Math.sqrt(1-tilt*tilt);
  const proj=(x,y,z=0)=>[c*(x-624)+s*(y-468),tilt*(c*(y-468)-s*(x-624))-rise*z];
  for(const [target,x,y] of [['.coastPin',287,106],['.hillPin',1117,218]]){
    const pt=proj(x,y),pin=land.querySelector(target);
    pin.style.left=(50+pt[0]*100/1248)+'%';pin.style.top=(50+pt[1]*100/936)+'%';
  }
  g.translate(canvas.width/2,canvas.height/2);
  let seed=17086;
  const random=()=>((seed=Math.imul(16807,seed)>>>0)%32767)/32767;
  const trees=[
    [431,65,122],[507,112,105],[610,121,130],[790,52,142],[864,91,189],[950,64,130],[1001,61,132],[1109,76,104],
    [470,209,165],[532,259,117],[563,198,165],[635,186,145],[687,265,114],[580,327,92],[723,100,104],
    [402,191,108],[709,197,91],[762,177,136],[882,180,110],
    [248,273,95],[328,401,85],[373,490,107],[429,546,90],[448,638,103],[403,612,78],[443,774,95],[496,838,83],
    [1158,348,144],[1077,416,136],[1122,435,81],[1018,430,127],[811,556,126],[872,554,160],[954,591,130],
    [832,682,119],[1160,627,151],[1092,767,160],[1151,785,124],[986,697,132],[906,806,119],[765,794,143],[804,851,86]
  ].sort((a,b)=>proj(...a.slice(0,2))[1]-proj(...b.slice(0,2))[1]);
  function ellipse(x,y,r,t,fill){
    g.beginPath();g.ellipse(x,y,r,t,0,0,PI*2);g.fillStyle=fill;g.fill()
  }
  for(const [x,y,h] of trees){
    const p=proj(x,y);
    g.save();g.translate(...p);g.rotate(.24);
    const shade=g.createRadialGradient(.16*h,0,0,.18*h,0,h*.6);
    shade.addColorStop(0,'#100b06ca');shade.addColorStop(.51,'#1e160c75');shade.addColorStop(1,'#27190800');
    g.scale(1,.53);ellipse(.18*h,0,.60*h,.61*h,shade);g.restore()
  }
  function trunk(a,b,w,color){
    g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  // Shading and occlusion follow the relative depth of the little boughs.
  let n=0;
  for(const [x,y,h] of trees){
    if(!(++n%9))await new Promise(resolve=>requestAnimationFrame(resolve));
    const r=h*(.26+random()*.10),top=h*.86;
    trunk(proj(x,y),proj(x,y,top),h*.057,'#432712');
    trunk(proj(x-3,y),proj(x-3,y,top),h*.018,'#ecc27d');
    const evergreen=random()>.31,shade=1-random()*.35;
    const boughs=[];
    for(let j=0;j<12;j++){
      const angle=j*2.4,level=j*.08;
      const distance=(1-level)*r*.89;
      const tz=evergreen?(.41+level*.57)*h:(.7+.24*level)*h;
      const tx=x+distance*cos(angle),ty=y+distance*sin(angle);
      trunk(proj(x,y,tz-h*.23),proj(tx,ty,tz),h*.021,'#432915');
      const radius=evergreen?(1-level*.82)*r*.78:r*.66;
      for(let k=0;k<38;k++){
        const a=random()*PI*2,b=random()*2-1,depth=Math.sqrt(1-b*b);
        const dx=depth*cos(a),dy=depth*sin(a),dz=b*.81;
        const px=tx+dx*radius,py=ty+dy*radius,pz=tz+dz*radius;
        const light=bound(.38+.52*(-dx*c-dy*s+dz)+.24*level+.22*random());
        const size=(.10+random()*.21)*radius;
        boughs.push([proj(px,py,pz),tilt*pz+rise*(py*c-px*s),light,size])
      }
    }
    boughs.sort((a,b)=>a[1]-b[1]);
    for(const [[u,v],,t,size] of boughs){
      const strength=shade*(.72+.31*random()),k=evergreen?0:18;
      const val=(a,b)=>Math.floor((a+b*t*t)*strength);
      ellipse(u,v,size,size*.9,'rgb('+val(13,137+k)+','+val(29,132)+','+val(21,29)+')')
    }
  }
  canvas.getContext("2d").drawImage(buffer,0,0)
});


// Draw a topographic plan from a smooth synthetic height field. The driving
// paths used here and in the solid diorama share the SVG's coordinate frame.
nearby($('#road'),()=>{
  const chart=document.createElement('canvas');
  chart.width=1448;chart.height=1086;chart.id='shore';
  document.querySelector('.map').insertBefore(chart,$('.drive'));
  const C=chart.getContext('2d'),{path,poly}=plotter(C);
  const cover=document.createElement('canvas');
  cover.width=1664;cover.height=1200;cover.id='pines';$('#grove').after(cover);
  const tilt=.69,ct=cos(24*PI/180),st=sin(24*PI/180);
  const heights=[],step=13;
  for(let y=0;y<=1120;y+=step){
    const strip=[];
    for(let x=0;x<=1490;x+=step){
      const peak=(p,q,a,b,h)=>h*Math.exp(-(((x-p)/a)**2+((y-q)/b)**2));
      strip.push(peak(1130,730,355,242,198)+peak(773,48,285,321,167)+peak(1629,1071,435,243,128)
        +12*sin(x/63+y/77)+6*cos(x/37-y/48)+8*sin(y/25)+x*.08)
    }
    heights.push(strip)
  }
  const contours=[];
  for(let level=30;level<316;level+=15){
    const p=new Path2D();
    for(let r=1;r<heights.length;r++)for(let k=1;k<heights[0].length;k++){
      const x=(k-1)*step,y=(r-1)*step;
      const h=heights[r-1],j=heights[r];
      const a=h[k-1],b=h[k],c=j[k],d=j[k-1];
      const cuts=[];
      if((a>level)!==(b>level))cuts.push([x+(level-a)/(b-a)*step,y]);
      if((b>level)!==(c>level))cuts.push([x+step,y+(level-b)/(c-b)*step]);
      if((c>level)!==(d>level))cuts.push([x+(level-d)/(c-d)*step,y+step]);
      if((d>level)!==(a>level))cuts.push([x,y+(level-a)/(d-a)*step]);
      for(let i=1;i<cuts.length;i+=2){p.moveTo(...cuts[i-1]);p.lineTo(...cuts[i])}
    }
    contours.push(p)
  }
  const pins=[[517,195,132],[633,190,183],[712,215,130],[830,88,201],[962,71,151],[989,128,120],[407,536,131],
      [395,624,97],[312,335,105],[786,670,159],[856,761,110],[960,591,106],[1021,577,170],[1121,560,145],[1210,721,184],[1145,783,115]];
  function draw(){
    const {pen,paper,blue,light,mid,glint,wash}=inkPalette();
    C.lineCap=C.lineJoin='round';C.fillStyle=paper;C.fillRect(0,0,1448,1086);
    for(const [i,p] of contours.entries())path(p,i%4===0?mid:light,i%4===0?4.8:3.05);
    const edge=y=>208+142*ease((y-220)/356)+31*cos(y*.011)+9*sin(y*.062)+7*cos(y*.12);
    C.beginPath();C.moveTo(-50,-10);
    for(let y=0;y<=1110;y+=7)C.lineTo(edge(y),y);
    C.lineTo(-50,1110);C.fillStyle=wash;C.fill();C.lineWidth=6.3;C.strokeStyle=blue;C.stroke();
    for(let j=1;j<15;j++){
      const pts=[];
      for(let y=0;y<=1110;y+=9)pts.push([edge(y)-j*29+sin(y*.039)*5,y]);
      poly(pts,j%3===1?glint:mid,3.24)
    }
    for(const [w,c] of [[135,pen],[121,paper],[85,light],[73,paper]]){
      for(const d of ['#sea','#pine'])path($(d).getAttribute('d'),c,w)
    }
    const G=cover.getContext('2d'),P=plotter(G);
    G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,1664,1200);G.lineJoin=G.lineCap='round';
    for(const [x,y,h] of pins.sort((a,b)=>a[1]-b[1])){
      const X=(x-724)*1248/1448,Y=(y-543)*1248/1448;
      G.save();G.translate(832+ct*X+st*Y,600+tilt*(ct*Y-st*X));G.scale(h/135,h/135);
      P.circle(0,0,42,null,0,wash,9);P.poly([[0,0],[0,-43]],pen,7);
      for(let i=0;i<3;i++){
        const r=38-i*7,base=-19-i*22;
        P.poly([[-r,base],[0,base-60+i*6],[r,base]],pen,4.5,paper,true);
        P.poly([[0,base],[0,base-60+i*6],[r,base]],pen,3.5,wash,true);
        for(let m=5;m<r-2;m+=8)P.poly([[0,base-m],[m*.65,base]],mid,2.8)
      }
      G.restore()
    }
  }
  draw();let last=night();window.addEventListener('appearance',()=>{if(last!==night()){last=night();draw()}})
});
