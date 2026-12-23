import http from 'node:http'
import fs from 'node:fs'
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {change,check,key,valid} from './public/model.mjs'
const {PORT=3003,APP_NAME='Schuss tracker',ADMIN_PASSWORD,DATA='./data',SECURE_COOKIE}=process.env
if(!ADMIN_PASSWORD||ADMIN_PASSWORD.length<12)throw Error('Stel ADMIN_PASSWORD in (minimaal 12 tekens)')
fs.mkdirSync(DATA,{recursive:true})
const file=DATA+'/store.json',rnd=()=>randomBytes(32).toString('hex')
let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{users:[],groups:[],sessions:[],seen:[]}
function save(d){
 fs.writeFileSync(file+'.tmp',JSON.stringify(d),{mode:0o600,flush:true})
 fs.renameSync(file+'.tmp',file);db=d
}
function account(name,password,salt=rnd()){
 return {id:rnd(),name,salt,hash:scryptSync(password,salt,64).toString('hex'),friends:[],photo:''}
}
let admin=db.users.find(x=>x.name==='Thomas')
if(!admin){
 db.users.push(account('Thomas',ADMIN_PASSWORD))
 change(db,{type:'create',group:rnd(),by:'Thomas',value:'Mijn groep',at:Date.now()})
}
else {
 const hash=account('Thomas',ADMIN_PASSWORD,admin.salt).hash
 if(hash!==admin.hash){admin.hash=hash;db.sessions=db.sessions.filter(x=>x.name!=='Thomas')}
}
for(const person of db.users)person.id??=rnd()
save(db)
const limits=new Map()
setInterval(()=>limits.clear(),60000).unref()
const icons=[192,512].map(n=>({src:'/icon'+n+'.png',sizes:n+'x'+n,type:'image/png'}))
const assets={'/':'text/html','/style.css':'text/css','/app.mjs':'text/javascript','/share.mjs':'text/javascript','/model.mjs':'text/javascript','/sw.js':'text/javascript','/icon192.png':'image/png','/icon512.png':'image/png','/manifest.webmanifest':'application/manifest+json','/name.json':'application/json'}
function removeAccount(d,victim,actor){
 const name=victim.name
 d.users=d.users.filter(x=>x!==victim)
 d.sessions=d.sessions.filter(x=>x.name!==name)
 d.seen=d.seen.filter(x=>!x.startsWith(name+':'))
 for(const x of d.users)x.friends=x.friends.filter(n=>n!==name)
 for(const g of d.groups){
  const alias='Oud-speler '+rnd().slice(0,10)
  const replace=n=>key(n)===key(name)?alias:n
  const wasMember=g.members.includes(name)
  // Unrelated groups may have a guest with the same display name.
  if(!wasMember&&!g.log.some(l=>l.by===name||l.label===name+' kreeg toegang'))continue
  const wasPlayer=g.players.some(n=>replace(n)===alias)
  g.members=g.members.filter(n=>n!==name)
  if(g.owner===name){
   g.owner=g.members[0]||'Thomas'
   if(!g.members.length){g.members.push('Thomas');g.archived=true}
  }
  g.players=g.players.map(replace)
  g.hidden=g.hidden.map(replace)
  for(const game of g.games){
   game.by=replace(game.by)
   game.p=game.p.map(replace)
  }
  for(const item of g.log){
   item.by=replace(item.by)
   const parts=item.label.split(' · ')
   if(parts.length===2&&parts[1].includes(' & ')){
    parts[1]=parts[1].split(' & ').map((team,i)=>i===1?team.split(' won van ').map(replace).join(' won van '):replace(team)).join(' & ')
    item.label=parts.join(' · ')
   }else{
    for(const suffix of [' kreeg toegang',' verloor toegang',' verwijderd',' hersteld']){
     if(key(item.label)===key(name+suffix))item.label=alias+suffix
    }
   }
  }
  if(wasMember||wasPlayer)g.log.unshift({at:Date.now(),by:actor===name?alias:actor,label:'Account verwijderd · '+alias})
 }
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'")
 res.setHeader('X-Content-Type-Options','nosniff')
 const path=req.url.split('?')[0]
 if(req.method==='GET'&&path==='/health'){
  res.setHeader('Content-Type','application/json')
  return res.end(JSON.stringify({ok:true,time:new Date().toISOString()}))
 }
 if(req.method==='GET'&&Object.hasOwn(assets,path)){
  res.setHeader('Content-Type',assets[path])
  return res.end(path==='/name.json'?JSON.stringify(APP_NAME):path==='/manifest.webmanifest'?JSON.stringify({name:APP_NAME,short_name:APP_NAME,display:'standalone',start_url:'/',theme_color:'#1155ed',background_color:'#f5f8ff',icons}):fs.readFileSync('public'+(path==='/'?'/index.html':path)))
 }
 const send=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
 try{
  check(path==='/api'&&req.method==='POST'&&req.headers['content-type']==='application/json')
  let body='';req.setEncoding('utf8')
  for await(const chunk of req){body+=chunk;check(body.length<110000)}
  const {action,name,password,event:e,user,target}=JSON.parse(body)
  const d=structuredClone(db),find=n=>d.users.find(x=>key(x.name)===key(n))
  const token=req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]+)/)?.[1]
  d.sessions=d.sessions.filter(x=>x.end>Date.now())
  const session=d.sessions.find(x=>x.token===token)
  let a=session&&find(session.name)
  const cookie=(v,age)=>res.setHeader('Set-Cookie','sid='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(SECURE_COOKIE==='true'?'; Secure':''))
  if(['login','register'].includes(action)){
   const ip=req.socket.remoteAddress
   limits.set(ip,(limits.get(ip)||0)+1);check(limits.get(ip)<=40,'Probeer over een minuut opnieuw')
   valid(name);check(typeof password==='string'&&password.length>=8&&password.length<=256,'Gebruik 8 tot 256 tekens')
   a=find(name)
   if(action==='register'){
    check(!a,'Gebruikersnaam bestaat al');a=account(name,password);d.users.push(a)
    change(d,{type:'create',group:rnd(),by:name,value:'Mijn groep',at:Date.now()})
   }else check(a&&timingSafeEqual(Buffer.from(a.hash),Buffer.from(account(name,password,a.salt).hash)),'Verkeerde naam of wachtwoord')
   const id=rnd();d.sessions.push({token:id,name:a.name,end:Date.now()+2592000000});cookie(id,2592000)
  }else if(!a||a.name!==user)return send({error:'Log opnieuw in'},401)
  const u=a.name
  if(action==='logout'){d.sessions=d.sessions.filter(x=>x.token!==token);save(d);cookie('',0);return send({})}
  if(action==='accounts'){
   check(u==='Thomas','Geen toegang')
   return send({accounts:d.users.filter(x=>x.name!=='Thomas').map(({name,id})=>({name,id}))})
  }
  if(action==='deleteAccount'){
   const victim=d.users.find(x=>x.id===target)
   check(victim&&victim.name!=='Thomas','Dit account kan niet verwijderd worden')
   if(u!=='Thomas'){
    check(victim===a,'Geen toegang')
    const k='delete:'+a.id
    limits.set(k,(limits.get(k)||0)+1)
    check(limits.get(k)<=6,'Probeer over een minuut opnieuw')
    check(typeof password==='string'&&password.length<=256&&timingSafeEqual(Buffer.from(a.hash),Buffer.from(account(u,password,a.salt).hash)),'Verkeerd wachtwoord')
   }
   removeAccount(d,victim,u)
   save(d)
   if(victim===a)cookie('',0)
   return send({deleted:true})
  }
  if(action==='edit'){
   const {id,type,value:v,group}=e
   check(/^[a-f0-9-]{36}$/.test(id)&&typeof id==='string')
   if(!d.seen.includes(u+':'+id)){
    if(type==='friend'||type==='unfriend'){
     const f=find(valid(v));check(f&&f!==a,'Account niet gevonden')
     a.friends=a.friends.filter(n=>n!==f.name)
     if(type==='friend')a.friends.push(f.name)
    }else if(type==='photo'){
     check(typeof v==='string'&&(!v||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)));a.photo=v
    }else{
     if(type==='invite')check(a.friends.includes(v))
     if(type==='game')check(Array.isArray(v)&&v.every(n=>typeof n==='string'))
     if(type==='create')check(group===id)
     if(type==='game')check(Number.isSafeInteger(e.played)&&e.played>0&&e.played<=Date.now()+86400000)
     change(d,{...e,by:u,at:Date.now()})
    }
    d.seen.push(u+':'+id)
   }
  }
  if(action!=='state')save(d)
  const groups=d.groups.filter(g=>u==='Thomas'||g.members.includes(u))
  const visible=new Set([u,...a.friends,...groups.flatMap(g=>g.members)])
  send({user:u,accountId:a.id,friends:a.friends,groups,photos:Object.fromEntries(d.users.filter(x=>visible.has(x.name)&&x.photo).map(x=>[x.name,x.photo]))})
 }catch(err){send({error:err.code?'Opslaan mislukt':err.message},err.code?500:400)}
}).listen(PORT,process.env.HOST||'0.0.0.0',()=>console.log('Listening on '+PORT))
