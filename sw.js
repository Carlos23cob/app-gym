// Service worker: guarda una versión completa de la app para usarla sin conexión.
const CACHE='app-gym-v38';
const ARCHIVOS=['./','index.html','styles.css','app-v121.js','modelo.js','db.js','datos.js','temporizador.js','records.js','resistencia.js','recordatorio.js','manifest.webmanifest','icon-192.webp','icon-512.webp','icon-maskable-512.webp','leon.webp'];
const RECURSOS=new Set(ARCHIVOS.map(a=>new URL(a,self.registration.scope).href));
// Verificar que todas las respuestas coinciden con la entrega, incluido el código.
const HASHES={"./":"9302ae0dd5f95f110231810b7faadb3246df1407384eff224bf9070f8369d25a","index.html":"9302ae0dd5f95f110231810b7faadb3246df1407384eff224bf9070f8369d25a","styles.css":"bab27b4a44db25c41a2bc10cd8c3d80ce712e6b6bce15072503c99284024ce89","app-v121.js":"edcb66e50037c53475e6f3a8aeb66830603c8b26150c575b724f9d904a879888","modelo.js":"a5bd847af941a978ac0ed0a316d42876b56afa9427287bc3dd9a892c21347b7f","db.js":"0babfb23a7bc7c2a459f9dc7e366bc59130d2a4370bf7640db09bd2a0513dd5d","datos.js":"703d1cd00c00fcb487109e78da03156f297caa48b89234b7316f2f86f18418b7","temporizador.js":"0e1e9c569593a95212eeb7d69cdb9c3247cc0bf371ddeb16564c3bde2185e413","records.js":"9c51e298e50460b45d477a402be0ed4e74e535941a1ae900b305f07d066ae72e","resistencia.js":"a11bb0a3ab7e07059be2c1301e0a132304e1da0a2b51963e73b9c9d60494f406","recordatorio.js":"0fa0698b3d03e8303965ee4a217474eafa8b78ebf0cf8eeb46f4e327764eb676","manifest.webmanifest":"0f8024545671e02589f23aee96b9a6d22bc67f979950ab7b35b9fc22ac65e8b8","icon-192.webp":"dc5b90503877b4ed38fd42f01907c2a68581d0bd650b130b9d319c455f617322","icon-512.webp":"5f4dde4fbd8eb4021843ad65df22207838251337e64c0bb3f384b1bf5ff8821e","icon-maskable-512.webp":"7f4be976f59835866ddf46e9e1173d6d099929fb62739b20f76c4b33f538159c","leon.webp":"246875219efbd9ae68d10480f2e02e2ef089b8e6247d9e85cdb89b39333b4e15"};
async function instalarVersion(){
  const c=await caches.open(CACHE);
  await Promise.all(ARCHIVOS.map(async a=>{
    const url=new URL(a,self.registration.scope);
    const versionada=new URL(url.href);versionada.searchParams.set('v','121');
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
