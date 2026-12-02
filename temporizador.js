// NEMEA v1.6 - Temporizador de descanso
// Va aparte del resto de la app: no guarda nada en la base de datos.
(function () {
  // Tiempos permitidos: de 1:00 a 5:00, de 30 en 30 segundos
  const TIEMPOS = [60, 90, 120, 150, 180, 210, 240, 270, 300];

  function tituloDe(seg) {
    if (seg <= 90) return 'Descanso Superserie';
    if (seg <= 180) return 'Descanso general';
    return 'Descanso fuerza máxima';
  }
  function formato(seg) {
    const m = Math.floor(seg / 60), s = seg % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  const el = id => document.getElementById(id);
  const zonaOpciones = el('t-opciones');
  if (!zonaOpciones) return;

  let elegido = 120;        // tiempo elegido (segundos)
  let restante = elegido;   // segundos que quedan
  let finMs = 0;            // momento exacto en que acaba (para no perder tiempo con la pantalla apagada)
  let corriendo = false;
  let intervalo = null;
  let audio = null;

  function pintarReloj() {
    el('t-reloj').textContent = formato(restante);
    el('t-reloj').classList.toggle('fin', restante === 0);
  }
  function pintarEstado() {
    const pausado = !corriendo && restante < elegido && restante > 0;
    el('t-iniciar').textContent = pausado ? 'Reanudar' : 'Iniciar';
    el('t-iniciar').disabled = corriendo;
    el('t-pausar').disabled = !corriendo;
    zonaOpciones.querySelectorAll('button').forEach(b => {
      b.disabled = corriendo || pausado;
      b.classList.toggle('elegido', Number(b.dataset.seg) === elegido);
    });
  }

  TIEMPOS.forEach(seg => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'boton';
    b.dataset.seg = seg;
    b.textContent = formato(seg);
    b.onclick = () => {
      elegido = seg; restante = seg;
      el('t-titulo').textContent = tituloDe(seg);
      el('t-aviso').textContent = '';
      pintarReloj(); pintarEstado();
    };
    zonaOpciones.appendChild(b);
  });

  function sonido() {
    try {
      if (!audio) return;
      [0, 0.35, 0.7].forEach(t => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.value = 0.4;
        o.connect(g); g.connect(audio.destination);
        o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.25);
      });
    } catch (e) {}
  }
  function avisarNotificacion() {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const texto = { body: tituloDe(elegido) + ' terminado. ¡A por la siguiente serie!', tag: 'nemea-descanso' };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(r => r.showNotification('NEMEA', texto)).catch(() => {});
      } else { new Notification('NEMEA', texto); }
    } catch (e) {}
  }

  function terminar() {
    clearInterval(intervalo); intervalo = null;
    corriendo = false; restante = 0;
    pintarReloj();
    el('t-aviso').textContent = '¡Descanso terminado!';
    pintarEstado();
    sonido();
    if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
    avisarNotificacion();
  }
  function tic() {
    restante = Math.max(0, Math.ceil((finMs - Date.now()) / 1000));
    pintarReloj();
    if (restante === 0) terminar();
  }

  el('t-iniciar').onclick = () => {
    if (corriendo) return;
    if (restante === 0) restante = elegido;
    // Hay que preparar sonido y permiso de avisos al pulsar el botón (lo exige el navegador)
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !audio) audio = new AC();
      if (audio && audio.state === 'suspended') audio.resume();
    } catch (e) {}
    if ('Notification' in window && Notification.permission === 'default') {
      try { Notification.requestPermission(); } catch (e) {}
    }
    finMs = Date.now() + restante * 1000;
    corriendo = true;
    el('t-aviso').textContent = '';
    intervalo = setInterval(tic, 250);
    pintarEstado();
  };
  el('t-pausar').onclick = () => {
    if (!corriendo) return;
    tic();
    if (restante === 0) return;
    clearInterval(intervalo); intervalo = null;
    corriendo = false;
    el('t-aviso').textContent = 'En pausa';
    pintarEstado();
  };
  el('t-reiniciar').onclick = () => {
    clearInterval(intervalo); intervalo = null;
    corriendo = false; restante = elegido;
    el('t-aviso').textContent = '';
    pintarReloj(); pintarEstado();
  };

  // Un tic extra al volver a la app, por si la pantalla estaba apagada
  document.addEventListener('visibilitychange', () => { if (corriendo && !document.hidden) tic(); });

  el('t-titulo').textContent = tituloDe(elegido);
  pintarReloj(); pintarEstado();
})();
