const canvas=document.querySelector('#cloud'),ctx=canvas.getContext('2d')
const {sin,cos,PI}=Math,tau=PI*2
let shape=0,ax=.21,ay=-.29,tx=ax,ty=ay,drag,visible=false
const points=new Float32Array(420*100*6)
const motion=new Float32Array(420*100*4)
const dialog=document.querySelector('dialog')
let pixels,imageData,pending=0,settle=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function path(u){
 if(shape===0)return [(sin(u)+2*sin(2*u))*.25,(cos(u)-2*cos(2*u))*.25,-.29*sin(3*u)]
 if(shape===1)return [.59*cos(u),.59*sin(u),.26*sin(4*u)]
 return [.69*cos(u),.34*sin(u*2),.36*sin(u)]
}
function build(){
 let index=0
 motion.fill(0)
 // Orthogonal frame along the knot, with rings sampled around each tangent.
 for(let i=0;i<420;i++){
  const u=tau*i/420,p=path(u),d=path(u+.001).map((v,k)=>v-p[k])
  const a=Math.atan2(d[1],d[0]),b=Math.atan2(d[2],Math.hypot(d[0],d[1]))
  for(let j=0;j<100;j++){
   const v=tau*j/100+.23*sin(5*u),r=.223+.018*cos(7*u+3*v)
   const x=-sin(a)*cos(v)-cos(a)*sin(b)*sin(v),y=cos(a)*cos(v)-sin(a)*sin(b)*sin(v),z=cos(b)*sin(v)
   points[index++]=p[0]+r*x;points[index++]=p[1]+r*y;points[index++]=p[2]+r*z
   points[index++]=x;points[index++]=y;points[index++]=z
  }
 }
 document.querySelector('output').textContent=canvas.hidden?'ACID // 01':'FORM // 0'+(shape+2)
 wake()
}
build()
document.querySelectorAll('.controls button').forEach((el,i)=>el.onclick=()=>{
  const next=((canvas.hidden?0:shape+1)+(i?1:3))%4
 canvas.hidden=!next
 document.querySelector('#cat').hidden=!!next
 shape=Math.max(0,next-1);tx=.21;ty=-.29;build()
})
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
let mouse=null
canvas.onpointerleave=()=>mouse=null
canvas.onlostpointercapture=()=>{drag=null;mouse=null}
canvas.onpointermove=e=>{
 const box=canvas.getBoundingClientRect()
 mouse=[(e.clientX-box.left)/box.width*2-1,(e.clientY-box.top)/box.height*2-1]
 if(drag){ty+=(e.clientX-drag.clientX)*.009;tx-=(e.clientY-drag.clientY)*.009;drag=e;wake()}
}
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 ty+=({ArrowRight:.2,ArrowLeft:-.2}[e.key]||0)
 tx+=({ArrowUp:.2,ArrowDown:-.2}[e.key]||0)
 wake()
}
function wake(){
 if(!pending&&visible&&!document.hidden&&!dialog.open&&pixels)pending=requestAnimationFrame(frame)
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(canvas)
new MutationObserver(wake).observe(dialog,{attributes:true,attributeFilter:['open']})
new MutationObserver(wake).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
document.addEventListener('visibilitychange',wake)
reduced.addEventListener('change',wake)
new ResizeObserver(()=>{
 const width=Math.max(2,Math.min(900,Math.round(canvas.clientWidth*Math.min(1.75,devicePixelRatio*1.35))))
 if(pixels&&width===canvas.width)return
 canvas.width=canvas.height=width
 imageData=ctx.createImageData(width,width)
 pixels=new Uint32Array(imageData.data.buffer)
 wake()
}).observe(canvas)
// Blend a monochrome particle into a reusable RGBA buffer.
function blend(i,alpha,rgb){
 const old=pixels[i]>>>24
 pixels[i]=rgb|((old+alpha*(255-old))<<24)
}
let prev=0,time=0
function frame(now){
 pending=0
 if(!visible||document.hidden||dialog.open)return
 if(now-prev<29){wake();return}
 const dt=Math.min(60,now-prev);prev=now
 if(!drag&&!reduced.matches)time+=dt*.00032
 ax+=(tx-ax)*.15;ay+=(ty-ay)*.15
 const A=ax+.19*sin(time),B=ay+.31*sin(.69*time),C=-.42+.18*cos(time*.7)
 const sa=sin(A),ca=cos(A),sb=sin(B),cb=cos(B),sc=sin(C),cc=cos(C)
 const s=canvas.width/2,light=document.documentElement.classList.contains('light')
 const width=canvas.width,rgb=light?0x006f42:0x32ffbc
 pixels.fill(0)
 if(mouse)settle=48
 else if(settle)settle--
 const moving=settle>0&&!reduced.matches
 let j=0
 for(let i=0;i<points.length;i+=6){
  const x=points[i],y=points[i+1],z=points[i+2],n=points[i+3],m=points[i+4],l=points[i+5]
  const X=x*cb+z*sb,Z=z*cb-x*sb,Y=y*ca-Z*sa,D=y*sa+Z*ca
  const normal=(l*cb-n*sb)*ca+m*sa
  const edge=1-Math.abs(normal),glow=edge*edge*edge
  const k= .90*s/(1-.18*D),r=s*(.0032+.0018*D+.0014*glow)
  const opacity=Math.min(1,(.43+.3*D+.55*glow+.2*normal)*(normal<0?.46:1))
  let px=k*(X*cc-Y*sc),py=k*(Y*cc+X*sc)
  if(moving){
   const ox=motion[j],oy=motion[j+1]
   let vx=motion[j+2]*.8-ox*.09,vy=motion[j+3]*.8-oy*.09
   if(mouse){
    const dx=px/s+ox-mouse[0],dy=py/s+oy-mouse[1],d=dx*dx+dy*dy
    if(d<.055){
     const force=(1-d/.055)**2*.52
     vx+=(dx-dy*.35)*force;vy+=(dy+dx*.35)*force
    }
   }
   motion[j+2]=vx;motion[j+3]=vy
   px+=s*(motion[j]=ox+vx);py+=s*(motion[j+1]=oy+vy)
   j+=4
  }
  const u=s+px,v=s+py
  if(u<0||v<0||u>=width-1||v>=width-1)continue
  const ix=u|0,iy=v|0,offset=iy*width+ix
  const fx=u-ix,fy=v-iy,a=opacity*r*r
  blend(offset,Math.min(1,a*(1-fx)*(1-fy)),rgb)
  blend(offset+1,Math.min(1,a*fx*(1-fy)),rgb)
  blend(offset+width,Math.min(1,a*(1-fx)*fy),rgb)
  blend(offset+width+1,Math.min(1,a*fx*fy),rgb)
 }
 ctx.putImageData(imageData,0,0)
 if(!reduced.matches||Math.abs(tx-ax)+Math.abs(ty-ay)>.001)wake()
}


