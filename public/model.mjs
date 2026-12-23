export function check(ok,msg='Ongeldige invoer'){
 if(!ok) throw Error(msg)
}
export const key=x=>x.trim().toLowerCase()
export function valid(x){
 check(typeof x==='string' && /^[\p{L}\p{N} ._'’-]{1,32}$/u.test(x) && x.trim()===x,'Gebruik 1 tot 32 letters, cijfers of spaties')
 return x
}
export function change(s,e){
 const {type:t,group:id,value:v,by:u,at}=e
 let g=s.groups.find(x=>x.id===id)
 if(t==='create'){
  check(!g)
  s.groups.push(g={id,name:valid(v),owner:u,members:[u],players:[],hidden:[],games:[],log:[]})
 }
 check(g && (g.members.includes(u)||u==='Thomas'),'Geen toegang tot deze groep')
 const boss=g.owner===u||u==='Thomas'
 const toggle=(a,x,on)=>{check(a.includes(x)!==on,'Deze wijziging is al uitgevoerd');on?a.push(x):a.splice(a.indexOf(x),1)}
 let label
 check(!g.archived||t==='restore','Groep is gearchiveerd')
 switch(t){
 case 'create':label='Groep aangemaakt';break
 case 'archive':case 'restore':
  check(boss);g.archived=t==='archive';label=g.archived?'Groep gearchiveerd':'Groep hersteld';break
 case 'invite':case 'kick':
  check(boss&&v!==g.owner)
  toggle(g.members,valid(v),t==='invite');label=v+(t==='invite'?' kreeg toegang':' verloor toegang');break
 case 'hide':case 'show':
  check(g.players.includes(v));toggle(g.hidden,v,t==='hide');label=v+(t==='hide'?' verwijderd':' hersteld');break
 case 'game':{
  check(Array.isArray(v)&&v.length===4&&[0,1].includes(e.win))
  const p=v.map(n=>g.players.find(a=>key(a)===key(valid(n)))||valid(n))
  check(new Set(p.map(key)).size===4,'Kies vier verschillende spelers')
  for(const n of p){
   check(!g.hidden.includes(n),'Herstel eerst '+n+' bij Spelers')
   if(!g.players.includes(n))g.players.push(n)
  }
  g.games.unshift({id:e.id,p,w:e.win,at:e.played||at,by:u})
  label='Uitslag toegevoegd · '+describe(g.games[0]);break
 }
 case 'delete':case 'undo':{
  const m=g.games.find(x=>x.id===v);check(m&&!!m.deleted===(t==='undo'),'Partij is al gewijzigd')
  m.deleted=t==='delete';label=(m.deleted?'Partij verwijderd':'Partij hersteld')+' · '+describe(m);break
 }
 default:check(false)
 }
 g.log.unshift({at,by:u,label})
}
export function describe(m){
 const team=i=>m.p.slice(i*2,i*2+2).join(' & ')
 return team(m.w)+' won van '+team(1-m.w)
}
export function rank(g,pair,rate){
 const rows=new Map()
 for(const m of g.games)if(!m.deleted)for(let i=0;i<2;i++){
  const p=m.p.slice(i*2,i*2+2).sort()
  for(const names of pair?[p]:p.map(n=>[n])){
   if(names.some(n=>g.hidden.includes(n)))continue
   const name=names.join(' & '),r=rows.get(name)||{name,names,n:0,w:0}
   r.n++;r.w+=Number(i===m.w);r.rate=r.w/r.n;rows.set(name,r)
  }
 }
 return [...rows.values()].sort((a,b)=>(rate?b.rate-a.rate:b.w-a.w)||b.w-a.w||b.rate-a.rate||a.name.localeCompare(b.name))
}
