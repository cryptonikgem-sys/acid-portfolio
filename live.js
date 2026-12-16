const nekoLive=(()=>{
 const en=localStorage.acidLang==='en',audio=document.querySelector('audio')
 let ctx,gain,source,meter,owner,fadeId,version=0,base=.55,duck=1
 const sample=new Float32Array(512),maps=[],pendingFiles={}
 const state={last:performance.now(),night:false,look:localStorage.nekoLook||'acid',volume:Number(localStorage.nekoVolume??.65)}
 window.nekoLooks={acid:window.nekoShoulders}
 function file(name){
  if(!pendingFiles[name])pendingFiles[name]=new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   s.src=name+'.js';s.onload=resolve;s.onerror=()=>{delete pendingFiles[name];reject(Error(name))}
   document.head.append(s)
  })
  return pendingFiles[name]
 }
 function activity(){state.last=performance.now()}
 for(const event of ['pointermove','keydown','pointerdown'])window.addEventListener(event,activity)
 function emit(kind){window.dispatchEvent(new CustomEvent('neko-event',{detail:kind}))}
 function outfitMap(){
  const m=new THREE.TextureLoader().load(window.nekoLooks[state.look]||window.nekoShoulders)
  maps.push(m);return m
 }
 const hands=new Map()
 let applied='acid'
 function handMap(src){
  if(!hands.has(src)){
   const img=new Image()
   img.src=src
   hands.set(src,{img,maps:[],variants:{acid:img}})
   img.decode().then(()=>paintHands(hands.get(src)))
  }
  const entry=hands.get(src),map=new THREE.Texture()
  entry.maps.push(map)
  if(entry.img.naturalWidth && entry.img.complete)paintHands(entry)
  return map
 }
 function paintHands({img,maps,variants}){
  if(!img.complete || !img.naturalWidth)return
  if(!variants[applied]){
   const canvas=document.createElement('canvas')
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
   const ctx=canvas.getContext('2d')
   ctx.drawImage(img,0,0)
   const frame=ctx.getImageData(0,0,canvas.width,canvas.height),p=frame.data
   // Replace lime accents only, retaining the original shading and alpha.
   const tint=applied==='cherry'?[1,0,.08]:[.5,0,1]
   for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2],range=Math.max(r,g)-b
    if(!p[i+3] || range<=0)continue
    const hue=60*(g>=r?2-(r-b)/range:(g-b)/range)
    const weight=Math.max(0,Math.min(1,(hue-44)/12,(155-hue)/35))
    for(let k=0;k<3;k++)p[i+k]+=weight*(b+tint[k]*range-p[i+k])
   }
   ctx.putImageData(frame,0,0)
   variants[applied]=canvas
  }
  for(const map of maps){map.image=variants[applied];map.needsUpdate=true}
 }
 async function dress(id,announce=true){
  if(!['acid','cherry','midnight'].includes(id))id='acid'
  state.look=id
  if(!window.nekoLooks[id])await file('look-'+id)
  const img=new Image()
  img.src=window.nekoLooks[id];await img.decode()
  if(state.look!==id)return
  applied=id
  hands.forEach(paintHands)
  for(const map of maps){map.image=img;map.needsUpdate=true}
  localStorage.nekoLook=id
  document.querySelectorAll('.neko-look').forEach(el=>el.value=id)
  if(announce)emit('style')
 }
 function musicVolume(value=base){base=value;audio.volume=base*duck}
 function fade(to){
  cancelAnimationFrame(fadeId)
  const from=duck,started=performance.now()
  function step(now){
   const f=Math.min(1,(now-started)/(to<from?130:380))
   duck=from+(to-from)*f
   musicVolume()
   if(f<1)fadeId=requestAnimationFrame(step)
  }
  fadeId=requestAnimationFrame(step)
 }
 function stop(who){
  if(who&&owner!==who)return
  version++;owner=null
  if(source){source.onended=null;source.stop();source=null}
  fade(1)
 }
 function wake(){
  if(!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext();gain=ctx.createGain();meter=ctx.createAnalyser()
   meter.fftSize=512;gain.gain.value=state.volume
   meter.connect(gain);gain.connect(ctx.destination)
  }
  ctx.resume().catch(()=>{})
 }
 async function say(line,who){
  stop()
  if(!state.volume||!ctx)return
  if(ctx.state==="suspended")await ctx.resume()
  owner=who
  const token=version
  try{
   await file(en?'voice-en':'voice-ru')
   if(token!==version||ctx.state!=='running')return
   const raw=atob(window.nekoClips[line])
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer
   let buf
   if(window.nekoFormat==='mp3'){
    buf=await ctx.decodeAudioData(bytes)
    if(token!==version)return
   }else{
    const pcm=new Int16Array(bytes)
    buf=ctx.createBuffer(1,pcm.length,16000)
    const out=buf.getChannelData(0)
    for(let i=0;i<pcm.length;i++)out[i]=pcm[i]/32768
   }
   source=ctx.createBufferSource();source.buffer=buf;source.connect(meter)
   source.playbackRate.value=window.nekoFormat==='mp3'?1:1.055
   source.onended=()=>{if(token===version){source=null;owner=null;fade(1)}}
   source.start();fade(.28)
  }catch{if(token===version)stop(who)}
 }
 function lips(){
  if(!source)return -1
  meter.getFloatTimeDomainData(sample)
  let sum=0;for(const x of sample)sum+=x*x
  return Math.min(1,Math.sqrt(sum/sample.length)*8)
 }
 function settings(parent){
  const area=document.createElement('div')
  area.className='neko-settings'
  area.innerHTML='<button type="button" aria-expanded="false">✦ NEKO</button><div hidden><label>'+(en?'Outfit':'Образ')+'<select class="neko-look"><option value="acid">Acid</option><option value="cherry">Cherry</option><option value="midnight">Midnight</option></select></label><label>'+(en?'Voice':'Голос')+'<input type="range" min="0" max="1" step=".01"></label><button type="button" class="listen"></button></div>'
  parent.append(area)
  const [toggle,listen]=area.querySelectorAll('button'),panel=area.lastElementChild
  const range=area.querySelector('input'),select=area.querySelector('select')
  function sync(){
   range.value=state.volume
   listen.textContent=state.volume?(en?'▶ Test voice':'▶ Послушать'):(en?'Enable voice':'Включить голос')
  }
  sync();select.value=state.look
  window.addEventListener('neko-volume',sync)
  function show(on){panel.hidden=!on;toggle.setAttribute('aria-expanded',on)}
  toggle.onclick=()=>show(panel.hidden)
  document.addEventListener('pointerdown',e=>{if(!area.contains(e.target))show(false)})
  area.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();show(false);toggle.focus()}}
  select.onchange=()=>{show(false);wake();dress(select.value)}
  range.oninput=()=>{
   state.volume=+range.value;localStorage.nekoVolume=range.value
   if(gain)gain.gain.value=state.volume
   if(!state.volume)stop()
   window.dispatchEvent(new Event('neko-volume'))
  }
  listen.onclick=()=>{if(!state.volume){range.value=.65;range.oninput()}wake();show(false);emit('hello')}
 }
 settings(document.querySelector('.bar'));settings(document.querySelector('.deskbar'))
 for(const event of ['click','keydown'])document.addEventListener(event,e=>{
  if(e.target.closest('#cat,#osCat,#terminal,#player,.neko-settings'))wake()
 },true)
 const updateNight=()=>{const h=new Date().getHours();state.night=h>=23||h<6}
 updateNight();setInterval(updateNight,60000)
 if(state.look!=='acid')dress(state.look,false)
 let prev=''
 audio.addEventListener('playing',()=>{
  if(prev!==audio.src){emit(prev?'track':'play');prev=audio.src}
 })
 return {state,emit,outfitMap,handMap,say,stop,lips,musicVolume}
})()
