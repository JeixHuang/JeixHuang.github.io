/* Original vector plates. All dimensions in the same 320 × 148 projection. */
(() => {
  'use strict';
  const ink='#193f8b', blue='#2356da', pale='#b0c5ec', paper='#fbfaf7', ice='#edf3ff', vermilion='#ef5321';
  const round = n => +n.toFixed(1);
  const times = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const path = (d, stroke=ink, w=.92, fill='none', extra='') =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" ${extra}/>`;
  const oval = (x,y,a,b,fill='none',stroke=ink,w=.85) =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot = (x,y,r,fill=blue,stroke='none',w=1) => oval(x,y,r,r,fill,stroke,w);
  const poly = (pts,fill=paper,stroke=ink,w=.9) => path('M'+pts.join('L')+'Z',stroke,w,fill);
  const group = (transform,gfx) => `<g transform="${transform}">${gfx}</g>`;
  const move = (x,y,gfx) => group(`translate(${x} ${y})`,gfx);
  const animate = (key,gfx,duration=4,delay=0,origin='0 0') =>
    gfx && `<g class="wp-motion wp-${key}" style="--wp-key:folio-${key};--wp-time:${duration}s;--wp-delay:${delay}s;transform-origin:${origin}">${gfx}</g>`;
  const dashed = (d,c='#7399db',w=.8) => path(d,c,w,'none','stroke-dasharray="2 4"');
  const shade = (x,y,w,h) => oval(x,y,w,h,'#20469113','none');
  const grid = (pt,n,m) => times(n+1,i=>path('M'+pt(i,0)+'L'+pt(i,m),pale,.55))
    +times(m+1,j=>path('M'+pt(0,j)+'L'+pt(n,j),pale,.55));
  function swe(){
    const p=(i,j,h=0)=>[round(20+i*14+j*8),round(94-i*2.3+j*6-h)];
    let image=grid((i,j)=>p(i,j-1),16,10)
      +dashed('M16 6Q69 3 96 36T241 28')
      +path('M12 8v86'+times(9,i=>`M${i%2?10:8} ${8+i*10.75}H15`),blue,.72);
    for(let i=15;i>=0;i--){
      const h=23+63*Math.exp(-i*.36)+Math.sin(i*.74)*3;
      const a=p(i,0),b=p(i,3),c=p(i+.52,3),A=p(i,0,h),B=p(i,3,h),C=p(i+.52,3,h),D=p(i+.52,0,h);
      image+=poly([a,p(i+1.4,0),p(i+1.6,3),b],'#2449901e','none')
        +animate('fall',
          poly([a,b,B,A],i?'#fbfcff':'#326bfe')+
          poly([b,c,C,B],i?'#d4e3ff':'#133dae')+
          poly([A,B,C,D],i?'#e7efff':'#84adff')+
          (!i?times(6,j=>path('M'+p(i+.07*j+.05,3,h)+'L'+p(i+.07*j+.05,3),'#97c7ff',.34)):
            path('M'+p(i,2.53,h-4)+'L'+p(i,2.53,3),pale,.63)),
          4.3,i*.059,a.map(n=>n+'px').join(' '));
    }
    const key = `<g stroke="#193e99" stroke-width="1">
      <rect x="-8" y="20" width="111" height="44" rx="7" fill="#2c449523" stroke="none"/>
      <rect x="-10" y="16" width="110" height="45" rx="7" fill="#c1d3f6"/>
      <rect x="-8" y="13" width="109" height="45" rx="7" fill="#f4f8ff"/>
      <rect x="-6" y="11" width="105" height="43" rx="6" fill="#8caaf2"/>
      <rect x="-4" y="8" width="104" height="43" rx="6" fill="#183ca8"/>
      <path d="M-4 12L6 1v34L-4 47Z" fill="#4a7bef"/>
      <path d="M-2 48l9-15h98l-6 14q-2 5-8 5H3Q0 52-2 48Z" fill="#153aa9"/>
      <rect x="5" width="101" height="38" rx="6" fill="#2459ee"/>
      <path d="M9 3H101M8 5v28" stroke="#97baff" stroke-width=".86"/>
      <path d="M24 28V19H18L30 9L41 19H35V28Z" fill="none" stroke="white" stroke-width="1.5"/>
      <text x="47" y="25" font-family="DM Sans, Arial, sans-serif" font-size="17" stroke="none" fill="white">Shift</text>
      </g>`;
    return image+animate('press',group('translate(119 92) matrix(1 -.164 .85 .73 0 0)',key),4.3);
  }

  function mind(id){
    const pos=(i,j)=>{
      const u=i/30,v=j/18;
      const rise=Math.exp(-((u-.74)**2*32+(v-.43)**2*11));
      const z=13*Math.sin(8*u-2*v)*Math.cos(4*v-3*u)-33*rise;
      return [round(12+i*7.83+j*3.4),round(82+j*3.04-i*1.06+z)];
    };
    let mesh='';
    for(let j=0;j<18;j++){
      const rows=Array.from({length:31},(_,i)=>pos(i,j));
      const next=Array.from({length:31},(_,i)=>pos(i,j+1));
      mesh+=poly([...rows,...next.slice().reverse()], j>11?'#f1f5ff':'#fbfcff',ink,.68);
      mesh+=path(times(31,i=>'M'+rows[i]+'L'+next[i]),ink,.68);
    }
    const ball=dot(0,0,20,`url(#${id}-r)`)+group('rotate(-11)',times(5,i=>
      oval(0,0,2.7+i*3.5,20,'none','#ffdcb6a0',.6)+oval(0,0,20,2.7+i*3.5,'none','#ffdcb6a0',.6)))
      +group('rotate(-25)',oval(-3,-12,3.5,2.3,'#fff8df','none'));
    return `<defs><radialGradient id="${id}-r" cx=".31" cy=".23" r=".78">
      <stop stop-color="#ffce8c"/><stop offset=".28" stop-color="#ff6224"/>
      <stop offset=".75" stop-color="#e33408"/><stop offset="1" stop-color="#a42303"/>
    </radialGradient><radialGradient id="${id}-s"><stop stop-color="#f64b1f" stop-opacity=".65"/>
      <stop offset="1" stop-color="#ff7943" stop-opacity="0"/></radialGradient></defs>`
      +dashed('M32 26H289')+path('M32 22v8M289 22v8',blue,.8)
      +mesh+animate('shadow',oval(211,61,52,24,`url(#${id}-s)`,'none'),6)
      +animate('reward',dashed('M211 41V62',vermilion)+move(211,26,ball),6);
  }

  const birds = (x,y) => move(x,y,times(3,i=>group(['','translate(20 -7) scale(.71)','translate(33 4) scale(.55)'][i],
    path('M0 0Q5 -2 9 4Q11 -3 18 -3',ink,1.65))));
  // Each ridge is a stack of engraved contour lines. The first contour
  // occludes the ranges further back, just like the leaves of the book.
  function ridge(d,base,count,dy,color,fill){
    return path(d+base,color,1.1,fill)+times(count,i=>move(0,(i+1)*dy,
      path(d,color,i%4===2?.89:.55,'none','opacity="'+round(.9-.58*i/count)+'"')));
  }
  function blog(id){
    const bank='M35 74C77 58 119 68 154 88C188 66 232 51 257 58L289 96C247 94 198 114 168 128C117 109 79 105 41 115Z';
    const leaf='M153 79C177 57 219 39 246 42Q262 64 281 84C237 79 188 104 168 119C120 94 82 92 45 102L37 55Q104 40 153 79Z';
    const spread=move(0,4,path(bank,ink,1.35,'#2857bf'))
      +times(6,i=>move(0,2-i*1.72,path(bank,'#3656a0',.68,i%2?paper:ice)))
      +path(leaf,ink,1.26,paper)
      +'<g class="plate-solid">'+path(leaf,'none',0,'url(#'+id+'-crease)')+'</g>'
      +path('M153 79Q158 99 168 119M157 84Q199 49 246 47',blue,.85)
      +'<g class="folio-copy">'+times(8,i=>move(i*2.55,i*2.94,path(
        `M${169+(i%3)*4} 84q34 -24 ${70-i*.95} -27`,blue,.77)))+'</g>'
      +path('M178 113Q183 125 193 135L195 127L205 128Q195 117 192 107Z',vermilion,.7,vermilion);
    const mountains=ridge('M48 57C76 57 79 29 98 38S119 30 137 29C156 28 157 44 170 44S190 31 204 38S217 49 244 51',
      'V72H48Z',5,2.7,'#86a9de','#f1f6ff')
      +ridge('M46 62C76 60 81 45 98 43C119 41 121 22 140 19C150 21 152 36 171 43S201 50 211 65',
        'V81H46Z',8,2.45,'#2c64bd',paper)
      +times(8,i=>path(`M140 19C${133+i*2} 24 ${140+i} 39 ${112+i*9} 59`,'#739cde',.54))
      +ridge('M67 71C88 68 98 46 115 48C133 50 141 68 157 62S182 46 196 49S220 59 242 58',
        'V78H67Z',5,2.65,blue,'#e5efff');
    return `<defs><linearGradient id="${id}-crease" x2=".96" y2="-.26">
      <stop stop-color="#d6e8ff"/><stop offset=".41" stop-color="#fcfdff"/>
      <stop offset=".475" stop-color="#9dbbea"/><stop offset=".59" stop-color="#e6efff"/>
      <stop offset=".86" stop-color="#fffefa"/><stop offset="1" stop-color="#bfd9ff"/>
    </linearGradient></defs>`
      +shade(165,115,116,14)+dot(189,34,14,vermilion)
      +'<g class="folio-birds">'+birds(217,27)+birds(64,28)+'</g><g class="folio-hills">'+mountains+'</g>'+spread
      +path('M166 115C136 84 96 78 58 82Q62 65 57 46C92 43 134 53 153 80Z',ink,1,ice)
      +times(9,i=>path(`M60 ${50+i*3.36}Q${109-i*.5} ${49+i*3.2} ${149+i*1.32} ${78+i*3.66}`,blue,.61))
      +path('M192 97Q216 83 243 78L261 78Q270 78 270 68V46H304',vermilion,1.28,'none','class="margin-trace" pathLength="1"')
      +dot(246,77,2.65,vermilion,paper,.8)
      +'<g class="folio-pen">'+path('M0 0L-3.6 -13L-2 -41Q0 -48 2 -41L3.6 -13Z',ink,1.1,blue)
      +path('M0 0L-3.6 -13H3.6Z',ink,1,vermilion)+path('M-1 -17V-38M-3 -16H3',paper,1.2)+'</g>';
  }

  const cube=(x,y,r,c=blue)=>move(x,y,
    poly([[0,0],[-r,-r*.4],[-r,-r*1.4],[0,-r]],c)
    +poly([[0,0],[r,-r*.4],[r,-r*1.4],[0,-r]],ice)
    +poly([[0,-r],[-r,-r*1.4],[0,-r*1.8],[r,-r*1.4]],paper));
  // The relief, shore, roads and vehicle share one oblique projection.
  function dial(id){
    const roads=['M723 1140L725 759C725 602 675 547 557 435S280 210 363 -65',
      'M723 1140L725 759C725 606 760 585 851 488S1200 250 1520 236'];
    const map='matrix(.152 -.029 .056 .075 19.5 52)';
    const shore='M201 -51C219 52 110 69 130 162S245 267 215 373C190 474 335 458 335 623S204 760 241 878S326 1010 276 1173';
    const sea=shore+'H-35V-51Z';
    const relief=(x,y,rx,ry,angle)=>group(`translate(${x} ${y}) rotate(${angle}) scale(${rx} ${ry})`,
      times(rx<.6?9:13,n=>{
        const k=1-n*(rx<.6?.103:.071);
        const line='M0 -268C212 -285 220 -190 371 -85C475 9 286 157 143 194C24 226 -34 167 -177 193C-409 239 -419 41 -289 -92S-154 -262 0 -268Z';
        const shape=`translate(${n*3} ${-n*4}) scale(${k})`;
        return group(shape,'<g class="plate-solid">'+path(line,'none',0,n===0?'#b4d1ff80':n%3?'#dae9ff28':'url(#'+id+'-slope)')+'</g>'
          +path(line,n%4?'#86aae0':'#4476ca',round((n%4?5.25:7)/k)));
      }));
    const surf='<g class="dial-surf">'+times(7,i=>move(-19-i*44,0,path(shore,i%2?'#709eca':'#3978d6',5,
      'none','stroke-dasharray="98 35 133 50"')))+'</g>';
    const box='<rect width="1448" height="1086" rx="66"/>';
    const pine=(x,y,r)=>move(x,y,group('scale('+r+')',shade(1,0,9,2.4)+'<g class="plate-solid">'+path('M-4 1Q14 0 18 -4Q4 -7 -4 1Z','none',0,'#4173be40')+'</g>'+path('M0 0V-8',ink,1.65)+
      times(3,i=>move(0,-i*5.6,poly([[-8+i*1.3,-5],[0,-18+i],[8-i*1.3,-5]],i===2?paper:ice)
        +path('M0 -17l'+(7-i)+' 12H0Z',blue,.48,'#a3c1fc')))));
    const pins=[[79,51],[230,37]].map(([x,y],i)=>move(x,y,
      '<g class="dial-pin" data-stop="'+i+'">'+oval(0,0,8,3,paper,'currentColor',1.4)
      +path('M0 -19V-1','currentColor',2.4)+dot(0,-21,8,'currentColor',paper,1.2)
      +dot(-2,-24,2,'#fffd')+'</g>')).join('');
    return `<defs>
      <clipPath id="${id}-coast">${box}</clipPath>
      <linearGradient id="${id}-edge" x2=".91" y2=".45"><stop stop-color="#7d9fdc"/><stop offset=".43" stop-color="#c7dcff"/><stop offset="1" stop-color="#5586d8"/></linearGradient>
      <linearGradient id="${id}-slope" x2=".87" y2=".44"><stop stop-color="#f8fbff" stop-opacity=".46"/><stop offset="1" stop-color="#4f83da" stop-opacity=".19"/></linearGradient>
      <linearGradient id="${id}-water" x2=".81" y2=".37"><stop stop-color="#64aaff"/><stop offset="1" stop-color="#daefff"/></linearGradient>
      <linearGradient id="${id}-car" x2="0" y2="1"><stop stop-color="#7fadff"/><stop offset=".28" stop-color="#fff"/><stop offset=".76" stop-color="#f5f3f2"/><stop offset="1" stop-color="#69829d"/></linearGradient>
      </defs>`
      +move(0,9,group(map,'<g fill="#2048881c">'+box+'</g>'))
      +move(0,5,group(map,'<g fill="#d9e5ff" stroke="'+ink+'" stroke-width="9">'+box+'</g><g class="plate-solid" fill="url(#'+id+'-edge)">'+box+'</g>'))
      +group(map,'<g fill="'+paper+'" stroke="'+ink+'" stroke-width="10">'+box+'</g><g clip-path="url(#'+id+'-coast)">'
        +relief(1178,810,1.31,1.4,-23)+relief(842,17,1.08,1.27,7)+relief(474,752,.48,1.58,-8)
        +path(sea,blue,8,ice)+'<g class="plate-solid">'+path(sea,blue,8,'url(#'+id+'-water)')+'</g>'
        +times(7,i=>move(-5-i*44,0,path(shore,i%2?'#82abde':'#a3c6f4',4.2)))+surf
        +[ [126,ink],[112,paper],[87,'#9bb9ec'],[76,'#f4f8ff'] ].map(([w,c])=>path(roads.join(''),c,w)).join('')
        +roads.map((d,i)=>path(d,blue,11,'none',`class="dial-track" data-track="${i}" stroke-dasharray="16 25"`)).join('')
        +'<path class="dial-glow" fill="none" stroke="#fe712c3b" stroke-width="38"/><path class="dial-trail" fill="none" stroke="#f14c16" stroke-width="16"/>'
        +`<g class="dial-car" transform="translate(724 860) rotate(-90) scale(2.35)">
          <rect x="-31" y="-9" width="63" height="30" rx="8" fill="#090806" opacity=".46"/>
          <path d="M-25 -14Q-34 -13 -34 -8L-34 8Q-34 13 -26 14L24 14Q33 14 34 7V-7Q33 -14 24 -14Z" fill="url(#${id}-car)" stroke="#112746" stroke-width="3.4"/>
          <rect x="11" y="-18" width="4" height="36" rx="2" fill="#152437"/>
          <path d="M-24 -9L-16 -11H14Q23 0 14 11H-16L-24 9Z" fill="#152437"/>
          <rect x="-14" y="-9" width="21" height="18" rx="3" fill="#619fff"/>
          <path d="M-33 -11v6m0 9v7" stroke="#ff4510" stroke-width="4"/>
          <path d="M32 8v-16" stroke="white" stroke-width="3"/>
        </g></g>`)
      +'<g>'+pine(116,47,.86)+pine(133,49,1.26)+pine(158,42,.88)
        +pine(232,84,.99)+pine(256,78,1.17)+pine(272,82,.83)+pine(123,102,.83)+'</g>'+pins;
  }
  function omni(){
    const sensor=times(3,i=>group(`rotate(${i*60} 158 69)`,oval(158,69,55,21,'none',blue,.85)));
    return grid((i,j)=>[23+i*12+j*11,93-i*3.6+j*5.6],14,9)
      +dashed('M158 4V127M30 46L285 105M271 28L48 125')
      +poly([[50,76],[158,19],[267,62],[158,99]],'#d8e5ff66',blue,.68)
      +'<g class="omni-rings">'+sensor+'</g>'
      +cube(158,87,22)+cube(53,85,13)+cube(243,72,16)+cube(196,118,10)
      +'<ellipse class="omni-floor" cx="87" cy="88" rx="11" ry="3.5" fill="#ff61202f" stroke="#ef5321"/>'+dot(87,45,9,vermilion)+dashed('M87 55V88',vermilion);
  }
  function robot(){
    const joint = r=>dot(2,2,r,ink)+dot(0,0,r,paper,ink)+dot(0,0,r*.79,ice,blue,.8)
      +times(12,i=>group(`rotate(${i*30})`,path(`M0 ${-r*.66}v2`,blue,.8)))
      +dot(0,0,r*.39,blue)+dot(0,0,r*.22,paper);
    const link=(len,w)=>poly([[0,-w],[len,-w*.72],[len,w*.72],[0,w]],paper,ink,1.2)
      +times(6,i=>path(`M9 ${w-1-i*1.1}L${len-7} ${w*.72-1-i*.83}`,blue,.63))
      +path(`M21 ${-w*.94}v${w*1.88}M25 ${-w*.93}v${w*1.86}M${len-23} ${-w*.76}v${w*1.52}`,blue,.95)
      +times(6,i=>path(`M${30+i*3} ${-w*.63}v${w*.42}`,blue,.87));
    const pad = (x,i)=>move(x,116,`<g class="arm-pad" data-pad="${i}">`+shade(2,5,29,7)
      +oval(0,3,24,6.5,ice)+oval(0,0,24,6.5,paper)+oval(0,0,20,4.5,ice,'currentColor',1.7)
      +'</g>');
    const block = (x,c)=>`<g class="arm-block" transform="translate(${x} 116)">`
      +poly([[0,0],[-13,-5],[-13,-19],[0,-14]],c[0])
      +poly([[0,0],[13,-5],[13,-19],[0,-14]],c[1])
      +poly([[0,-14],[-13,-19],[0,-24],[13,-19]],c[2])
      +path('M-11 -18L0 -14L11 -18M0 -14V-2','#ffffffaf',.72)+'</g>';
    const jaw=path('M0 1L14 12V24H19V10L2 -3Z',ink,1.15,ice)+path('M15 18V23',blue,2);
    return grid((i,j)=>[10+i*15+j*6,107-i*1.35+j*5],17,6)
      +dashed('M35 89Q97 14 180 24M260 32V121')
      +'<path class="arm-plan" stroke="#2356da" stroke-width="1.4" stroke-dasharray="2 4" fill="none"/>'
      +'<g class="arm-chassis plate-line">'
      +shade(261,114,42,10)+oval(258,112,37,9,ice)+oval(258,108,37,9,paper)
      +path('M233 106L239 90H277L283 106Q260 116 233 106Z',ink,1,ice)
      +[56,112,168].map(pad).join('')
      +block(56,['#2055ee','#153ca8','#8bbaff'])+block(168,['#ff6224','#c94215','#ffb177'])
      +'<g class="arm-upper" transform="translate(258 96) rotate(-106)">'+link(80,14)+'</g>'
      +'<g class="arm-lower" transform="translate(236 19) rotate(163)">'+link(130,10)+'</g>'
      +'<g class="arm-elbow" transform="translate(236 19)">'+joint(14)+'</g>'+move(258,96,joint(17))
      +'<g class="arm-wrist" transform="translate(112 57)"><g class="arm-jaw">'+jaw+'</g>'
      +group('scale(-1 1)','<g class="arm-jaw">'+jaw+'</g>')+joint(9)+'</g></g>';
  }
  const scene=(opacity=1)=>`<g opacity="${opacity}">`+dot(51,21,8,vermilion)
    +ridge('M0 42C13 42 20 20 31 31S47 40 52 36S63 25 76 31','V61H0Z',6,2.7,'#88a6d9',ice)
    +ridge('M0 52C12 50 15 32 27 37S39 55 52 49S61 38 76 42','V68H0Z',6,2.26,blue,paper)
    +path('M0 55C23 50 36 69 76 53V76H0Z',ink,.8,ice)
    +times(7,i=>path(`M1 ${58+i*2.37}Q${30+3*i} ${70+i*.8} 75 ${56+i*2.63}`,blue,.69))+'</g>';
  const frame = (content)=>path('M0 0H76V76H0Z',ink,1,paper)+content;
  function tide(){
    // Each frame contains its own fixed noise sample, so pausing, resuming
    // and crossing the loop boundary never produce a random jump.
    let seed=41972;
    const rand=()=>((seed=Math.imul(16807,seed)>>>0)%32767)/32767;
    return dashed('M9 74H307')+times(4,i=>move(20+i*70,59-i*9,
      group('matrix(.92 -.31 0 1 0 0)',frame(
        '<g class="tide-scene">'+scene()+'</g>'
        +'<g class="tide-dust">'+times(6,k=>path(times(92,()=>{
          const x=round(2+rand()*72),y=round(2+rand()*72);
          return 'M'+x+' '+y+'h.28';
        }),k===4?vermilion:k%2?blue:ink,.68+.19*(k%4)))+'</g>'
        +'<rect class="tide-border" width="76" height="76" fill="none" stroke="'+vermilion+'" stroke-width="1.46"/>'))))
      +path('M46 20H180l-8 -5M180 20l-8 5',blue,1,'none','stroke-dasharray="5 3"')
      +'<circle class="tide-tick" cx="46" cy="20" r="3.3" fill="'+vermilion+'"/>';
  }
  function lumina(){
    const prism = poly([[63,112],[116,23],[167,112]],'#dae7ffab')
      +poly([[116,23],[148,13],[199,102],[167,112]],'#f6faffc9')
      +times(9,i=>path(`M${118+3*i} ${24-i}l51 87`,blue,.58))
      +path('M63 112L148 13M63 112L199 102',pale,.9);
    const rays=times(9,i=>path(`M112 72L230 ${26+i*11}`,i<3?vermilion:blue,1));
    return shade(126,116,72,7)
      +group('matrix(.98 -.27 0 1.28 209 37)',frame(scene()))
      +prism+'<g class="luma-rays">'+rays+'</g>'
      +path('M19 79L112 72',paper,5)
      +path('M19 79L112 72',blue,1.6)
      +dot(112,72,5,vermilion)+dot(112,72,2,paper);
  }
  function music(){
    const wave = y=>`M67 ${y}C150 ${y+66} 211 ${y-65} 298 ${y-11}`;
    return times(5,i=>path(wave(66+i*8),blue,.86))
      +'<g class="music-bars">'+times(33,i=>move(101+i*5.9,82+18*Math.sin(i*.19),
        oval(0,0,1.22,5+15*(1+Math.sin(i*1.4))*(.63+.37*Math.cos(i*.47)),i%9?'#3d6fe99c':vermilion,'none')))
      +'</g>'+group('matrix(1.14 -.25 .11 1 18 45)',frame(scene()))
      +group('rotate(-12 228 52)',path('M216 68V26L246 22V62M216 32L246 28',ink,2)+
        poly([[216,26],[246,22],[246,28],[216,32]],ink)+oval(210,68,7,5,ink)+oval(240,62,7,5,ink));
  }
  function lab(){
    const crest='M158 10Q189 29 214 28C214 85 199 110 158 132C117 110 102 85 102 28Q127 29 158 10Z';
    return times(4,i=>group(`rotate(${-20+i*12} 158 75)`,oval(158,75,133,20,'none',pale,.83)))
      +move(6,2,path(crest,ink,1.3,blue))+path(crest,ink,1.2,ice)
      +times(4,i=>group(`translate(158 70) scale(${.93-.032*i}) translate(-158 -70)`,path(crest,blue,.62)))
      +path('M144 42H172M149 42V60L132 88Q130 95 136 95H180Q186 95 184 88L167 60V42Z',ink,1.5,paper)
      +path('M144 76Q151 69 159 74T174 76L181 91H135Z',blue,.8,blue)
      +'<g class="bubbles">'+dot(156,64,3,vermilion)+dot(161,53,2,vermilion)+dot(166,80,2,paper)+'</g>'
      +path('M22 84Q150 130 295 56',blue,1,'none','stroke-dasharray="3 5"');
  }
  function black(){
    const rays=times(7,i=>path(`M24 ${42+i*11}Q80 ${43+i*11} 122 74`,blue,.84));
    return rays+times(7,i=>dot(24,42+i*11,2.3,blue))
      +'<g class="box-rays">'+times(5,i=>path(`M184 73Q234 67 291 ${27+i*23}`,i===1?vermilion:blue,i===1?1.8:.88)
        +dot(291,27+i*23,3.2,i===1?vermilion:blue))
      +'</g>'+shade(157,116,69,14)+cube(157,129,62,'#18316c')
      +times(20,i=>path(`M${97+i*3} ${46+i*1.2}v55`,'#87a8ff',.53))
      +times(9,i=>path(`M${161+i*6} ${66-i*2.4}v58`,blue,.76))
      +dot(157,32,11,vermilion)+oval(157,43,23,8,'none',blue);
  }
  function medical(){
    const lung = path('M-4 -15Q-17 -35 -30 -4Q-48 38 -18 27Q-4 23 -4 9Z',ink,1.3,ice)
      +times(6,i=>path(`M-6 -5Q-20 0 -${14+i*3} ${22-i*4}`,blue,.8));
    return group('matrix(1.17 -.19 0 1 36 42)',frame(move(38,34,lung+group('scale(-1 1)',lung)
      +path('M0 -27V-8L-19 7M0 -8L19 7',blue,2.2))))
      +group('matrix(1.22 -.19 0 1 185 47)',frame(
        times(8,i=>path(`M10 ${11+i*7}h${i%3===0?37:55}`,blue,i?1:2))))
      +path('M68 85H127L137 67L148 103L158 30L168 87L174 72L182 85H236',paper,6)
      +path('M68 85H127L137 67L148 103L158 30L168 87L174 72L182 85H236',vermilion,2.25)
      +'<g class="scan">'+path('M36 0L125 -14',vermilion,2)+path('M36 0L125 -14V7L36 21Z','none',0,'#fd683f23')+'</g>';
  }

  // A cool wash models the paper folds without replacing the drawn edges.
  function finish(svg,id){
    const shades=[
      ['paper',paper,['#fcfdff','#e0ecff','#f7faff','#abcafa']],
      ['ice',ice,['#eff6ff','#d4e5ff','#bdd6ff','#91b4ed']],
      ['cobalt',blue,['#457ee7','#356bd7','#2350bc','#1c449e']],
      ['ember',vermilion,['#ff894c','#ff6a2f','#f4501b','#e54419']]
    ];
    let defs='';
    for(const [name,flat,colors] of shades){
      const gradient=name==='ember'?'radialGradient':'linearGradient';
      const ref=id+'-'+name;
      if(!svg.includes('fill="'+flat+'"'))continue;
      const direction=name==='ember'?'cx=".29" cy=".23" r=".8"':'x2=".95" y2=".35"';
      const stops=colors.map((color,i)=>
        `<stop offset="${i/3}" style="stop-color:color-mix(in srgb,${flat},${color} calc(var(--material,0)*100%))"/>`).join('');
      defs+=`<${gradient} id="${ref}" ${direction}>${stops}</${gradient}>`;
      svg=svg.replaceAll('fill="'+flat+'"','fill="url(#'+ref+')"');
    }
    return svg+'<defs>'+defs+'</defs>';
  }
  const draw = {swe,mind,blog,dial,omni,robot,tide,lumina,music,lab,black,medical};

  let count=0;
  window.workArt = key => {
    const render = Object.hasOwn(draw,key) ? draw[key] : blog;
    const id='wp'+(++count),svg=render(id);
    return `<svg class="wp-plate" viewBox="0 0 320 148" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${['swe','mind','robot','dial'].includes(key)?svg:finish(svg,id)}</svg>`;
  };
})();
