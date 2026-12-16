// One full sway spans two beats. Values are local joint targets in radians and scene units.
function nekoChoreography(T,body,audio){
 const arms=[-1,1].map((side,i)=>{
  const texture=nekoLive.handMap(window.nekoArms)
  texture.colorSpace=T.SRGBColorSpace
  texture.repeat.x=.5;texture.offset.x=i*.5
  // Shoulder -> upper arm -> elbow -> forearm. The elbow stays inside the jacket sleeve.
  const shoulder=new T.Group(),elbow=new T.Group(),arm=new T.Group()
  const upperMap=nekoLive.outfitMap()
  upperMap.colorSpace=T.SRGBColorSpace
  upperMap.repeat.set(430/1774,1)
  upperMap.offset.set((i?476:20)/1774,0)
  const upper=new T.Mesh(new T.PlaneGeometry(301,603),new T.MeshBasicMaterial({map:upperMap,transparent:true,depthWrite:false}))
  upper.position.set(side*7,-145,0)
  upper.renderOrder=1
  shoulder.add(upper)
  shoulder.position.set(side*176,-99,8)
  shoulder.rotation.z=side*.16
  shoulder.rotation.order='ZXY'
  elbow.position.set(side*15,-326,0)
  const sleeve=new T.Mesh(new T.PlaneGeometry(277,480),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}))
  sleeve.position.set(-side*4,160,0);sleeve.renderOrder=6+i
  arm.rotation.order='ZXY'
  arm.rotation.x=1.38
  arm.visible=false
  arm.add(sleeve);elbow.add(arm);shoulder.add(elbow);body.add(shoulder)
  const signMap=nekoLive.handMap(window.peaceArt)
  signMap.colorSpace=T.SRGBColorSpace
  signMap.repeat.x=.5;signMap.offset.x=i*.5
  const sign=new T.Mesh(new T.PlaneGeometry(280,550),new T.MeshBasicMaterial({map:signMap,transparent:true,depthWrite:false}))
  sign.position.set(-side*8,178,0);sign.renderOrder=8+i
  arm.add(sign)
  return {shoulder,arm,sleeve,sign,lift:0,peace:0}
 })
 const {sin,cos,PI}=Math
 const routines=[
  // Alternate the fists and shift weight toward the leading hand.
  p=>({shift:38*sin(p),rise:-13*cos(2*p),roll:.105*sin(p),turn:.16*cos(p),
   nod:.12*cos(2*p-.4),tilt:-.18*sin(p-.5),look:.18*sin(p),
   hand:s=>[.5+.48*s*sin(p-.25),.24+.28*s*sin(p),.22+.2*s*cos(p)]}),
  // Double pump and a sharp nod on the downbeat.
  p=>({shift:14*sin(p),rise:19*sin(2*p),roll:.035*sin(p),turn:.06*sin(p),
   nod:.21*cos(2*p),tilt:.09*sin(p),look:-.12*sin(p),
   hand:s=>[.52+.44*sin(2*p-.32),.15+.22*cos(2*p),.32+.25*cos(2*p-.5)]}),
  // Slow side-to-side wave with a delayed head turn.
  p=>({shift:46*sin(p*.5),rise:12*cos(p),roll:.125*sin(p*.5),turn:.22*sin(p*.5-.4),
   nod:.07*sin(p),tilt:.105*cos(p*.5),look:-.21*sin(p*.5),
   hand:s=>[.56+.25*s*cos(p*.5),.23+.46*s*sin(p*.5-.5),.19+.13*sin(p)]}),
  // One hand near the headphones, the other marks the beat.
  p=>({shift:25*cos(p),rise:11*sin(2*p),roll:-.08*cos(p),turn:.17*sin(p),
   nod:.16*sin(2*p-.6),tilt:.16*cos(p-.3),look:.13*cos(p),
   hand:s=>s<0?[.94,.035+.06*cos(p),.12]:[.4+.34*sin(2*p),.52+.14*sin(p),.5+.22*cos(p)]})
 ]
 // Alternate a V across each eye, then trace outward towards the temple.
 routines.push(p=>({
  shift:16*sin(p/4),rise:6*sin(p*2),roll:.045*sin(p/4),turn:.04*cos(p/4),
  nod:.045*cos(p*2),tilt:-.065*sin(p/4),look:.035*sin(p/4),
  hand:()=>[0,0,0]
 }))
 const preview=new URLSearchParams(location.search).has('peace')
 let bag=[],index=-1,phase=0,lastPhase=0,elapsed=0,start=0,changed=true
 audio.addEventListener('loadstart',()=>{changed=true})
 function pick(){
  if(!bag.length)bag=routines.map((_,i)=>i)
  const choices=bag.filter(i=>i!==index)
  index=preview&&index<0?4:choices[Math.floor(Math.random()*choices.length)]
  bag.splice(bag.indexOf(index),1)
  start=phase;elapsed=0
 }
 const pose={shift:0,rise:0,roll:0,turn:0,nod:0,tilt:0,look:0}
 return (music,dance,dt)=>{
  if(music){
   if(changed||index<0){pick();changed=false;lastPhase=music.phase}
   const advance=music.phase-lastPhase
   lastPhase=music.phase
   if(music.level>.02){
    elapsed+=dt
    phase+=advance>0&&advance<1?advance:dt*PI*1.65
    if(phase-start>=16*PI||elapsed>=15)pick()
   }
  }
  if(index<0)return pose
  const target=routines[index](phase)
  const tau=.085+.25*Math.max(0,1-elapsed/.7)
  const blend=1-Math.exp(-dt/tau)
  for(const key in pose)pose[key]+=(target[key]*dance-pose[key])*blend
  arms.forEach((joint,i)=>{
   const {shoulder,arm,sleeve}=joint
   const s=i*2-1,[height,angle,reach]=target.hand(s)
   const mix=(a,b)=>a+(b-a)*blend
   joint.lift=mix(joint.lift,dance)
   const lift=joint.lift
   const count=((phase-start)/PI+(i?4:0))%8
   const smooth=T.MathUtils.smoothstep
   const raise=smooth(count,0,.7)*(1-smooth(count,3.15,4))
   const sweep=smooth(count,.75,3.12)
   const amount=index===4?smooth(lift,.1,.76):0
   joint.peace=mix(joint.peace,index===4?1:0)
   const v=amount*raise
   joint.sign.material.opacity=joint.peace* smooth(lift,.05,.4)*smooth(count,0,.45)*(1-smooth(count,3.45,4))
   joint.sign.visible=joint.sign.material.opacity>.01
   arm.visible=lift>.02
   sleeve.material.opacity=T.MathUtils.smoothstep(lift,.02,.36)*(1-joint.peace)
   shoulder.rotation.z=mix(shoulder.rotation.z,s*(.16+lift*(.07+.19*height)+v*1.48))
   shoulder.rotation.x=mix(shoulder.rotation.x,-lift*(.28+.74*height)-v*.61)
   // Counter-rotate at the elbow so the forearm can swing without translating its root.
   arm.parent.quaternion.copy(shoulder.quaternion).invert()
   arm.rotation.z=mix(arm.rotation.z,s*(.12+angle*.79+v*(.98-.3*sweep)))
   arm.rotation.x=mix(arm.rotation.x,1.38-lift*(1.15+.22*height-.35*reach)+v*(.17+.28*sweep))
  })
  return pose
 }
}
