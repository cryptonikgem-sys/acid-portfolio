(async function(){
const surface=document.querySelector('#neko'),{N,groups}=nekoData;
const load=async path=>{const img=new Image();img.src=path;await img.decode();return img};
const [data,eye,skin]=await Promise.all([fetch('acid-dev/neko.bin').then(r=>r.arrayBuffer()),load('acid-dev/NEKO_Aurora.png'),load('acid-dev/NEKO_Rouge.png')]);
const positions=new Float32Array(data,0,N*3),normals=new Float32Array(data,12*N,N*3),uv=new Float32Array(data,24*N,N*2),occlusion=new Float32Array(data,32*N,N),ids=new Uint16Array(data,36*N);
const colors={1:0x21182f,3:0xdeccef,4:0x352944,5:0xff9a5d,6:0xff629c,7:0xfff9fa,11:0xff96c9,12:0x302339,13:0xffedf7,14:0xffffff,15:0x2d1427,16:0x85243b,17:0x92566d,18:0xfffdfa,19:0xff7c91,20:0xffffff,21:0xbba4d8,22:0x20172e};
const noMotion=matchMedia('(prefers-reduced-motion: reduce)');
let yaw=0,pitch=0,aimX=0,aimY=0,last=0,drag=null,spin=0,bounce=-10,blinkAt=3;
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
const ctx=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})||surface.getContext('webgl',{alpha:true,antialias:true});
const T=THREE;
let draw;
if(ctx){
 const renderer=new T.WebGLRenderer({canvas:surface,context:ctx,alpha:true,antialias:true});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.24,.24,.24,-.24,.01,4),root=new T.Group();
 scene.add(root);camera.position.z=1;
 const resize=()=>{const size=Math.min(1200,Math.ceil(surface.clientWidth*Math.max(1.4,devicePixelRatio)));renderer.setSize(size,size,false)};
 new ResizeObserver(resize).observe(surface);resize();
 const map=img=>{const tex=new T.Texture(img);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex};
 const eyes=map(eye),face=map(skin);
 const materials={},lids=[],ears=[];
 const pos=new T.BufferAttribute(positions,3),norm=new T.BufferAttribute(normals,3),coords=new T.BufferAttribute(uv,2),index=new T.BufferAttribute(ids,1);
 const shade=new Float32Array(N*3),ao=new T.BufferAttribute(shade,3);
 for(const [part,m,start,count,base,len] of groups){
  for(let i=base;i<base+len;i++){
   let v=Math.pow(occlusion[i],m===14?.22:m===20?.55:1.04);
   shade[3*i]=v;shade[3*i+1]=v**1.19;shade[3*i+2]=v**.67
  }
  if(!materials[m]){
   const metal=[3,4,5,12,22].includes(m),bright=[11,18,14,6].includes(m);
   let material=new T.MeshPhongMaterial({color:colors[m],side:T.DoubleSide,vertexColors:true,
    map:m===14?eyes:m===20?face:null,shininess:metal?48:22,specular:metal?0x4c3b55:m===20?0x151110:0x292030,
    emissive:bright?colors[m]:0,emissiveIntensity:m===14?.28:bright?.25:0,emissiveMap:m===14?eyes:null});
   if(m===14)material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = diffuseColor.brg;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance = totalEmissiveRadiance.brg;')};
   materials[m]=material
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',pos);geo.setAttribute('normal',norm);geo.setAttribute('uv',coords);geo.setAttribute('color',ao);geo.setIndex(index);geo.setDrawRange(start,count);
  const mesh=new T.Mesh(geo,materials[m]);mesh.frustumCulled=false;root.add(mesh);
  if((part===3||part===4)&&[14,15,16,18].includes(m))lids.push({mesh,m,part});
  if(part===1||part===2)ears.push({mesh,dir:part===1?1:-1})
 }
 scene.add(new T.HemisphereLight(0xfff3ff,0xffcbec,1.66));
 function sun(color,power,x,y,z){let a=new T.DirectionalLight(color,power);a.position.set(x,y,z);scene.add(a)}
 sun(0xffefd9,1.75,-3,5,4);sun(0xcbbaff,1.13,4,1,2);sun(0xff86d3,2.1,2,2,-3);sun(0xfface0,1.8,-3,0,-2);
 draw=(time,ang,up,roll,lift,shut,twitch)=>{
 root.rotation.set(up,ang,roll,'YXZ');root.position.y=lift;
 for(const {mesh,m,part} of lids){
  let s=Math.max(.025,1-(part===4?Math.max(shut,twitch):shut));
  mesh.scale.y=s;mesh.position.y=-.024*(1-s);
  mesh.visible=m===15||m===16||s>.12
 }
 for(const {mesh,dir} of ears){
  let a=dir*(twitch*.15+.028*Math.sin(time*3+dir));mesh.rotation.z=a;
  mesh.position.x=.106*dir*(1-Math.cos(a))+.102*Math.sin(a);
  mesh.position.y=.102*(1-Math.cos(a))-.106*dir*Math.sin(a)
 }
 renderer.render(scene,camera)
 }
}else{
 draw=software3D(surface,{N,groups,positions,normals,uv,occlusion,ids,colors,eye,skin});
}
function animate(ms){
 requestAnimationFrame(animate);if(document.hidden||modal.open)return;
 const t=ms/1000,dt=Math.min(.06,t-last),v=noMotion.matches?0:t;
 if(dt<.015||(!ctx&&dt<.033))return;last=t;
 let effort=1-Math.exp(-dt*(drag?19:8));
 yaw+=(aimX-yaw)*effort;pitch+=(aimY-pitch)*effort;
 const age=t-bounce,swing=age<.8&&!noMotion.matches?Math.sin(age*7.85)*Math.exp(-age*3.1):0;
 let shut=noMotion.matches?0:Math.max(0,1-Math.abs(t-blinkAt)*10);
 if(t>blinkAt+.2)blinkAt=t+2.6+Math.random()*3;
 const wink=Math.max(0,Math.min(1,2.6-Math.abs(age-.26)*12));
 draw(v,yaw+.038*Math.sin(v*.94),pitch+.026*Math.sin(v*1.6),.04*Math.sin(v*1.25)+swing*.21,.006*Math.sin(v*2)+swing*.021,shut,wink)
}
requestAnimationFrame(animate)
})()
