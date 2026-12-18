const $=s=>document.querySelector(s),stage=$('#stage'),bar=$('#progress'),page=$('#page'),toast=$('#toast')
const icons={
find:'<circle cx="10" cy="10" r="8"/><path d="M16 16l6 6"/>',
home:'<path fill="white" d="M3 10L12 2l9 8v10q0 2-2 2H5q-2 0-2-2Z"/><path stroke="black" d="M12 13v6"/>',
user:'<circle cx="12" cy="6" r="4.5"/><path d="M2 21Q2 13 12 13T22 21Q12 24 2 21Z"/>',
friends:'<circle cx="8" cy="7" r="4"/><path d="M1 20Q1 13 8 13T16 20Q8 23 1 20ZM16 5a3 3 0 1 1 0 6M18 14q5 0 5 6h-3"/>',
inbox:'<path d="M7 18H6a4 4 0 0 1-4-4V7a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5h-5l-5 4ZM9 10h6"/>',
heart:'<path d="M12 22C-9 9 5-4 12 5C19-4 33 9 12 22Z"/>',
chat:'<path d="M13 22l1-4C-2 20-3 2 12 2c13 0 15 13 1 20Z"/><path stroke="#221b20" stroke-width="2.8" d="M6.5 10h.1M12 10h.1M17.5 10h.1"/>',
save:'<path d="M5 22V4q0-2 2-2h10q2 0 2 2v18l-7-5Z"/>',
share:'<path d="M2 20Q2 8 13 7V2l10 9-10 10v-6Q7 14 2 20Z"/>'}
let timer
function say(s){clearTimeout(timer);toast.textContent=s;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,2400)}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24">'+icons[b.dataset.icon]+'</svg>'))
function probe(src,movie){
 return new Promise(resolve=>{
  const el=movie?document.createElement('video'):new Image()
  const finish=ok=>{
    clearTimeout(timeout)
    el.onload=el.onloadedmetadata=el.onerror=null
    if(movie){el.removeAttribute('src');el.load()}
    resolve(ok)
  }
  const timeout=setTimeout(()=>finish(false),5000)
  el.onerror=()=>finish(false)
  if(movie){el.preload='metadata';el.muted=true;el.onloadedmetadata=()=>finish(true)}
  else el.onload=()=>finish(true)
  el.src=src
 })
}
async function scan(){
 let gaps=0
 for(let number=1;gaps<3;number++){
  let found=false
  for(const ext of ['webp','jpg','jpeg','png','mp4','webm','mov','gif','avif','m4v']){
   const src='videos/'+number+'.'+ext,movie=['mp4','webm','mov','m4v'].includes(ext)
   if(await probe(src,movie)){
    list.push({src,movie})
    appendPost(list.length-1)
    found=true
    break
   }
  }
  gaps=found?0:gaps+1
 }
}
$('[data-gift]').onclick=()=>go('100')
const feed=$('#feed'),panel=$('#panel'),sound=$('#sound'),play=$('#play'),query=$('#query')
const list=[],posts=[],tabs=[...document.querySelectorAll('footer button')],topTabs=[...document.querySelectorAll('header button')]
let state={},i=-1,muted=true,words=fallback,filter='Все',view='',previous='',drag
try{state=JSON.parse(localStorage.getItem('kot.v3'))||{}}catch{}
function persist(){try{localStorage.setItem('kot.v3',JSON.stringify(state))}catch{}}
function bind(el,fn){$(el).onclick=fn}
function movie(){return posts[i]?.querySelector('video')}
function appendPost(n){
 const {src,movie:isVideo}=list[n],post=document.createElement('div')
 post.className='post'
 if(isVideo){
  const v=document.createElement('video')
  v.muted=true;v.playsInline=true;v.loop=true;v.preload='metadata';v.src=src
  v.onplay=v.onpause=()=>{if(movie()===v)play.hidden=!v.paused}
  v.ontimeupdate=()=>{if(movie()===v)bar.value=v.currentTime/v.duration*1000||0}
  v.onerror=()=>{if(i===n)say('Не удалось открыть ролик')}
  post.append(v)
 }else{
  const bg=document.createElement('div'),img=new Image()
  bg.style.backgroundImage='url("'+src+'")';img.src=src;img.alt='Фото '+(n+1);img.draggable=false
  post.append(bg,img)
 }
 posts.push(post);feed.append(post)
 if(i<0)activate(0)
 if(['profile','following'].includes(view))grid()
}
function resume(){
 const v=movie()
 if(v&&!view){v.muted=muted;v.play().catch(()=>{if(movie()===v)play.hidden=false})}
}
function activate(n){
 if(!posts[n]||n===i)return
 movie()?.pause();i=n;paint();play.hidden=true;bar.value=0
 sound.hidden=bar.hidden=!movie();resume()
}
function show(n){
 if(!list.length)return
 if(!posts.length)list.forEach((_,k)=>appendPost(k))
 const j=(n+list.length)%list.length
 feed.scrollTo({top:j*feed.clientHeight,behavior:'instant'});activate(j)
}
feed.onscroll=()=>{if(feed.clientHeight)activate(Math.round(feed.scrollTop/feed.clientHeight))}
feed.onpointerdown=e=>{
 if(e.pointerType==='mouse'){drag={y:e.clientY,top:feed.scrollTop};feed.setPointerCapture(e.pointerId);feed.style.scrollSnapType='none'}
}
feed.onpointermove=e=>{if(drag)feed.scrollTop=drag.top+drag.y-e.clientY}
feed.onpointercancel=()=>{drag=null;feed.style.scrollSnapType=''}
let blockTap=false
feed.onpointerup=e=>{
 if(!drag)return
 const d=drag.y-e.clientY,n=Math.round(drag.top/feed.clientHeight)
 drag=null;feed.style.scrollSnapType=''
 if(Math.abs(d)>6){blockTap=true;setTimeout(()=>blockTap=false,200);feed.scrollTo({top:(n+(Math.abs(d)>36?Math.sign(d):0))*feed.clientHeight,behavior:'smooth'})}
}
feed.onclick=()=>{
 if(blockTap)return
 const v=movie()
 if(v){if(v.paused)resume();else v.pause()}
 else if(list.length)feed.scrollTo({top:((i+1)%list.length)*feed.clientHeight,behavior:'smooth'})
}
bar.oninput=()=>{const v=movie();if(v&&isFinite(v.duration))v.currentTime=v.duration*bar.value/1000}
sound.onclick=()=>{muted=!muted;if(movie())movie().muted=muted;sound.textContent=muted?'Включить звук':'Выключить звук'}
function paint(){
 for(const key of ['like','save']){
  const b=$('#'+key),on=!!state[key+i]
  b.setAttribute('aria-pressed',on);b.firstChild.style.color=on?(key==='like'?'#fe2c55':'#ffce32'):'white'
  b.lastChild.data=key==='like'?(on?'33 401':'33 400'):2415+Number(on)
 }
 $('#avatar').classList.toggle('follow',!!state.follow)
 $('[data-icon="chat"]').lastChild.data=1+(state['chat'+i]||[]).length
}
for(const k of ['like','save'])bind('#'+k,()=>{state[k+i]=!state[k+i];persist();paint()})
function follow(){state.follow=!state.follow;persist();paint();if(view)route();else say(state.follow?'Подписка оформлена 🐾':'Подписка отменена')}
bind('#avatar',follow)
bind('[data-icon="chat"]',()=>go('comments'))
bind('[data-icon="share"]',()=>say('Тсс, эта лента только для тебя 🤫'))
bind('#disc',()=>movie()?sound.click():say('Сейчас в эфире тишина и кот 🐾'))
function go(name){if(view===name)route();else location.hash=name}
tabs.forEach((b,k)=>b.onclick=()=>go(['','friends','100','inbox','profile'][k]))
topTabs.forEach((b,k)=>b.onclick=()=>go(['live','following','shop','','search'][k]))
$('#plus').setAttribute('aria-label','Сто комплиментов')
function render(){
 let q=query.hidden?'':query.value.trim().toLowerCase()
 const ol=$('ol');ol.replaceChildren()
 words.forEach((s,n)=>{
  if(!s.toLowerCase().includes(q))return
  const l=document.createElement('li'),b=document.createElement('b')
  b.textContent=String(n+1).padStart(2,'0');l.append(b,s);ol.append(l)
 })
 if(!ol.children.length)ol.textContent='Ничего не нашлось. Попробуй другое слово.'
}
query.oninput=render
$('#random').onclick=()=>{
 if(query.value){query.value='';render()}
 const a=$('ol').children,l=a[Math.floor(Math.random()*a.length)]
 $('.active')?.classList.remove('active');l.classList.add('active');l.scrollIntoView({block:'center',behavior:'smooth'})
}
if(location.protocol!='file:')fetch('compliments.json').then(r=>r.json()).then(data=>{words=data;render()}).catch(()=>{})
const names={friends:'Друзья',profile:'Профиль',following:'Подписки',shop:'Магазин',inbox:'Входящие',comments:'Комментарии',live:'LIVE',letter:'Кошкотабурет',gifts:'Мои подарки',author:'Кошкотабурет'}
const gifts=[['🫂','Обнимашка','Обнимаю через экран. Держу, пока не отпустишь ♡'],['🐾','Мурчание','Мур-р-р. Включено до первой улыбки.'],['💌','Письмо','Из всего интернета я бы снова выбрал нашу переписку.']]
function el(tag,cls,text,parent=panel){
 const x=document.createElement(tag);x.className=cls;if(text!=null)x.textContent=text;parent.append(x);return x
}
function row(icon,title,subtitle,fn){
 const b=el('button','row')
 if(icon==='cat'){const img=el('img','',null,b);img.src='cat.png';img.alt=''}
 else el('em','',icon,b)
 const span=el('span','',title,b);el('p','',subtitle,span);b.onclick=fn
}
function hero(title,sub){
 const h=el('div','hero'),img=el('img','',null,h);img.src='cat.png';img.alt=''
 el('h2','',title,h);el('p','',sub,h)
}
function action(text,fn){el('button','action',text).onclick=fn}
function grid(){
 panel.querySelectorAll('.grid,.empty').forEach(x=>x.remove())
 if(view==='following'&&!state.follow)return
 const box=el('div','grid')
 list.forEach(({src,movie},n)=>{
  if(view==='profile'&&filter!=='Все'&&!state[(filter==='Лайки'?'like':'save')+n])return
  const b=el('button','',null,box),img=el(movie?'video':'img','',null,b)
  if(movie){img.muted=true;img.preload='metadata';img.playsInline=true}
  img.src=src;el('b','',(movie?'▶ ':'')+(n+1),b)
  b.onclick=()=>{pending=n;go('')}
 })
 if(!box.children.length)el('p','empty',filter==='Лайки'?'Здесь появятся публикации, которым ты поставишь лайк. Йоу':filter==='Сохранённые'?'Нажми закладку в ленте, чтобы сохранить публикацию.':'В ленте пока пусто:)')
}
let pending=null
function route(){
 previous=view;view=location.hash.slice(1)
 if(!Object.hasOwn(names,view)&&!['100','search'].includes(view))view=''
 const book=['100','search'].includes(view)
 toast.hidden=true;page.hidden=!book;panel.hidden=book||!view;stage.hidden=!!view&&!book
 stage.inert=book;$('footer').inert=book
 tabs.forEach((b,n)=>b.classList.toggle('current',n===({friends:1,author:1,inbox:3,letter:3,gifts:3,profile:4}[view]||0)))
 panel.replaceChildren();panel.scrollTop=0
 if(!view){if(list.length)show(pending??Math.max(0,i));pending=null;resume();return}
 movie()?.pause()
 if(book){
  query.hidden=view!=='search';query.value='';render();page.scrollTop=0
  if(!query.hidden)query.focus()
  return
 }
 const nav=el('nav',''),back=el('button','','‹',nav)
 back.setAttribute('aria-label','Назад');back.onclick=()=>go(({author:'friends',letter:'inbox',gifts:'inbox'})[view]||'')
 el('b','',names[view],nav)
 if(view==='profile'){
  hero('Лучшая подруга ♡','@for_you · от твоего кошкотабурета')
  const filters=el('div','filters')
  for(const name of ['Все','Лайки','Сохранённые'])el('button',name===filter?'selected':'',name,filters).onclick=()=>{filter=name;route()}
  grid()
 }else if(view==='friends'){
  row('cat','Кошкотабурет','Твой друг · открыть профиль',()=>go('author'))
  row('💌','Для тебя','Сто комплиментов',()=>go('100'))
 }else if(view==='following'||view==='author'){
  hero('Кошкотабурет',state.follow?'Ты подписана на котоновости':'Хочешь видеть здесь все мои публикации?')
  action(state.follow?'Отписаться':'Подписаться',follow)
  if(view==="following")grid()
  else row('💬','Письмо от меня','Открыть',()=>go('letter'))
 }else if(view==='shop'){
  hero('Лавка кошкотабурета','Все подарки бесплатные. Забирай во входящих.')
  gifts.forEach(([icon,name],n)=>row(icon,name,state['gift'+n]?'Открыть во входящих':'Забрать за 0 ₽',()=>{state['gift'+n]=true;persist();go('gifts')}))
 }else if(view==='gifts'){
  gifts.forEach(([icon,name,msg],n)=>{if(state['gift'+n])el('div','bubble',icon+' '+msg)})
  action('В магазин',()=>go('shop'))
 }else if(view==='inbox'){
  row('cat','Кошкотабурет',state.read?'Письмо прочитано':'Новое письмо • только для тебя',()=>go('letter'))
  row('🎁','Мои подарки','Получено '+gifts.filter((_,n)=>state['gift'+n]).length+' из 3',()=>go('gifts'))
 }else if(view==='letter'){
  state.read=true;persist()
  el('div','bubble','Привет! Это все для тебя')
  el('div','bubble','Спасибо, что ты есть по ту сторону экрана. Твой кошкотабурет ♡')
  action('Открыть 100 комплиментов',()=>go('100'))
 }else if(view==='live'){
  hero('Эфир Кастета','Сейчас Кастет спит. Посмотри автоматический показ ленты.')
  action('Смотреть ленту',()=>{go('');slideshow=true})
 }else if(view==='comments'){
  const key='chat'+i
  el('div','bubble','Кошкотабурет 🐾  '+words[Math.max(0,i)%words.length])
  for(const s of state[key]||[])el('div','bubble mine',s)
  const form=el('form',''),input=el('input','',null,form)
  input.placeholder='Комментарий на этом устройстве';input.maxLength=400
  el('button','','Добавить',form)
  form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;(state[key]??=[]).push(input.value.trim());persist();paint();route();panel.scrollTop=panel.scrollHeight}
 }
}
let slideshow=false
const stop=el('button','action','Остановить показ',stage)
stop.style.cssText='position:absolute;top:80px;left:12px;padding:8px;font-size:12px';stop.hidden=true
stop.onclick=()=>{slideshow=false;stop.hidden=true}
setInterval(()=>{if(slideshow&&!view&&list.length&&!document.hidden)show(i+1)},4500)
onhashchange=()=>{if(location.hash)stop.click();route();stop.hidden=!slideshow}
route();scan()
