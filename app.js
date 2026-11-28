// APP GYM v0.1 - Navegación entre pestañas y registro del service worker
const pestanas=document.querySelectorAll('.pestana');
const vistas=document.querySelectorAll('.vista');
pestanas.forEach(p=>p.addEventListener('click',()=>{
  pestanas.forEach(x=>x.classList.remove('activa'));
  vistas.forEach(v=>v.classList.remove('activa'));
  p.classList.add('activa');
  document.getElementById(p.dataset.vista).classList.add('activa');
}));
const estado=document.getElementById('estado-red');
function actualizaRed(){estado.textContent=navigator.onLine?'Conectado':'Sin conexión (la app sigue funcionando)';}
window.addEventListener('online',actualizaRed);window.addEventListener('offline',actualizaRed);actualizaRed();
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js'));
}
