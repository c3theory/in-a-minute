const VER='gam-v6';
const FILES=['./','index.html','styles.css','manifest.webmanifest','src/content.js','src/core.js','src/parent.js','src/cloud.js','src/art.js','src/world.js','privacy.html','help.html','terms.html','src/app.js','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','fonts/fredoka-latin-400-normal.woff2','fonts/fredoka-latin-600-normal.woff2','fonts/dm-sans-latin-400-normal.woff2','fonts/dm-sans-latin-700-normal.woff2','fonts/caveat-latin-400-normal.woff2','fonts/caveat-latin-600-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VER).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')) return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(VER).then(c=>c.put(e.request,cp));return res}).catch(()=>caches.match('index.html'))));
});
