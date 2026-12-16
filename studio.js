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
 'Canvas 2D':'Проекция 42 000 точек из трёхмерного пространства на экран.',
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
function render(song){
 const rate=22050,step=[.155,.19,.132][song],length=Math.floor(rate*step*256)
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
 return URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}))
}
const audio=$('audio'),pick=$('[type=file]'),names=['Neon Drift','Slow Commit','Kernel Rush'],urls=[]
let current=0
function loadTrack(index,play=true){
 current=(index+names.length)%names.length
 $('#track').textContent=String(current+1).padStart(2,'0')+' / '+names[current]
 audio.src=urls[current]??=render(current)
 if(play)audio.play().catch(e=>{if(e.name!=='AbortError')$('#track').textContent='Не удалось воспроизвести трек'})
}
loadTrack(0,false)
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
$('#play').onclick=()=>audio.paused?audio.play().catch(()=>$('#track').textContent='Выбери другой файл'):audio.pause()
audio.volume=.55
$('.volume input').oninput=e=>audio.volume=Number(e.target.value)
$('#seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/100}
audio.ontimeupdate=()=>{
 const t=Math.floor(audio.currentTime)
 $('#seek').value=audio.currentTime/audio.duration*100||0
 $('#elapsed').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}

const dialog=$('dialog'),win=$('#win'),pane=$('#pane'),handle=$('#handle')
const apps={terminal:['>_','Терминал'],projects:['▰','Проекты'],about:['Aa','about.txt'],stack:['{ }','Стек'],player:['♫','Acid FM'],contacts:['@','Контакты']}
let marker
function relocate(node,parent,before=null){
 if(parent.moveBefore)parent.moveBefore(node,before)
 else {
  const resume=node.contains(audio)&&!audio.paused
  parent.insertBefore(node,before)
  if(resume)audio.play().catch(()=>{})
 }
}
function closeWindow(){
 if(marker){relocate(pane.firstElementChild,marker.parentNode,marker);marker.remove();marker=null}
 win.hidden=true
}
function openApp(id){
 closeWindow()
 const node=$('#'+id)
 marker=document.createComment(id)
 node.before(marker);relocate(node,pane)
 win.hidden=false;win.removeAttribute('style');handle.firstChild.textContent=apps[id][1]
 pane.scrollTop=0
 if(id==='terminal')$('form input').focus()
}
for(const [id,[symbol,name]] of Object.entries(apps)){
 const icon=document.createElement('button')
 icon.innerHTML='<b>'+symbol+'</b>'+name
 icon.onclick=()=>openApp(id)
 $('#desktop').append(icon)
}
function launch(){
 dialog.showModal();document.body.classList.remove('custom')
}
document.querySelectorAll('.launch').forEach(b=>b.onclick=launch)
$('#exit').onclick=()=>dialog.close()
dialog.onclose=closeWindow
dialog.oncancel=e=>{if(!win.hidden){e.preventDefault();closeWindow()}}
$('#handle button').onclick=closeWindow
pane.onclick=e=>{if(e.target.closest('[href="#home"]')){closeWindow();dialog.close()}}
handle.onpointerdown=e=>{
 if(e.target.closest('button'))return
 const x=e.clientX-win.offsetLeft,y=e.clientY-win.offsetTop
 handle.setPointerCapture(e.pointerId)
 handle.onpointermove=p=>{
  win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,p.clientX-x))+'px'
  win.style.top=Math.max(0,Math.min(innerHeight-win.offsetHeight,p.clientY-y))+'px'
 }
}
handle.onlostpointercapture=()=>handle.onpointermove=null
addEventListener('resize',()=>win.removeAttribute('style'))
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
 play:()=>{audio.play().catch(()=>print('Выбери другой трек'));return $('#track').textContent},
 pause:()=>{audio.pause();return 'Пауза'},
 next:()=>{loadTrack(current+1);return $('#track').textContent},
 os:()=>{if(!dialog.open)launch();openApp('terminal');return 'Acid OS запущена'},
 clear:()=>{log.textContent='';return ''}
}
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
