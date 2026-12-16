const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const {sin,cos,PI}=Math,tau=PI*2
let shape=0,points=[],ax=.21,ay=-.29,tx=ax,ty=ay,drag,visible=true
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function path(u){
 if(shape===0)return [(sin(u)+2*sin(2*u))*.25,(cos(u)-2*cos(2*u))*.25,-.29*sin(3*u)]
 if(shape===1)return [.59*cos(u),.59*sin(u),.26*sin(4*u)]
 return [.69*cos(u),.34*sin(u*2),.36*sin(u)]
}
function build(){
 points=[]
 // Orthogonal frame along the knot, with rings sampled around each tangent.
 for(let i=0;i<420;i++){
  const u=tau*i/420,p=path(u),d=path(u+.001).map((v,k)=>v-p[k])
  const a=Math.atan2(d[1],d[0]),b=Math.atan2(d[2],Math.hypot(d[0],d[1]))
  for(let j=0;j<100;j++){
   const v=tau*j/100+.23*sin(5*u),r=.223+.018*cos(7*u+3*v)
   const x=-sin(a)*cos(v)-cos(a)*sin(b)*sin(v),y=cos(a)*cos(v)-sin(a)*sin(b)*sin(v),z=cos(b)*sin(v)
   points.push([p[0]+r*x,p[1]+r*y,p[2]+r*z,x,y,z])
  }
 }
 document.querySelector('output').textContent='0'+(shape+1)+' / 03'
}
build()
document.querySelectorAll('.controls button').forEach((el,i)=>el.onclick=()=>{
 shape=(shape+(i?1:2))%3;tx=.21;ty=-.29;build()
})
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
let mouse=null
const motion=new Float32Array(420*100*4)
canvas.onpointerleave=()=>mouse=null
canvas.onlostpointercapture=()=>{drag=null;mouse=null}
canvas.onpointermove=e=>{
 const box=canvas.getBoundingClientRect()
 mouse=[(e.clientX-box.left)/box.width*2-1,(e.clientY-box.top)/box.height*2-1]
 if(drag){ty+=(e.clientX-drag.clientX)*.009;tx-=(e.clientY-drag.clientY)*.009;drag=e}
}
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 ty+=({ArrowRight:.2,ArrowLeft:-.2}[e.key]||0)
 tx+=({ArrowUp:.2,ArrowDown:-.2}[e.key]||0)
}
new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(canvas)
new ResizeObserver(()=>canvas.width=canvas.height=Math.min(1500,Math.round(canvas.clientWidth*Math.max(1.6,devicePixelRatio)))).observe(canvas)
let prev=0,time=0
function frame(now){
 requestAnimationFrame(frame)
 if(!visible||document.querySelector('dialog').open||now-prev<30)return
 const dt=Math.min(60,now-prev);prev=now
 if(!drag&&!reduced.matches)time+=dt*.00032
 ax+=(tx-ax)*.15;ay+=(ty-ay)*.15
 const A=ax+.19*sin(time),B=ay+.31*sin(.69*time),C=-.42+.18*cos(time*.7)
 const sa=sin(A),ca=cos(A),sb=sin(B),cb=cos(B),sc=sin(C),cc=cos(C)
 const s=canvas.width/2,light=document.documentElement.classList.contains('light')
 ctx.clearRect(0,0,s*2,s*2)
 ctx.fillStyle=light?'#426f00':'#bcff32'
 let j=0
 for(const [x,y,z,n,m,l] of points){
  const X=x*cb+z*sb,Z=z*cb-x*sb,Y=y*ca-Z*sa,D=y*sa+Z*ca
  const normal=(l*cb-n*sb)*ca+m*sa
  const glow=Math.pow(1-Math.abs(normal),3)
  const k= .90*s/(1-.18*D),r=s*(.0032+.0018*D+.0014*glow)
  ctx.globalAlpha=Math.min(1,(.43+.3*D+.55*glow+.2*normal)*(normal<0?.46:1))
  let px=k*(X*cc-Y*sc),py=k*(Y*cc+X*sc)
  if(!reduced.matches){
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
  ctx.fillRect(s+px,s+py,r,r)
 }
}
requestAnimationFrame(frame)

