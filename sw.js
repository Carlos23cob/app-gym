// Service worker: guarda una versión completa de la app para usarla sin conexión.
const CACHE='app-gym-v36';
const ARCHIVOS=['./','index.html','styles.css','app-v119.js','modelo.js','db.js','datos.js','temporizador.js','records.js','recordatorio.js','manifest.webmanifest','icon-192.webp','icon-512.webp','icon-maskable-512.webp','leon.webp'];
const RECURSOS=new Set(ARCHIVOS.map(a=>new URL(a,self.registration.scope).href));
// Verificar que todas las respuestas coinciden con la entrega, incluido el código.
const HASHES={"./":"11b4174c3539337a32cf1ca097e28d5602e29ecdb324ef2e57b03f32e48b6789","index.html":"11b4174c3539337a32cf1ca097e28d5602e29ecdb324ef2e57b03f32e48b6789","styles.css":"ed617ff97a5983803d5a8274653f34e564072beec2acdfc7577c5d511fb37c40","app-v119.js":"5d344669466d0ba259b28a725aafe4db6ba395267ab1c7cdf3f3b904422cb895","modelo.js":"3b096639b14915b2e66ba2c8b21c43442abcc74186a5721024a4ac8f6df99884","db.js":"4116eda5ec317b60163bd938a8e79d1a72f3731e8f360eb749501bf2d75bb862","datos.js":"fe398bf75ac56e1a5b25139cd64fcbc3b081e952eba9ad34045f95030b7579dd","temporizador.js":"0e1e9c569593a95212eeb7d69cdb9c3247cc0bf371ddeb16564c3bde2185e413","records.js":"69a6f71f067f57a3b75f02583fcffa8099cf42d52d5bf46366ba37682b85595d","recordatorio.js":"0fa0698b3d03e8303965ee4a217474eafa8b78ebf0cf8eeb46f4e327764eb676","manifest.webmanifest":"0f8024545671e02589f23aee96b9a6d22bc67f979950ab7b35b9fc22ac65e8b8","icon-192.webp":"dc5b90503877b4ed38fd42f01907c2a68581d0bd650b130b9d319c455f617322","icon-512.webp":"5f4dde4fbd8eb4021843ad65df22207838251337e64c0bb3f384b1bf5ff8821e","icon-maskable-512.webp":"7f4be976f59835866ddf46e9e1173d6d099929fb62739b20f76c4b33f538159c","leon.webp":"246875219efbd9ae68d10480f2e02e2ef089b8e6247d9e85cdb89b39333b4e15"};
async function instalarVersion(){
  const c=await caches.open(CACHE);
  await Promise.all(ARCHIVOS.map(async a=>{
    const url=new URL(a,self.registration.scope);
    const versionada=new URL(url.href);versionada.searchParams.set('v','119');
    const r=await fetch(versionada.href,{cache:'reload'});
    if(!r.ok)throw new Error('No se pudo descargar '+a);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==HASHES[a])throw new Error('Archivo de otra versión: '+a);
    await c.put(url.href,r);
  }));
}
self.addEventListener('install',e=>e.waitUntil(instalarVersion()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^app-gym-v\d+$/.test(n)&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  // Solo servir los recursos propios; no interceptar ni guardar datos de otras webs.
  url.search='';
  if(!RECURSOS.has(url.href))return;
  // Mantiene HTML y JS de la misma versión. La actualización llega mediante el nuevo SW.
  e.respondWith(caches.open(CACHE).then(async c=>{
    const copia=await c.match(url.href);
    if(copia)return copia;
    return fetch(e.request);
  }));
});
// Al tocar un aviso, vuelve a abrir la app.
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')));});
