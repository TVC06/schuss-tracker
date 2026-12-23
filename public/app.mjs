import {picture} from './share.mjs'
import {rank,change,key,valid,describe} from './model.mjs'
const $=q=>document.querySelector(q),app=$('#app'),modal=$('dialog'),ls=localStorage
const brand=document.title=await fetch('/name.json').then(r=>r.json())
navigator.serviceWorker?.register('/sw.js').catch(()=>toast('Offline installatie mislukt'))
let user=ls.current,base,s,g,tab=0,pair=false,rate=false,log=false,win=-1,p=['','','',''],busy=false,err='',timer
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,l,c='',v='')=>`<button class="${c}" data-a="${a}" data-v="${esc(v)}">${l}</button>`
const paths=['M3 5h18v14H3z M12 5v14 M3 12h5m8 0h5','M8 3h8v6q0 6-4 6T8 9z M8 5H3q0 6 5 6m8-6h5q0 6-5 6m-4 4v5m-4 1h8','M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2','M3 21v-2q0-5 6-5t6 5v2M9 3a4 4 0 1 0 .01 0M16 4q6 3 0 7m1 4q4 0 4 6','M12 5v14M5 12h14','M6 9l6 6 6-6','M5 12l5 5L20 6','M4 12h16m-7-7 7 7-7 7']
const icon=i=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[i]}"/></svg>`
const logo=`<strong class="logo"><img src="/icon192.png" alt="">${esc(brand)}</strong>`
const avatar=n=>s?.photos?.[n]&&typeof s.photos[n]==='string'?`<img class="av" alt="" src="${esc(s.photos[n])}">`:`<i class="av">${esc(n[0]?.toUpperCase()||'?')}</i>`
const date=t=>new Date(t).toLocaleString('nl-BE',{dateStyle:'short',timeStyle:'short'})
function toast(x){clearTimeout(timer);$('#toast').textContent=x;timer=setTimeout(()=>$('#toast').textContent='',3500)}
function pop(title,html){
 modal.innerHTML=btn('close','×','close')+'<h2>'+esc(title)+'</h2>'+html
 if(!modal.open)modal.showModal()
}
async function api(action,data={}){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,user,...data}),signal:AbortSignal.timeout(9000)})
 const x=await r.json()
 if(!r.ok)throw Object.assign(Error(x.error),{status:r.status})
 return x
}
const queue=()=>Object.keys(ls).filter(k=>k.startsWith('event:'+user+':')).sort().map(k=>JSON.parse(ls[k]))
const eventKey=e=>'event:'+user+':'+e.at+':'+e.id
function rebuild(){
 s=structuredClone(base)
 for(const e of queue())try{change(s,e)}catch{}
 const current=s.groups.find(x=>x.id===ls.group&&!x.archived)||s.groups.find(x=>!x.archived)
 if(g?.id!==current?.id){p=['','','',''];win=-1}
 g=current
 if(g)p=p.map(n=>g.hidden.includes(n)?'':n)
 if(g)ls.group=g.id
 render()
}
function cache(x){
 base=x
 try{ls['base:'+user]=JSON.stringify(x)}catch{toast('Lokale opslag vol. Maak ruimte vrij.')}
}
async function sync(){
 if(!user||busy||!base||ls.current!==user)return
 busy=true
 try{
  do{
   const e=queue()[0]
   const x=await api(e?'edit':'state',{event:e})
   if(ls.current!==user)return
   cache(x);if(e)ls.removeItem(eventKey(e))
   err=''
  }while(queue().length)
 }catch(x){err=x.status?x.message:'Offline'}
 finally{busy=false;rebuild()}
}
async function edit(type,value,group=g?.id){
 const id=crypto.randomUUID(),at=Date.now()
 const e={id,type,value,group:type==='create'?id:group,at,played:at,by:user,win}
 if(['friend','unfriend','photo'].includes(type)){
  if(busy||queue().length)throw Error('Synchroniseer eerst je wijzigingen')
  busy=true
  try{cache(await api('edit',{event:e}))}finally{busy=false}
 }else{
  change(structuredClone(s),e)
  ls.setItem(eventKey(e),JSON.stringify(e))
  if(type==='create')ls.group=id
  if(type==='game'){win=-1;toast('Partij opgeslagen')}
 }
 modal.close();rebuild();sync()
}
function auth(register=false){
 app.innerHTML=`<section class="auth"><div class="intro">${logo}<h1>Wie wint<br>de volgende?</h1><p>Hou elke partij bij en ontdek je sterkste duo.</p>${drawing()}</div>
 <form id="auth"><h2>${register?'Account aanmaken':'Inloggen'}</h2><label>Gebruikersnaam<input required maxlength="32" name="name" autocomplete="username"></label><label>Wachtwoord<input name="password" type="password" autocomplete="${register?'new':'current'}-password" required minlength="8" placeholder="Minstens 8 tekens"></label><button class="primary">${register?'Account aanmaken':'Inloggen'} ${icon(7)}</button><button type="button" data-a="${register?'login':'register'}">${register?'Al een account? Log in':'Nieuw hier? Maak een account'}</button></form></section>`
 $('#auth').onsubmit=async ev=>{
  ev.preventDefault()
  try{
   const x=await api(register?'register':'login',Object.fromEntries(new FormData(ev.target)))
   user=ls.current=x.user;cache(x);rebuild();sync()
  }catch(x){toast(x.status?x.message:'Geen verbinding met de server')}
 }
}
function drawing(){
 return `<svg class="board" viewBox="0 0 160 500" aria-hidden="true"><path fill="white" d="M22 1H138L159 22V478L138 499H22L1 478V22Z"/>
 ${[0,1].map(i=>`<g transform="rotate(${i*180} 80 250)"><path fill="#92acd9" d="M59 6h42v6q-13 0-13 16H72Q72 12 59 12Z"/><path fill="${win===i?'#1055f6':'#c8dfff'}" d="M80 34L153 172L80 218L7 172Z"/><path stroke="white" stroke-width="2" d="M53 85h54M23 140h114"/><text transform="rotate(${i*180} 80 112)" x="80" y="121" text-anchor="middle" fill="${win===i?'white':'#285db4'}">${win===i?'✓ ':''}${i?'B':'A'}</text><path fill="white" d="M63 164h34l-17 11z"/></g>`).join('')}</svg>`
}
function mat(){
 return `<div class="arena">${drawing()}${[0,1].map(i=>btn('win','<span>Team '+(i?'B':'A')+' wint</span>','half h'+i+(win===i?' chosen':''),i)).join('')}
 ${p.map((n,i)=>btn('pick',(n?avatar(n):icon(4))+'<span>'+esc(n||'Speler '+(i+1))+'</span>','slot s'+i,i)).join('')}
 ${win<0?'<b class="vs">VS</b>':btn('submit',icon(6)+' Indienen','primary submit')}</div>`
}
function ranking(short=false){
 const rows=rank(g,!short&&pair,!short&&rate)
 return rows.length?`<table><thead><tr><th>#</th><th>${!short&&pair?'Duo':'Speler'}</th><th>Spel</th><th>Wins</th><th>Winrate</th></tr></thead><tbody>${rows.slice(0,short?5:undefined).map((r,i)=>`<tr><td>${i+1}</td><td><div class="who">${r.names.map(avatar).join('')}<b>${esc(r.name)}</b></div></td><td>${r.n}</td><td>${r.w}</td><td>${Math.round(r.rate*100)}%</td></tr>`).join('')}</tbody></table>`:'<p>Na de eerste partij verschijnt hier de stand.</p>'
}
function history(short=false){
 const list=log&&!short?g.log:g.games.filter(m=>!short||!m.deleted)
 return list.slice(0,short?3:undefined).map(m=>`<div class="row"><div class="${m.deleted?'deleted':''}">${esc(m.label||describe(m))}<small>${date(m.at)} · ${esc(m.by)}</small></div>${short||m.label?'':btn(m.deleted?'undo':'delete',m.deleted?'Herstel':'Verwijder','',m.id)}</div>`).join('')||'<p>Nog geen partijen gespeeld.</p>'
}
const tabs=['Spelen','Ranglijst','Historiek','Groep']
const toggle=(a,b,t,x)=>'<div class="toggle">'+btn(t,a,x?'':'active',0)+btn(t,b,x?'active':'',1)+'</div>'
function render(){
 const count=queue().length
 app.innerHTML=`<header><div>${logo}<nav>${tabs.map((n,i)=>btn('tab',icon(i)+n,tab===i?'active':'',i)).join('')}</nav>${btn('profile',avatar(user)+'<span>'+esc(user)+'</span>','profile')}</div></header>
 <main><div class="bar">${btn('groups',icon(3)+esc(g?.name||'Groep kiezen')+icon(5),'group')}${btn('sync',esc(err||(count?'Opslaan…':'Online'))+(count?' · '+count+' in wachtrij':''),err?'warn':'status')}</div>
 ${!g?'<section><h2>Start een groep</h2>'+btn('groups','Groepen beheren','primary')+'</section>':
 tab===0?`<div class="grid"><section class="play"><div class="bar"><h1>Nieuwe partij</h1>${btn('clear','↺  Wissen')}</div><p>Kies vier spelers en tik op de winnende helft.</p>${mat()}</section>
 <aside><section><div class="bar"><h2>Top 5</h2>${btn('tab','Ranglijst '+icon(7),'',1)}</div>${ranking(true)}</section><section><div class="bar"><h2>Laatste partijen</h2>${btn('tab','Alles '+icon(7),'',2)}</div>${history(true)}</section></aside></div>`:
 tab===1?'<section><div class="bar"><h1>Ranglijst</h1>'+btn('share','Delen ↗','primary share')+'</div><div class="filters">'+toggle('Individueel','Duo’s','pair',pair)+toggle('Wins','Winrate','rate',rate)+'</div>'+ranking()+'</section>':
 tab===2?'<section><h1>Historiek</h1>'+toggle('Partijen','Logboek','log',log)+history()+'</section>':manage()}</main>`
}
function manage(){
 const boss=g.owner===user||user==='Thomas'
 return `<section><div class="bar"><h1>Spelers</h1>${btn('groups','Alle groepen')}</div><p>Verwijderen verbergt een speler in de ranglijst. Gespeelde partijen blijven bewaard.</p>
 ${g.players.map(n=>row(n,g.hidden.includes(n)?btn('show','Herstellen','',n):btn('hide','Verwijderen','',n))).join('')}
 <h2>Groepstoegang</h2><p>Leden kunnen uitslagen en spelers beheren. Een gespeelde partij geeft op zich geen toegang.</p>
 ${g.members.map(n=>row(n,n===g.owner?'Eigenaar':boss?btn('kick','Intrekken','',n):'Lid')).join('')}
 ${boss?s.friends.filter(n=>!g.members.includes(n)).map(n=>row(n,btn('invite','Toegang geven','',n))).join('')+btn('profile','Vrienden beheren')+btn('archive','Groep archiveren','danger'):''}</section>`
}
function row(n,end){return '<div class="row"><div class="who">'+avatar(n)+'<b>'+esc(n)+'</b></div>'+end+'</div>'}
function field(a,title){return `<form data-action="${a}"><input autofocus required maxlength="32" placeholder="${title}" aria-label="${title}"><button class="primary">Toevoegen</button></form>`}
function profile(){
 pop(user,`<label class="photo">${avatar(user)} Foto kiezen<input id="photo" type="file" accept="image/*"></label>${s.photos[user]?btn('removePhoto','Foto verwijderen'):''}<h2>Vrienden</h2>${field('friend','Gebruikersnaam')}${s.friends.map(n=>row(n,btn('unfriend','Verwijder','',n))).join('')}${btn('logout','Uitloggen')}${user==='Thomas'?btn('accounts','Accounts beheren','danger'):btn('removeSelf','Account verwijderen','danger')}`)
 $('#photo').onchange=async ev=>{
  try{
   const im=await createImageBitmap(ev.target.files[0]),c=document.createElement('canvas'),l=Math.min(im.width,im.height)
   c.width=c.height=160;c.getContext('2d').drawImage(im,(im.width-l)/2,(im.height-l)/2,l,l,0,0,160,160)
   await edit('photo',c.toDataURL('image/jpeg',.82))
  }catch(x){toast(x.message)}
 }
}
let pos
function pick(i){
 pos=i;pop('Speler '+(+i+1),field('select','Naam zoeken of invoeren')+'<div id="options"></div>'+btn('empty','Plaats vrijmaken'))
 const input=modal.querySelector('input')
 ;(input.oninput=()=>{
  const names=[...new Set([...g.players,user,...s.friends])].filter(n=>!g.hidden.includes(n)&&!p.some((a,j)=>j!==+i&&key(a)===key(n))&&key(n).includes(key(input.value)))
  $('#options').innerHTML=names.map(n=>btn('select',avatar(n)+esc(n),'option',n)).join('')
 })()
 input.focus()
}
async function act(a,v){
 switch(a){
 case 'close':return modal.close()
 case 'login':case 'register':return auth(a==='register')
 case 'profile':return profile()
 case 'share':{
  const file=await picture(g,pair,rate,brand,s.photos)
  const url=URL.createObjectURL(file)
  const native=navigator.share&&navigator.canShare?.({files:[file]})
  pop('Ranglijst delen','<img class="preview" alt="Voorbeeld van de ranglijst"><div class="actions">'+(native?btn('native','Delen…','primary'):'')+'<a class="primary" download>PNG downloaden</a></div>')
  modal.querySelector('img').src=url
  const link=modal.querySelector('a')
  link.href=url;link.download=file.name
  modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
  if(native)modal.querySelector('[data-a=native]').onclick=async ev=>{
   ev.stopPropagation()
   try{await navigator.share({files:[file]})}
   catch(x){if(x.name!=='AbortError')link.click()}
  }
  return
 }
 case 'accounts':{
  const {accounts}=await api('accounts')
  return pop('Accounts beheren',accounts.map(x=>row(x.name,btn('removeOther','Verwijderen','danger',x.id))).join('')||'<p>Er zijn geen andere accounts.</p>')
 }
 case 'removeSelf':case 'removeOther':{
  const self=a==='removeSelf'
  if(queue().length||busy)throw Error('Synchroniseer eerst je wijzigingen')
  const target=self?s.accountId:v
  if(!target)throw Error('Vernieuw de pagina en probeer opnieuw.')
  const name=self?user:modal.querySelector('[data-v="'+target+'"]').closest('.row').querySelector('b').textContent
  pop('Account verwijderen?',`<p>Je verwijdert het account van <b>${esc(name)}</b> en de profielfoto definitief. Alle sessies stoppen. Partijen blijven onder een vervangende naam staan. De eerste overblijvende deelnemer wordt eigenaar van de groep. Groepen zonder leden gaan naar het archief van Thomas.</p>
   <form id="remove">${self?'<label>Huidig wachtwoord<input autofocus required type="password" maxlength="256" autocomplete="current-password"></label>':''}
   <button class="erase">Definitief verwijderen</button></form>${btn('close','Annuleren')}`)
  $('#remove').onsubmit=async ev=>{
   ev.preventDefault();ev.stopPropagation()
   const form=ev.target,button=form.querySelector('button')
   if(busy||queue().length){form.querySelector('output')?.remove();form.insertAdjacentHTML('beforeend','<output>Wacht tot de synchronisatie klaar is.</output>');return}
   button.disabled=true;busy=true
   try{
    await api('deleteAccount',{target,password:form.querySelector('input')?.value})
    ls.removeItem('base:'+name)
    if(self){ls.removeItem('current');location.reload();return}
    modal.close();toast('Account verwijderd')
   }catch(x){
    button.disabled=false
    form.querySelector('output')?.remove()
    const out=document.createElement('output');out.textContent=x.status?x.message:'Controleer je verbinding.';form.append(out)
   }finally{busy=false}
   if(button.disabled)sync()
  }
  return
 }
 case 'groups':return pop('Groepen',field('create','Nieuwe groepsnaam')+s.groups.map(x=>x.archived?((user===x.owner||user==='Thomas')?row(x.name,btn('restore','Herstel','',x.id)):''):btn('group',esc(x.name)+(x.id===g?.id?icon(6):''),'option',x.id)).join(''))
 case 'group':ls.group=v;modal.close();tab=0;return rebuild()
 case 'tab':tab=+v;window.scrollTo(0,0);break
 case 'clear':p.fill('');win=-1;break
 case 'pick':return pick(v)
 case 'empty':p[pos]='';modal.close();break
 case 'select':
  valid(v)
  if(p.some((a,j)=>j!==+pos&&key(a)===key(v)))throw Error('Deze speler staat al op de mat')
  if(g.hidden.some(a=>key(a)===key(v)))throw Error('Herstel deze speler eerst in Groep')
  p[pos]=g.players.find(a=>key(a)===key(v))||v;modal.close();break
 case 'win':win=+v;break
 case 'submit':if(win<0)return
  if(p.includes(''))return pick(String(p.indexOf('')))
  return edit('game',[...p])
 case 'pair':pair=!!+v;break
 case 'rate':rate=!!+v;break
 case 'log':log=!!+v;break
 case 'restore':return edit(a,null,v)
 case 'removePhoto':return edit('photo','')
 case 'logout':
  if(queue().length||busy)return toast('Synchroniseer eerst je wijzigingen')
  await api('logout');ls.removeItem('base:'+user);ls.removeItem('current');return location.reload()
 case 'sync':
  if(err==='Log opnieuw in'){user=null;base=null;g=null;p.fill('');win=-1;return auth()}
  if(err&&queue().length&&!busy){
   const e=queue()[0]
   return pop('Wachtrij','<p>'+esc(err)+'</p><p>'+esc(e.type+' · '+e.value)+'</p>'+btn('retry','Opnieuw proberen','primary')+btn('drop','Wijziging weggooien','danger',eventKey(e)))
  }
  return sync()
 case 'drop':if(!confirm('Lokale wijziging definitief weggooien?'))return
  ls.removeItem(v);rebuild()
 case 'retry':modal.close();return sync()
 default:
  if(['archive','delete','hide','kick','unfriend','invite'].includes(a)&&!confirm(({archive:'Groep archiveren',delete:'Partij verwijderen',hide:'Speler verwijderen',kick:'Toegang intrekken',unfriend:'Vriend verwijderen',invite:'Groepstoegang geven'})[a]+'?'))return
  await edit(a,v)
  if(['friend','unfriend'].includes(a))profile()
  return
 }
 render()
}
const run=(a,v)=>act(a,v).catch(x=>{if(modal.open){modal.querySelector('output')?.remove();const o=document.createElement('output');o.textContent=x.message;modal.append(o)}else toast(x.message)})
document.onclick=ev=>{const b=ev.target.closest('[data-a]');if(b)run(b.dataset.a,b.dataset.v)}
modal.onsubmit=ev=>{ev.preventDefault();run(ev.target.dataset.action,ev.target.querySelector('input').value.trim())}
if(user&&ls['base:'+user]){base=JSON.parse(ls['base:'+user]);rebuild();sync()}else auth()
window.ononline=sync;window.onoffline=()=>{err='Offline';if(base)render()}
window.onstorage=e=>{if(e.key==='current')location.reload();else if(base&&e.key==='base:'+user&&e.newValue){base=JSON.parse(e.newValue);rebuild()}}
setInterval(()=>{if(!document.hidden)sync()},30000)
document.onvisibilitychange=()=>{if(!document.hidden)sync()}
