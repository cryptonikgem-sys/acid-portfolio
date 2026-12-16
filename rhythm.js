(()=>{
const audio=document.querySelector('audio')
let context,analyser,bins,previous
function enable(){
 if(!window.AudioContext)return
 if(!context){
  context=new AudioContext()
  analyser=context.createAnalyser()
  analyser.fftSize=2048
  analyser.smoothingTimeConstant=.18
  bins=new Float32Array(analyser.frequencyBinCount)
  previous=new Float32Array(bins.length)
  const source=context.createMediaElementSource(audio)
  source.connect(context.destination)
  source.connect(analyser)
 }
 if(context.state==='suspended')context.resume()
}
for(const event of ['click','keydown','change']){
 document.addEventListener(event,e=>{
  if(e.target.closest('#player,#terminal'))enable()
 },true)
}
audio.addEventListener('play',enable)
const empty=()=>({bass:0,accent:0,level:0,phase:0})
let phaseError=0,speed=0
let motion=empty(),last=-1,beat=-1,period=0,fluxAvg=0,peak=.001,lowAvg=0
function reset(){
 phaseError=speed=0;motion=empty();last=beat=-1;period=fluxAvg=lowAvg=0;peak=.001
 previous?.fill(0)
}
for(const event of ['loadstart','seeking','emptied'])audio.addEventListener(event,reset)
window.acidMotion=()=>{
 if(!analyser||context.state!=='running')return motion
 const now=audio.currentTime
 if(now===last)return motion
 if(last>=0&&(now-last>.35||now<last))reset()
 const dt=last<0?.016:now-last
 last=now
 analyser.getFloatFrequencyData(bins)
 const hz=context.sampleRate/analyser.fftSize
 let low=0,energy=0,flux=0
 for(let i=1;i<bins.length&&i*hz<9500;i++){
  const a=10**(bins[i]/20)
  if(i*hz<155)low+=a*a
  energy+=a*a
  flux+=Math.max(0,a-previous[i])*(i*hz<155?2:1)
  previous[i]=a
 }
 low=Math.sqrt(low);energy=Math.sqrt(energy)
 peak=Math.max(.001,energy,peak*Math.exp(-dt/2))
 const onset=flux>Math.max(.0005,fluxAvg*1.65,peak*.16)
 const thump=low>Math.max(.0004,lowAvg*1.42,peak*.12)
 const gap=now-beat
 if((onset||thump)&&gap>.225){
  if(beat>=0&&gap<1.3){
   // Track a new pulse quickly while smoothing small timing deviations.
   const interval=gap>1?gap/2:gap
   period=Math.abs(interval-period)<.09?period*.65+interval*.35:interval
  }
  beat=now
  phaseError=Math.round(motion.phase/Math.PI)*Math.PI-motion.phase
  motion.accent=Math.min(1,flux/(peak+.001)+low/peak)
 }else motion.accent*=Math.exp(-dt*9)
 // Keep the dancer moving through individual hits. Correct timing gradually.
 const cycle=period<.34?period*2:period
 const target=cycle&&now-beat<cycle*3?Math.PI/cycle:0
 speed+=(target-speed)*(1-Math.exp(-dt/.48))
 const correction=phaseError*(1-Math.exp(-dt/.44))
 motion.phase+=Math.max(0,speed*dt+correction)
 phaseError-=correction
 motion.bass=Math.max(motion.bass*Math.exp(-dt*10),Math.min(1,low/peak*.7+Math.max(0,low-lowAvg)/peak))
 motion.level=Math.max(motion.level*Math.exp(-dt*5),Math.min(1,energy/peak*1.7))
 lowAvg+=(low-lowAvg)*(1-Math.exp(-dt/.22))
 fluxAvg+=(flux-fluxAvg)*(1-Math.exp(-dt/.32))
 return motion
}
})()

