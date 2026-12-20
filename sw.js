// Service worker: guarda una versión completa de la app para usarla sin conexión.
const CACHE='app-gym-v44';
const ARCHIVOS=['./','index.html','styles.css','app-v200.js','modelo.js','db.js','datos.js','temporizador.js','records.js','resistencia.js','documentos.js','recordatorio.js','navegacion.js','manifest.webmanifest','icon-192.webp','icon-512.webp','icon-maskable-512.webp','leon.webp'];
const RECURSOS=new Set(ARCHIVOS.map(a=>new URL(a,self.registration.scope).href));
// Verificar que todas las respuestas coinciden con la entrega, incluido el código.
const HASHES={"./":"072097dbae1689d175063aa59d6d63b0fc86f0846401a02fc706cb5726c4645b","index.html":"072097dbae1689d175063aa59d6d63b0fc86f0846401a02fc706cb5726c4645b","styles.css":"d03062ca9b70a5ec14e2e04a67b0f226246ce390c6e27370e8da8d7d3305a40a","app-v200.js":"1f4253ba84853a1c6bb1bfd54615432b6e689bb4bde2d5a7925a0df861901780","modelo.js":"cd74d6b1f998f7f324c98727424e4c9c841aebc94d517443fb2d1b3349b849a4","db.js":"f855caf4ecf64b2d909fb562ce5a32cbbf1383ab310e0dab5fd25af77cbeb3a6","datos.js":"f444964b3f2ac3c34f4fa61679dd522662b1774075a921a0b2444468184a54bd","temporizador.js":"0e1e9c569593a95212eeb7d69cdb9c3247cc0bf371ddeb16564c3bde2185e413","records.js":"dfc49b1a94864bf3d84b168302b75619aa122c789fb280d35b5c8a82f641b613","resistencia.js":"fe079ea9097e8c27e6aaf3454ffadcca7f2ef1c1b34538a0c23dca0c44f2b8b3","documentos.js":"c2a5f2d10702c69f6a1563ecdc2ea99bf061edfb4a036925080c2333f93bf127","recordatorio.js":"cbece05ada8e2a452c87ad4e5a492a62be717499ff9a379d5bef976e1702c6c1","navegacion.js":"6a1267620c86bcba7c30f9b33e69439b6d8c2b105d028e63c8157fe97cf0231d","manifest.webmanifest":"0f8024545671e02589f23aee96b9a6d22bc67f979950ab7b35b9fc22ac65e8b8","icon-192.webp":"dc5b90503877b4ed38fd42f01907c2a68581d0bd650b130b9d319c455f617322","icon-512.webp":"5f4dde4fbd8eb4021843ad65df22207838251337e64c0bb3f384b1bf5ff8821e","icon-maskable-512.webp":"7f4be976f59835866ddf46e9e1173d6d099929fb62739b20f76c4b33f538159c","leon.webp":"246875219efbd9ae68d10480f2e02e2ef089b8e6247d9e85cdb89b39333b4e15"};
async function instalarVersion(){
  const c=await caches.open(CACHE);
  await Promise.all(ARCHIVOS.map(async a=>{
    const url=new URL(a,self.registration.scope);
    const versionada=new URL(url.href);versionada.searchParams.set('v','200');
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
