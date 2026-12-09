const cacheName='nima-first-klick-course-v1';
const files=['./index.html','./manifest.webmanifest','./main.css','./content.js','./lessons.js','./course.js','./icons.js','./app.js','./cafe.webp','./Regular.woff','./Bold.woff','./mark.svg','./192.png','./512.png','./safe.png'];
const urls=files.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await Promise.all(urls.map(async u=>{const r=await fetch(u,{cache:'reload'});if(!r.ok||r.redirected||(u!==urls[0]&&r.headers.get('content-type')?.includes('text/html')))throw Error('Asset unavailable');await c.put(u,r)}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const n of await caches.keys())if(n.startsWith('nima-first-klick-')&&n!==cacheName)await caches.delete(n);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='ready'&&e.ports[0])e.waitUntil(caches.open(cacheName).then(c=>Promise.all(urls.map(u=>c.match(u)))).then(rs=>e.ports[0].postMessage(rs.every(Boolean))))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),base=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==base.origin)return;
 const page=e.request.mode==='navigate'&&(u.pathname===base.pathname.slice(0,-1)||u.pathname===base.pathname||u.pathname===base.pathname+'index.html');
 const k=page?urls[0]:u.href;
 if(!urls.includes(k))return;
 e.respondWith(caches.open(cacheName).then(c=>c.match(k)).then(hit=>hit||fetch(e.request)));
});
