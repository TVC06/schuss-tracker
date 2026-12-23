import assert from 'node:assert/strict'
import {change,rank} from './public/model.mjs'
import {randomUUID} from 'node:crypto'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
const s={groups:[]},group=randomUUID()
const apply=(type,value,win)=>change(s,{type,value,win,group,by:'Jan',id:randomUUID(),at:Date.now()})
apply('create','Test')
const g=s.groups[0]
apply('game',['A','B','C','D'],0)
apply('game',['B','A','D','C'],0)
apply('game',['A','C','B','D'],0)
assert.equal(rank(g,true,false)[0].w,2)
assert.equal(rank(g,false,false)[0].w,3)
assert.equal(rank(g,true,true).find(r=>r.name==='A & B').n,2)
assert.throws(()=>apply('game',['a','A','B','C'],1))
apply('hide','A')
assert(!rank(g,true,false).some(x=>x.names.includes('A')))
apply('show','A')
apply('delete',g.games[0].id)
assert.equal(rank(g,false,false)[0].w,2)
apply('undo',g.games[0].id)
assert.equal(rank(g,false,false)[0].w,3)
apply('archive')
assert.throws(()=>apply('game',['A','B','C','D'],0))
apply('restore')
assert.equal(g.log.length,10)
console.log('OK: ranking, teams, removals, history')
const DATA=mkdtempSync(join(tmpdir(),'schuss-'))
const password=randomUUID(),PORT=18599
const server=spawn(process.execPath,[...process.execArgv,'server.mjs'],{env:{...process.env,PORT,HOST:'127.0.0.1',DATA,ADMIN_PASSWORD:password},stdio:['ignore','pipe','inherit']})
try{
 await once(server.stdout,'data',{signal:AbortSignal.timeout(6000)})
 function client(name){
  let cookie=''
  return async(action,event,status=200)=>{
   const r=await fetch('http://127.0.0.1:'+PORT+'/api',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name,user:name,password,action,event})})
   assert.equal(r.status,status)
   cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie
   return r.json()
  }
 }
 const a=client('Jan'),b=client('Piet'),admin=client('Thomas')
 await admin('register',null,400)
 const id=(await a('register')).groups[0].id
 await b('register')
 assert.equal((await admin('login')).groups.length,3)
 const event=(type,value)=>({type,value,id:randomUUID(),group:id,win:1,played:Date.now()})
 const game=event('game',['A','B','C','D'])
 await b('edit',game,400)
 await a('edit',event('friend','Piet'))
 await a('edit',event('invite','Piet'))
 await b('edit',game)
 await b('edit',game)
 assert.equal((await a('state')).groups[0].games.length,1)
 await a('edit',event('kick','Piet'))
 assert.equal((await b('state')).groups.length,1)
 await b('logout')
 await b('state',null,401)
 console.log('OK: authentication, admin, group permissions, replay')
}finally{
 if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}
 rmSync(DATA,{recursive:true,force:true})
}
