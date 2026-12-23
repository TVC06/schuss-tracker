const cacheName='mat-v1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['/','/style.css','/app.mjs','/model.mjs','/name.json','/manifest.webmanifest','/icon192.png','/icon512.png'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return
 e.respondWith(fetch(e.request).then(async r=>{
  if(r.ok)await (await caches.open(cacheName)).put(e.request,r.clone())
  return r
 }).catch(()=>caches.match(e.request,{ignoreSearch:true})))
})
