const $=s=>document.querySelector(s),icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const glyphs={
'c':'00000/00000/01111/11000/11000/11000/01111',
'n':'00000/00000/11110/11011/11011/11011/11011','i':'11/00/11/11/11/11/11','k':'11000/11000/11011/11110/11100/11110/11011','t':'0110/0110/1111/0110/0110/0110/0011','a':'00000/00000/01110/00011/01111/11011/01111','.':'00/00/00/00/00/11/11','d':'00011/00011/01111/11011/11011/11011/01111','e':'00000/00000/01110/11011/11111/11000/01111','v':'00000/00000/11011/11011/11011/01010/00100',
'М':'1000001/1100011/1110111/1101011/1100011/1100011/1100011','о':'00000/00000/01110/11011/11011/11011/01110','и':'000000/000000/110011/110111/111111/111011/110011','п':'00000/00000/11111/11011/11011/11011/11011','р':'00000/00000/11110/11011/11011/11011/11110/11000/11000','е':'00000/00000/01110/11011/11111/11000/01111','к':'00000/00000/11011/11011/11110/11011/11011','т':'00000/00000/111111/001100/001100/001100/001100','ы':'0000000/0000000/1100011/1100011/1111011/1101111/1111011',
'О':'01110/11011/11011/11011/11011/11011/01110','б':'00111/01000/11000/11110/11011/11011/01110','м':'0000000/0000000/1100011/1110111/1101011/1100011/1100011','н':'00000/00000/11011/11011/11111/11011/11011','П':'11111/11011/11011/11011/11011/11011/11011','С':'01111/11000/11000/11000/11000/11000/01111','в':'00000/00000/11110/11011/11110/11011/11110','я':'00000/00000/01111/11011/01111/11011/11011','з':'00000/00000/11110/00011/01110/00011/11110','ь':'00000/00000/11000/11000/11110/11011/11110'};
function pixel(str){
 let path='',x=0,h=7;
 for(const c of str){
 if(c===' '){x+=3;continue}
 let rows=glyphs[c].split('/');h=Math.max(h,rows.length);
 rows.forEach((r,y)=>{for(let m of r.matchAll(/1+/g))path+='M'+(x+m.index)+' '+y+'h'+m[0].length+'v1h-'+m[0].length+'Z'});
 x+=rows[0].length+1
 }
 return '<svg role="img" aria-label="'+str+'" viewBox="0 0 '+(x-1)+' '+h+'"><path fill="currentColor" d="'+path+'"/></svg>'
}
const names=['Обо мне','Проекты','Связь'];
$('nav').innerHTML=names.map((n,i)=>'<button class="disk" title="'+n+'" aria-label="'+n+'" data-page="'+i+'"><div class="case"><div class="shutter"></div><b>HD</b><div class="label"><span data-pixel>'+n+'</span><div class="decal"></div>'+icon(['cat','pc','mail'][i])+'</div></div></button>').join('');
document.querySelectorAll('[data-pixel]').forEach(el=>{el.innerHTML=pixel(el.textContent)});
$('.ornaments').innerHTML=[['heart',-2,15,9,-13],['heart',94,65,7,12],['star',92,11,6,0],['star',98,17,3.8,0],['star',-3,69,7,0],['star',8,78,4,0],['star',16,8,3,0],['star',97,40,4,0]].map(([id,x,y,w,a],i)=>'<svg style="left:'+x+'%;top:'+y+'%;width:'+w+'%;rotate:'+a+'deg;animation-delay:-'+i*.6+'s"><use href="#'+id+'"/></svg>').join('');
$('.stars').innerHTML=Array.from({length:60},()=>'<i style="left:'+Math.random()*100+'%;top:'+Math.random()*74+'%;animation-delay:-'+Math.random()*6+'s"></i>').join('');
const pages=[
'<h3>Привет, я acid!</h3><p>Я начинающий Python-разработчик из Перми. Делаю веб-сервисы для малого бизнеса, экспериментирую с 3D и разрабатываю игру.</p><p>Сейчас работаю над WashTime. Хочу, чтобы записаться на автомойку можно было за пару кликов, даже когда администратор занят.</p><p>Ищу первую работу в команде разработки.</p><div class="links"><button data-page="1">Проекты</button><button data-page="2">Связаться</button></div>',
'<details open><summary>WashTime</summary><small>Веб-сервис · Прототип</small><p>Онлайн-запись на автомойку. Водитель выбирает тип машины и услуги, видит цену и длительность мойки. Запись можно перенести или отменить. Администратор видит в одном расписании заявки с сайта и по телефону.</p></details><details><summary>Tabula Rasa</summary><small>Стелс-хоррор · Первый акт</small><p>Аманда просыпается в подземной клинике. Чтобы найти выход, ей придётся обходить ловушки и прятаться от врача. Галлюцинации меняют знакомые коридоры, и даже сохранение игры может оказаться иллюзией.</p></details><details><summary>Юна</summary><small>Интерактивная 3D-модель · Three.js</small><p>Юна реагирует на движения мыши. Вокруг неё летят кометы, а у наушников пульсируют световые волны. Потяни за наушники, чтобы рассмотреть Юну со всех сторон, или нажми на неё, чтобы поздороваться.</p></details>',
'<h3>Давай на связи</h3><p>По поводу работы, стажировки или совместного проекта пиши в Telegram.</p><div class="links"><a target="_blank" rel="noopener" href="'+$('.tg').href+'">'+icon('tg')+'@acidmthrfckr</a><a target="_blank" rel="noopener" href="'+$('.git').href+'">'+icon('github')+'cryptonikgem-sys</a></div>'];
const modal=$('dialog');
document.addEventListener('click',e=>{
 let link=e.target.closest('[data-page]');
 if(link){let i=+link.dataset.page;$('#caption').innerHTML=pixel(names[i]);$('.body').innerHTML=pages[i];$('.body').scrollTop=0;modal.showModal();$('.close').focus()}
 if(e.target===modal||e.target.closest('.close'))modal.close()
});
function theme(dark){
 document.body.classList.toggle('night',dark);
 $('#theme').setAttribute('aria-label',dark?'Вернуть закат':'Включить ночную тему')
}
try{theme(localStorage.nekoNight==='1')}catch{}
$('#theme').onclick=()=>{let on=!document.body.classList.contains('night');theme(on);try{localStorage.nekoNight=+on}catch{}};
function fullLabel(){
 let label=document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран';
 $('#full').title=label;$('#full').setAttribute('aria-label',label)
}
function focusMode(){
 const on=document.body.classList.toggle('focused');
 $('#full').title=on?'Вернуть меню':'Скрыть меню';$('#full').setAttribute('aria-label',$('#full').title)
}
if(!document.fullscreenEnabled){$('#full').title='Скрыть меню';$('#full').setAttribute('aria-label','Скрыть меню')}
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();else focusMode()}catch{focusMode()}};
document.addEventListener('fullscreenchange',fullLabel);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('focused'))focusMode()});
function hearts(x,y){
 for(let i=0;i<8;i++){
 const h=document.createElement('div');h.innerHTML=icon(i%3?'heart':'star');h.className='burst';
 h.style.cssText='left:'+(x-12)+'px;top:'+(y-12)+'px;--x:'+(Math.random()-.5)*270+'px;--y:-'+(60+Math.random()*135)+'px';
 document.body.append(h);setTimeout(()=>h.remove(),1100)
 }
}
