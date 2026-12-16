function nekoSpeech(canvas,desktop,audio){
 const en=document.documentElement.lang==='en'
 const lines=[
  ['Мяу! Я NEKO. А ты сюда за кодом или за музыкой?','Meow! I’m NEKO. Here for code or music?'],
  ['Надеюсь, Кира не ревнует.','I hope Kira isn’t jealous.'],
  ['У меня девять жизней. Восемь ушло на отладку.','I have nine lives. Debugging took eight.'],
  ['Если увидишь баг, помаши ему. Он у нас новенький.','Wave if you see a bug. It’s new here.'],
  ['Тсс… Набери acid на клавиатуре. Только не в терминале!','Psst… Type acid on your keyboard. Outside the terminal!'],
  ['Я попросила acid добавить мне уши. Он добавил ещё и слух.','I asked acid for ears. He gave me a sense of rhythm, too.'],
  ['Давай ещё пять минут посидим. Я как раз согрела клавиатуру.','Stay five more minutes. I just warmed up the keyboard.'],
  ['Знаешь, что лучше зелёных свечей? Зелёные тесты.','Better than green candles? Green tests.'],
  ['Ты двигаешь курсор, а я тренирую реакцию. Ещё разок?','You move the cursor, I practice my reflexes. Again?'],
  ['Мой любимый язык программирования? МяуScript.','My favorite programming language? MeowScript.']
 ]
 const local=desktop?[
  ['Загляни в Acid FM. Я станцую под твой трек!','Open Acid FM. I’ll dance to your track!'],
  ['Введи help в терминале. Там есть чем поиграть.','Type help in the terminal. There’s plenty to try.']
 ]:[
  ['В студии есть Acid OS. Увидимся на рабочем столе?','Find Acid OS in the studio. See you on the desktop?'],
  ['Хочешь увидеть мой танец? Открой Acid OS и включи Acid FM.','Want to see me dance? Open Acid OS and play Acid FM.']
 ]
 const music=[
  ['Ушки в такт, хвост в такт… Стоп, а где мой хвост?','Ears on beat, tail on beat… Wait, where’s my tail?'],
  ['Вот этот бас я чувствую даже кончиками ушей!','I can feel that bass all the way to my ear tips!'],
  ['Давай этот трек на повтор. Я почти выучила движения.','Play it again. I almost have the moves down.'],
  ['Твой плейлист, моя хореография. Мы команда!','Your playlist, my choreography. We make a team!']
 ]
 const events={
  kira:['Надеюсь, Кира не ревнует… Хи-хи!','I hope Kira isn’t jealous… Hehe!'],
  play:['О-о, вот это уже мой вайб!','Oh, now that’s my vibe!'],
  track:['Новый трек? Лови новый танец!','New song? New dance!'],
  idle:['Ты здесь? Я тут немного задремала…','Still there? I dozed off for a minute…'],
  night:['Тише… Уже ночь. Посидим ещё немного?','Shh… It’s late. Stay a little longer?'],
  hello:['Мяу! Ты снова здесь? А я уже успела соскучиться.','Meow! You’re back! I missed you.'],
  neko:['Ты нашёл мой секрет! Держи сердечко.','You found my secret! Here’s a heart.'],
  style:['Как тебе мой новый образ?','How do you like my new look?']
 }
 const panel=document.createElement('div')
 panel.className='neko-speech'
 panel.hidden=true
 panel.innerHTML='<div><i></i> NEKO <button type="button">×</button></div><div role="status" aria-live="polite"></div>'
 canvas.after(panel)
 const close=panel.querySelector('button'),text=panel.lastElementChild
 close.ariaLabel=en?'Close message':'Закрыть реплику'
 canvas.ariaLabel=en?'Talk to NEKO':'Поговорить с NEKO'
 let timer,queue=[],previous,wasPlaying
 function hide(){
  clearTimeout(timer)
  nekoLive.stop(canvas)
  panel.hidden=true
 }
 close.onclick=()=>{hide();canvas.focus({preventScroll:true})}
 panel.onpointerenter=()=>clearTimeout(timer)
 panel.onpointerleave=()=>{if(!panel.hidden)timer=setTimeout(hide,5000)}
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden){e.preventDefault();hide();canvas.focus({preventScroll:true})}
 })
 document.querySelector('dialog').addEventListener('close',hide)
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)hide()}).observe(canvas)
 window.addEventListener("neko-event",e=>{
  if(desktop!==document.querySelector("dialog").open)return
  const kind=e.detail==='idle'&&nekoLive.state.night?'night':e.detail
  if(!events[kind])return
  canvas.dispatchEvent(new CustomEvent("mood",{detail:kind}))
  if(kind==="kira"||!canvas.getBoundingClientRect().width||canvas.getBoundingClientRect().bottom<0||canvas.getBoundingClientRect().top>innerHeight){
   if(!["idle","night"].includes(kind))nekoLive.say(events[kind][en?1:0],canvas);return
  }
  if(kind==="neko")canvas.animate([{filter:"drop-shadow(0 0 0 transparent)"},{filter:"drop-shadow(0 0 26px #ff669e)"},{filter:"drop-shadow(0 0 0 transparent)"}],1500)
  show(events[kind],!["idle","night"].includes(kind))
 })
 return ()=>{
  const playing=!audio.paused
  if(!queue.length||playing!==wasPlaying){
   queue=[...lines,...(playing?music:local)]
   for(let j=queue.length-1;j>0;j--){
    const k=Math.floor(Math.random()*(j+1))
    ;[queue[j],queue[k]]=[queue[k],queue[j]]
   }
   const first=playing?music[0]:desktop?local[0]:lines[0]
   if(wasPlaying!==playing)queue.push(...queue.splice(queue.indexOf(first),1))
   if(queue.at(-1)===previous)queue.unshift(queue.pop())
   wasPlaying=playing
  }
  previous=queue.pop()
  show(previous)
 }
 function show(line,voice=true){
  panel.hidden=false
  text.textContent=line[en?1:0]
  if(voice)nekoLive.say(text.textContent,canvas)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   text.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:210})
  clearTimeout(timer)
  timer=setTimeout(hide,8000)
 }
}
