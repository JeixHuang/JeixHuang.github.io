/* Visual abstracts. Each shot is a function of film time, including when scrubbed. */
(() => {
  'use strict';
  const films = window.paperFilms ||= {};
  const { PI, sin, cos, exp, sqrt, log } = Math, TAU = 2 * PI;
  const clamp = (v, a=0, b=1) => Math.max(a,Math.min(v,b));
  const mix = (a,b,q) => a+(b-a)*q;
  function ease(t,a,b) {
    const p=clamp((t-a)/(b-a));
    return p*p*(3-2*p);
  }
  const windowed = (t,a,b,c,d) => ease(t,a,b)*ease(t,d,c);
  const samples = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n,i));
  const rgb = c => [1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const blend = (a,b,u) => {
    const end=rgb(b);
    return 'rgb('+rgb(a).map((v,i)=>Math.round(mix(v,end[i],u)))+')';
  };
  const sans = '"Hanken Grotesk", "PingFang SC", sans-serif';
  const math = '"Times New Roman", serif';
  const mono = '"JetBrains Mono", monospace';

  function plate(ctx,s,scriptScale=.64) {
    const [ink,mid,orange,blue,paper]=s.dark ?
      ['#f4f5fa','#a2aabb','#ff965e','#83b5ff','#111317'] :
      ['#17191f','#596372','#ee672d','#3968b5','#ffffff'];
    const tr=(a,b)=>s.zh?b:a;
    function fade(a,draw) {
      if(a<=.001)return;
      ctx.save();ctx.globalAlpha*=a;draw();ctx.restore();
    }
    function line(pts,color=ink,width=1.6,opacity=1,fill=null) {
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha=alpha*opacity;
      ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
      if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}
      ctx.globalAlpha=alpha;
    }
    function dot([x,y],r,color,opacity=1) {
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha=alpha*opacity;
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill();
      ctx.globalAlpha=alpha;
    }
    function label(text,x,y,size=31,color=ink,align='left',face='550 '+size+'px '+sans) {
      ctx.font=face;ctx.textAlign=align;ctx.textBaseline='middle';
      ctx.fillStyle=color;ctx.fillText(text,x,y);
    }
    // Runs in the same equation share a math axis, including scripts.
    function formula(x,y,size,runs,align='center') {
      const tokens=runs.map(r=>{
        const [str,style='',color=ink]=typeof r==='string'?[r]:r;
        const sub=style.includes('_'),sup=style.includes('^');
        const f=(style.includes('r')?'':'italic ')+size*(sub||sup ? scriptScale : 1)+'px '+math;
        ctx.font=f;
        return {str,color,f,w:ctx.measureText(str).width,dy:sub ? .29*size : sup ? -.34*size : 0};
      });
      x-=tokens.reduce((a,r)=>a+r.w,0)*(align==='center' ? .5 : align==='right' ? 1 : 0);
      tokens.forEach(({str,color,f,w,dy})=>{label(str,x,y+dy,size,color,'left',f);x+=w;});
    }
    function gradient(a,b,...colors) {
      const g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
      return g;
    }
    return {ctx,...s,tr,ink,mid,orange,blue,paper,fade,line,dot,label,formula,gradient};
  }

  // Camera looking into +y, z up. The last coordinate gives the local magnification.
  function camera(az,el,ox,oy,lens=2100) {
    const ca=cos(az),sa=sin(az),ce=cos(el),se=sin(el);
    return (x,y,z=0)=>{
      const d=x*sa+y*ca, k=lens/(lens+d*ce-z*se);
      return [ox+(x*ca-y*sa)*k,oy-(d*se+z*ce)*k,k];
    };
  }

  // MindRL poster, "How a flow moves probability density". This is an
  // exact pushforward of N(0,I). Every ring keeps its enclosed mass.
  const rings=54, divisions=112;
  const circle=samples(divisions,q=>[cos(q*TAU),sin(q*TAU)]);
  const dust=Array.from({length:rings+1},()=>[]);
  for(let i=1;i<=219;i++){
    const radius=sqrt(-2*log(i/220)),phi=i*2.39996322973;
    if(radius<=2.48)dust[Math.floor(radius*rings/2.5)].push([radius*cos(phi),radius*sin(phi),i%13]);
  }

  function density(p,t,az,el,flat,caption) {
    const {ctx,tr,ink,mid,orange,blue,paper,material,line,dot,fade,label,formula,gradient}=p;
    const a=1-t*.5, height=132/a*(1-flat), peak=1/(TAU*a);
    const lens=mix(2550,1760,material);
    const project=camera(az,el,0,0,lens);
    const point=(u,v,h)=>project(150*u,109*(a*v+(1-a)*(u*u-1)),h);
    const surface=(u,v)=>point(u,v,height*exp(-.5*(u*u+v*v)));
    // Fit the projected silhouette, not a box round the unwarped Gaussian.
    let l=0,r=0,b=0,top=0;
    for(let j=0;j<=rings;j+=6)for(let i=0;i<divisions;i+=2){
      const [x,y]=surface(2.5*j/rings*circle[i][0],2.5*j/rings*circle[i][1]);
      l=Math.min(l,x);r=Math.max(r,x);top=Math.min(y,top);b=Math.max(y,b);
    }
    const zoom=Math.min(815/(r-l),342/(b-top),1.44);
    const ox=480-zoom*(l+r)/2,oy=261-zoom*(top+b)/2;
    ctx.save();ctx.translate(ox,oy);ctx.scale(zoom,zoom);
    const origin=point(0,0,0),summit=surface(0,0);
    // Sparse registration lines on the untransformed probability plane.
    ctx.save();ctx.beginPath();ctx.rect((32-ox)/zoom,(82-oy)/zoom,896/zoom,367/zoom);ctx.clip();
    ctx.setLineDash([4,7]);
    for(let j=-2;j<=2;j++){
      const v=j*100,span=315*Math.sqrt(1-j*j/7);
      line([project(-span,v),project(span,v)],mid,1.25,j ? .33 : .69);
      line([project(v,-span*.65),project(v,span*.77)],mid,1.25,j ? .33 : .69);
    }
    ctx.restore();
    const floor=radius=>circle.map(([u,v])=>point(radius*u,radius*v,0));
    for(const radius of [1,2])line(floor(radius),blue,1.35,.65);
    let last=null;
    for(let j=rings;j>=0;j--){
      const rad=j*2.5/rings, mass=exp(-.5*rad*rad), h=height*mass;
      const path=circle.map(([u,v])=>point(rad*u,rad*v,h));
      const warm=ease(mass,.04,.85)*(.21+.79*t);
      const tone=blend(blue,orange,warm);
      const strength=(.08+.9*mass)*(.69+.22*material);
      const wash=gradient(path[56],path[0],blend(paper,blue,strength*.74),
        blend(paper,orange,strength*warm*.63),blend(paper,orange,strength*warm));
      line(path,tone,0,1,wash);
      line(path, j%9===0?ink:tone,j%9===0?1.65:1.16,.78);
      if(last)for(let i=0;i<divisions;i+=4){
        line([last[i],path[i]],j%9===0?ink:mid,1.12,.42);
      }
      for(const [u,v,seed] of dust[j]){
        const q=surface(u,v);
        dot(q,(seed%3===0?2.61:1.93)*q[2],seed%4===0?orange:ink,.84);
      }
      last=path;
    }
    fade(caption,()=>{
      dot(summit,9,paper);dot(summit,6,orange);
      const end=[(484-ox)/zoom,(51-oy)/zoom];
      line([summit,[clamp(summit[0],(406-ox)/zoom,end[0]-18),end[1]],end],mid,1.35);
      ctx.setLineDash([3,5]);line([summit,origin],orange,1.3,.74);ctx.setLineDash([]);
    });
    ctx.restore();
    fade(caption,()=>{
      label(tr('Flow density','连续流密度'),42,53,40);
      formula(916,54,41,[['t = ','',mid],[t.toFixed(2),'r',orange]],'right');
      label(tr('Peak','峰值'),500,53,35,mid);
      label(peak.toFixed(3),718,53,39,ink,'right','500 39px '+mono);
      formula(480,484,43,['F',['t','_'],'(u, v)',[' = (','r'],'u',[' , (1 − ','r'],'t',['/2) ','r'],'v',[' + ','r'],
        't',['/2 (','r'],'u',['2','r^'],[' − 1))','r']]);
    });
  }

  // Same two-token example as the poster. P(00)=P(11)=1/2, with no
  // off-diagonal mass. The product of the marginals puts 1/4 on each pair.
  function discrete(p,az,el,parallel,rise,caption) {
    const {ctx,tr,ink,mid,orange,blue,paper,line,fade,label,formula,gradient,material}=p;
    const project=camera(az,el,480,366,3200-720*material);
    const base=(x,y,z=0)=>project(x*196,y*128,z*415);
    const corners=(x,z)=>[[-.33,-.48],[.33,-.48],[.33,.48],[-.33,.48]].map(([a,b])=>base(x+a,b,z));
    ctx.setLineDash([4,6]);
    for(let i=-2;i<=2;i++){
      line([base(i,-.91),base(i,.91)],mid,1.3,.48);
      line([base(-2,i*.42),base(2,i*.42)],mid,1.3,.48);
    }
    ctx.setLineDash([]);
    // Lay the four outcomes on one axis so "01" and "10" stay visible
    // even behind a much larger probability in either neighbouring cell.
    for(const i of (az>0?[3,2,1,0]:[0,1,2,3])) {
      const x=i-1.5,off=i===1||i===2,id=['00','01','10','11'][i];
      const v=(off?parallel*.25:.5-.25*parallel)*rise;
      const foot=corners(x,0),cap=corners(x,v),color=off?orange:blue;
      if(off&&parallel<.01) {
        ctx.setLineDash([5,5]);line(foot,mid,1.5,.65,paper);ctx.setLineDash([]);
      } else {
        const fill=gradient(foot[0],cap[0],blend(paper,color,.05),blend(paper,color,.42+material*.34));
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          if(foot[i][0]>=foot[j][0])continue;
          line([foot[i],foot[j],cap[j],cap[i]],ink,1.7,1,fill);
          for(let n=1;n<14;n++){
            const u=n/14;
            const at=points=>[mix(points[i][0],points[j][0],u),mix(points[i][1],points[j][1],u)];
            line([at(foot),at(cap)],color,1.08,.43);
          }
        }
        line(cap,ink,1.7,1,blend(paper,color,.19+material*.18));
      }
      const [X,Y]=base(x,0,v);
      fade(caption,()=>{
        label(id,X,Y,31,off&&parallel<.1?mid:ink,'center','500 31px '+mono);
        if(v>.001) {
          const lo=Math.min(...cap.map(a=>a[1]));
          const endpoint=parallel===1||parallel===0;
          if(endpoint&&rise===1)label(parallel?'¼':'½',X,lo-23,38,color,'center','500 39px '+math);
        }
      });
    }
    const joint=caption*(p.choice<0?ease(p.t,10.14,9.66):1-parallel);
    fade(joint,()=>{
      label(tr('Autoregressive','自回归'),42,53,40);
      label(tr('Condition on the first token','按前一个词元生成'),914,53,30,mid,'right');
      formula(480,484,44,['P(x',['1','r_'],', x',['2','r_'],[') = ','r'],'P(x',['1','r_'],') P(x',['2','r_'],[' | ','r'],'x',['1','r_'],')']);
    });
    fade(caption*(p.choice<0?ease(p.t,12.05,12.65):parallel),()=>{
      label(tr('Parallel sampling','并行采样'),42,53,40);
      label(tr('CTC = 1 bit  →  smaller blocks','CTC = 1 比特  →  缩小分块'),914,53,30,orange,'right');
      formula(480,484,44,['Q(x',['1','r_'],', x',['2','r_'],[') = ','r'],'P(x',['1','r_'],') P(x',['2','r_'],')']);
    });
  }

  films.mind={
    duration:24, orbit:true, choices:[['Flow','连续流'],['AR','自回归'],['Parallel','并行']],
    draw(ctx,s){
      const p=plate(ctx,s,.74), {t,choice,yaw,pitch,fade}=p;
      const manual=choice>=0, q=t*TAU/24;
      const discreteWeight=manual?+(choice>0):windowed(t,4.85,5.95,17,18.1);
      const transition=manual ? 0 : windowed(t,3.25,4.35,6.1,7.12)+windowed(t,17.0,18.05,19.48,20.37);
      if(discreteWeight<1) {
        const step=manual ? .5+.5*cos(3*q) : ease(t<6?t+24:t,19.65,25.25);
        const bank=manual?(1-cos(3*q))*.19:windowed(t,1,5,16,20)*.58;
        const az=clamp(-.49+.45*sin(2*q)+yaw,-.97,.97);
        const el=clamp(.38+.08*sin(q)+bank+pitch,.19,1.22);
        fade(1-discreteWeight,()=>density(p,step,az,el,discreteWeight,discreteWeight===0 ? ease(transition,.46,0) : 0));
      }
      if(discreteWeight>0) {
        const parallel=manual?+(choice===2):ease(t,10.65,12.05);
        const az=clamp((manual ? .2*sin(3*q) : .22*cos((t-6)*.57))+yaw*.35,-.32,.32);
        const el=clamp(.42+.06*sin(q*3)+pitch,.32,.50);
        const rise=manual?1:windowed(t,5.2,7.47,17.15,18.35);
        fade(discreteWeight,()=>discrete(p,az,el,parallel,rise,ease(transition,.46,0)));
      }
      if(!manual) {
        fade(ease(transition,.54,1),()=>{
          const line=t<8?p.tr('Same reward, different updates','同一个奖励，不同的更新方式'):
            p.tr('A flow needs a path score or a surrogate','连续流需要路径评分或替代量');
          p.label(line,480,53,39,p.ink,'center');
        });
        fade(windowed(t,10.19,10.52,11.72,12.03),()=>{
          p.label(p.tr('What if the tokens are sampled independently?','如果让两个词元各自独立采样？'),480,53,37,p.ink,'center');
        });
      }
    }
  };

  // TIDE (AAAI 2026), Eqs. 2 and 5, Table 1. The waveform illustrates a
  // time-conditioned code, not a recorded activation tensor. Apply TopK
  // exactly: five of the hundred illustrated latent coordinates per row.
  const tideRows=Array.from({length:22},(_,r)=>{
    const q=r/21;
    const values=Array.from({length:100},(_,j)=>{
      const x=j/100;
      const h=(u,s)=>exp(-(((x-u)/s)**2));
      const envelope=.54*h(.17+q*.14,.058)+.89*h(.49+.15*cos(q*4.4),.046)
        +.7*h(.75+.08*sin(q*5),.075)+.12*h(.12,.2);
      const ripples=.35*sin(j*2.45+r*.7)+.21*sin(j*1.24-r*.64)+.31*cos(j*4.45+r*.17);
      return Math.max(.015,.045+envelope*(.71+ripples*.53)+.058*ripples);
    });
    const cutoff=values.slice().sort((a,b)=>b-a)[4];
    return values.map(value=>({value,selected:value>=cutoff}));
  });

  films.tide={
    duration:19,
    draw(ctx,s) {
      const {tr,t,material,fade,line,dot,label,formula,gradient,ink,mid,orange,blue,paper}=plate(ctx,s);
      const focus=windowed(t,4,6.75,12.3,15.2);
      const sparse=windowed(t,8,9.8,16.7,18.9);
      const cut=12+6*ease(t,0,4)-6*ease(t,15.6,19);
      const az=mix(-.39+.105*sin(t*TAU/19),.083*cos(t*.8),focus);
      const el=mix(.50+.042*sin(t*TAU/19),.15,focus);
      const P=camera(az,el,476,302+88*focus,mix(3200,2500,material));
      const w=340+66*focus, depth=170;
      const shift=(cut/21-.5)*2*focus;
      const point=(j,r,v=0)=>P((j/99*2-1)*w,(1-2*r/21+shift)*depth,v*(138+98*focus));
      ctx.setLineDash([3,7]);
      for(const j of [0,20,40,60,80,99])line([point(j,0),point(j,21)],mid,1.2,.55*(1-focus));
      ctx.setLineDash([]);
      const wash=gradient([480,115],[480,438],blend(paper,blue,.42+.23*material),paper);
      for(let r=0;r<22;r++){
        const v=tideRows[r],active=Math.max(0,1-Math.abs(cut-r));
        const alpha=1-focus*(1-active);
        if(alpha<.002)continue;
        const u=sparse*ease(t,8+r*.019,9.1+r*.019);
        const baseline=[point(0,r),point(99,r)];
        const profile=v.map(({value,selected},j)=>point(j,r,value*(selected?1:1-u)));
        const strip=[...profile,baseline[1],baseline[0]];
        fade(alpha,()=>{
          line(strip,ink,0,1-u,paper);
          line(strip,ink,0,.9*(1-u),wash);
          line(profile,ink,1.35,.8*(1-u));
          line(baseline,mid,1.05,.42);
          if(active>0) {
            line(strip,ink,0,active*.21*(1-u),orange);
            line(profile,orange,2.5,active*(1-u));
            line(baseline,ink,1.65,active);
          }
          for(let j=0;j<100;j++){
            const {selected}=v[j],q=profile[j];
            if(!selected) {
              if(focus>.1)line([point(j,r),point(j,r,v[j].value)],mid,1.3,focus*(.62-.4*u));
              continue;
            }
            const emphasis=active*(1-sparse)+sparse;
            if(emphasis<.01)continue;
            line([point(j,r),q],active>.5?orange:blue,1.8+focus*2,emphasis);
            dot(q,3.3+focus*3,active>.5?orange:blue,emphasis);
          }
        });
      }
      const peak=point(99,cut);
      fade(1-focus,()=>{
        line([peak,[peak[0]+25,peak[1]]],orange,1.6);
        dot(peak,4.2,orange);
        formula(peak[0]+37,peak[1]-3,34,[['t','',orange]]);
      });
      const mod=windowed(t,2.22,2.77,7.6,8.12),top=windowed(t,8.12,8.76,16.3,17.2);
      const main=1-ease(t,1.63,2.22)+ease(t,17.2,17.92);
      fade(main,()=>{
        label(tr('Inside a diffusion transformer','扩散 Transformer 内部'),42,53,39);
        label(tr('Denoising steps','去噪时间步'),480,486,30,mid,'center');
      });
      fade(mod,()=>{
        label(tr('Modulate by timestep','按时间步调节激活'),42,53,39);
        formula(480,486,37,['x',['mod','r_'],[' = ','r'],'x',[' (1 + scale(','r'],['t','',orange],[')) + shift(','r'],['t','',orange],[')','r']]);
      });
      fade(top,()=>{
        label(tr('Keep the strongest 5%','保留最强的 5% 特征'),42,53,39);
        formula(480,486,39,['z',[' = TopK(','r'],'ℓ',[')','r']]);
      });
      label(tr('Schematic','示意'),918,53,25,mid,'right');
    }
  };

  // The two matching 2:1 images come from the architecture figure on the
  // project page. Extract only the conditioning edges and decoded example.
  const frames=new WeakMap();
  function crops(image) {
    if(frames.has(image))return frames.get(image);
    function crop(x,y,w) {
      const out=document.createElement('canvas');
      out.width=420;out.height=210;
      out.getContext('2d',{willReadFrequently:x===1080}).drawImage(image,x,y,w,210,0,0,420,210);
      return out;
    }
    const edge=crop(1080,974,418),output=crop(2162,10,420);
    function etching(bg,fg) {
      const layer=document.createElement('canvas');
      layer.width=420;layer.height=210;
      const ctx=layer.getContext('2d'),data=edge.getContext('2d').getImageData(0,0,420,210);
      const back=rgb(bg),front=rgb(fg);
      for(let i=0;i<data.data.length;i+=4){
        const u=clamp(data.data[i]/115);
        for(let c=0;c<3;c++)data.data[i+c]=mix(back[c],front[c],u);
      }
      ctx.putImageData(data,0,0);
      return layer;
    }
    const result={output,light:etching('#ffffff','#17191f'),dark:etching('#111317','#f4f5fa')};
    frames.set(image,result);return result;
  }

  // A gently perspective-projected plane. The cells separate only while
  // the camera pulls back. At rest draw a single crop without tile seams.
  function imagePlane(p,frame,output,turn,count) {
    const {ctx,t,material,mid,ink,orange,blue,line}=p;
    const side=output?1:-1;
    const x0=480+side*turn*231,y0=268;
    const width=mix(700,354,turn);
    const yaw=side*turn*(.39+.1*material+.12*sin(t*.7));
    const pitch=turn*(.4+.09*cos(t*.6)+.06*material);
    const lens=1280-220*material;
    const height=width/2;
    function project(x,y,z=0) {
      const xx=(x-.5)*width,yy=(y-.5)*height;
      const depth=xx*sin(yaw)+z*cos(yaw);
      const k=lens/(lens+depth*cos(pitch)+yy*sin(pitch));
      return [x0+(xx*cos(yaw)-z*sin(yaw))*k,y0+(yy*cos(pitch)-depth*sin(pitch))*k];
    }
    if(turn<.001) {
      ctx.drawImage(frame,x0-width/2,y0-height/2,width,height);return;
    }
    // Patch count is a visual grouping, independent of the tokenizer's vocabulary.
    const cols=14,rows=7;
    for(let j=0;j<=rows;j++)line([project(0,j/rows),project(1,j/rows)],mid,1.2,turn*.37);
    for(let i=0;i<=cols;i++)line([project(i/cols,0),project(i/cols,1)],mid,1.2,turn*.37);
    const order=output?1:-1;
    for(let n=0;n<cols*rows;n++) {
      const i=order===1?n:cols*rows-1-n;
      const q=output?ease(count,i-6,i):1;
      if(!q)continue;
      const x=(i%cols+.5)/cols,y=(Math.floor(i/cols)+.5)/rows;
      const depth=turn*(output?(1-q)*-105:10*sin(9*x-2*t+y*4));
      const [cx,cy]=project(x,y,depth);
      const w=(1.036-.148*turn)/cols,h=(1.036-.148*turn)/rows;
      const [ux,uy]=project(x+w,y,depth),[vx,vy]=project(x,y+h,depth);
      const lift=(1-q)*(1+.19*material);
      ctx.save();
      ctx.globalAlpha*=.4+.6*q;
      ctx.transform(ux-cx,uy-cy,vx-cx,vy-cy,cx-lift*114,cy-lift*56);
      ctx.rotate(.25*lift);
      ctx.drawImage(frame,(x-.5/cols)*420,(y-.5/rows)*210,420/cols,210/rows,-.5,-.5,1,1);
      ctx.restore();
      if(q<1)line([project(x,y),[cx-lift*114,cy-lift*56]],orange,1.4,.36);
    }
    const outline=[[0,0],[1,0],[1,1],[0,1],[0,0]].map(([x,y])=>project(x,y));
    line(outline,output?ink:blue,1.55,.65*turn);
  }

  films.lumina={
    duration:20,src:'/assets/projects/lumina-mgpt-2-architecture.png',
    draw(ctx,s){
      const p=plate(ctx,s);
      const {tr,t,dark,image,ink,blue,mid,orange,label,formula,line,dot,fade}=p;
      const overview=windowed(t,2.67,5.69,12.7,15.67);
      const generating=windowed(t,5.4,6.08,12.3,12.96);
      const caption=windowed(t,4.15,4.91,13.03,13.86);
      const wipe=ease(t<3?t+20:t,17.55,22.45);
      const progress=clamp((t-5.74)/6.44);
      if(!image) {
        label(tr('Text + reference → image','文字 + 参考图 → 生成图像'),480,264,40,ink,'center');
        return;
      }
      const pair=crops(image),edge=dark?pair.dark:pair.light;
      if(overview<.001) {
        ctx.drawImage(edge,130,93,700,350);
        const cut=130+700*wipe;
        ctx.save();ctx.beginPath();ctx.rect(cut,93,830-cut,350);ctx.clip();
        ctx.drawImage(pair.output,130,93,700,350);ctx.restore();
        fade(ease(wipe,0,.035)*ease(wipe,1,.965),()=>{
          line([[cut,88],[cut,449]],orange,2.4);dot([cut,88],4.3,orange);dot([cut,449],4.3,orange);
        });
        // Register the corners of the pair without enclosing the picture.
        for(const x of [130,830])for(const y of [93,443]){
          const dx=x===130?-1:1,dy=y===93?-1:1;
          line([[x-13*dx,y+7*dy],[x+7*dx,y+7*dy],[x+7*dx,y-13*dy]],ink,1.6);
        }
      } else {
        fade(ease(t,13.71,12.5),()=>imagePlane(p,edge,false,overview,0));
        fade(ease(t,4.11,5.62),()=>imagePlane(p,pair.output,true,overview,progress*103-6));
        fade(generating,()=>{
          const trajectory=u=>[391+175*u,263-42*sin(PI*u)+12*sin(2*PI*u)];
          line(samples(32,trajectory),mid,1.4,.61);
          for(let i=0;i<8;i++) {
            const u=(i/8+t*.68)%1;
            dot(trajectory(u),u<.5?3.2:4.6,u<.5?blue:orange,sin(PI*u));
          }
        });
      }
      fade(ease(caption,.46,0),()=>{
        label(tr('From edges to an image','从边缘到图像'),480,48,38,ink,'center');
        label(tr('“Beaver with glasses enjoying whiskey in cozy room.”','“一只戴眼镜的河狸在温馨的房间里品着威士忌。”'),480,490,30,mid,'center');
      });
      fade(ease(caption,.54,1),()=>{
        label(tr('Text + reference','文字 + 参考图'),238,56,35,blue,'center');
        label(tr('Image tokens','图像词元'),708,56,35,ink,'center');
        formula(480,482,38,['p(x',['i','_'],[' | ','r'],'x',['<i','_'],[tr(', text, edges)',', 文字, 边缘图)'),'r']]);
      });
    }
  };

})();
