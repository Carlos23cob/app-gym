// APP GYM v0.5.1 - Ejercicios, registros y entrenamientos por semana y día
const GRUPOS = ['Bíceps','Espalda alta','Espalda dorsal','Pecho','Hombro','Hombro posterior','Trapecios','Tríceps','Gemelo','Sóleo','Cuádriceps','Isquiotibial','Glúteo','Grupo mixto pierna'];
const CARGAS = ['Barra','Mancuerna','Máquina','Polea','Peso corporal','Gomas'];
const TIPOS_SERIE = ['Calent.','Aprox.','Hpf.RIR.3','Hpf.RIR.2','Hpf.RIR.1','Hpf.RIR.0','Fuerza Max.','Isométrico','Potencia','Fallo','Drop-set'];
const TIPOS_ENTRENO = ['Full body','Empuje','Tirón','Pierna','Torso'];
const SEMANAS = ['Semana 1','Semana 2','Semana 3','Semana 4','Semana 5','Semana 6'];
const DIAS = ['Día 1','Día 2','Día 3','Día 4','Día 5','Día 6','Día 7'];

const $ = id => document.getElementById(id);
let ejercicios = [];
let registros = [];
let entrenamientos = [];
let editandoId = null;
let ejercicioAbierto = null;
let editandoRegistroId = null;
let entrenoAbierto = null;
let editandoEntrenoId = null;

const pestanas = document.querySelectorAll('.pestana');
const vistas = document.querySelectorAll('.vista');
pestanas.forEach(p => p.addEventListener('click', () => {
  pestanas.forEach(x => x.classList.remove('activa'));
  vistas.forEach(v => v.classList.remove('activa'));
  p.classList.add('activa');
  $(p.dataset.vista).classList.add('activa');
}));

function actualizaRed() {
  $('estado-red').textContent = navigator.onLine ? 'Conectado' : 'Sin conexión (la app sigue funcionando)';
}
window.addEventListener('online', actualizaRed);
window.addEventListener('offline', actualizaRed);
actualizaRed();

function rellenar(select, lista, primera) {
  if (primera) select.add(new Option(primera, ''));
  lista.forEach(v => select.add(new Option(v, v)));
}
rellenar($('filtro-grupo'), GRUPOS, 'Todos los grupos');
rellenar($('f-grupo'), GRUPOS);
rellenar($('f-carga'), CARGAS);
rellenar($('r-tipo'), TIPOS_SERIE);
rellenar($('e-tipo'), TIPOS_ENTRENO);
rellenar($('e-semana'), SEMANAS);
rellenar($('e-dia'), DIAS);

function quitaTildes(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function numeroDe(texto) { const n = String(texto || '').match(/\d+/); return n ? Number(n[0]) : 0; }
function fechaBonita(f) { const p = f.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : f; }
function ejercicioPorId(id) { return ejercicios.find(e => e.id === id); }
function crear(tag, clase, texto) {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}
function boton(texto, clase, accion) {
  const b = crear('button', 'boton' + (clase ? ' ' + clase : ''), texto);
  b.onclick = accion;
  return b;
}
function etiquetas(lista) {
  const et = crear('div', 'etiquetas');
  lista.forEach(([txt, ac]) => et.appendChild(crear('span', 'etiqueta' + (ac ? ' acento' : ''), txt)));
  return et;
}

// ---------- Ejercicios ----------
function pintarLista() {
  const lista = $('lista-ejercicios');
  lista.textContent = '';
  const texto = quitaTildes($('buscador').value.trim());
  const grupo = $('filtro-grupo').value;
  const visibles = ejercicios
    .filter(e => (!grupo || e.grupo === grupo) && quitaTildes(e.nombre).includes(texto))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  if (visibles.length === 0) {
    lista.appendChild(crear('div', 'tarjeta suave', ejercicios.length === 0
      ? 'Todavía no hay ejercicios. Pulsa "+ Nuevo ejercicio".'
      : 'No hay ejercicios que coincidan con la búsqueda.'));
    return;
  }

  visibles.forEach(e => {
    const t = crear('div', 'tarjeta');
    t.appendChild(crear('p', 'ej-nombre', e.nombre));
    t.appendChild(etiquetas([[e.grupo, true], [e.carga, false]]));
    if (e.notas) t.appendChild(crear('div', 'ej-notas', e.notas));
    const ac = crear('div', 'acciones');
    ac.append(
      boton('Abrir', 'principal', () => abrirEjercicio(e)),
      boton('Editar', '', () => abrirFormulario(e)),
      boton('Borrar', 'peligro', () => borrarEjercicio(e))
    );
    t.appendChild(ac);
    lista.appendChild(t);
  });
}

async function cargar() {
  try {
    ejercicios = await BD.todos();
    registros = await BD.todosRegistros();
    entrenamientos = await BD.todosEntrenamientos();
  } catch (err) {
    alert('No se pudo abrir la base de datos de este navegador.');
    ejercicios = []; registros = []; entrenamientos = [];
  }
  pintarLista();
  pintarEntrenamientos();
}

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
  const datos = { nombre, grupo: $('f-grupo').value, carga: $('f-carga').value, notas: $('f-notas').value.trim() };
  if (editandoId !== null) datos.id = editandoId;
  try { await BD.guardar(datos); } catch (err) { alert('No se pudo guardar el ejercicio.'); return; }
  cerrarFormulario();
  await cargar();
});

async function borrarEjercicio(e) {
  if (!confirm('¿Borrar el ejercicio "' + e.nombre + '"?\n\nTambién se borrarán sus registros de series y desaparecerá de los entrenamientos. Esta acción no se puede deshacer.')) return;
  await BD.borrar(e.id);
  await BD.borrarRegistrosDeEjercicio(e.id);
  await BD.quitarEjercicioDeEntrenamientos(e.id);
  await cargar();
}
$('buscador').addEventListener('input', pintarLista);
$('filtro-grupo').addEventListener('change', pintarLista);

// ---------- Entrenamientos ----------
function pintarEntrenamientos() {
  const lista = $('lista-entrenamientos');
  lista.textContent = '';
  if (entrenamientos.length === 0) {
    lista.appendChild(crear('div', 'tarjeta suave', 'Todavía no hay entrenamientos. Pulsa "+ Nuevo entrenamiento".'));
    return;
  }
  const ordenados = entrenamientos.slice().sort((a, b) =>
    numeroDe(a.semana) - numeroDe(b.semana) || numeroDe(a.dia) - numeroDe(b.dia) || a.nombre.localeCompare(b.nombre, 'es'));

  let semanaActual = null;
  ordenados.forEach(e => {
    if (e.semana !== semanaActual) {
      semanaActual = e.semana;
      lista.appendChild(crear('h3', 'titulo-semana', semanaActual));
    }
    const t = crear('div', 'tarjeta');
    t.appendChild(crear('p', 'ej-nombre', e.nombre));
    t.appendChild(etiquetas([[e.dia, true], [e.tipo, false]]));
    const ids = Array.isArray(e.ejercicios) ? e.ejercicios : [];
    t.appendChild(crear('p', 'ej-notas', ids.length
      ? ids.map(id => { const ej = ejercicioPorId(id); return ej ? ej.nombre : 'Ejercicio borrado'; }).join(' · ')
      : 'Sin ejercicios todavía.'));
    if (e.notas) t.appendChild(crear('p', 'ej-notas', e.notas));
    const ac = crear('div', 'acciones');
    ac.append(
      boton('Abrir', 'principal', () => abrirEntreno(e)),
      boton('Editar', '', () => abrirFormularioEntreno(e)),
      boton('Borrar', 'peligro', () => borrarEntreno(e))
    );
    t.appendChild(ac);
    lista.appendChild(t);
  });
}

function abrirFormularioEntreno(e) {
  editandoEntrenoId = e ? e.id : null;
  $('titulo-entreno').textContent = e ? 'Editar entrenamiento' : 'Nuevo entrenamiento';
  $('e-nombre').value = e ? e.nombre : '';
  $('e-tipo').value = e ? e.tipo : TIPOS_ENTRENO[0];
  $('e-semana').value = e ? e.semana : SEMANAS[0];
  $('e-dia').value = e ? e.dia : DIAS[0];
  $('e-notas').value = e ? (e.notas || '') : '';
  $('modal-entreno').classList.remove('oculto');
  $('e-nombre').focus();
}
$('btn-nuevo-entreno').onclick = () => abrirFormularioEntreno(null);
$('btn-cancelar-entreno').onclick = () => $('modal-entreno').classList.add('oculto');

$('formulario-entreno').addEventListener('submit', async ev => {
  ev.preventDefault();
  const datos = {
    nombre: $('e-nombre').value.trim(), tipo: $('e-tipo').value,
    semana: $('e-semana').value, dia: $('e-dia').value,
    notas: $('e-notas').value.trim(), ejercicios: []
  };
  if (!datos.nombre) return;
  if (editandoEntrenoId !== null) {
    const anterior = entrenamientos.find(e => e.id === editandoEntrenoId);
    datos.ejercicios = anterior && Array.isArray(anterior.ejercicios) ? anterior.ejercicios : [];
    datos.id = editandoEntrenoId;
  }
  try { await BD.guardarEntreno(datos); } catch (err) { alert('No se pudo guardar el entrenamiento.'); return; }
  $('modal-entreno').classList.add('oculto');
  await cargar();
});

async function borrarEntreno(e) {
  if (!confirm('¿Borrar el entrenamiento "' + e.nombre + '" de ' + e.semana + ', ' + e.dia + '?\n\nNo se borrarán los ejercicios ni sus registros. Esta acción no se puede deshacer.')) return;
  await BD.borrarEntreno(e.id);
  await cargar();
}

function abrirEntreno(e) {
  entrenoAbierto = e;
  $('titulo-detalle-entreno').textContent = e.nombre;
  $('info-detalle-entreno').textContent = e.semana + ' · ' + e.dia + ' · ' + e.tipo + (e.notas ? ' · ' + e.notas : '');
  rellenarSelectEjercicios();
  pintarEjerciciosEntreno();
  $('modal-detalle-entreno').classList.remove('oculto');
}

function rellenarSelectEjercicios() {
  const select = $('select-ejercicio-entreno');
  select.textContent = '';
  const disponibles = ejercicios
    .filter(e => !entrenoAbierto.ejercicios.includes(e.id))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (!disponibles.length) {
    select.add(new Option(ejercicios.length ? 'Ya has añadido todos los ejercicios' : 'Primero crea ejercicios en la pestaña Ejercicios', ''));
    select.disabled = true;
    $('btn-anadir-ejercicio').disabled = true;
    return;
  }
  select.disabled = false;
  $('btn-anadir-ejercicio').disabled = false;
  disponibles.forEach(e => select.add(new Option(e.nombre, e.id)));
}

function pintarEjerciciosEntreno() {
  const zona = $('lista-ejercicios-entreno');
  zona.textContent = '';
  if (!entrenoAbierto.ejercicios.length) {
    zona.appendChild(crear('p', 'suave', 'Todavía no has añadido ejercicios a este entrenamiento.'));
    return;
  }
  entrenoAbierto.ejercicios.forEach((id, pos) => {
    const ej = ejercicioPorId(id);
    const fila = crear('div', 'fila-registro');
    fila.appendChild(crear('p', 'serie-linea', (pos + 1) + '. ' + (ej ? ej.nombre : 'Ejercicio borrado')));
    const botones = crear('div', 'acciones');
    const subir = boton('↑', '', () => moverEjercicio(pos, -1));
    subir.disabled = pos === 0;
    const bajar = boton('↓', '', () => moverEjercicio(pos, 1));
    bajar.disabled = pos === entrenoAbierto.ejercicios.length - 1;
    botones.append(subir, bajar, boton('Quitar', 'peligro', () => quitarEjercicioEntreno(pos)));
    fila.appendChild(botones);
    zona.appendChild(fila);
  });
}

async function guardarEntrenoActual() {
  await BD.guardarEntreno(entrenoAbierto);
  entrenamientos = await BD.todosEntrenamientos();
  entrenoAbierto = entrenamientos.find(e => e.id === entrenoAbierto.id);
  pintarEntrenamientos();
}

$('btn-anadir-ejercicio').onclick = async () => {
  const id = Number($('select-ejercicio-entreno').value);
  if (!id || !entrenoAbierto) return;
  entrenoAbierto.ejercicios.push(id);
  await guardarEntrenoActual();
  rellenarSelectEjercicios();
  pintarEjerciciosEntreno();
};

async function moverEjercicio(pos, cambio) {
  const nueva = pos + cambio;
  const l = entrenoAbierto.ejercicios;
  if (nueva < 0 || nueva >= l.length) return;
  [l[pos], l[nueva]] = [l[nueva], l[pos]];
  await guardarEntrenoActual();
  pintarEjerciciosEntreno();
}

async function quitarEjercicioEntreno(pos) {
  entrenoAbierto.ejercicios.splice(pos, 1);
  await guardarEntrenoActual();
  rellenarSelectEjercicios();
  pintarEjerciciosEntreno();
}

$('btn-duplicar-entreno').onclick = async () => {
  if (!entrenoAbierto) return;
  if (!confirm('¿Duplicar "' + entrenoAbierto.nombre + '"? Se creará una copia con los mismos ejercicios.')) return;
  await BD.guardarEntreno({
    nombre: entrenoAbierto.nombre + ' (copia)', tipo: entrenoAbierto.tipo,
    semana: entrenoAbierto.semana, dia: entrenoAbierto.dia,
    notas: entrenoAbierto.notas || '', ejercicios: entrenoAbierto.ejercicios.slice()
  });
  await cargar();
  $('modal-detalle-entreno').classList.add('oculto');
};

$('btn-borrar-entreno').onclick = async () => {
  if (!entrenoAbierto) return;
  if (!confirm('¿Borrar el entrenamiento "' + entrenoAbierto.nombre + '"?\n\nNo se borrarán los ejercicios ni sus registros. Esta acción no se puede deshacer.')) return;
  await BD.borrarEntreno(entrenoAbierto.id);
  await cargar();
  $('modal-detalle-entreno').classList.add('oculto');
};

$('btn-cerrar-detalle-entreno').onclick = () => {
  $('modal-detalle-entreno').classList.add('oculto');
  entrenoAbierto = null;
};

// ---------- Ficha del ejercicio ----------
function registrosDeEjercicio(id) { return registros.filter(r => r.ejercicioId === id); }
function textoSerie(r) {
  return 'Serie ' + r.serie + ': ' + (r.peso === null || r.peso === undefined || r.peso === '' ? 'Sin peso' : r.peso + ' kg') + ' × ' + r.reps + ' reps · ' + r.tipo + (r.notas ? ' · ' + r.notas : '');
}

function pintarUltimoRegistro() {
  const zona = $('ultimo-registro');
  zona.textContent = '';
  const del = registrosDeEjercicio(ejercicioAbierto.id);
  const fechas = [...new Set(del.map(r => r.fecha))].sort().reverse();
  if (!fechas.length) {
    zona.appendChild(crear('p', 'suave', 'Todavía no has registrado series de este ejercicio.'));
    return;
  }
  zona.appendChild(crear('p', 'ultimo-titulo', 'Último registro: ' + fechaBonita(fechas[0])));
  del.filter(r => r.fecha === fechas[0]).sort((a, b) => a.serie - b.serie)
    .forEach(r => zona.appendChild(crear('p', 'serie-linea', textoSerie(r))));
}

function pintarHistorial() {
  const zona = $('historial-registros');
  zona.textContent = '';
  const del = registrosDeEjercicio(ejercicioAbierto.id);
  const fechas = [...new Set(del.map(r => r.fecha))].sort().reverse();
  if (!fechas.length) {
    zona.appendChild(crear('p', 'suave', 'Aún no hay historial.'));
    return;
  }
  fechas.forEach(f => {
    const grupo = crear('div', 'tarjeta-interna');
    grupo.appendChild(crear('p', 'ultimo-titulo', fechaBonita(f)));
    del.filter(r => r.fecha === f).sort((a, b) => a.serie - b.serie).forEach(r => {
      const fila = crear('div', 'fila-registro');
      fila.appendChild(crear('p', 'serie-linea', textoSerie(r)));
      const botones = crear('div', 'acciones');
      botones.append(boton('Editar', '', () => editarRegistro(r)), boton('Borrar', 'peligro', () => borrarRegistro(r)));
      fila.appendChild(botones);
      grupo.appendChild(fila);
    });
    zona.appendChild(grupo);
  });
}

function siguienteSerie() {
  return registrosDeEjercicio(ejercicioAbierto.id).filter(r => r.fecha === $('r-fecha').value).length + 1;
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
  $('r-tipo').value = 'Hpf.RIR.3';
  $('mensaje-registro').textContent = '';
  $('btn-guardar-registro').textContent = 'Guardar serie';
  $('r-serie').value = siguienteSerie();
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
  if (ejercicioAbierto && editandoRegistroId === null) $('r-serie').value = siguienteSerie();
});

$('formulario-registro').addEventListener('submit', async ev => {
  ev.preventDefault();
  if (!ejercicioAbierto) return;
  const pesoTexto = $('r-peso').value.trim();
  const registro = {
    ejercicioId: ejercicioAbierto.id, fecha: $('r-fecha').value,
    serie: Number($('r-serie').value), peso: pesoTexto === '' ? null : Number(pesoTexto),
    reps: Number($('r-reps').value), tipo: $('r-tipo').value, notas: $('r-notas').value.trim()
  };
  if (editandoRegistroId !== null) registro.id = editandoRegistroId;
  try { await BD.guardarRegistro(registro); } catch (err) {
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
  $('r-serie').value = siguienteSerie();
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

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
