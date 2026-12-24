(async function(){
const surface=document.querySelector('#yuna');
const model=await loadYuna();
const noMotion=matchMedia('(prefers-reduced-motion: reduce)');
let yaw=0,pitch=0,aimX=0,aimY=0,last=0,drag=null,spin=0,bounce=-10;
function love(x,y){
 bounce=performance.now()/1000;hearts(x,y)
}
surface.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 surface.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,d:0};
};
window.addEventListener('pointermove',e=>{
 if(drag&&e.pointerId===drag.id){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.d=Math.max(drag.d,Math.hypot(dx,dy));
 aimX=drag.yaw+dx*4.6/surface.clientWidth;aimY=Math.min(.57,Math.max(-.57,drag.pitch+dy*2/surface.clientWidth));return
 }
 if(drag||e.pointerType==='touch'||noMotion.matches||modal.open)return;
 aimX=spin+(e.clientX/innerWidth-.5)*.8;aimY=(e.clientY/innerHeight-.43)*.45
});
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 if(e.type==='pointerup'&&drag.d<6)love(e.clientX,e.clientY);
 drag=null;
 spin=Math.round(yaw/(Math.PI*2))*Math.PI*2;aimX=spin;aimY=0
}
surface.onlostpointercapture=surface.onpointercancel=surface.onpointerup=release;
surface.onkeydown=e=>{
 let r=surface.getBoundingClientRect();
 if([' ','Enter'].includes(e.key))love(r.left+r.width/2,r.top+r.height/2);
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft')aimX+=(e.key==='ArrowRight'?1:-1)*.45;
 else if(e.key==='Home'||e.key==='Escape'){aimX=spin=Math.round(yaw/(Math.PI*2))*Math.PI*2;aimY=0}
 else return;
 e.preventDefault()
};

const settings={alpha:true,antialias:true,premultipliedAlpha:true};
const ctx=surface.getContext('webgl2',settings)||surface.getContext('webgl',settings);
const draw=ctx?gpuYuna(surface,ctx,model):software3D(surface,model);
let start=null,previousPose='';
function animate(ms){
 requestAnimationFrame(animate);
 if(document.hidden||modal.open)return;
 if(start===null)start=ms;
 const t=ms/1000,dt=Math.min(.18,t-last);
 if(last && dt<(ctx ? .015 : .045))return;
 last=t;
 const ease=1-Math.exp(-dt*(drag?19:8));
 yaw+=(aimX-yaw)*ease;pitch+=(aimY-pitch)*ease;
 const age=t-bounce,swing=age<.8&&!noMotion.matches?Math.sin(age*7.85)*Math.exp(-age*3.1):0;
 const wink=Math.max(0,Math.min(1,2.6-Math.abs(age-.26)*12));
 const pose=[yaw,pitch,wink,surface.width].map(x=>x.toFixed(4)).join('/');
 if(noMotion.matches&&pose===previousPose&&ctx&&!ctx.isContextLost())return;
 previousPose=pose;
 model.update(noMotion.matches?1/24:(ms-start)/1000+1/24,wink);
 draw(yaw,pitch,swing*.21,swing*.24)
}
requestAnimationFrame(animate)
})().catch(err=>{console.error(err);document.querySelector('.hint span').textContent='Не удалось загрузить Юну. Обнови страницу.'});

function gpuYuna(surface,ctx,model){
 const T=THREE;
 const renderer=new T.WebGLRenderer({canvas:surface,context:ctx,alpha:true,antialias:true,premultipliedAlpha:true});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.28,3.28,3.525,-3.035,.1,30);
 camera.position.z=10;
 const head=new T.Group();scene.add(head);
 const resize=()=>{const size=Math.min(1360,Math.ceil(surface.clientWidth*Math.max(2,devicePixelRatio)));renderer.setSize(size,size,false)};
 new ResizeObserver(resize).observe(surface);resize();
 const vertexShader=`
 attribute float shine;
 attribute vec3 tint;
 varying vec3 v;
 void main(){
  vec3 n=normalize(normalMatrix*normal+vec3(0.,0.,.00001));
  float light=max(0.,dot(n,vec3(-.424,.707,.565)));
  float fill=max(0.,dot(n,vec3(.87,.218,.437)));
  float spec=pow(max(0.,dot(n,vec3(-.239,.4,.884))),28.)*shine;
  float edge=pow(max(0.,1.-abs(n.z)),3.);
  vec3 brightness=vec3(.824,.732,.755)+light*vec3(.27,.247,.199)+fill*vec3(.09,.112,.20)+vec3(.05*n.y);
  v=shine < 0. ? tint:tint*brightness+spec*vec3(1.,.89,.94)+edge*vec3(.145,.076,.133);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
 function shader(add){
  return new T.ShaderMaterial({vertexShader,fragmentShader:`
    varying vec3 v;
    void main(){gl_FragColor=vec4(v,${add?'clamp(max(max(v.x,v.y),v.z)*.76,0.,1.)':'1.'});}`,
    side:T.DoubleSide,transparent:add,depthWrite:!add,forceSinglePass:true,
    blending:add?T.CustomBlending:T.NoBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
 }
 const opaque=shader(false),glow=shader(true),batches=[];
 for(const parts of model.sets.values()){
  const first=parts[0],N=parts.reduce((s,p)=>s+p.n,0),positions=new Float32Array(3*N),normals=new Int8Array(3*N),tints=new Float32Array(3*N),shine=new Float32Array(N);
  const indices=new Uint32Array(parts.reduce((s,p)=>s+p.indices.length,0));
  let base=0,idx=0;
  for(let p of parts){
   positions.set(p.pos,3*base);normals.set(p.norm,3*base);tints.set(p.rgb,3*base);shine.set(p.shine,base);
   for(let j=0;j<p.indices.length;j++)indices[idx++]=p.indices[j]+base;
   base+=p.n
  }
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(positions,3);
  geo.setAttribute('position',pos);geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
  geo.setAttribute('tint',new T.BufferAttribute(tints,3));geo.setAttribute('shine',new T.BufferAttribute(shine,1));geo.setIndex(new T.BufferAttribute(indices,1));
  if(first.k)pos.setUsage(T.DynamicDrawUsage);
  const mesh=new T.Mesh(geo,first.add?glow:opaque);
  mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
  (first.sky?scene:head).add(mesh);
  batches.push({mesh,parts,pos,first})
 }
 return function(yaw,pitch,roll,lift){
  head.rotation.set(pitch,yaw,roll,'YXZ');head.position.y=lift;
  for(let {mesh,parts,pos,first} of batches){
   const f=first.frame;
   mesh.matrix.set(f[0],f[1],f[2],f[3],f[4],f[5],f[6],f[7],f[8],f[9],f[10],f[11],0,0,0,1);
   mesh.matrixWorldNeedsUpdate=true;
   if(first.k){
    let idx=0;for(let p of parts){pos.array.set(p.pos,idx);idx+=p.pos.length}
    pos.needsUpdate=true
   }
  }
  renderer.render(scene,camera)
 }
}

