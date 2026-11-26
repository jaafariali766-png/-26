const V='maclasse-v2';
const FILES=['./','index.html','styles.css','app.js','modules.js','learning.js','reports.js','extras.js','manifest.json','logo.svg','icon-192.png','icon-512.png','icon-maskable.png','libs/chart.min.js','libs/xlsx.min.js','libs/docx.min.js','fonts/cairo-arabic-400-normal.woff2','fonts/cairo-arabic-700-normal.woff2','fonts/cairo-latin-400-normal.woff2','fonts/cairo-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request; if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(n=>{const c=n.clone();caches.open(V).then(x=>x.put('index.html',c));return n}).catch(()=>caches.match('index.html')));return}
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(n=>{const c=n.clone();caches.open(V).then(x=>x.put(r,c));return n})))});
