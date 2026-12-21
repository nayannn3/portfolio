// The brain behind the homescreen. js/brain-model.js holds the model and calls mountBrain(graph, cloud).
// The same object-space coordinates drive the dot field, all the fibres,
// the moving signals and picking. One orthographic camera keeps the profile
// faithful to the unrotated drawing. Signals fire red or blue: on their own every few
// seconds, and from any neuron that's clicked. Scrolling turns, zooms and fades the brain.
function mountBrain(graph, cloud) {
const art=document.querySelector('#art');
const scene=document.querySelector('#scene'), body=document.querySelector('#model');
const canvas=document.querySelector('#signals'),ctx=canvas.getContext('2d');
let surface=document.querySelector('#surface');
const flash=document.querySelector('.brain-glow i');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const W=1060,H=860,OX=24,OY=33,CX=506,CY=397,TAU=Math.PI*2;
const min=Math.min,max=Math.max,clamp=t=>max(0,min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const mod=(a,n)=>((a%n)+n)%n;
let seed=30415;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let now=0,drift=0,scale=1,detail=1,px=1;
let active=[],selection=null,pointer=null;
let press=null,dirty=true,progress=0,zoom=1;
let following=false,exitNeuron=null,exitPath=null;
const TURN=TAU*.63, ZOOM=3.22;
const identity=[1,0,0,0,1,0,0,0,1];
let rotation=identity.slice(),view=identity.slice();
let marginX=W,marginY=H;
const colors=['#fbfbfb', '#f4f4f4', '#e9e9e9', '#dbdbdb', '#c9c9c9', '#b8b8b8', '#a7a7a7', '#969696', '#858585', '#757575', '#656565', '#565656', '#474747', '#3b3b3b', '#2e2e2e', '#232323'];
const intensity=colors.map(c=>(255-parseInt(c.slice(1,3),16))/220);
const bits=atob(cloud),N=bits.length/11*2;
const xyz=new Float32Array(N*3),norm=new Float32Array(N*3),kind=new Uint8Array(N);
const lum=new Float32Array(N),size=new Float32Array(N);
const screenX=new Float32Array(N),screenY=new Float32Array(N),depth=new Float32Array(N);
const colorIndex=new Int8Array(N),sizeIndex=new Uint8Array(N);
const tissue=new Uint8Array(N),frontDepth=new Float32Array(136*111);
const bins=Array.from({length:18},()=>new Int32Array(N/2)),sizes=new Int32Array(18);
const order=new Int32Array(N),sparkIndices=[];
let visible=0;
function loadCloud(){
  const b=i=>bits.charCodeAt(i);
  for(let i=0,j=0;i<bits.length;i+=11,j++){
    const x=(b(i)+b(i+1)*256)/16-CX,y=(b(i+2)+b(i+3)*256)/16-CY,z=(b(i+4)+b(i+5)*256)/16;
    const nx=(b(i+8)-128)/127,ny=(b(i+9)-128)/127,nz=(b(i+10)&63)/63;
    const k=b(i+10)>>6;
    // The second hemisphere has subtle asymmetry, tapering at the seam.
    const mixZ=min(1,z/130);
    const x2=x+mixZ*(3.1*Math.sin(y*.029+x*.014)+1.9*Math.cos(x*.052));
    const y2=y+mixZ*(2.6*Math.sin(x*.034-y*.007)+1.3*Math.cos(y*.078));
    const z2=-(z+mixZ*3.8*Math.cos(y*.046-x*.018));
    for(let side=0;side<2;side++){
      const id=j+side*N/2,m=3*id;
      xyz[m]=side?x2:x;xyz[m+1]=side?y2:y;xyz[m+2]=side?z2:z;
      norm[m]=nx;norm[m+1]=ny;norm[m+2]=side?-nz:nz;
      kind[id]=k;tissue[id]=b(i+7)>>6;lum[id]=b(i+6)/255;size[id]=(b(i+7)&63)/32;
      if(rand()<.012&&k!==3&&lum[id]>.12)sparkIndices.push({id,k:rand()*6.28,s:rand()*.66+.55});
    }
  }
}
// Only yaw changes. Heights and the vertical component of each normal stay fixed.
function turnAbout(theta){
  const c=Math.cos(theta),s=Math.sin(theta);
  return [c,0,s, 0,1,0, -s,0,c];
}
function projectDots(){
  view=rotation;
  const [a,,c,,,,g,,k]=view;
  const ux=g,uz=k,clipX=marginX/zoom+12,clipY=marginY/zoom+22;
  const edge=Math.sqrt(max(0,1-uz*uz)),side=ease(edge*1.24);
  const angle=ease(edge*2.1),sideGain=Math.pow(side,.72);
  visible=0;colorIndex.fill(-1);
  sizes.fill(0);frontDepth.fill(-1000);
  const centres=[0,203*g,58*g];
  for(let i=0,m=0;i<N;i++,m+=3){
    const x=xyz[m],y=xyz[m+1],z=xyz[m+2],type=kind[i];
    if(Math.abs(y)>clipY)continue;
    const projectedX=a*x+c*z;
    if(Math.abs(projectedX)>clipX)continue;
    const zView=g*x+k*z;
    const region=tissue[i],relative=zView-centres[region];
    if(relative < (region===0?-143:-103))continue;
    const nx=norm[m],ny=norm[m+1],nz=norm[m+2];
    const facing=nx*ux+nz*uz;
    if(facing<-.52&&type!==3)continue;
    const front=region===0?ease((relative+126)/204):ease((relative+99)/126);
    const facingGain=.20+.8*ease((facing+.29)/.74);
    const npX=a*nx+c*nz,npY=ny;
    const sun=clamp(.36*facing-.52*npX-.74*npY);
    const bright=.64+.26*sun+.15*clamp(npX)+.19*clamp(facing);
    let light=lum[i],r=size[i];
    if(type===0) {
      const show=ease((facing+.37)/.61);
      light*=front*mix(1,bright*(.24+.76*show),side);
      light+=side*.115*front*max(facing,0);
      r*=1-.10*side*(1-show);
    } else if(type===3) {
      light*=.73*front;
    } else {
      const amount=type===1?angle:sideGain;
      if(amount<.01)continue;
      light*=amount*front*facingGain*bright;
      r*=.65+.36*amount;
    }
    if(light<.038)continue;
    const u=projectedX+CX,v=y+CY;
    // Soften the back layers and keep the closest ridges crisp as we turn.
    const focus=ease((relative+48)/265);
    light*=.82+.18*focus;
    r*=1.08-.08*focus;
    screenX[i]=u;screenY[i]=v;depth[i]=zView;
    colorIndex[i]=min(15,Math.round(light*15));
    sizeIndex[i]=max(0,min(8,Math.round((r-.32)/.178)));
    // Back-to-front alpha ordering is sufficient for tiny disconnected disks.
    const group=min(17,max(0,(zView+432)>>6));
    bins[group][sizes[group]++]=i;
    if(type!==3){
      const slot=((v+OY)>>3)*136+((u+OX)>>3);
      if(zView>frontDepth[slot])frontDepth[slot]=zView;
    }
  }
  // A coarse depth buffer retains the soft transparency of the cloud,
  // and keeps the opposite hemisphere from washing out the near folds.
  for(let k=0;k<bins.length;k++){
    for(let j=0;j<sizes[k];j++){
      const i=bins[k][j];
      const slot=((screenY[i]+OY)>>3)*136+((screenX[i]+OX)>>3);
      const delta=frontDepth[slot]-depth[i];
      if(delta>36 && kind[i]!==3){
        colorIndex[i]=Math.round(colorIndex[i]*(1-side*.77*ease((delta-36)/95)));
      }
      order[visible++]=i;
    }
  }
  dirty=false;
}
// Stream the depth-sorted dots in one draw call. The signal layer and picking
// use the same projection. Keep the software rasterizer for browsers without GL.
function pointRenderer(){
  const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false});
  if(!gl)return null;
  const shader=(type,source)=>{
    const s=gl.createShader(type);
    gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec4 point;
    uniform float pixels;
    uniform bool dark;
    out vec3 disk;
    void main(){
      gl_Position=vec4((point.x-506.)/530.,(397.-point.y)/430.,0.,1.);
      float r=point.z*pixels;
      gl_PointSize=2.*ceil(r+1.);
      float tone=dark ? mix(.745,1.,point.w) : point.w;
      float opacity=dark ? .05+.95*point.w : 1.;
      disk=vec3(r,tone,opacity*min(1.,r/.52));
    }`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 disk;
    uniform vec3 paperColor,inkColor;
    out vec4 color;
    void main(){
      float edge=length(gl_PointCoord-.5)*2.*ceil(disk.x+1.)-disk.x;
      float alpha=(1.-smoothstep(-.65,.65,edge))*disk.z;
      color=vec4(mix(paperColor,inkColor,disk.y)*alpha,alpha);
    }`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const verts=new Float32Array(4*N);
  const pixels=gl.getUniformLocation(program,'pixels'),dark=gl.getUniformLocation(program,'dark');
  const paperColor=gl.getUniformLocation(program,'paperColor'),inkColor=gl.getUniformLocation(program,'inkColor');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  return ()=>{
    for(let j=0,k=0;j<visible;j++){
      const i=order[j];
      verts[k++]=screenX[i];verts[k++]=screenY[i];
      verts[k++]=.32+sizeIndex[i]*.178;
      verts[k++]=intensity[colorIndex[i]];
    }
    gl.viewport(0,0,surface.width,surface.height);
    gl.uniform1f(pixels,surface.width/W);
    gl.uniform1i(dark,night?1:0);
    gl.uniform3fv(paperColor,particlePaper);
    gl.uniform3fv(inkColor,particleInk);
    gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,visible*4),gl.STREAM_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS,0,visible);
  };
}
let drawPoints,ink;
function software(){
  // A canvas which already acquired a WebGL context cannot switch to 2D.
  const replacement=surface.cloneNode(false);
  surface.replaceWith(replacement);surface=replacement;
  drawPoints=null;
  ink=surface.getContext('2d');
}
try{drawPoints=pointRenderer()}catch{drawPoints=null}
if(!drawPoints)software();
else surface.addEventListener('webglcontextlost',()=>{software();resize();wake()},{once:true});
let fastPx,pixels,kernels,words;
function coverage(){
  fastPx=Math.min(1,px);
  surface.width=Math.round(W*fastPx);surface.height=Math.round(H*fastPx);
  pixels=ink.createImageData(surface.width,surface.height);
  words=new Uint32Array(pixels.data.buffer);kernels=[];
  for(let k=0;k<9;k++){
    const radius=(.32+k*.178)*fastPx;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const spans=[];
      for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){
        const dist=Math.hypot(u+.5-i/8,v+.5-j/8);
        const alpha=clamp(.5+radius-dist)*min(1,radius/.52);
        if(alpha>.001)spans.push(u+v*surface.width,Math.round(alpha*255));
      }
      kernels.push(new Int32Array(spans));
    }
  }
}
function raster(){
  const out=words;
  out.fill(0);
  // The cloud is monochrome. Composite coverage in a single channel
  // instead of blending four channels for every pixel in every disk.
  const w=surface.width, color=packedInk;
  for(let j=0;j<visible;j++){
    const id=order[j];
    const strength=particleOpacity[colorIndex[id]];
    if(strength<9)continue;
    const x=Math.round((screenX[id]+OX)*fastPx*8),y=Math.round((screenY[id]+OY)*fastPx*8);
    const at=(x>>3)+(y>>3)*w;
    const kern=kernels[sizeIndex[id]*64+(y&7)*8+(x&7)];
    for(let t=0;t<kern.length;t+=2){
      const offset=at+kern[t],coverage=kern[t+1],old=out[offset]>>>24;
      const alpha=old+(((strength-old)*coverage+128)>>8);
      out[offset]=(alpha<<24)|color;
    }
  }
  ink.putImageData(pixels,0,0);
}
function syncModel(){
  if(!dirty)return;
  projectDots();
  for(const n of neurons)pose(n);
  for(const e of fibres)project(e);
  if(drawPoints)drawPoints();else raster();
}
function resize(){
  const rect=art.getBoundingClientRect();
  scale=(art.offsetWidth||rect.width)/W;
  detail=max(1,min(1.62,Math.pow(.66/scale,.56)));
  px=min(2.5,Math.max(1.1,devicePixelRatio*1.14)*scale);
  canvas.width=Math.round(W*px);canvas.height=Math.round(H*px);
  ctx.setTransform(px,0,0,px,px*OX,px*OY);
  ctx.lineCap='round';ctx.lineJoin='round';
  const stage=scene.parentElement;
  marginX=stage.clientWidth*.5/scale; marginY=stage.clientHeight*.55/scale;
  if(drawPoints){
    const density=min(2.25,max(1.45,px*1.25));
    surface.width=Math.round(W*density);surface.height=Math.round(H*density);
  }else coverage();
  placeHint();
  dirty=true;
}
function vectorAt(i){
  return {x:xyz[3*i]+CX,y:xyz[3*i+1]+CY,z:xyz[3*i+2],id:i,r:size[i]};
}
function pickAt(u,v){
  // Visible neuronal junctions get priority over smaller surrounding dots.
  let picked=null,best=Infinity;
  for(const n of neurons){
    if(n.vis<.22)continue;
    const r=max(5.5,n.r*detail+2.5,3.8/scale);
    const d=(u-n.u)**2+(v-n.w)**2;
    if(d<=r*r && d<best){best=d;picked=n}
  }
  return picked||surfaceAt(u,v);
}
function surfaceAt(u,v){
  const tol=max(7,min(13,5.8/scale));
  let best=1e9,chosen=-1;
  for(let j=visible-1;j>=0;j--){
    const i=order[j];if(kind[i]===3||colorIndex[i]<1)continue;
    const dx=screenX[i]-u;if(Math.abs(dx)>tol)continue;
    const dy=screenY[i]-v,q=dx*dx+dy*dy;
    if(q>tol*tol)continue;
    // Prefer the front of a fold over a similarly close dot behind it.
    const score=q-.086*depth[i]-.29*colorIndex[i];
    if(score<best){best=score;chosen=i}
  }
  return chosen<0?null:vectorAt(chosen);
}
function pose(n) {
  const x=n.x-CX,y=n.y-CY,z=n.z,m=view;
  n.u=CX+m[0]*x+m[1]*y+m[2]*z;
  n.w=CY+m[3]*x+m[4]*y+m[5]*z;
  n.depth=m[6]*x+m[7]*y+m[8]*z;
  const slot=((n.w+OY)>>3)*136+((n.u+OX)>>3);
  const near=frontDepth[slot],dz=near-n.depth;
  n.vis=(.055+.945*ease((n.depth+73)/170))*(1-.84*ease((dz-67)/219));
  if(n.depth<-30&&near>-990&&dz<64)n.vis=max(n.vis,.50*ease((80-dz)/65));
}
function project(e){
  const a=e.handle1,b=e.handle2;
  pose(a);pose(b);
  e.c1x=a.u;e.c1y=a.w;e.c2x=b.u;e.c2y=b.w;
  e.vis=(e.a.vis+e.b.vis+a.vis+b.vis)/4;
  e.band=e.vis<.085?-1:min(4,Math.floor(e.vis*(3.55+1.34*e.seed)));
}
const neurons=graph.nodes.map(([x,y,z,r],i)=>({x,y,z,r,id:i,edges:[],k:rand()*TAU,p:rand(),v:rand()}));
const count=neurons.length;
function fibre(a,b,x1,y1,z1,x2,y2,z2,long=false){
  const length=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  return {a,b,handle1:{x:x1,y:y1,z:z1},handle2:{x:x2,y:y2,z:z2},long,length,k:rand(),v:rand(),seed:rand()};
}
const fibres=graph.edges.map(([i,j,...controls])=>{
  const a=neurons[i],b=neurons[j],e=fibre(a,b,...controls);
  a.edges.push({to:b,e});b.edges.push({to:a,e});
  return e;
});
function position(e,t) {
  const q=1-t,r=q*q*q,s=3*t*q*q,p=3*t*t*q,f=t*t*t;
  return [e.a.u*r+e.c1x*s+e.c2x*p+e.b.u*f,e.a.w*r+e.c1y*s+e.c2y*p+e.b.w*f];
}
function dot(x,y,r,c,alpha=1) {
  if(alpha<.007||r<=0)return;
  ctx.globalAlpha=min(1,alpha);ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}
function circle(x,y,r,width,c,alpha){
  if(alpha<.009)return;
  ctx.globalAlpha=min(1,alpha);ctx.lineWidth=width;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
}
const {red,blue}=portfolioPalette;
const anyPalette=()=>Math.random()<.5?red:blue;
function glow(x,y,r,alpha,image) {
  if(alpha<.008)return;
  ctx.globalAlpha=min(1,alpha);ctx.drawImage(image,x-r,y-r,2*r,2*r);
}
function stroke(e,alpha,width,color) {
  if(alpha<.007)return;
  ctx.beginPath();ctx.moveTo(e.a.u,e.a.w);
  ctx.bezierCurveTo(e.c1x,e.c1y,e.c2x,e.c2y,e.b.u,e.b.w);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=min(1,alpha);ctx.stroke();
}
// An impulse paints only the part of a fibre it has reached.
function trace(e,start,end,width,color,alpha) {
  if(alpha<.009||start===end)return;
  const n=3+Math.ceil(e.length*Math.abs(end-start)*.108);
  ctx.beginPath();
  for(let i=0;i<=n;i++) {
    const t=mix(start,end,i/n),q=1-t,r=q*q*q,s=3*t*q*q,p=3*t*t*q,f=t*t*t;
    const x=e.a.u*r+e.c1x*s+e.c2x*p+e.b.u*f,y=e.a.w*r+e.c1y*s+e.c2y*p+e.b.w*f;
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=min(1,alpha);ctx.stroke();
}
function glint(e,t,dir,weight,pal) {
  const f=dir?t:1-t;
  const [u,v]=position(e,f);
  const rad=2.85*detail;
  // A vivid travelling head stands out from the pale resting fibres.
  const tail=max(0,t-min(.55,22/max(1,e.length)));
  trace(e,dir?tail:1-tail,f,1.9*detail,pal.css,weight*.82);
  glow(u,v,rad*4.9,weight*.57,pal.light);
  dot(u,v,rad,pal.css,weight);
  dot(u,v,rad*.46,pal.hi,weight);
}
function ambient(){
  const time=reduced.matches?2.4:now;
  // Combine the paths that share the same optical density in a single pass.
  for(let band=0;band<5;band++){
    ctx.beginPath();
    for(const e of fibres){
      if(e.band!==band)continue;
      ctx.moveTo(e.a.u,e.a.w);
      ctx.bezierCurveTo(e.c1x,e.c1y,e.c2x,e.c2y,e.b.u,e.b.w);
    }
    ctx.strokeStyle=red.css;
    ctx.lineWidth=(.9+band*.068)*detail;
    ctx.globalAlpha=(.05+.086*band)*(.94+.06*Math.cos(time*.97+band*1.73));
    ctx.stroke();
  }
  for(const p of sparkIndices){
    const i=p.id;
    if(colorIndex[i]<4)continue;
    const n=.5+.5*Math.cos(time*1.9*p.s+p.k);
    if(n>.67)dot(screenX[i],screenY[i],size[i]*(1.12+.27*n),portfolioPalette.secondary,(n-.67)*1.55);
  }
  for(const n of neurons){
    if(n.vis<.08)continue;
    const w=.5+.5*Math.cos(n.k+time*(.81+.43*n.p));
    const rad=n.r*(.85+.18*w)*detail;
    const opacity=(.69+.19*n.v+.09*w)*n.vis;
    dot(n.u,n.w,rad+.78*detail,portfolioPalette.highlight,opacity*.87);
    dot(n.u,n.w,rad,portfolioPalette.ink,opacity);
    if(n.p<.24&&w>.86){
      const flicker=ease((w-.86)/.14)*opacity;
      circle(n.u,n.w,rad+2.45*detail,detail,portfolioPalette.secondary,flicker*.58);
    }
  }
}
// Build the short root fibres and the firing path in 3D so later camera
// rotations cannot change the selected neuron or reroute a signal.
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}
function connect(root){
  const nearby=neurons.map(n=>({n,d:distance(n,root)})).sort((a,b)=>a.d-b.d);
  const list=[];
  for(const {n,d} of nearby){
    if(list.length===4||d>137&&list.length>1)break;
    const dx=n.x-root.x,dy=n.y-root.y,dz=n.z-root.z;
    const axis={x:dx/(d||1),y:dy/(d||1),z:dz/(d||1)};
    if(list.some(({u})=>u.x*axis.x+u.y*axis.y+u.z*axis.z>.8))continue;
    const k=(rand()-.5)*.28;
    const e=fibre(root,n,root.x+.34*dx-k*dy,root.y+.34*dy+k*dx,root.z+.34*dz,
      n.x-.38*dx+k*dy*.26,n.y-.38*dy-k*dx*.26,n.z-.38*dz);
    list.push({to:n,e,u:axis});
  }
  return list;
}
function route(p){
  const root={x:p.x,y:p.y,z:p.z,r:p.r,id:count};
  // A direct hit fires along the junction's real, existing fibres.
  const start=p.edges?p.edges.map(({to,e})=>({
    to,e:{...e,a:e.a===p?root:e.a,b:e.b===p?root:e.b}
  })):connect(root);
  const times=new Float32Array(count+1).fill(Infinity),prev=[],done=new Uint8Array(count+1);
  times[count]=0;
  if(p.edges)done[p.id]=1;
  const all=neurons.concat(root);
  // Earliest arrival at every neuron along the actual curved graph.
  for(let k=0;k<=count;k++){
    let at=-1,lowest=Infinity;
    for(let i=0;i<=count;i++)if(!done[i]&&times[i]<lowest){at=i;lowest=times[i]}
    if(at===-1)break;
    done[at]=1;
    for(const {e,to} of (at===count?start:all[at].edges)){
      if(done[to.id])continue;
      const delay=.015+e.length/(310+rand()*143)+(at===count?0:.013);
      if(lowest+delay<times[to.id]){
        times[to.id]=lowest+delay;
        prev[to.id]={e,from:at,to:to.id,t0:lowest,t1:lowest+delay,dir:e.a===all[at]};
      }
    }
  }
  // Branch out toward several regions. The path chosen depends on the origin.
  const used=new Set(),segments=[];
  function follow(i){
    while(i!==count&&!used.has(i)&&prev[i]){
      used.add(i);segments.push(prev[i]);i=prev[i].from;
    }
  }
  for(const n of neurons)if(times[n.id]<.34)follow(n.id);
  for(const link of start)follow(link.to.id);
  const terminals=[];
  for(let k=0;k<13;k++){
    let winner=-1,best=0;
    const reach=k<5?1.1+rand()*1.14:.39+rand()*.91;
    for(let j=0;j<count;j++){
      if(used.has(j)||!prev[j])continue;
      const n=neurons[j];
      let proximity=166;
      for(const e of terminals)proximity=min(proximity,distance(n,e));
      const score=(.55+rand()*.45)*(proximity+28)/(1+Math.abs(times[j]-reach)*3.3);
      if(score>best){winner=j;best=score}
    }
    if(winner<0)break;
    follow(winner);terminals.push(neurons[winner]);
  }
  const local=[];
  for(let i=0;i<N;i++){
    if(kind[i]===3)continue;
    const dx=xyz[3*i]+CX-root.x,dy=xyz[3*i+1]+CY-root.y,dz=xyz[3*i+2]-root.z;
    const d2=dx*dx+dy*dy+dz*dz;
    if(d2<86*86)local.push({i,d:Math.sqrt(d2)});
  }
  return {root,start,local,segments,lit:[...used].map(id=>({n:neurons[id],time:times[id]})),birth:now,retire:Infinity};
}
// The halo around the brain answers each signal in its colour.
function flashGlow(pal,strength){
  if(!flash||reduced.matches||!flash.animate)return;
  flash.style.setProperty('--flash',pal===red?'var(--red)':'var(--blue)');
  flash.animate([{opacity:0,transform:'scale(.7)'},{opacity:.42*strength,transform:'scale(1)',offset:.22},{opacity:0,transform:'scale(1.12)'}],
    {duration:2200,easing:'cubic-bezier(.16,1,.3,1)'});
}
// A click: a full-strength signal in red or blue. It replaces the previous click's, not the brain's own.
function fire(p) {
  dismissHint();
  for(const a of active)if(!a.auto&&!Number.isFinite(a.retire))a.retire=now;
  const burst=route(p);
  burst.pal=anyPalette();burst.gain=1;
  active.push(burst);
  trim();
  selection=burst.root;
  flashGlow(burst.pal,1);
  wake();
}
// Attach the one-time invitation to an actual junction on the front of the brain.
// The same button stays available on keyboard focus after the invitation fades.
const hint=document.querySelector('.brain-hint');
let hintNeuron, hintDone=false;
function placeHint(){
  const left=art.offsetLeft-art.offsetWidth/2, top=art.offsetTop-art.offsetHeight/2;
  const above=left+150*scale<185 && top+127*scale>92;
  const x=above?490:max(128,(185-left)/scale-OX);
  const distanceToHint=n=>Math.hypot(n.x-x,n.y-(above?94:219));
  hintNeuron=neurons.filter(n=>n.z>95).reduce((a,b)=>distanceToHint(a)<distanceToHint(b)?a:b);
  hint.classList.toggle('above',above);
  hint.textContent=matchMedia('(pointer:coarse)').matches?'Tap a neuron':'Click a neuron';
  hint.style.left=left+(hintNeuron.x+OX)*scale+'px';
  hint.style.top=top+(hintNeuron.y+OY)*scale+'px';
  hint.hidden=false;
}
function dismissHint(){
  hintDone=true;
  hint.classList.remove('shown');
}
hint.addEventListener('click',()=>fire(hintNeuron));
setTimeout(()=>{
  if(hintDone||scrollY>12)return;
  hint.classList.add('shown');
  setTimeout(dismissHint,5200);
},1750);
// The brain's own activity: a lighter signal from a random neuron on the visible side, which fades by itself.
let nextAuto=1.2;
function fireAuto(){
  const candidates=neurons.filter(n=>n.vis>.4);
  if(!candidates.length)return;
  const burst=route(candidates[(Math.random()*candidates.length)|0]);
  burst.pal=progress>.43?red:anyPalette();burst.gain=.48+Math.random()*.22;burst.auto=true;burst.retire=now+2.1;
  active.push(burst);
  trim();
  flashGlow(burst.pal,burst.gain*.7);
}
function trim(){
  while(active.length>6){
    const i=active.findIndex(a=>a.auto);
    active.splice(i<0?0:i,1);
  }
}
function play(a) {
  const still=reduced.matches,age=still?2.24:now-a.birth,pal=a.pal;
  if(still&&a.auto)return;
  const exit=(still?(a.retire===Infinity?1:0):1-ease((now-a.retire)/1.72))*a.gain*(1-ease((progress-.59)/.213));
  if(exit<=.001)return;
  const root=a.root;
  pose(root);
  for (const {e} of a.start)project(e);
  const after=still?-1:mod(age-4.25,4.45),echo=age>4.25&&!still;
  const u=root.u,v=root.w;
  if(age<.82) {
    const q=age/.82;
    glow(u,v,79*detail,(1-q)*.46*exit,pal.aura);
    circle(u,v,(8+53*(1-(1-q)**2))*detail,1.4*detail,pal.css,.9*(1-q)**2*exit);
    for(const p of a.local){
      if(colorIndex[p.i]<1)continue;
      const d=p.d,amp=clamp(1-Math.abs(d-116*age)/15)*(1-d/88);
      if(amp>.03)dot(screenX[p.i],screenY[p.i],size[p.i]*(1+amp*.79),pal.css,amp*exit);
    }
  }
  for(const f of a.segments){
    if(f.t0>age)continue;
    const local=f.t1<.57,pass=echo&&local&&after>f.t0?after:age;
    const t=clamp((pass-f.t0)/(f.t1-f.t0));
    const launch=clamp((age-f.t0)/(f.t1-f.t0));
    const tail=max(0,pass-f.t1);
    const hold=(local?.67:.21)*(1-ease((f.t1-.58)/1.2));
    const power=exit*(.12+.88*f.e.vis)*(hold+(1-hold)*Math.exp(-tail*1.08));
    const e=f.e;
    if(launch>=1){
      stroke(e,power*.49,1.55*detail,pal.css);
    }else{
      const start=f.dir?0:1,end=f.dir?launch:1-launch;
      trace(e,start,end,1.67*detail,pal.css,.56*power);
    }
    if(t>0&&t<1&&!still)glint(e,t,f.dir,exit*(.18+.82*e.vis),pal);
  }
  for(const {n,time} of a.lit){
    if(age<time)continue;
    const e=echo&&time<.57&&after>=time?after:age;
    const t=e-time,flash=Math.exp(-4.4*t);
    const amp=exit*(.09+.91*n.vis)*max((time<.58?.75:.23)*(1-ease((time-.62)/1.1)),Math.exp(-t*.97));
    if(amp<.015)continue;
    const r=(n.r+.58+1.64*flash)*detail;
    glow(n.u,n.w,(14+15*flash)*Math.sqrt(detail),amp*.52,pal.light);
    dot(n.u,n.w,r+1.06*detail,portfolioPalette.highlight,amp*.89);
    dot(n.u,n.w,r,pal.css,amp);
    dot(n.u,n.w,r*.49,pal.core,amp);
    if(!still&&t<.35)circle(n.u,n.w,(6+12*t/.35)*detail,1*detail,pal.css,.66*exit*(1-t/.35)**2);
  }
  const wave=still?.5:.5+.5*Math.cos(age*3.15);
  const beat=still?0:Math.exp(-age*4.5);
  const r=(7.45+.74*wave+beat*3.7)*detail*(a.auto?.6:1);
  const marker=exit*(.22+.78*root.vis);
  glow(u,v,(45+9*wave)*Math.sqrt(detail),marker*.57,pal.aura);
  glow(u,v,(21+3*wave)*Math.sqrt(detail),marker*.63,pal.light);
  dot(u,v,r+1.55*detail,portfolioPalette.highlight,marker);
  dot(u,v,r,pal.css,marker);
  dot(u,v,r*.65,pal.core,marker);
  dot(u,v,r*.34,pal.hi,marker);
  circle(u,v,r+4.92*detail,1.36*detail,pal.css,.89*marker);
}
function paint(){
  syncModel();
  if(!press)drift=reduced.matches?0:Math.sin(now*.82)*2.25*(1-ease(progress/.68));
  body.style.transform='translate3d(0,'+(drift*scale).toFixed(3)+'px,0)';
  ctx.clearRect(-OX,-OY,W+2,H+2);
  ambient();
  active=active.filter(a=>a.retire===Infinity||(!reduced.matches&&now-a.retire<1.72));
  for(const a of active)play(a);
  if(exitNeuron&&!reduced.matches&&progress>.63){
    const {u,w}=exitNeuron, gain=ease((progress-.63)/.15)*(1-ease((progress-.85)/.025));
    const r=3.8/(scale*zoom);
    glow(u,w,r*6.8,gain*.68,red.light);
    dot(u,w,r,red.css,gain);
    dot(u,w,r*.42,red.hi,gain);
  }
  if(!press?.drag&&pointer&&progress<.72){
    const u=pointer.x,v=pointer.y;
    if(!selection||Math.hypot(u-selection.u,v-selection.w)>22*detail){
      circle(u,v,12*detail,1.15*detail,portfolioPalette.secondary,.74);
      dot(u,v,2.8*detail,portfolioPalette.ink,.92);
    }
  }
  ctx.globalAlpha=1;
}
let pending=0,last=null;
let gone=false;function wake(){if(!pending&&!following&&!document.hidden&&!gone)pending=requestAnimationFrame(frame)}
function frame(stamp){
  pending=0;
  const dt=last===null?0:min(.095,max(0,(stamp-last)*.001));
  last=stamp;now+=dt;
  if(!reduced.matches&&progress<.59&&now>=nextAuto){fireAuto();nextAuto=now+1.4+Math.random()*2.4}
  paint();
  if(!reduced.matches)wake();
}
function locationOf(e){
  const box=art.getBoundingClientRect();
  return {x:(e.clientX-box.left)*W/box.width-OX,y:(e.clientY-box.top)*H/box.height-OY-drift};
}
function hoverClear(){pointer=null;scene.style.cursor='default';wake()}
function stopDrag(){
  if(!press)return;
  const {id,drag}=press;press=null;
  if(scene.hasPointerCapture(id))scene.releasePointerCapture(id);
  if(drag)dirty=true;
  hoverClear();
}
function dragTo(e){
  // A press that moves is a swipe or a scroll, not a click: it doesn't fire.
  if(press.drag)return;
  const dx=e.clientX-press.x,dy=e.clientY-press.y,threshold=press.touch?7:4;
  if(dx*dx+dy*dy<threshold*threshold)return;
  press.drag=true;
  pointer=null;
}
scene.addEventListener('pointerdown',e=>{
  if(press||e.isPrimary===false||e.button!==0)return;
  if(dirty)syncModel();
  const {x,y}=locationOf(e),origin=pickAt(x,y);
  pointer=null;
  press={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',drag:false,origin};
  scene.setPointerCapture(e.pointerId);wake();
});
scene.addEventListener('pointermove',e=>{
  if(press){
    if(e.pointerId!==press.id)return;
    dragTo(e);return;
  }
  if(e.pointerType==='touch')return;
  const p=locationOf(e);
  if(p.x<0||p.y<0||p.x>1020||p.y>800||!surfaceAt(p.x,p.y)){hoverClear();return}
  pointer=p;scene.style.cursor='pointer';wake();
});
scene.addEventListener('pointerup',e=>{
  if(!press||press.id!==e.pointerId)return;
  dragTo(e);
  const {origin,drag}=press;
  stopDrag();
  if(!drag&&origin)fire(origin);
  if(e.pointerType==='mouse')scene.style.cursor='default';
});
scene.addEventListener('pointerleave',()=>{if(!press)hoverClear()});
for(const type of ['pointercancel','lostpointercapture'])scene.addEventListener(type,e=>{
  if(press&&e.pointerId===press.id)stopDrag();
});
window.addEventListener('blur',stopDrag);
scene.addEventListener('dragstart',e=>e.preventDefault());

document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopDrag();cancelAnimationFrame(pending);pending=0}else{last=null;wake()}
});
window.addEventListener('resize',()=>{stopDrag();resize();wake()});
if(reduced.addEventListener)reduced.addEventListener('change',()=>{last=null;wake()});
// Match the light and dark palettes in the software renderer.
const particleOpacity = new Uint8Array(colors.length);
let night,particleInk,particlePaper,packedInk;
function updateBrainColors() {
  night = portfolioPalette.night;
  const rgb = portfolioPalette.inkRGB;
  particleInk = rgb.map(channel => channel / 255);
  particlePaper = portfolioPalette.paperRGB.map(channel => channel / 255);
  packedInk = rgb[0] | (rgb[1] << 8) | (rgb[2] << 16);
  intensity.forEach((strength, index) => {
    const alpha = night ? (.05 + .95 * strength) * (.745 + .255 * strength) : strength;
    particleOpacity[index] = Math.round(255 * alpha);
  });
}
updateBrainColors();
document.addEventListener('portfolio-theme-change', () => {
  updateBrainColors();
  dirty=true;
  wake();
});

const stage=document.querySelector('.brain');
// Keep one real, front-facing fibre in the final camera pose. The next scene
// follows this exact curve, beginning at the neuron highlighted in paint().
function exit(){
  exitPath=exitNeuron=null;
  const m=turnAbout(TURN),zoom=ZOOM;
  const w=art.offsetWidth,h=art.offsetHeight,left=art.offsetLeft-w/2,top=art.offsetTop-h/2;
  const ox=stage.offsetWidth*.5,oy=stage.offsetHeight*.4865;
  const vw=stage.clientWidth,vh=stage.clientHeight,unit=min(vw,vh);
  const at=p=>{
    const x=p.x-CX,y=p.y-CY,z=p.z;
    const sx=left+(m[0]*x+m[1]*y+m[2]*z+CX+OX)/W*w,sy=top+(m[3]*x+m[4]*y+m[5]*z+CY+OY)/H*h;
    return {x:ox+zoom*(sx-ox),y:oy+zoom*(sy-oy),d:m[6]*x+m[7]*y+m[8]*z};
  };
  const inside=q=>q.x>vw*.14&&q.x<vw*.86&&q.y>vh*.18&&q.y<vh*.82;
  let best=-Infinity;
  for(const e of fibres){
    const a=at(e.a),b=at(e.b);
    if(a.d<-20||b.d<-20||!inside(a)||!inside(b))continue;
    const length=Math.hypot(a.x-b.x,a.y-b.y)/unit;
    const offCentre=Math.hypot((a.x+b.x)/2-vw/2,(a.y+b.y)/2-vh/2)/unit;
    const score=-4*Math.abs(length-.3)+(a.d+b.d)/400-1.65*offCentre;
    if(score<=best)continue;
    best=score;
    const c1=at(e.handle1),c2=at(e.handle2);
    const far=q=>Math.hypot(q.x-vw/2,q.y-vh/2);
    const forward=far(b)>=far(a);
    exitNeuron=forward?e.a:e.b;
    exitPath=forward?{a,c1,c2,b}:{a:b,c1:c2,c2:c1,b:a};
  }
  return exitPath;
}

// Growth and the brain share one smoothed scroll position. During scrolling
// paint synchronously with the camera, then return to the idle signal loop.
function show(p,moving,stamp){
  if(gone&&p>=1)return;
  if(!hintDone&&p>.006)dismissHint();
  progress=p;
  const still=reduced.matches;
  const t=clamp(p/.85),turn=still?0:TURN*ease(t);
  zoom=still?1:1+(ZOOM-1)*Math.pow(ease((p-.06)/.79),1.36);
  const fade=1-ease((p-.78)/.22);
  stage.style.transform='scale('+zoom.toFixed(4)+')';
  stage.style.opacity=fade.toFixed(3);
  gone=fade<.002;
  stage.style.visibility=gone?'hidden':'visible';
  cancelAnimationFrame(pending);pending=0;
  following=moving&&!gone;
  if(gone){last=null;return}
  const next=turnAbout(turn);
  if(Math.abs(next[0]-rotation[0])+Math.abs(next[2]-rotation[2])>1e-6){
    rotation=next;dirty=true;
  }
  frame(stamp);
}
loadCloud();resize();
window.brainMotion={exit,show};
wake();
}
