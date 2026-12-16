(()=>{
const $=s=>document.querySelector(s)
const feed=$('#feed'),pause=$('#pauseNews')
const copy=feed.cloneNode(true)
copy.removeAttribute('id');copy.setAttribute('aria-hidden','true')
feed.after(copy)
function ticker(stop){
 feed.parentElement.style.animationPlayState=stop?'paused':'running'
 pause.textContent=stop?'▶':'Ⅱ'
 pause.ariaLabel=stop?'Запустить строку':'Приостановить строку'
}
ticker(matchMedia('(prefers-reduced-motion: reduce)').matches)
pause.onclick=()=>ticker(pause.textContent==='Ⅱ')

const stack={
 'HTML5':'Семантическая разметка, диалоговые окна и встроенный аудиоплеер.',
 'CSS':'Две цветовые темы, адаптивная сетка и анимация курсора.',
 'JavaScript':'Логика терминала, синтез музыки и управление окнами Acid OS.',
 'Three.js':'Анимация NEKO, движение волос и мимика.',
 'SL UI Library':'Компонент Glass переключает светлую, системную и тёмную темы.',
 'GitHub':'Хранение кода и история изменений портфолио.'
}
for(const [name,desc] of Object.entries(stack)){
 const b=document.createElement('button')
 b.textContent=name
 b.onclick=()=>{
  for(const item of $('#tech').children)item.setAttribute('aria-pressed',String(item===b))
  $('#info').textContent=desc
 }
 $('#tech').append(b)
}
$('#tech button').click()

// Generate local mono PCM tracks, so seeking and transport use native audio controls.
const steps=[.155,.19,.132]
function render(song){
 const rate=22050,step=steps[song],length=Math.floor(rate*step*256)
 const buffer=new ArrayBuffer(44+length*2),view=new DataView(buffer)
 for(const [offset,label] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
  Array.from(label,(c,i)=>view.setUint8(offset+i,c.charCodeAt(0)))
 for(const [offset,v] of [[4,36+length*2],[16,16],[24,rate],[28,rate*2],[40,length*2]])view.setUint32(offset,v,true)
 for(const [offset,v] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(offset,v,true)
 const pcm=new Int16Array(buffer,44),tau=2*Math.PI
 for(let n=0;n<256;n++){
  const chord=[0,-5,3,-2][(n>>4)%4],base=tau*[55,65.406,49][song]*2**(chord/12)
  const pitch=base*4*2**([0,7,12,15,7,10,3,12][(n*(song+1)+(n>>5))%8]/12)
  for(let i=0;i<rate*step*3;i++){
   const t=i/rate,k=Math.floor(n*step*rate)+i
   if(k>=length)break
   const env=Math.min(1,t*150)*Math.min(1,(3*step-t)*70)
   let sample=.11*Math.sin(pitch*t+.5*Math.sin(2*pitch*t))*Math.exp(-10*t)*env
   if(n%2===0)sample+=.19*Math.sin(base*t)*Math.exp(-6*t)*env
   if(n%4===0)sample+=.3*Math.sin(300*t+12*(1-Math.exp(-45*t)))*Math.exp(-15*t)
   if(n%4===2)sample+=(Math.random()-.5)*.11*Math.exp(-62*t)
   pcm[k]+=sample*28000*Math.min(1,(length-k)/rate)
  }
 }
 return buffer
}
const workerURL=URL.createObjectURL(new Blob(["const steps="+JSON.stringify(steps)+";",render.toString(),
 '\nonmessage=({data})=>{const pcm=render(data);postMessage(pcm,[pcm])}'],{type:'text/javascript'}))
const synth=new Worker(workerURL)
URL.revokeObjectURL(workerURL)
const audio=$('audio'),pick=$('[type=file]'),names=['Neon Drift','Slow Commit','Kernel Rush'],urls=[]
let current=0,wanted=false
const queue=[]
synth.onmessage=({data})=>{
 const index=queue.shift()
 urls[index]=URL.createObjectURL(new Blob([data],{type:'audio/wav'}))
 if(index===current)loadTrack(index,wanted)
 if(urls[0]&&urls[1]&&urls[2])synth.terminate()
}
function loadTrack(index,play=true){
 current=(index+names.length)%names.length

 wanted=play
 $('#track').textContent=String(current+1).padStart(2,'0')+' / '+names[current]
 if(!urls[current]){
  audio.pause()
  $('#track').textContent+=' …'
  if(!queue.includes(current)){queue.push(current);synth.postMessage(current)}
  return
 }
 if(audio.src!==urls[current])audio.src=urls[current]
 if(play)audio.play().catch(e=>{if(e.name!=='AbortError')$('#track').textContent='Не удалось воспроизвести трек'})
}
$('#track').textContent='01 / '+names[0]
$('.playlist button').onclick=()=>loadTrack(current-1)
$('.playlist button:last-child').onclick=audio.onended=()=>loadTrack(current+1)
$('#pick').onclick=()=>pick.click()
pick.onchange=()=>{
 const file=pick.files[0]
 if(!file)return
 if(urls[3])URL.revokeObjectURL(urls[3])
 names[3]=file.name;urls[3]=URL.createObjectURL(file);loadTrack(3);pick.value=''
}
for(let n=0;n<54;n++){
 const line=document.createElement('div')
 line.style.height=(12+78*Math.sin(n*.61)**2*Math.cos(n*.11)**2)+'%'
 line.style.animationDelay=-n*.126+'s'
 $('.wave').append(line)
}
function playback(){
 const on=!audio.paused
 $('.wave').classList.toggle('live',on)
 $('#play').textContent=on?'Ⅱ':'▶'
 $('#play').ariaLabel=on?'Пауза':'Воспроизвести'
}
audio.onplaying=audio.onpause=audio.onemptied=playback
function pauseTrack(){wanted=false;audio.pause()}
$('#play').onclick=()=>audio.paused?loadTrack(current):pauseTrack()
audio.volume=.55
$('.volume input').oninput=e=>nekoLive.musicVolume(Number(e.target.value))
$('#seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/100}
audio.ontimeupdate=()=>{
 const t=Math.floor(audio.currentTime)
 $('#seek').value=audio.currentTime/audio.duration*100||0
 $('#elapsed').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}

const dialog=$('dialog')
const apps={terminal:['>_','Терминал'],projects:['▰','Проекты'],about:['Aa','about.txt'],stack:['{ }','Стек'],player:['♫','Acid FM'],contacts:['@','Контакты']}

function relocate(node,parent,before=null){
 if(parent.moveBefore)parent.moveBefore(node,before)
 else {
  const resume=node.contains(audio)&&!audio.paused
  parent.insertBefore(node,before)
  if(resume)audio.play().catch(()=>{})
 }
}
const workspace=$('#workspace'),running=new Map(),icons=new Map()
let layer=0
function front(w){
 if(w.minimized)return
 w.el.style.zIndex=++layer
 for(const item of running.values())item.el.classList.toggle('active',item===w)
}
function topWindow(){
 return [...running.values()].filter(w=>!w.minimized).sort((a,b)=>b.el.style.zIndex-a.el.style.zIndex)[0]
}
function place(w,x,y){
 const el=w.el
 el.style.left=Math.max(0,Math.min(x,workspace.clientWidth-el.offsetWidth))+'px'
 el.style.top=Math.max(0,Math.min(y,workspace.clientHeight-el.offsetHeight))+'px'
}
function closeWindow(w){
 w.animation?.cancel()
 relocate(w.node,w.marker.parentNode,w.marker)
 w.marker.remove();w.el.remove();running.delete(w.id)
 w.icon.removeAttribute('data-state')
 w.icon.setAttribute('aria-expanded','false')
 frontIfPresent()
}
function frontIfPresent(){
 const next=topWindow()
 if(next)front(next)
}
function fold(w,down){
 const {el,icon}=w
 w.minimized=down
 el.inert=down
 el.hidden=false
 icon.dataset.state=down?'minimized':'open'
 icon.setAttribute('aria-expanded',String(!down))
 if(down){icon.focus({preventScroll:true});frontIfPresent()}
 else {place(w,el.offsetLeft,el.offsetTop);front(w)}
 if(w.animation){w.animation.reverse();return}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.hidden=down;return}
 // Aim at the actual dock tile, including after a drag or resize.
 const a=el.getBoundingClientRect(),b=icon.querySelector('b').getBoundingClientRect()
 const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2
 const frames=[
  {transform:'none',opacity:1},
  {transform:'translate('+dx*.36+'px,'+dy*.28+'px) perspective(800px) rotateX(-42deg) scale(.67,.89)',offset:.42,opacity:1},
  {transform:'translate('+dx*.89+'px,'+dy*.76+'px) scale(.13,.5)',offset:.78,opacity:.9},
  {transform:'translate('+dx+'px,'+dy+'px) scale(.035,.045)',opacity:0}
 ]
 w.animation=el.animate(frames,{duration:420,easing:'cubic-bezier(.36,0,.32,1)',direction:down?'normal':'reverse'})
 w.animation.onfinish=()=>{el.hidden=w.minimized;w.animation=null}
}
function openApp(id,toggle=false){
 const existing=running.get(id)
 if(existing){
  if(toggle||existing.minimized)fold(existing,!existing.minimized)
  else front(existing)
  return
 }
 const node=$('#'+id),icon=icons.get(id),marker=document.createComment(id)
 const el=$('#window-template').content.firstElementChild.cloneNode(true)
 const handle=el.querySelector('.handle'),pane=el.querySelector('.pane')
 const w={id,node,marker,icon,el,minimized:false}
 el.id='window-'+id
 el.setAttribute('aria-label',apps[id][1])
 handle.firstChild.textContent=apps[id][1]
 workspace.append(el)
 node.before(marker);relocate(node,pane)
 const shift=running.size*32
 running.set(id,w)
 icon.dataset.state='open';icon.setAttribute('aria-expanded','true')
 const x=(workspace.clientWidth-el.offsetWidth)/2
 place(w,x+Math.min(x,shift)-Math.min(x,48),12+shift)
 front(w)
 el.onpointerdown=el.onfocusin=()=>front(w)
 handle.querySelector('button').onclick=()=>fold(w,true)
 handle.lastElementChild.onclick=()=>closeWindow(w)
 handle.onpointerdown=e=>{
  if(e.target.closest('button')||w.animation)return
  const x=e.clientX-el.offsetLeft,y=e.clientY-el.offsetTop
  handle.setPointerCapture(e.pointerId)
  handle.onpointermove=p=>place(w,p.clientX-x,p.clientY-y)
 }
 handle.onlostpointercapture=()=>handle.onpointermove=null
 if(id==='terminal')$('form input').focus({preventScroll:true})
}
for(const [id,[symbol,name]] of Object.entries(apps)){
 const icon=document.createElement('button')
 icon.innerHTML='<b>'+symbol+'</b>'+name
 icon.title=name
 icon.setAttribute('aria-expanded','false')
 icon.onclick=()=>openApp(id,true)
 icons.set(id,icon)
 $('#desktop').append(icon)
}
function launch(){
 dialog.showModal();document.body.classList.remove('custom')
}
document.querySelectorAll('.launch').forEach(b=>b.onclick=launch)
$('#exit').onclick=()=>dialog.close()
dialog.onclose=()=>{for(const w of running.values())closeWindow(w)}
dialog.oncancel=e=>{
 const w=topWindow()
 if(w){e.preventDefault();closeWindow(w)}
}
workspace.onclick=e=>{if(e.target.closest('[href="#home"]'))dialog.close()}
new ResizeObserver(()=>{
 for(const w of running.values())if(!w.el.hidden)place(w,w.el.offsetLeft,w.el.offsetTop)
}).observe(workspace)
function clock(){$('time').textContent=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})}
clock();setInterval(clock,10000)

const log=$('pre'),input=$('form input'),history=[]
let cursor=0
const commands={
 help:()=>Object.keys(commands).join('   '),
 about:()=>$('#about p').textContent,
 stack:()=>Object.keys(stack).join(' · '),
 projects:()=>'Интерактивное портфолио — Canvas, Acid OS и Acid FM.',
 contact:()=>'Telegram → t.me/acidmthrfckr\nGitHub → github.com/cryptonikgem-sys',
 play:()=>{loadTrack(current);return $('#track').textContent},
 pause:()=>{pauseTrack();return 'Пауза'},
 next:()=>{loadTrack(current+1);return $('#track').textContent},
 os:()=>{if(!dialog.open)launch();openApp('terminal');return 'Acid OS запущена'},
 clear:()=>{log.textContent='';return ''}
}
Object.defineProperty(commands,'kira',{value:()=>{nekoLive.emit('kira');window.kiraRain()}})
Object.defineProperty(commands,'neko',{value:()=>nekoLive.emit('neko')})
function print(s){log.textContent+=s+'\n';log.scrollTop=log.scrollHeight}
print('Привет! Введи help для списка команд.\n'+commands.help())
$('form').onsubmit=e=>{
 e.preventDefault()
 const cmd=input.value.trim().toLowerCase()
 if(!cmd)return
 history.push(cmd);cursor=history.length;input.value=''
 print('acid ~ ❯ '+cmd)
 const result=Object.hasOwn(commands,cmd)?commands[cmd]():'Неизвестная команда. Попробуй help.'
 if(result)print(result)
 input.focus()
}
input.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault()
 cursor=Math.min(history.length,Math.max(0,cursor+(e.key==='ArrowUp'?-1:1)))
 input.value=history[cursor]||''
}
})()
