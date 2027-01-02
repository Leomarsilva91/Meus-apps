/* Herax (app geral): guarda só a tela inicial para abrir sem internet; os serviços têm o seu próprio cuidado. */
const C='herax-v1';
const BASE=['/','/manifest.webmanifest','/herax-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('herax-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(!(u.pathname==='/'||u.pathname==='/index.html'||BASE.includes(u.pathname)))return; /* os outros endereços seguem direto para a internet */
 e.respondWith(fetch(new Request(e.request.url,{cache:'no-cache',credentials:'same-origin'})).then(r=>{const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('/'))))});
