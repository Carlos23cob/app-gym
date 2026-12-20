// Service worker: guarda una versión completa de la app para usarla sin conexión.
const CACHE='app-gym-v42';
const ARCHIVOS=['./','index.html','styles.css','app-v125.js','modelo.js','db.js','datos.js','temporizador.js','records.js','resistencia.js','documentos.js','recordatorio.js','navegacion.js','manifest.webmanifest','icon-192.webp','icon-512.webp','icon-maskable-512.webp','leon.webp'];
const RECURSOS=new Set(ARCHIVOS.map(a=>new URL(a,self.registration.scope).href));
// Verificar que todas las respuestas coinciden con la entrega, incluido el código.
const HASHES={"./":"5237f1442f1e1bbcafd8f8bee8d6a87a75ef93b9437ef2e81722d81c09951971","index.html":"5237f1442f1e1bbcafd8f8bee8d6a87a75ef93b9437ef2e81722d81c09951971","styles.css":"d02c1adc608752656663b879380c99b453a6759d7dcb2713e3783c5c9e089d9a","app-v125.js":"92a23b90677bfa0bae3ca180424eda06049cfd98c086205828dd9c714686e4c7","modelo.js":"cc77bfd9453fd95c449c620ae91fe56a2c3d7c8fa4e96f64433b13da2f18f5e0","db.js":"fa5e7f1d301225cbbf0059ca294c709c1e2d981554701c0548cdf547fad96ff9","datos.js":"8df1bd3a27dd3bfdf31d0f7fb54cb3c0c60adecf7b1671a959c5ced5c3efcd67","temporizador.js":"0e1e9c569593a95212eeb7d69cdb9c3247cc0bf371ddeb16564c3bde2185e413","records.js":"dfc49b1a94864bf3d84b168302b75619aa122c789fb280d35b5c8a82f641b613","resistencia.js":"fe079ea9097e8c27e6aaf3454ffadcca7f2ef1c1b34538a0c23dca0c44f2b8b3","documentos.js":"c2a5f2d10702c69f6a1563ecdc2ea99bf061edfb4a036925080c2333f93bf127","recordatorio.js":"0fa0698b3d03e8303965ee4a217474eafa8b78ebf0cf8eeb46f4e327764eb676","navegacion.js":"6a1267620c86bcba7c30f9b33e69439b6d8c2b105d028e63c8157fe97cf0231d","manifest.webmanifest":"0f8024545671e02589f23aee96b9a6d22bc67f979950ab7b35b9fc22ac65e8b8","icon-192.webp":"dc5b90503877b4ed38fd42f01907c2a68581d0bd650b130b9d319c455f617322","icon-512.webp":"5f4dde4fbd8eb4021843ad65df22207838251337e64c0bb3f384b1bf5ff8821e","icon-maskable-512.webp":"7f4be976f59835866ddf46e9e1173d6d099929fb62739b20f76c4b33f538159c","leon.webp":"246875219efbd9ae68d10480f2e02e2ef089b8e6247d9e85cdb89b39333b4e15"};
async function instalarVersion(){
  const c=await caches.open(CACHE);
  await Promise.all(ARCHIVOS.map(async a=>{
    const url=new URL(a,self.registration.scope);
    const versionada=new URL(url.href);versionada.searchParams.set('v','125');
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
