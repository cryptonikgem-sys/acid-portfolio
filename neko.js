(()=>{
const audio=document.querySelector('audio'),T=THREE
const atlas=new T.Texture()
atlas.colorSpace=T.SRGBColorSpace
function mount(c,desktop){
 const renderer=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-500,500,500,-500,1,2000)
 camera.position.z=1000
 camera.position.y=0
 camera.zoom=desktop?.97:.96
 camera.updateProjectionMatrix()
 function pivot(parent,x,y,z=0){
  const g=new T.Group()
  g.position.set(x,-y,z);parent.add(g);return g
 }
 const hips=pivot(scene,0,0),body=pivot(hips,0,0)
 const head=pivot(body,0,-12,16)
 const jacket=nekoLive.outfitMap()
 jacket.colorSpace=T.SRGBColorSpace
 jacket.offset.set(900/1774,0);jacket.repeat.set(874/1774,1);jacket.needsUpdate=true
 const torso=new T.Mesh(new T.PlaneGeometry(700,710,48,48),new T.MeshBasicMaterial({map:jacket,transparent:true,depthWrite:false}))
 torso.renderOrder=2
 torso.position.set(13,-266,0)
 body.add(torso)
 const ray=new T.Raycaster()
 const points=torso.geometry.attributes.position
 const rest=points.array.slice(),weights=[]
 for(let i=0;i<points.count;i++){
  const u=points.getX(i)-12,v=points.getY(i)-55
  const fabric=Math.exp(-((Math.abs(u)-94)**2/9800+v*v/10800))
  const ribbon=Math.exp(-(u*u/3000+v*v/13000))
  weights.push([fabric,ribbon])
  points.setZ(i,26*fabric+17*ribbon)
 }
 let offset=0,speed=0,bow=0,bowSpeed=0
 function settle(dt){
  if(!(offset||speed||bow||bowSpeed))return
  for(let i=0;i<6;i++){
   speed-=(490*offset+11*speed)*dt/6
   offset+=speed*dt/6
   bowSpeed+=(360*(offset-bow)-17*bowSpeed)*dt/6
   bow+=bowSpeed*dt/6
  }
  if(Math.abs(offset)+Math.abs(bow)+Math.abs(speed)+Math.abs(bowSpeed)<.04)
   offset=speed=bow=bowSpeed=0
  weights.forEach(([fabric,ribbon],i)=>{
   points.setY(i,rest[3*i+1]+fabric*offset+ribbon*bow*.55)
   points.setZ(i,(26-offset*.3)*fabric+(17-bow*.2)*ribbon)
  })
  points.needsUpdate=true
 }
 const choreography=nekoChoreography(T,body,audio)
 const face=nekoFace(T,head,atlas)
 let gazeX=0,gazeY=0,hairAngle=0,velocity=0,lastTilt=0
 const soft=matchMedia('(prefers-reduced-motion: reduce)').matches
 let x=0,y=0,active=false,tap=0,last=0,dance=0,bass=0,lean=0,angle=0
 window.addEventListener('pointermove',e=>{
  if(!active)return
  const rect=c.getBoundingClientRect()
  x=Math.tanh((e.clientX-rect.left-rect.width/2)*3/rect.width)
  y=Math.tanh((e.clientY-rect.top-rect.height*.37)*2/rect.height)
 })
 c.onpointerdown=e=>c.setPointerCapture(e.pointerId)
 let idleSent=false,sleep=0,special=0
 c.addEventListener("mood",e=>{face.react(e.detail);special=performance.now()+1750})
 const speak=nekoSpeech(c,desktop,audio)
 c.onclick=e=>{
  if(!soft&&e.detail){
   const rect=c.getBoundingClientRect()
   ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
   const hit=ray.intersectObject(torso,false)[0]
   if(hit&&((hit.uv.x-.516)/.225)**2+((hit.uv.y-.58)/.145)**2<=1)
    speed=Math.max(-260,speed-235)
  }
  tap=performance.now()+900;face.react();speak()
 }
 c.onkeydown=e=>{
  if(['Enter',' '].includes(e.key)){e.preventDefault();c.click()}
  if(e.key.startsWith('Arrow')){e.preventDefault();x=e.key==='ArrowRight'?1:-1}
 }
 new ResizeObserver(()=>{
  if(c.clientWidth){const size=Math.min(1500,c.clientWidth*devicePixelRatio*1.35);renderer.setSize(size,size,false)}
 }).observe(c)
 function frame(t){
  if(!active)return
  const dt=Math.min(.05,(t-last)/1000);last=t
  const ease=(a,b,s)=>a+(b-a)*(-Math.expm1(-dt/s))
  const music=!audio.paused&&audio.readyState>=3?window.acidMotion():null
  const amount=music?Math.min(1,Math.sqrt(music.level)*1.3)*(soft?.18:1):0
  dance=ease(dance,amount,amount>dance?.22:.42)
  bass=ease(bass,music?.bass||0,.16)
  const pose=choreography(music,dance,dt)
  const quiet=t-nekoLive.state.last
  const idle=quiet>30000&&!music
  if(!idle)idleSent=false
  if(idle&&!idleSent&&desktop===document.querySelector("dialog").open){
   idleSent=true;nekoLive.emit("idle")
  }
  const sleepy=!music&&(idle||nekoLive.state.night&&quiet>7000)
  sleep=ease(sleep,sleepy&&Math.sin(t*.001)>-.45?1:0,.14)
  const flourish=soft?0:Math.sin(Math.PI*Math.min(1,Math.max(0,(special-t)/1750)))
  const beat=bass*dance,breath=soft?0:Math.sin(t*.0022)
  const click=Math.sin(Math.PI*Math.min(1,Math.max(0,(tap-t)/900)))
  lean=pose.shift/40
  angle=ease(angle,lean,.14)
  hips.position.x=pose.shift
  hips.position.y=ease(hips.position.y,pose.rise-12*beat+3*breath+9*click,.12)
  body.rotation.z=ease(body.rotation.z,pose.roll-.007*x+.012*click,.18)
  body.rotation.y=ease(body.rotation.y,x*.11+pose.turn,.16)
  head.rotation.y=ease(head.rotation.y,x*.18+pose.look,.14)
  head.rotation.z=ease(head.rotation.z,-.09*x+pose.tilt+.13*flourish+.13*sleep+.16*click+.014*breath,.16)
  head.rotation.x=ease(head.rotation.x,.09*y+.14*sleep+.09*beat+pose.nod,.09)
  torso.scale.y=1+.009*breath+.012*beat
  settle(dt)
  gazeX=ease(gazeX,x,.068);gazeY=ease(gazeY,y,.08)

  // Damped angular spring. The roots follow the head and the tips lag behind.
  const tilt=head.rotation.z+body.rotation.z+head.rotation.y*.23
  velocity-=(tilt-lastTilt)*10
  lastTilt=tilt
  const target=soft?0:-tilt*.46+.014*Math.sin(t*.003)+.03*angle
  for(let i=0;i<4;i++){
   velocity+=((target-hairAngle)*110-velocity*11)*dt/4
   hairAngle+=velocity*dt/4
  }
  face.draw(t,gazeX,gazeY,soft?0:hairAngle,sleep,soft)

  renderer.render(scene,camera)
  requestAnimationFrame(frame)
 }
 new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting&&!active)requestAnimationFrame(frame)
  active=entry.isIntersecting
 }).observe(c)
}
function start(){
 mount(document.querySelector('#cat'),false)
 const dialog=document.querySelector('dialog')
 const init=new MutationObserver(()=>{if(dialog.open){init.disconnect();mount(document.querySelector('#osCat'),true)}})
 if(dialog.open)mount(document.querySelector('#osCat'),true)
 else init.observe(dialog,{attributes:true,attributeFilter:['open']})
}
const image=new Image()
image.onload=()=>{atlas.image=image;atlas.needsUpdate=true;start()}
image.src=window.nekoArt
})()
