(()=>{
const $=s=>document.querySelector(s)
const en=localStorage.acidLang==='en'
$('#lang').textContent=en?'RU':'EN'
$('#lang').onclick=()=>{localStorage.acidLang=en?'ru':'en';location.reload()}
const words={
'Главная':'Home','Карта':'Map','Дайджесты':'Digests','Проекты':'Projects','Обо мне':'About','Связь':'Contact','Вайб-кодер, разработчик':'Vibe coder, developer','и':'and','Мои проекты':'My projects','Связаться':'Get in touch','Карта сайта':'Site map','Как танцует NEKO':'How NEKO dances','Откуда музыка в Acid FM':'How Acid FM works','Пишу код и экспериментирую с ИИ':'I code and experiment with AI','Стек портфолио':'Tech stack','Интерактивное портфолио':'Interactive portfolio','К сцене ↗':'View scene ↗','Мой вклад':'Contributions','Репозитории на GitHub':'GitHub repositories','Под заказ':'Custom work','Обсудить разработку':'Discuss a project','Студия':'Studio','Громкость':'Volume','+ Свой трек':'+ Local track','Контакты':'Contacts','На связи':'Get in touch','Наверх ↑':'Back to top ↑','Выйти ×':'Exit ×','Терминал':'Terminal','Стек':'Stack','Пауза':'Pause'
}
const prefixes={
'✳':'✳　Bug gone after reboot. Investigation ongoing.　　 ✳　AI asked for clarification. So did the developer.　　 ✳　Bitcoin moved right again.　　 ✳　New release: final_v8_really_final.js　　 ',
'NEKO следит':'NEKO follows the pointer. Tap her, then open Acid OS and play music in Acid FM. Her dance follows the rhythm and bass.',
'Треки':'Acid FM synthesizes music in your browser. You can also play local audio files without uploading them.',
'Работаю':'I work in several languages and compare AI tools by building things with them. I also explore crypto and Web3.',
'На главной NEKO':'NEKO follows your pointer and reacts to clicks. In Acid OS, she dances to music from Acid FM.',
'Привет!':'Hi! Type help for commands.',
'Семантическая':'Semantic markup, dialogs and audio.',
'Две цветовые':'Themes, responsive layout and cursor motion.',
'Логика':'Terminal, audio synthesis and window management.',
'Анимация NEKO':'NEKO’s animation, hair motion and facial expressions.',
'Компонент':'Glass toggles light, system and dark modes.',
'Хранение':'Source code and version history.',
'Неизвестная':'Unknown command. Try help.',
'Интерактивное портфолио —':'Interactive portfolio — Canvas, Acid OS and Acid FM.',
'Acid OS запущена':'Acid OS started'
}
function translate(node){
 if(node.nodeType!==3){node.childNodes.forEach(translate);return}
 const value=node.data.trim(),key=value.replace(/^\d\d　/,'')
 const match=Object.keys(prefixes).find(p=>key.startsWith(p))
 if(match||Object.hasOwn(words,key))node.data=node.data.replace(key,match?prefixes[match]:words[key])
}
if(en){
 document.documentElement.lang='en';document.title='acid — developer & vibe coder'
 translate(document.body)
 new MutationObserver(list=>list.forEach(m=>m.addedNodes.forEach(translate))).observe(document.body,{subtree:true,childList:true})
}
window.addEventListener('pointermove',e=>{
 document.body.style.setProperty('--x',e.clientX+'px');document.body.style.setProperty('--y',e.clientY+'px')
})
let audio,enabled=localStorage.acidSound==='true'
const sound=$('#sound')
sound.setAttribute('aria-pressed',enabled)
sound.onclick=()=>{enabled=!enabled;localStorage.acidSound=enabled;sound.setAttribute('aria-pressed',enabled)}
document.addEventListener('click',e=>{
 if(!enabled||!e.target.closest('button,a,summary,canvas'))return
 audio??=new AudioContext()
 const osc=audio.createOscillator(),gain=audio.createGain()
 osc.frequency.value=720;gain.gain.value=.05;gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.09)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.1)
})
let secret=''
addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea'))return
 secret=(secret+e.key.toLowerCase()).slice(-4)
 if(secret==='acid')document.body.animate([{filter:'hue-rotate(0)'},{filter:'hue-rotate(360deg)'}],1800)
})
$('.logo').ondblclick=()=>$('.launch').click()
fetch('https://api.github.com/users/cryptonikgem-sys/repos?sort=updated&per_page=6').then(r=>r.json()).then(data=>{
 if(!Array.isArray(data))return
 for(const repo of data){
 const link=document.createElement('a'),stats=document.createElement('small')
 link.href=repo.html_url;link.textContent=repo.name
 stats.textContent='★ '+repo.stargazers_count+'　⑂ '+repo.forks_count+'　'+(repo.language||'')
 link.append(stats);$('#repos').append(link)
 }
}).catch(()=>{})
if(location.protocol.startsWith('http'))fetch('/content.json').then(r=>r.json()).then(data=>{
 const page=data[en?'en':'ru']
 if(!page)return
 if(page.bio)$('#about p').textContent=page.bio
 if(page.news)$('#feed').parentNode.querySelectorAll('div').forEach(n=>n.textContent=('✳ '+page.news+'　　 ').repeat(4))
 for(const [field,id] of [['projects','works'],['posts','digests']]){
 for(const line of (page[field]||'').split('\n').filter(Boolean)){
 const [title,desc,url]=line.split('|').map(s=>s.trim())
 const box=document.createElement('details'),head=document.createElement('summary'),p=document.createElement('p')
 head.textContent=title+'　+';p.textContent=desc||'';box.append(head,p)
 if(/^https:\/\//.test(url)){const a=document.createElement('a');a.href=url;a.textContent='↗ '+new URL(url).hostname;box.append(a)}
 $('#'+id).append(box)
 }
 }
}).catch(()=>{})
})()
fetch('https://api.github.com/users/cryptonikgem-sys').then(r=>r.json()).then(data=>{
 if(typeof data.public_repos!=='number')throw Error()
 const en=document.documentElement.lang==='en'
 document.querySelector('#stats').textContent='GitHub　/　'+(en?'Public repositories':'Открытые репозитории')+' · '+data.public_repos+'　/　'+(en?'Followers':'Подписчики')+' · '+data.followers
}).catch(()=>{document.querySelector('#stats').textContent=document.documentElement.lang==='en'?'GitHub stats unavailable':'Статистика GitHub временно недоступна'})
