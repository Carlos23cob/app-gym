// APP GYM v0.4 - Ejercicios y registros de series
const GRUPOS = ['Bíceps','Espalda alta','Espalda dorsal','Pecho','Hombro','Hombro posterior','Trapecios','Tríceps','Gemelo','Sóleo','Cuádriceps','Isquiotibial','Glúteo','Grupo mixto pierna'];
const CARGAS = ['Barra','Mancuerna','Máquina','Polea','Peso corporal','Gomas'];
const TIPOS_SERIE = ['Calent.','Hpf.RIR.3','Hpf.RIR.2','Hpf.RIR.1','Hpf.RIR.0','Fallo','Drop-set'];

const $ = id => document.getElementById(id);
let ejercicios = [];
let registros = [];
let editandoId = null;
let ejercicioAbierto = null;
let editandoRegistroId = null;

// ---------- Pestañas ----------
const pestanas = document.querySelectorAll('.pestana');
const vistas = document.querySelectorAll('.vista');
pestanas.forEach(p => p.addEventListener('click', () => {
  pestanas.forEach(x => x.classList.remove('activa'));
  vistas.forEach(v => v.classList.remove('activa'));
  p.classList.add('activa');
  $(p.dataset.vista).classList.add('activa');
}));

// ---------- Estado de conexión ----------
function actualizaRed() {
  $('estado-red').textContent = navigator.onLine ? 'Conectado' : 'Sin conexión (la app sigue funcionando)';
}
window.addEventListener('online', actualizaRed);
window.addEventListener('offline', actualizaRed);
actualizaRed();

// ---------- Rellenar desplegables ----------
function rellenar(select, lista, primera) {
  if (primera) select.add(new Option(primera, ''));
  lista.forEach(v => select.add(new Option(v, v)));
}
rellenar($('filtro-grupo'), GRUPOS, 'Todos los grupos');
rellenar($('f-grupo'), GRUPOS);
rellenar($('f-carga'), CARGAS);
rellenar($('r-tipo'), TIPOS_SERIE);

// ---------- Lista de ejercicios ----------
function quitaTildes(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function pintarLista() {
  const lista = $('lista-ejercicios');
  lista.textContent = '';
  const texto = quitaTildes($('buscador').value.trim());
  const grupo = $('filtro-grupo').value;

  const visibles = ejercicios
    .filter(e => (!grupo || e.grupo === grupo) && quitaTildes(e.nombre).includes(texto))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  if (visibles.length === 0) {
    const v = document.createElement('div');
    v.className = 'tarjeta suave';
    v.textContent = ejercicios.length === 0
      ? 'Todavía no hay ejercicios. Pulsa "+ Nuevo ejercicio".'
      : 'No hay ejercicios que coincidan con la búsqueda.';
    lista.appendChild(v);
    return;
  }

  visibles.forEach(e => {
    const t = document.createElement('div');
    t.className = 'tarjeta';

    const n = document.createElement('p');
    n.className = 'ej-nombre';
    n.textContent = e.nombre;
    t.appendChild(n);

    const et = document.createElement('div');
    et.className = 'etiquetas';
    [[e.grupo, true], [e.carga, false]].forEach(([txt, ac]) => {
      const s = document.createElement('span');
      s.className = 'etiqueta' + (ac ? ' acento' : '');
      s.textContent = txt;
      et.appendChild(s);
    });
    t.appendChild(et);

    if (e.notas) {
      const no = document.createElement('div');
      no.className = 'ej-notas';
      no.textContent = e.notas;
      t.appendChild(no);
    }

    const ac = document.createElement('div');
    ac.className = 'acciones';
    const ba = document.createElement('button');
    ba.className = 'boton principal';
    ba.textContent = 'Abrir';
    ba.onclick = () => abrirEjercicio(e);
    const be = document.createElement('button');
    be.className = 'boton';
    be.textContent = 'Editar';
    be.onclick = () => abrirFormulario(e);
    const bb = document.createElement('button');
    bb.className = 'boton peligro';
    bb.textContent = 'Borrar';
    bb.onclick = () => borrarEjercicio(e);
    ac.append(ba, be, bb);
    t.appendChild(ac);

    lista.appendChild(t);
  });
}

async function cargar() {
  try {
    ejercicios = await BD.todos();
    registros = await BD.todosRegistros();
  } catch (err) {
    alert('No se pudo abrir la base de datos de este navegador.');
    ejercicios = [];
    registros = [];
  }
  pintarLista();
}

// ---------- Formulario de ejercicio ----------
function abrirFormulario(ej) {
  editandoId = ej ? ej.id : null;
  $('titulo-form').textContent = ej ? 'Editar ejercicio' : 'Nuevo ejercicio';
  $('f-nombre').value = ej ? ej.nombre : '';
  $('f-grupo').value = ej ? ej.grupo : GRUPOS[0];
  $('f-carga').value = ej ? ej.carga : CARGAS[0];
  $('f-notas').value = ej ? (ej.notas || '') : '';
  $('modal').classList.remove('oculto');
  $('f-nombre').focus();
}
function cerrarFormulario() { $('modal').classList.add('oculto'); }

$('btn-nuevo').onclick = () => abrirFormulario(null);
$('btn-cancelar').onclick = cerrarFormulario;

$('formulario').addEventListener('submit', async ev => {
  ev.preventDefault();
  const nombre = $('f-nombre').value.trim();
  if (!nombre) return;
  const datos = {
    nombre,
    grupo: $('f-grupo').value,
    carga: $('f-carga').value,
    notas: $('f-notas').value.trim()
  };
  if (editandoId !== null) datos.id = editandoId;
  try {
    await BD.guardar(datos);
  } catch (err) {
    alert('No se pudo guardar el ejercicio.');
    return;
  }
  cerrarFormulario();
  await cargar();
});

async function borrarEjercicio(e) {
  if (!confirm('¿Borrar el ejercicio "' + e.nombre + '"?\n\nTambién se borrarán sus registros de series. Esta acción no se puede deshacer.')) return;
  await BD.borrar(e.id);
  await BD.borrarRegistrosDeEjercicio(e.id);
  await cargar();
}

$('buscador').addEventListener('input', pintarLista);
$('filtro-grupo').addEventListener('change', pintarLista);

// ---------- Ficha del ejercicio ----------
function fechaBonita(f) {
  const partes = f.split('-');
  return partes.length === 3 ? partes[2] + '/' + partes[1] + '/' + partes[0] : f;
}

function registrosDeEjercicio(id) {
  return registros.filter(r => r.ejercicioId === id);
}

function pintarUltimoRegistro() {
  const zona = $('ultimo-registro');
  zona.textContent = '';
  const delEjercicio = registrosDeEjercicio(ejercicioAbierto.id);
  const fechas = [...new Set(delEjercicio.map(r => r.fecha))].sort().reverse();

  if (!fechas.length) {
    zona.innerHTML = '<p class="suave">Todavía no has registrado series de este ejercicio.</p>';
    return;
  }

  const ultimaFecha = fechas[0];
  const series = delEjercicio.filter(r => r.fecha === ultimaFecha).sort((a, b) => a.serie - b.serie);
  const titulo = document.createElement('p');
  titulo.className = 'ultimo-titulo';
  titulo.textContent = 'Último registro: ' + fechaBonita(ultimaFecha);
  zona.appendChild(titulo);

  series.forEach(r => {
    const linea = document.createElement('p');
    linea.className = 'serie-linea';
    linea.textContent = 'Serie ' + r.serie + ': ' + (r.peso === null || r.peso === '' ? 'Sin peso' : r.peso + ' kg') + ' × ' + r.reps + ' reps · ' + r.tipo + (r.notas ? ' · ' + r.notas : '');
    zona.appendChild(linea);
  });
}

function pintarHistorial() {
  const zona = $('historial-registros');
  zona.textContent = '';
  const delEjercicio = registrosDeEjercicio(ejercicioAbierto.id);
  const fechas = [...new Set(delEjercicio.map(r => r.fecha))].sort().reverse();

  if (!fechas.length) {
    zona.innerHTML = '<p class="suave">Aún no hay historial.</p>';
    return;
  }

  fechas.forEach(f => {
    const grupo = document.createElement('div');
    grupo.className = 'tarjeta-interna';

    const titulo = document.createElement('p');
    titulo.className = 'ultimo-titulo';
    titulo.textContent = fechaBonita(f);
    grupo.appendChild(titulo);

    delEjercicio.filter(r => r.fecha === f).sort((a, b) => a.serie - b.serie).forEach(r => {
      const fila = document.createElement('div');
      fila.className = 'fila-registro';

      const texto = document.createElement('p');
      texto.className = 'serie-linea';
      texto.textContent = 'Serie ' + r.serie + ': ' + (r.peso === null || r.peso === '' ? 'Sin peso' : r.peso + ' kg') + ' × ' + r.reps + ' reps · ' + r.tipo + (r.notas ? ' · ' + r.notas : '');
      fila.appendChild(texto);

      const botones = document.createElement('div');
      botones.className = 'acciones';
      const editar = document.createElement('button');
      editar.className = 'boton';
      editar.textContent = 'Editar';
      editar.onclick = () => editarRegistro(r);
      const borrar = document.createElement('button');
      borrar.className = 'boton peligro';
      borrar.textContent = 'Borrar';
      borrar.onclick = () => borrarRegistro(r);
      botones.append(editar, borrar);
      fila.appendChild(botones);

      grupo.appendChild(fila);
    });

    zona.appendChild(grupo);
  });
}

function abrirEjercicio(ej) {
  ejercicioAbierto = ej;
  editandoRegistroId = null;
  $('titulo-ejercicio').textContent = ej.nombre;
  $('info-ejercicio').textContent = ej.grupo + ' · ' + ej.carga + (ej.notas ? ' · ' + ej.notas : '');
  $('r-fecha').value = new Date().toLocaleDateString('sv-SE');
  $('r-peso').value = '';
  $('r-reps').value = '';
  $('r-notas').value = '';
  $('r-tipo').value = TIPOS_SERIE[1];
  $('mensaje-registro').textContent = '';
  $('btn-guardar-registro').textContent = 'Guardar serie';

  const siguientes = registrosDeEjercicio(ej.id).filter(r => r.fecha === $('r-fecha').value);
  $('r-serie').value = siguientes.length + 1;

  pintarUltimoRegistro();
  pintarHistorial();
  $('modal-ejercicio').classList.remove('oculto');
}

$('btn-cerrar-ejercicio').onclick = () => {
  $('modal-ejercicio').classList.add('oculto');
  ejercicioAbierto = null;
  editandoRegistroId = null;
  cargar();
};

$('r-fecha').addEventListener('change', () => {
  if (!ejercicioAbierto) return;
  const siguientes = registrosDeEjercicio(ejercicioAbierto.id).filter(r => r.fecha === $('r-fecha').value);
  $('r-serie').value = siguientes.length + 1;
});

$('formulario-registro').addEventListener('submit', async ev => {
  ev.preventDefault();
  if (!ejercicioAbierto) return;

  const pesoTexto = $('r-peso').value.trim();
  const registro = {
    ejercicioId: ejercicioAbierto.id,
    fecha: $('r-fecha').value,
    serie: Number($('r-serie').value),
    peso: pesoTexto === '' ? null : Number(pesoTexto),
    reps: Number($('r-reps').value),
    tipo: $('r-tipo').value,
    notas: $('r-notas').value.trim()
  };

  if (editandoRegistroId !== null) registro.id = editandoRegistroId;

  try {
    await BD.guardarRegistro(registro);
  } catch (err) {
    $('mensaje-registro').textContent = 'No se pudo guardar la serie.';
    $('mensaje-registro').className = 'mensaje error';
    return;
  }

  editandoRegistroId = null;
  $('btn-guardar-registro').textContent = 'Guardar serie';
  $('mensaje-registro').textContent = 'Serie guardada.';
  $('mensaje-registro').className = 'mensaje';

  registros = await BD.todosRegistros();
  pintarUltimoRegistro();
  pintarHistorial();

  $('r-peso').value = '';
  $('r-reps').value = '';
  $('r-notas').value = '';
  const siguientes = registrosDeEjercicio(ejercicioAbierto.id).filter(r => r.fecha === $('r-fecha').value);
  $('r-serie').value = siguientes.length + 1;
});

function editarRegistro(r) {
  editandoRegistroId = r.id;
  $('r-fecha').value = r.fecha;
  $('r-serie').value = r.serie;
  $('r-peso').value = r.peso === null || r.peso === undefined ? '' : r.peso;
  $('r-reps').value = r.reps;
  $('r-tipo').value = r.tipo;
  $('r-notas').value = r.notas || '';
  $('btn-guardar-registro').textContent = 'Guardar cambios';
  $('mensaje-registro').textContent = 'Editando la serie ' + r.serie + ' del ' + fechaBonita(r.fecha) + '.';
  $('mensaje-registro').className = 'mensaje';
  $('formulario-registro').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function borrarRegistro(r) {
  if (!confirm('¿Borrar la serie ' + r.serie + ' del ' + fechaBonita(r.fecha) + '?\n\nEsta acción no se puede deshacer.')) return;
  await BD.borrarRegistro(r.id);
  registros = await BD.todosRegistros();
  pintarUltimoRegistro();
  pintarHistorial();
}

cargar();

// ---------- Service worker (uso sin conexión) ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
