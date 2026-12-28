const C='prumo-v1798460000';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon4-192.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('prumo-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(new Request(e.request.url,{cache:'no-cache',credentials:'same-origin'})).then(r=>{const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return clients.openWindow('./')}))});
/* Compartilhar foto/arquivo de outro app para este (share target): guarda o arquivo e abre o app com ?compartilhar=1&arq=1 */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='POST'||u.origin!==location.origin||!u.searchParams.has('compartilhar'))return;
e.respondWith((async()=>{let f=null;try{f=await e.request.formData()}catch(_){}const q=new URLSearchParams({compartilhar:'1'});if(f){['title','text','url'].forEach(k=>{const v=f.get(k);if(v)q.set(k,String(v).slice(0,2000))});
 const a=f.getAll('arq').filter(x=>x&&x.size);const c=await caches.open('rc-share');await c.delete(u.pathname+'__rcfile');if(a[0]){await c.put(u.pathname+'__rcfile',new Response(a[0],{headers:{'content-type':a[0].type||'application/octet-stream','x-nome':encodeURIComponent(a[0].name||'arquivo')}}));q.set('arq','1')}}
 return Response.redirect(u.pathname+'?'+q.toString(),303)})())});
