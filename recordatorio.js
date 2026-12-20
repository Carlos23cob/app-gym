// NEMEA v1.9 - Recordatorio de copia de seguridad
// v1.26: configuración en IndexedDB, incluida en la copia completa. Sin nube.
// Importante: una web no puede avisar a una hora exacta con la app cerrada.
// Por eso, si el recordatorio ha vencido y no has exportado, el aviso sale la próxima vez que abras la app.

const NOMBRES_DIA_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function _horaMin(hora) {
  const p = String(hora || '10:00').split(':');
  return [Math.min(23, Math.max(0, Number(p[0]) || 0)), Math.min(59, Math.max(0, Number(p[1]) || 0))];
}
function _fechaMes(anio, mes, dia, hora) {
  const [h, m] = _horaMin(hora);
  const ultimo = new Date(anio, mes + 1, 0).getDate();       // si el mes no tiene ese día, se usa el último
  return new Date(anio, mes, Math.min(dia, ultimo), h, m, 0, 0);
}
// Última vez que "tocaba" el recordatorio (antes o igual que ahora), en milisegundos
function ultimaOcurrenciaRecordatorio(c, ahora) {
  const now = new Date(ahora);
  if (c.modo === 'mensual') {
    let d = _fechaMes(now.getFullYear(), now.getMonth(), c.diaMes, c.hora);
    if (d > now) d = _fechaMes(now.getFullYear(), now.getMonth() - 1, c.diaMes, c.hora);
    return d.getTime();
  }
  const [h, m] = _horaMin(c.hora);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  while (d.getDay() !== Number(c.diaSemana) || d > now) d.setDate(d.getDate() - 1);
  return d.getTime();
}
// Próxima vez que tocará el recordatorio
function proximaOcurrenciaRecordatorio(c, ahora) {
  const now = new Date(ahora);
  if (c.modo === 'mensual') {
    let d = _fechaMes(now.getFullYear(), now.getMonth(), c.diaMes, c.hora);
    if (d <= now) d = _fechaMes(now.getFullYear(), now.getMonth() + 1, c.diaMes, c.hora);
    return d.getTime();
  }
  const [h, m] = _horaMin(c.hora);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  while (d.getDay() !== Number(c.diaSemana) || d <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}
// Devuelve el momento vencido sin atender (0 si no hay nada pendiente)
function pendienteRecordatorio(c, ultimaCopia, ahora) {
  if (!c.activo) return 0;
  const t = ultimaOcurrenciaRecordatorio(c, ahora);
  return (t > c.activadoEn && t > ultimaCopia) ? t : 0;
}

(function () {
  if (typeof document === 'undefined' || !document.getElementById('modal-recordatorio')) return;
  const $r = id => document.getElementById(id);
  const CLAVE_OCULTO='nemea-aviso-oculto';
  let preferencias=configuracionDefecto();
  let listo=false, revisando=false;
  async function recargar(){preferencias=await BD.leerConfiguraciones();listo=true;}
  function leer(){return {...preferencias.recordatorio};}
  async function guardar(c){
    preferencias=await BD.actualizarConfiguraciones(v=>({...v,recordatorio:{...v.recordatorio,...c}}));
  }
  function ultimaCopia(){return preferencias.ultimaCopia;}
  function fechaHora(ms) {
    const d = new Date(ms);
    return NOMBRES_DIA_SEMANA[d.getDay()] + ' ' + d.toLocaleDateString('es-ES') + ' a las ' +
      d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }

  // Se llama desde datos.js cuando se exporta la copia JSON
  window.copiaExportada=async function(fecha){
    preferencias=await BD.actualizarConfiguraciones(v=>({...v,ultimaCopia:Math.max(v.ultimaCopia,fecha)}));
    pintarModal();await revisar();
  };
  window.actualizarRecordatorioDesdeBD=async function(){
    await recargar();
    try{sessionStorage.removeItem(CLAVE_OCULTO);}catch(_){}
    pintarModal();await revisar();
  };

  // Rellena los desplegables
  NOMBRES_DIA_SEMANA.forEach((n, i) => $r('rc-dia-semana').add(new Option(n, String(i))));
  for (let i = 1; i <= 31; i++) $r('rc-dia-mes').add(new Option(String(i), String(i)));

  function estadoNotificaciones() {
    if (!('Notification' in window)) return 'Este navegador no permite avisos del sistema. Verás el aviso dentro de la app.';
    if (Notification.permission === 'granted') return 'Avisos del sistema: permitidos.';
    if (Notification.permission === 'denied') return 'Avisos del sistema: bloqueados en el navegador. Verás el aviso dentro de la app.';
    return 'Avisos del sistema: aún no permitidos (se te pedirá permiso al guardar).';
  }
  function pedirPermiso() {
    if ('Notification' in window && Notification.permission === 'default') {
      try { Notification.requestPermission().then(pintarModal); } catch (e) {}
    }
  }

  function pintarBotonCabecera() {
    $r('btn-recordatorio').textContent = (leer().activo ? '🔔' : '🔕') + ' Copia';
  }
  function pintarModal() {
    const c = leer();
    $r('rc-modo').value = c.modo;
    $r('rc-dia-semana').value = String(c.diaSemana);
    $r('rc-dia-mes').value = String(c.diaMes);
    $r('rc-hora').value = c.hora;
    $r('rc-fila-semana').style.display = c.modo === 'semanal' ? '' : 'none';
    $r('rc-fila-mes').style.display = c.modo === 'mensual' ? '' : 'none';
    const btn = $r('rc-activar');
    btn.textContent = c.activo ? 'Recordatorio ACTIVADO (pulsa para apagar)' : 'Recordatorio APAGADO (pulsa para encender)';
    btn.className = 'boton ancho' + (c.activo ? ' principal' : '');
    const lc = ultimaCopia();
    $r('rc-info').textContent =
      (c.activo ? 'Próximo aviso: ' + fechaHora(proximaOcurrenciaRecordatorio(c, Date.now())) + '.\n' : 'El recordatorio está apagado.\n') +
      (lc ? 'Última copia JSON registrada: ' + fechaHora(lc) + '.' : 'Todavía no hay ninguna copia JSON registrada.') +
      '\n' + estadoNotificaciones();
    pintarBotonCabecera();
  }
  function leerFormulario() {
    const c = leer();
    c.modo = $r('rc-modo').value;
    c.diaSemana = Number($r('rc-dia-semana').value);
    c.diaMes = Number($r('rc-dia-mes').value);
    c.hora = $r('rc-hora').value || '10:00';
    return c;
  }

  $r('btn-recordatorio').onclick = async () => { try{await recargar();$r('rc-mensaje').textContent='';pintarModal();$r('modal-recordatorio').classList.remove('oculto');}catch(e){alert('No se pudo leer la configuración del recordatorio.');} };
  $r('rc-cerrar').onclick = () => $r('modal-recordatorio').classList.add('oculto');
  $r('rc-modo').onchange = () => {
    $r('rc-fila-semana').style.display = $r('rc-modo').value === 'semanal' ? '' : 'none';
    $r('rc-fila-mes').style.display = $r('rc-modo').value === 'mensual' ? '' : 'none';
  };
  $r('rc-activar').onclick = async () => {
    const c = leerFormulario();
    c.activo = !leer().activo;
    c.activadoEn = Date.now();
    try{await guardar(c);}catch(e){$r('rc-mensaje').textContent='No se pudo guardar la configuración.';return;}
    if (c.activo) pedirPermiso();
    $r('rc-mensaje').textContent = c.activo ? 'Recordatorio activado y guardado.' : 'Recordatorio apagado.';
    pintarModal(); revisar();
  };
  $r('rc-guardar').onclick = async () => {
    const c = leerFormulario();
    c.activadoEn = Date.now();       // al cambiar la configuración no saltan avisos de fechas anteriores
    try{await guardar(c);}catch(e){$r('rc-mensaje').textContent='No se pudo guardar la configuración.';return;}
    if (c.activo) pedirPermiso();
    $r('rc-mensaje').textContent = 'Configuración guardada.';
    pintarModal(); revisar();
  };
  $r('rc-probar').onclick = () => {
    mostrarAviso(true);
    avisoSistema(true);
    $r('rc-mensaje').textContent = 'Prueba enviada: mira el aviso de arriba y la notificación del sistema.';
  };

  // ---------- Aviso dentro de la app ----------
  function mostrarAviso(prueba) {
    const lc = ultimaCopia();
    $r('aviso-copia-texto').textContent = (prueba ? '(Prueba) ' : '') +
      '🔔 Recordatorio: toca hacer la copia de seguridad (JSON). ' +
      (lc ? 'Última copia: ' + new Date(lc).toLocaleDateString('es-ES') + '.' : 'Aún no hay ninguna copia registrada.');
    $r('aviso-copia').classList.remove('oculto');
  }
  function ocultarAviso() { $r('aviso-copia').classList.add('oculto'); }
  $r('aviso-copia-exportar').onclick = () => {
    $r('modal-recordatorio').classList.add('oculto');
    $r('btn-datos').click();       // abre la ventana de Datos para pulsar "Exportar copia JSON"
  };
  $r('aviso-copia-cerrar').onclick = () => {
    const t = pendienteRecordatorio(leer(), ultimaCopia(), Date.now());
    try { sessionStorage.setItem(CLAVE_OCULTO, String(t)); } catch (e) {}
    ocultarAviso();
  };

  // ---------- Aviso del sistema (solo si la app está abierta o en segundo plano) ----------
  function avisoSistema(prueba) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const opciones = { body: (prueba ? '(Prueba) ' : '') + 'Toca hacer la copia de seguridad (JSON) de NEMEA.', tag: 'nemea-copia' };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(r => r.showNotification('NEMEA', opciones)).catch(() => {});
      } else { new Notification('NEMEA', opciones); }
    } catch (e) {}
  }

  // Comprueba si hay un recordatorio vencido sin atender
  async function revisar() {
    if(revisando||!listo)return;
    revisando=true;
    try{
      await recargar();
      pintarBotonCabecera();
      const c=leer(),t=pendienteRecordatorio(c,ultimaCopia(),Date.now());
      if(!t){ocultarAviso();return;}
      let oculto='';try{oculto=sessionStorage.getItem(CLAVE_OCULTO)||'';}catch(e){}
      if(oculto!==String(t))mostrarAviso(false);else ocultarAviso();
      if(c.notificadoT!==t){
        let avisar=false;
        preferencias=await BD.actualizarConfiguraciones(v=>{
          if(pendienteRecordatorio(v.recordatorio,v.ultimaCopia,Date.now())===t&&v.recordatorio.notificadoT!==t){
            avisar=true;return {...v,recordatorio:{...v.recordatorio,notificadoT:t}};
          }
          return v;
        });
        if(avisar)avisoSistema(false);
      }
    }catch(e){console.warn('No se pudo consultar el recordatorio.',e);}
    finally{revisando=false;}
  }

  recargar().then(()=>{pintarBotonCabecera();revisar();}).catch(e=>console.warn('No se pudo leer el recordatorio.',e));
  setInterval(revisar, 30000);       // con la app abierta, mira cada 30 segundos
  document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
})();
