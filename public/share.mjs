import {rank} from './model.mjs'

// Render the selected standings independently of viewport size and scrolling.
export async function picture(group,pair,rate,brand,photos){
 const rows=rank(group,pair,rate)
 if(!rows.length)throw Error('Speel eerst een partij om de ranglijst te delen.')
 const canvas=document.createElement('canvas')
 const height=336+rows.length*92
 const scale=Math.min(1,8000/height)
 canvas.width=Math.round(1080*scale)
 canvas.height=Math.round(height*scale)
 const c=canvas.getContext('2d')
 c.scale(scale,scale)
 const blue='#1455ea',ink='#102449',grey='#536b91'
 function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function label(str,x,y,size,color=ink,align='left',max=980,weight=650){
  c.font=weight+' '+size+'px system-ui, sans-serif'
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
  c.fillText(str,x,y,max)
 }
 box('white',0,0,1080,height)
 box(blue,0,0,1080,207)
 label(brand,48,42,27,'#deebff','left',640)
 label(new Date().toLocaleDateString('nl-BE'),1032,42,25,'white','right')
 label(group.name,48,106,52,'white')
 label((pair?'Duo’s':'Individueel')+'   /   '+(rate?'Winrate':'Totale wins'),48,168,28,'white')
 box('#eef4ff',0,207,1080,64)
 label('#',58,239,24,grey,'center')
 label(pair?'Duo':'Speler',109,239,24,grey)
 const columns=[710,846,1032]
 ;['Gespeeld','Wins','Winrate'].forEach((name,i)=>label(name,columns[i],239,24,i===(rate?2:1)?blue:grey,'right'))
 const images=new Map()
 await Promise.all([...new Set(rows.flatMap(r=>r.names))].map(async n=>{
  if(typeof photos[n]!=='string'||!photos[n])return
  const image=new Image();image.src=photos[n]
  try{await image.decode();images.set(n,image)}catch{}
 }))
 rows.forEach((r,i)=>{
  const y=317+i*92
  box('#e3ebfa',36,y+45,1008,2)
  label(i+1,58,y,28,i===0?blue:grey,'center',65)
  r.names.forEach((n,j)=>{
   const x=133+j*40
   c.save();c.beginPath();c.arc(x,y,27,0,Math.PI*2);c.clip()
   box('#e0ecff',x-28,y-28,56,56)
   if(images.has(n))c.drawImage(images.get(n),x-27,y-27,54,54)
   else label(n[0].toUpperCase(),x,y,25,blue,'center')
   c.restore()
   label(n,pair?220:180,y+(pair?(j?17:-17):0),pair?26:30,ink,'left',pair?345:385)
  })
  ;[r.n,r.w,Math.round(r.rate*100)+'%'].forEach((v,j)=>label(v,columns[j],y,31,j===(rate?2:1)?blue:ink,'right',115))
 })
 label('Ranglijst   /   '+rows.length+(pair?' duo’s':' spelers'),48,height-33,22,grey)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('De afbeelding is te groot voor dit toestel.')
 return new File([blob],group.name+'-'+(pair?'duos':'spelers')+'-'+(rate?'winrate':'wins')+'.png',{type:'image/png'})
}
