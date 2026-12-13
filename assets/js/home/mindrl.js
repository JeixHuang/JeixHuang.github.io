// A kinetic model of one reward and three policy interfaces.
// The geometry is schematic. Its coordinates do not represent measured rewards.
(()=>{
const canvas=$('#landscape'),field=$('#field'),input=$('#rewardPlane'),modes=$$('[data-mode]');
const detail=$('#methodDetail');
const intro=[...detail.children];
const copy=[
  ['MindRL uses the exact probability ratio for each sampled token.',
   '前缀已知时，MindRL 可以逐个计算新旧策略对同一词元的精确概率比。'],
  ['MindRL shrinks parallel blocks when tokens depend on one another.',
   '词元之间的依赖越强，MindRL 的分块就越小，必要时改成逐个更新。'],
  ['As drift grows, MindRL tightens the anchor or clips the update.',
   '当连续流策略偏离参考策略时，MindRL 会加强约束或裁剪更新幅度。']
];
const captions=[...intro];
for(const pair of copy)pair.forEach((t,j)=>{
  const p=document.createElement('p');p.className=(j?'zh':'en')+' reserve';
  p.textContent=t;p.setAttribute('aria-hidden','true');detail.append(p);captions.push(p)
});
let mode=2,shown=-1,time=0,target=.19,pos=.19,surface=.19,v=0,pointer=null,lastSet=-20,ar=0,parallel=0;
function select(i){
  mode=i;shown=shown===i?-1:i;
  modes.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  captions.forEach((p,j)=>{
    const hide=Math.floor(j/2)!==shown+1;
    p.classList.toggle('reserve',hide);p.setAttribute('aria-hidden',String(hide));
    if(!hide&&!still)p.animate([{opacity:.23,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
  });
  wake(canvas)
}
modes.forEach((b,i)=>b.onclick=()=>select(i));
function set(x){
  target=bound(x,-.71,.71);lastSet=time;
  input.setAttribute('aria-valuenow',String(Math.round((target+.71)*100/1.42)));
  wake(canvas)
}
function track(e){
  const r=field.getBoundingClientRect();set((e.clientX-r.left)/r.width*2-1)
}
input.onpointerdown=e=>{
  if(e.button||!e.isPrimary)return;
  pointer=e.pointerId;input.setPointerCapture(pointer);field.classList.add('dragging');track(e)
};
input.onpointermove=e=>{if(e.pointerId===pointer)track(e)};
input.onlostpointercapture=()=>{pointer=null;lastSet=time;field.classList.remove('dragging')};
input.onkeydown=e=>{
  const keys={ArrowLeft:target-.12,ArrowRight:target+.12,ArrowUp:target+.12,ArrowDown:target-.12,Home:-.71,End:.71};
  if(Object.hasOwn(keys,e.key)){e.preventDefault();set(keys[e.key])}
};

const coarse=matchMedia('(pointer:coarse)');
const numbers=`
uniform vec4 state; // seconds, reward position, AR fraction, parallel fraction
uniform vec2 res;
uniform float response;
uniform vec2 wash;
#define SKETCH wash.x
#define DARK wash.y
#define T state.x
#define R state.y
#define AR state.z
#define GROUP state.w
#define FLOW (1.-AR-GROUP)
const float CY=.947, SY=.321, EL=.423, UP=.906;
vec2 rotateXZ(vec2 p){return vec2(CY*p.x+SY*p.y,-SY*p.x+CY*p.y);}
vec2 locate(){return vec2(CY*R,SY*R);}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
vec3 projection(vec3 p){
  vec2 q=rotateXZ(p.xz);
  return vec3(q.x,(p.y*UP-q.y*EL)*res.x/res.y,-(p.y*EL+q.y*UP)*.23);
}
float levitate(){return .425+.016*sin(T*1.54)+.009*cos(4.*R);}
float mountain(vec2 p){
  vec2 q=rotateXZ(p);
  float x=(q.x-response)*1.52, z=q.y*1.86;
  q.x*=1.46;
  float r2=2.8*sq(x+.22*z)+4.6*sq(z-.028);

  float hills=.15*sin(4.3*q.x-2.2*z+.47*T)*cos(3.3*z+T*.32)
              +.103*sin(q.x*3.4+3.7*z+1.4+.43*T)
              +.088*cos(1.4*q.x-5.4*z+T*.56);
  float valley=.090*sin(5.8*sqrt(r2+.01)-T*.98)*exp(-.50*r2);
  return -.166+.296*exp(-r2)+hills*.50*(1.-exp(-r2))+valley*.61-.005*z;
}
`;
function webgl(){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,depth:true,powerPreference:'low-power'});
 if(!gl)return null;
 function compile(type,src){
   const shader=gl.createShader(type);gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+numbers+src);
   gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   return shader
 }
 function program(vs,fs){
   const p=gl.createProgram();
   gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const response=gl.getUniformLocation(p,'response'),wash=gl.getUniformLocation(p,'wash');
   const u=gl.getUniformLocation(p,'state'),size=gl.getUniformLocation(p,'res');
   return ()=>{
     gl.useProgram(p);gl.uniform2f(wash,fine,night()?1:0);gl.uniform1f(response,surface);gl.uniform4f(u,time,pos,ar,parallel);gl.uniform2f(size,canvas.width,canvas.height)
   }
 }
 const screen=`
 out vec2 p;
 void main(){
  vec2 q=gl_VertexID==0?vec2(-1.,-1.):gl_VertexID==1?vec2(3.,-1.):vec2(-1.,3.);
  p=q*vec2(1.,res.y/res.x);gl_Position=vec4(q,.95,1.);
 }`;
 const grain=`
 float noise(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
 `;
 // A convex studio reflection, broad strip lights, and a reflected floor
 // give the reward its glazed vermilion finish.
 const marble=program(screen,grain+`
 in vec2 p;out vec4 col;
 float boxLight(vec2 p,vec2 size,float edge){
    vec2 d=abs(p)-size;
    return 1.-smoothstep(-edge,edge,length(max(d,vec2(0)))+min(max(d.x,d.y),0.));
 }
 void main(){
   vec2 q=(p-vec2(R,levitate()))/(.202-.049*SKETCH);
   float l=dot(q,q);if(l>1.)discard;
   vec3 n=vec3(q,sqrt(1.-l)),r=reflect(vec3(0.,0.,-1.),n);
   float light=sat(dot(n,normalize(vec3(-.53,.85,.48))));
   vec3 c=mix(vec3(.54,.036,.015),vec3(1.0,.227,.047),.11+.89*light);
   c+=vec3(.06,.053,.016)*sat(.54+.48*r.x);
   float rim=pow(1.-n.z,2.05);
   float ground=smoothstep(-.085,.11,-r.y-.09+.06*sin(9.*r.x+.8*T));
   c=mix(c,c*vec3(.72,.44,.46)+vec3(.095,.017,.018),ground*.89);
   float texture=pow(.5+.5*sin(83.*r.y+10.*r.x+.8*cos(6.*r.x+T)),3.);
   c+=vec3(.43,.178,.052)*pow(sat(-r.y),1.65)*(.85+.15*texture);
   c+=vec3(.19,.08,.025)*smoothstep(.37,1.,-n.y);
   c+=vec3(1.,.68,.40)*pow(sat(dot(r,normalize(vec3(-.62,.68,.43)))),15.)*.64;
   vec2 b=mat2(.87,-.49,.49,.87)*(r.xy-vec2(-.57,.64));
   c+=vec3(.88,.84,.77)*boxLight(b,vec2(.238,.122),.072)*smoothstep(-.08,.42,r.z);
   c+=vec3(.94,.53,.29)*boxLight(b+vec2(.0,.192),vec2(.21,.017),.036)*smoothstep(.2,.46,r.z);
   c+=vec3(.95,.61,.36)*pow(sat(dot(r,normalize(vec3(.79,.56,-.26)))),64.)*.71;
   c+=rim*vec3(.54,.441,.29);
   c=mix(c,vec3(1.,.79,.45),smoothstep(.929,1.,l)*.43);
   // Draw a fine latitude and longitude cage over the moving reward.
   vec2 coord=vec2(atan(n.x,n.z)+.27*T,asin(clamp(n.y,-.999,.999)));
   coord*=vec2(6.5,5.)/3.14159;
   vec2 dist=abs(fract(coord)-.5)/max(fwidth(coord),vec2(.0001));
   float hoop=1.-smoothstep(.22,1.4,min(dist.x,dist.y));
   c=mix(c,mix(c,vec3(1.,.63,.30),.46*hoop),SKETCH);
   col=vec4(c+noise()*.009,1.);
 }`);
 // Cells share a continuous ridge in flow mode. For AR they become columns
 // evaluated in order. In parallel mode, nearby positions rise in blocks.
 const relief=program(`
 layout(location=0) in vec4 loc;
 out vec3 P;out vec4 info;out vec2 UV;out vec3 slope;
 float heightAt(vec2 p,vec2 id,vec2 center){
   float f=mountain(p);
   vec2 g=floor(id/vec2(2.,3.))*vec2(2.,3.)+vec2(.5,1.);
   vec2 cluster=(g-vec2(11.5,16.5))*vec2(.064,.031);
   float h=mountain(center);
   float serial=.85*h-.045+.108*exp(-sq(.83*(center.x-R))-.48*sq(center.y))
                 *cos(id.x*2.37+.21*id.y);
   float groupH=mountain(cluster)-.028;
   float modular=.078*(floor(groupH/.078)+smoothstep(.24,.76,fract(groupH/.078)));
   float nearTarget=1.-smoothstep(.13,.57,length(center-locate()));
   modular=mix(modular,h,nearTarget*.62);
   return f*FLOW+serial*AR+modular*GROUP;
 }
 void main(){
   vec2 id=vec2(gl_InstanceID%24,33-gl_InstanceID/24),s=vec2(.064,.031);
   vec2 center=(id-vec2(11.5,16.5))*s;
   float split=1.-FLOW;
   vec2 offset=loc.xy*s;
   vec2 seam=vec2(0.,.18)*FLOW+vec2(.046,.035)*AR+vec2(.026,.03)*GROUP;
   vec2 p=center+offset*(1.-seam*(1.-.977*SKETCH));
   p.y+=FLOW*.056*sin(p.x*3.8+mix(center.y,p.y,SKETCH)*3.5+T*.34);
   float h=heightAt(p,id,center);
   h-=.62*max(0.,h-.105);
   slope=vec3(0.,1.,0.);
   if(FLOW>.001&&loc.w<.5){
     vec2 delta=vec2(.015,0.);
     float dx=mountain(p-delta)-mountain(p+delta);
     float dz=mountain(p-delta.yx)-mountain(p+delta.yx);
     slope=normalize(vec3(dx,.03,dz));
   }
   float bottom=-.27-.028*sin(5.*p.x+3.*center.y);
   float margin=h-bottom-.037;
   h=bottom+.037+.5*(margin+sqrt(margin*margin+.0023));
   h+=SKETCH*FLOW*.039*sin(p.x*6.3+p.y*5.6+T*.77);
   float y=mix(h,bottom,loc.z*(1.-FLOW*SKETCH));
   P=vec3(p.x,y,p.y);
   gl_Position=vec4(projection(P),1.);
   float front=fract((T*.27+.1))*28.;
   float flash=exp(-sq(id.x-front)*.74);
   float pulses=exp(-sq((floor(id.x/2.)*2.-front)*.61));
   info=vec4(h,h-y,loc.w,AR*flash+GROUP*pulses);
   UV=loc.xy;
 }`,grain+`
 in vec3 P;in vec4 info;in vec2 UV;in vec3 slope;
 out vec4 col;
 void main(){
   vec3 N=normalize(cross(dFdx(P),dFdy(P)));
   vec3 V=vec3(-SY*UP,EL,CY*UP);
   if(dot(N,V)<0.)N=-N;
   float wall=step(.5,info.z);
   vec2 uv=abs(UV)*2.;
   float side=1.-smoothstep(.80,1.,uv.x);
   float end=1.-smoothstep(.79,1.,uv.y);
   if(wall<.5){
     N=normalize(mix(N,slope,FLOW));
     N=normalize(N+vec3((1.-side)*sign(UV.x)*(1.-FLOW)*.38,0.,(1.-end)*sign(UV.y)*.53));
   }
   vec3 L=normalize(vec3(-.65,.88,.18)),H=normalize(L+V);
   float diff=.55+.45*dot(N,L);
   float a=dot(N,normalize(vec3(.63,.74,-.2)));
   float spec=pow(max(0.,dot(H,N)),27.);
   float z=rotateXZ(P.xz).y;
   float cuts=exp(-info.y*18.);
   float height=smoothstep(-.28,.139,P.y);
   float edge=mix(end,end*side,1.-FLOW);
   float ao=mix(.82+.18*edge,.77+.21*cuts,wall);
   vec3 cream=vec3(1.025,.996,.903);
   vec3 lower=vec3(1.12,.351,.118);
   vec3 mat=mix(lower,cream,.15+.83*height);
   float light=.28+.78*diff+.068*a;
   vec3 c=mat*light*ao;
   c+=.155*FLOW*vec3(1.,.75,.56)*cuts*(1.-wall);
   c*=1.-.06*wall*FLOW;
   c+=vec3(.16,.109,.073)*(1.-ao);
   c+=.21*pow(1.-sat(dot(V,N)),3.)*vec3(.91,.73,.44)+.22*spec;
   c+=vec3(.11,.091,.043)*cuts*wall;
   c+=vec3(.065,.045,.020)*wall*pow(sat(1.-side),2.)*(1.-FLOW);
   c+=wall*vec3(.12,.08,.054)*pow(sat(1.-smoothstep(-.3,-.194,P.y)),1.5);
   vec2 ref=rotateXZ(P.xz);
   vec2 d=ref-vec2(R,0.);
   float shade=exp(-13.*sq(d.x-.072)-22.*sq(d.y+.022));
   c*=1.-vec3(.10,.265,.34)*shade;
   float contact=exp(-24.*dot(d,d));
   c=mix(c,vec3(.925,.226,.022),.21*contact);
   c*=1.-vec3(.24,.31,.35)*exp(-26.*sq(d.x-.095)-46.*sq(d.y-.05));
   c+=vec3(.24,.146,.024)*info.w*mix(1.,.26,wall);
   c+=vec3(.15,.13,.095)*(1.-smoothstep(-1.5,-.26,z));
   // Edge coverage measured in screen pixels keeps the wire mesh fine
   // even at a grazing angle. The GPU still resolves hidden surfaces.
   vec3 paper=mix(vec3(.985,.98,.968),vec3(.086,.094,.11),DARK);
   vec3 ink=mix(vec3(.07,.186,.391),vec3(.603,.754,1.),DARK);
   vec3 cobalt=mix(vec3(.061,.25,.833),vec3(.45,.71,1.),DARK);
   vec2 cell=vec2(P.x/.064,P.z/.062);
   vec2 gridDist=abs(fract(cell+.5)-.5)/max(vec2(.0001),fwidth(cell));
   vec2 edgeDist=(.5-abs(UV))/max(vec2(.0001),fwidth(UV));
   float mesh=1.-smoothstep(.13,1.54,min(gridDist.x,gridDist.y));
   float steps=1.-smoothstep(.09,1.38,min(edgeDist.x,edgeDist.y));
   if(wall>.5){
     float sideEdge=abs(N.x)>.55?edgeDist.y:edgeDist.x;
     steps=1.-smoothstep(.16,1.56,min(sideEdge,info.y/max(.0001,fwidth(info.y))));
   }
   float line=mix(steps,mesh,FLOW);
   vec3 dye=mix(ink,cobalt,sat(.1+.7*height+.7*info.w));
   vec3 drawn=mix(paper,dye,.017+.095*(1.-diff)+.085*wall+.07*height+.56*info.w);
   drawn=mix(drawn,dye,line*(.78+.18*height));
   drawn=mix(drawn,vec3(1.,.25,.082),sat(.52*contact+.29*line*contact));
   // Warmth spreads from the reward across the moving surface.
   float radius=length(d)/(1.04+abs(R));
   float reach=(1.-SKETCH)*1.58;
   float pigment=smoothstep(radius,radius+.58,reach);
   c=mix(drawn,c,mix(1.-SKETCH,pigment,.83));
   col=vec4(c+noise()*.012,1.);
 }`);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const data=[];
 function quad(a,b,c,d){data.push(...a,...b,...c,...a,...c,...d)}
 for(let i=0;i<4;i++){
   const l=i*.25-.5,r=l+.25;
   quad([l,-.5,0,0],[l,.5,0,0],[r,.5,0,0],[r,-.5,0,0]);
   quad([l,.5,0,1],[l,.5,1,1],[r,.5,1,1],[r,.5,0,1])
 }
 quad([-.5,-.5,0,1],[-.5,-.5,1,1],[-.5,.5,1,1],[-.5,.5,0,1]);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
 return ()=>{
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clearColor(0,0,0,0);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);relief();
   gl.drawArraysInstanced(gl.TRIANGLES,0,data.length/4,24*34);
   gl.disable(gl.DEPTH_TEST);marble();gl.drawArrays(gl.TRIANGLES,0,3)
 }
}

// Fallback for software-only viewers. A stack of shaded cross sections
// preserves the three behaviours and the same slider, without WebGL.
function canvas2d(){
  const layer=document.createElement('canvas');
  layer.width=700;layer.height=630;
  layer.setAttribute('aria-hidden','true');layer.className='surface2d';
  canvas.after(layer);
  const c=layer.getContext('2d');
  function palette(x,y,X,Y,stops){
    const a=c.createLinearGradient(x,y,X,Y);
    stops.forEach((t,i)=>a.addColorStop(i/(stops.length-1),t));return a
  }
  function slice(z,u){
    const dx=(u-surface)*1.52,dz=z*1.86;
    const squared=2.8*(dx+.22*dz)**2+4.6*(dz-.028)**2;
    const focus=Math.exp(-squared);
    const relief=sin(6.1*u-2.2*dz+.47*time)*cos(3.3*dz+time*.32)*.072
        +sin(5.3*u+3.7*dz+1.4+.43*time)*.051+.047*cos(2.1*u-5.4*dz+time*.56);
    return -.16+.293*focus+relief*(1-focus)+.052*sin(5.8*Math.sqrt(squared+.01)-time*.98)*Math.sqrt(focus)
  }
  return ()=>{
    const palette2=inkPalette();
    const x=350+pos*350,y=166+5*cos(1.58*time);
    c.clearRect(0,0,700,630);
    for(let j=-16;j<=16;j++){
      const p=new Path2D(),X=i=>350+4.93*i+j*3.44;
      const floor=i=>402+4.52*j-.64*i-8*sin(.055*i+.09*j);
      let low=1e3;
      for(let i=-52;i<=52;i++){
        const u=(X(i)-350)/350,depth=.0309*j-.00465*i;
        const span=Math.floor((i+52)/4.4)*4.4-52,group=Math.floor((i+52)/8.8)*8.8-52;
        const a=ar*(slice(depth,(X(span)-350)/350)*.78-.04+.069*sin(span*2.23));
        const blocks=parallel*slice(Math.floor(j/3)*.088-.00465*group,(X(group)-350)/350);
        const h=slice(depth,u)*(1-ar-parallel)+a+blocks;
        const top=Math.max(251,Math.min(floor(i)-12,315+148*depth-317*h));
        low=Math.min(top,low);p.lineTo(X(i),top)
      }
      for(let i=52;i>=-52;i-=2)p.lineTo(X(i),floor(i));
      p.closePath();
      c.fillStyle=palette2.paper;c.fill(p);
      c.globalAlpha=1-fine;
      c.fillStyle=palette(130,low,156,low+109,['#fff0d7','#ffc796','#f29666','#bc542f']);
      c.fill(p);c.lineWidth=1.35;c.strokeStyle='#963d1c62';c.stroke(p);
      c.globalAlpha=fine;c.strokeStyle=palette2.mid;c.stroke(p);c.globalAlpha=1
    }
    const shade=c.createRadialGradient(x+19,280,0,x+19,280,71);
    shade.addColorStop(0,'#7924117d');shade.addColorStop(1,'#c24f2800');
    c.save();c.translate(0,140);c.scale(1,.5);c.fillStyle=shade;c.fillRect(x-56,209,152,142);c.restore();
    c.save();c.translate(x,y);c.scale(1-.24*fine,1-.24*fine);c.translate(-x,-y);
    c.beginPath();c.arc(x,y,71,0,PI*2);
    c.fillStyle=palette(x-13,y-74,x+10,y+75,['#ff9c31','#ff4911','#d92104','#ae1c07','#ff5a18','#ff9831']);c.fill();
    const high=c.createRadialGradient(x-27,y-36,2,x-27,y-36,37);
    high.addColorStop(0,'#fffed8');high.addColorStop(1,'#fff5df00');c.fillStyle=high;c.fill();
    c.save();c.translate(x-29,y-37);c.rotate(-.42);c.fillStyle='#fff';c.fillRect(-9,-7,18,14);c.restore();c.restore()
  }
}

let renderer,fine=1-materialOf(field);
function paint(dt){
  time+=dt;
  fine=1-materialOf(field);
  const x=pointer===null&&time-lastSet>2&&!still?target+Math.min(lastSet<0?.34:.075,.74-Math.abs(target))*sin(time*.82)*smoother((time-lastSet-2)/1.4):target;
  const w=19,f=Math.exp(-dt*w),d=pos-x,b=v+w*d;
  pos=still?x:x+(d+dt*b)*f;
  v=still?0:(v-w*dt*b)*f;
  const weight=still?1:1-Math.exp(-dt*7.9);
  ar=mix(ar,Number(mode===0),weight);parallel=mix(parallel,Number(mode===1),weight);
  surface=still?pos:damp(surface,pos,7.3+4.6*parallel+8.5*ar,dt);
  if(coarse.matches)input.style.left=(50+pos*50).toFixed(2)+'%';
  else if(input.style.left)input.style.left='';
  if(renderer)renderer();return !still
}
nearby(canvas,()=>{
  function start(){
    field.querySelector('.surface2d')?.remove();
    try{renderer=webgl()}catch{renderer=null}
    if(!renderer)renderer=canvas2d();
    wake(canvas)
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    if(!field.querySelector('.surface2d'))renderer=canvas2d();
    wake(canvas)
  });
  canvas.addEventListener('webglcontextrestored',start);
  start();showDrawing(canvas,paint)
});
})();
