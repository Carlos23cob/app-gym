// Service worker: permite usar la app sin conexión.
// Primero intenta la red (para ver siempre la última versión) y, si no hay conexión, usa la copia guardada.
const CACHE='app-gym-v25';
const ARCHIVOS=['./','index.html','styles.css','app.js','db.js','datos.js','temporizador.js','records.js','recordatorio.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','leon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS.map(a=>new Request(a,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{const copia=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copia));return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});

// Al tocar un aviso (temporizador o recordatorio), vuelve a abrir la app
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')));});
