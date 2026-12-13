// A sectional drawing. Main dimensions are in the 1536 × 1024 hand plane.
// Rear faces, bearings, shaft and cable looms share an oblique projection.
const anatomy=(()=>{
  const rig=$('.rig'),stage=$('#stage'),sheet=$('#anatomy'),rotor=$('#caliper');
  const g=sheet.getContext('2d'),dial=rotor.getContext('2d');
  const tau=PI*2;
  let deep,blue,sky,paper,soft,accent,ink,small;
  function stroke(path,color=deep,w=1.85,fill=''){
    g.beginPath();const p=typeof path==='string'?new Path2D(path):path;
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(color){g.lineWidth=w;g.strokeStyle=color;g.stroke(p)}
  }
  function line(x,y,x2,y2,col=deep,weight=1.4){
    g.strokeStyle=col;g.lineWidth=weight;
    g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()
  }
  function ellipse(x,y,w,h,col=deep,weight=1.6,fill='',a=0,b=tau){
    const p=new Path2D();p.ellipse(x,y,w,h,0,a,b);stroke(p,col,weight,fill)
  }
  function pin(x,y,r,k=1){
    g.save();g.translate(x,y);g.scale(1,k);
    for(const [s,col,border,width] of [[1,paper,ink,2.4],[.88,soft,deep,1.4],[.73,paper,blue,2],[.56,paper,deep,1.45],[.27,soft,ink,1.3],[.13,blue,blue,1]]){
      ellipse(0,0,r*s,r*s,border,width,col)
    }
    for(let i=0;i<40;i+=small?4:1){
      const t=tau*i/40,u=cos(t),v=sin(t);
      line(u*r*.78,v*r*.78,u*r*.89,v*r*.89,blue,1)
    }
    line(-r*1.4,0,r*1.4,0,sky,1.3);line(0,-r*1.4,0,r*1.4,sky,1.3);
    g.restore()
  }
  function gear(x,y,a,b,n,col){
    const path=new Path2D();
    for(let i=0;i<n;i++)for(let k=0;k<4;k++){
      const t=(i+[0,.16,.55,.72][k])*tau/n,f=k===0||k===3?1:.94;
      path.lineTo(x+cos(t)*a*f,y+sin(t)*b*f)
    }
    path.closePath();stroke(path,col,1.85)
  }
  function cylindrical(x1,x2,a,b,col,clear=false){
    const path=new Path2D();path.moveTo(x1,-b);path.lineTo(x2,-b);
    path.ellipse(x2,0,a,b,0,-PI/2,PI/2);path.lineTo(x1,b);
    path.ellipse(x1,0,a,b,0,PI/2,PI*1.5);path.closePath();
    stroke(path,col,1.8,clear?'':paper);
    ellipse(x1,0,a,b,sky,1.1,'',PI*.5,PI*1.5);
    for(let i=-11;i<13;i+=small?3:1){
      const t=PI*i/26,y=b*sin(t),x=-a*cos(t);
      if(i%4===0||i>=7)line(x1+x,y,x2+x,y,clear?sky:deep,i>=8?1.05:.64)
    }
    ellipse(x2,0,a,b,col,1.9,clear?'':paper);
  }
  function draft(){
    const dark=night();
    [ink,deep,blue,sky,paper,soft,accent]=dark?
    ['#e6eeff','#9fbbf2','#79a5ff','#5472a5','#16181c','#233759','#ffa774']:
    ['#172b4a','#27416f','#164cba','#849fcd','#fbfaf7','#dfebfd','#e34c23'];
    const scale=sheet.width/1536;
    g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,1536,1024);
    g.lineJoin='round';g.lineCap='round';
    // Index finger, wrist tendons and three bent digits.
    const bones=[
      'M24 266C34 247 129 248 149 249L327 246Q368 250 381 267L510 302C547 309 574 261 642 272L824 313L1089 377 1127 567 940 598 646 456 366 339 280 316 128 310Q39 316 24 266Z',
      'M695 479L577 586Q510 644 525 687Q546 726 607 673L804 572',
      'M323 534L362 711 418 730Q485 762 473 824Q440 834 373 756L321 717',
      'M552 370L324 448 203 640 174 808Q245 816 256 696L400 513 598 454',
      'M659 398L413 505 306 717Q295 747 343 843Q371 937 399 865L393 781 419 679 490 537 698 491'
    ];
    for(const d of bones)stroke(d,deep,2.2,paper);
    const shells=[
      'M29 274Q92 250 168 260Q186 319 230 321Q287 329 293 278Q301 242 348 256',
      'M363 277C419 282 501 338 541 329Q561 279 623 286L763 323',
      'M337 466L571 360Q615 350 661 316C775 294 974 316 1072 369Q1023 336 962 390Q930 423 854 394Q774 355 715 408Q688 427 669 390Q618 301 551 406L394 480',
      'M390 522Q458 411 680 389L664 437Q614 446 602 480Q590 510 478 544Q451 474 390 522Z',
      'M694 468Q716 397 836 435Q1005 465 998 548C980 637 843 564 760 534Q662 512 694 468Z',
      'M314 470C269 538 211 614 210 650Q237 615 280 616L341 546M207 666Q268 722 181 809',
      'M386 550Q308 647 309 726L362 694 411 584Z M312 753Q390 774 392 841L367 895',
      'M697 403Q745 360 820 369L919 399 1017 361Q1124 370 1126 497L990 551Q955 459 812 420L671 419'
    ];
    for(const d of shells)stroke(d,ink,2.1,paper);
    stroke('M419 286Q505 308 555 283M794 562Q847 604 920 598',deep,2.1);
    // Fine cable runs between knuckles and wrist.
    for(let i=0;i<7;i+=small?3:1){
      const dy=i*3.6;
      stroke('M360 '+(302+dy)+'Q590 '+(392+dy)+' 740 '+(402+dy)+'T1068 '+(485+dy),i===0?blue:sky,i===0?2:1.1);
      stroke('M460 '+(515+dy)+'C630 '+(416+dy)+' 788 '+(354+dy)+' 1000 '+(488+dy),i===3?deep:sky,1.25)
    }
    for(const a of [[153,290,25],[330,305,40],[608,332,44],[357,484,42],[243,661,33],[615,625,35],[659,451,48],[431,548,42],[345,741,35],[922,493,69,.91]])pin(...a);
    for(const a of [[905,382,10],[962,566,9],[703,388,8],[990,391,7]])ellipse(...a,a[2],blue,2);
    g.save();g.translate(1088,505);g.rotate(.086);g.transform(1,0,-.11,1,0,0);
    // Transparent reference circles and a light construction grid.
    g.save();g.setLineDash([6,9]);
    for(const r of [141,188])ellipse(0,0,r*.49,r,sky,1.2);
    line(-145,0,534,0,blue,1.25);line(0,-221,0,252,sky,1.2);
    line(-118,-119,538,-147,sky,1.3);line(-128,124,533,158,sky,1.3);
    line(245,-208,245,215,sky,1.14);g.restore();
    // Hollow drive, exposed shaft and spline.
    cylindrical(-52,9,54,119,deep);cylindrical(12,34,53,118,ink);
    ellipse(35,0,49,110,blue,1.8);gear(35,0,46,104,41,deep);
    ellipse(35,0,39,88,deep,1.8,soft);
    cylindrical(35,106,31,73,blue);
    cylindrical(107,125,51,112,ink);gear(126,0,49,109,48,blue);
    ellipse(126,0,43,96,blue,2.1);ellipse(126,0,34,77,deep,1.6,paper);
    cylindrical(128,280,23,53,deep);
    for(const k of [141,154,174,198,233])ellipse(k,0,23,53,blue,1.15,'',.5*PI,1.5*PI);
    cylindrical(261,283,41,94,ink);gear(284,0,40,90,34,deep);
    for(let i=0;i<10;i++){
      const t=i*tau/10;
      ellipse(284+cos(t)*32,sin(t)*73,2.5,5,blue,1.4,soft)
    }
    cylindrical(282,548,24,54,blue);
    // Bowden cables and a tapered, transparent outer housing.
    for(let j of [-1,1])for(let i=0;i<7;i+=small?3:1){
      const z=j*(65+i*5);
      stroke('M135 '+z+'C182 '+z+' 252 '+(z*1.51)+' 343 '+(z*.92)+'S490 '+z+' 590 '+(1.19*z),i===1?blue:deep,i===1?2:1);
    }
    g.save();g.globalAlpha=.82;
    for(const i of [48,69,89,110,207,306,372,432,491]){
      const h=116+Math.max(0,i-102)*.129;
      ellipse(i,0,h*.434,h,i===48?ink:blue,i===48?2.45:1.02)
    }
    for(let i=0;i<24;i+=small?2:1){
      const t=i*PI/12,sy=sin(t);
      stroke('M'+(56+48*cos(t))+' '+(115*sy)+' Q259 '+(119*sy)+' 553 '+(185*sy),i%6===0?deep:sky,i%6===0?2.65:.95)
    }
    g.restore();
    g.setLineDash([2,7]);ellipse(188,0,87,179,blue,1.4);g.setLineDash([]);
    // The protractor describes the motion of the cuff.
    for(let i=0;i<=72;i++){
      const t=i*PI/36,L=i%6===0?11:4;
      if(sin(t)>-.57&&cos(t)<.89)continue;
      line(188+cos(t)*89,sin(t)*183,188+cos(t)*(89+L*.49),sin(t)*(183+L),blue,1.25)
    }
    g.restore()
  }
  let angle=0,aim=null,cut=still?.541:.07,old=-5,lastTime=-1;
  function motion(t){
    // Project rotating points around the cross-section of the actuator.
    dial.clearRect(0,0,720,545);dial.save();dial.scale(1.25,1.25);
    dial.translate(128,217);dial.rotate(.086);dial.transform(1,0,-.11,1,0,0);
    dial.strokeStyle=blue;
    for(const [x,r,d] of [[188,179,1],[126,107,-1.42],[285,94,1.5]]){
      const u=d*t+(x===188?4.5:1);
      dial.beginPath();dial.ellipse(x,0,r*.483,r,0,u-.69,u);dial.lineWidth=x===188?2.35:3.1;dial.stroke();
      dial.fillStyle=x===188?accent:blue;dial.beginPath();
      dial.arc(x+cos(u)*r*.483,sin(u)*r,x===188?5.5:3.9,0,tau);dial.fill()
    }
    dial.restore()
  }
  function advance(dt,f,time){
    const idle=.536+.012*sin(time*.84);
    const goal=solid?1.18:aim===null?mix(.083,idle,smoother((f-.06)/.772)):aim;
    cut=still?(solid?1.18:.536):damp(cut,goal,7.8,dt);
    if(Math.abs(cut-old)>.00086){
      rig.style.setProperty('--cut',(cut*100).toFixed(2)+'%');old=cut
    }
    if(cut<.995&&(time-lastTime>.029||still)){
      angle+=dt===0?0:Math.min(.052,time-lastTime)*.59;lastTime=time;motion(angle)
    }
  }
  stage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||e.buttons||still)return;
    const b=rig.getBoundingClientRect();
    aim=bound((e.clientX-b.x)/b.width-.04,.02,1.04)
  });
  stage.addEventListener('pointerleave',()=>{aim=null});
  stage.addEventListener('pointerdown',()=>{aim=null});
  window.addEventListener('appearance',()=>{draft();motion(angle);if(still)aim=null});
  function fitPaper(){
    const css=sheet.clientWidth;
    small=css<465;
    const width=Math.round(bound(css*devicePixelRatio*1.14,456,1920)/3)*3;
    if(sheet.width!==width) {sheet.width=width;sheet.height=width*2/3}
    draft();motion(angle)
  }
  fitPaper();new ResizeObserver(fitPaper).observe(sheet);
  return {advance}
})();
