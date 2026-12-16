(()=>{
const audio=document.querySelector('audio')
let playing=false
audio.addEventListener('playing',()=>playing=true)
for(const name of ['pause','waiting','ended','emptied'])audio.addEventListener(name,()=>playing=false)
function mount(c,desktop){
const T=THREE,arms=[],feet=[]
const r=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,50)
cam.position.z=8
const cat=new T.Group()
scene.add(cat)
const shell=new T.MeshStandardMaterial({color:0x30333a,metalness:.48,roughness:.27})
const visor=new T.MeshStandardMaterial({color:0x030507,roughness:.17})
const green=new T.MeshBasicMaterial({color:0xbaff23})
const rubber=new T.MeshStandardMaterial({color:0x15151c})
function part(g,m,x,y,z,a=1,b=1,d=1){
 const obj=new T.Mesh(g,m)
 obj.position.set(x,y,z);obj.scale.set(a,b,d);cat.add(obj);return obj
}
const sphere=new T.SphereGeometry(1,64,40)
const ball=(...args)=>part(sphere,...args)
ball(shell,0,.2,0,1.56,1.25,1.16)
ball(visor,0,.12,.55,1.42,.97,.86)
ball(rubber,0,-1.15,0,.76,.76,.65)
ball(green,0,-.96,0,.8,.12,.69)
const eyes=[]
function joint(parent,x,y,z){
 const pivot=new T.Group()
 parent.add(pivot);pivot.position.set(x,y,z)
 return pivot
}
function limb(side,upper){
 const root=joint(cat,side*(upper?.64:.38),upper?-.96:-1.52,upper?.26:.07)
 const bend=joint(root,0,upper?-.45:-.32,0)
 root.add(ball(rubber,0,-.17,0,.2,.3,.2))
 bend.add(ball(green,0,0,0,.185,.115,.185))
 bend.add(ball(shell,0,-.22,.04,upper?.26:.29,.29,upper?.27:.38))
 return {root,bend}
}
for(const s of [-1,1]){
 const ear=new T.Shape()
 ear.moveTo(-.55,0);ear.quadraticCurveTo(-.51,.25,.23,1.1);ear.quadraticCurveTo(.41,1.28,.45,1.02);ear.lineTo(.57,0)
 const geo=new T.ExtrudeGeometry(ear,{depth:.26,bevelThickness:.1,bevelSize:.09,bevelSegments:6})
 part(geo,shell,s*.83,.83,-.2,s,1,1)
 part(geo,green,s*.92,1,.2,s*.54,.64,.25)
 ball(rubber,s*1.52,.1,0,.34,.65,.64)
 ball(green,s*1.66,.1,0,.24,.55,.55)
 ball(shell,s*1.76,.1,0,.22,.52,.52)
 const eye=ball(green,s*.52,.2,1.35,.105,.32,.08)
 eye.rotation.y=s*.25;eyes.push(eye)
 for(let j=0;j<3;j++)ball(green,s*(.77+j*.09),-.14,1.218-j*.044,.021,.082,.022).rotation.z=-.42
 arms.push(limb(s,true))
 feet.push(limb(s,false))
 part(new T.TorusGeometry(.124,.031,10,32,Math.PI),green,s*.123,-.13,1.4).rotation.z=Math.PI
}
const ring=part(new T.TorusGeometry(1.48,.022,12,100),green,0,1.78,-.22)
ring.rotation.x=1.38
for(const [x,y,z,color,n] of [[-4,6,3,0xffffff,3],[4,2,-3,0xabff11,6],[-4,-3,1,0x999aff,2]]){
 const l=new T.DirectionalLight(color,n);l.position.set(x,y,z);scene.add(l)
}
scene.add(new T.HemisphereLight(0xffffff,0x666677,1))
let x=-.32,y=.12,down,spin=0,hit=0,active=false
window.addEventListener('pointermove',e=>{
 if(down&&!e.buttons)down=null
 if(down){spin=down.spin+(e.clientX-down.x)*.016;return}
 if(!active)return
 const rect=c.getBoundingClientRect()
 x=Math.tanh((e.clientX-rect.left-rect.width/2)/rect.width)*.85
 y=Math.tanh((e.clientY-rect.top-rect.height/2)/rect.height)*.58
})
c.onpointerdown=e=>{down={x:e.clientX,spin};c.setPointerCapture(e.pointerId)}
c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>down=null
c.onclick=()=>hit=performance.now()+700
c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();c.click()};if(e.key.startsWith('Arrow')){e.preventDefault();spin+=e.key==='ArrowLeft'?-.4:.4}}
new ResizeObserver(()=>{if(c.clientWidth){const w=Math.min(1200,c.clientWidth*devicePixelRatio);r.setSize(w,w,false)}}).observe(c)
const still=matchMedia('(prefers-reduced-motion: reduce)').matches
let dance=0,bass=0,pulse=0,previousTime=0,phase=0
const poses=arms.map(()=>[0,0,0,0])
function frame(t){
 if(!active)return
 const dt=Math.min(.05,(t-previousTime)/1000)
 previousTime=t
 const ease=(a,b,time)=>a+(b-a)*(-Math.expm1(-dt/time))
 if(desktop&&!down)spin=ease(spin,0,.24)
 const bounce=Math.max(0,Math.min(1,(hit-t)/700))
 const music=desktop&&playing&&!audio.paused?window.acidMotion():null
 const level=music?Math.min(1,Math.sqrt(music.level)*1.3)*(still?.18:1):0
 dance=ease(dance,level,level>dance?.22:.42)
 bass=ease(bass,music?.bass||0,.16)
 pulse=ease(pulse,music?.accent||0,.2)
 if(music)phase=music.phase
 const sway=Math.sin(phase)*dance
 const roll=Math.sin(phase-.48)*dance
 const dip=(1+Math.cos(phase*2))*.5*dance
 const kick=bass*dance,accent=pulse*dance
 cat.position.x=ease(cat.position.x,sway*.21,.09)
 cat.scale.setScalar(ease(cat.scale.x,.94-.075*dance-.08*bounce,.14))
 ring.scale.setScalar(1+kick*.08)
 arms.forEach(({root,bend},i)=>{
  const side=i*2-1,pose=poses[i]
  // Shoulders lead the elbows, the opposite foot lifts during weight transfer.
  const reach=dance*(.5+.5*side*Math.sin(phase-.32))
  const step=dance*Math.max(0,-side*Math.sin(phase+.25))**2
  pose[0]=ease(pose[0],reach,.12)
  pose[1]=ease(pose[1],pose[0],.1)
  pose[2]=ease(pose[2],step,.09)
  pose[3]=ease(pose[3],pose[2]+dip*.35,.085)
  root.rotation.z=side*(.42+pose[0]*1.26+accent*.22)
  root.rotation.x=-.22-.38*pose[1]-.12*kick
  bend.rotation.x=-.45-.82*pose[1]-.2*accent
  bend.rotation.z=side*(.18+.32*pose[1])
  const leg=feet[i]
  leg.root.rotation.x=-.22-pose[2]*.74-pose[3]*.28
  leg.root.rotation.z=side*(.1+pose[2]*.28)
  leg.bend.rotation.x=.22+pose[3]*.68
 })
 cat.rotation.y=ease(cat.rotation.y,spin+x+roll*.21,.16)
 cat.rotation.x=ease(cat.rotation.x,y+dip*.12+kick*.09,.13)
 cat.rotation.z=ease(cat.rotation.z,.09+roll*.2+Math.sin(bounce*6)*.25,.1)
 const idle=still?0:.065*Math.sin(t*.002)*(1-dance)
 cat.position.y=ease(cat.position.y,.08+idle+.09*dance-dip*.15-kick*.08+.26*Math.sin(bounce*3),.085)
 eyes.forEach((eye,i)=>eye.scale.y=(bounce&&i||!still&&t%3900<110)?.045:.32)
 r.render(scene,cam);requestAnimationFrame(frame)
}
new IntersectionObserver(([e])=>{if(e.isIntersecting&&!active)requestAnimationFrame(frame);active=e.isIntersecting}).observe(c)
}
mount(document.querySelector('#cat'),false)
const os=document.querySelector('dialog')
const init=new MutationObserver(()=>{
 if(os.open){init.disconnect();mount(document.querySelector('#osCat'),true)}
})
init.observe(os,{attributes:true,attributeFilter:['open']})
})()




