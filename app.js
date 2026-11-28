// APP GYM v0.2 - Pestañas y gestión de ejercicios

const GRUPOS = ['Bíceps','Espalda alta','Espalda dorsal','Pecho','Hombro','Hombro posterior','Trapecios','Tríceps','Gemelo','Sóleo','Cuádriceps','Isquiotibial','Glúteo','Grupo mixto pierna'];
const CARGAS = ['Barra','Mancuerna','Máquina','Polea','Peso corporal','Gomas'];

const $ = id => document.getElementById(id);
let ejercicios = [];
let editandoId = null;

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
    const be = document.createElement('button');
    be.className = 'boton';
    be.textContent = 'Editar';
    be.onclick = () => abrirFormulario(e);
    const bb = document.createElement('button');
    bb.className = 'boton peligro';
    bb.textContent = 'Borrar';
    bb.onclick = () => borrarEjercicio(e);
    ac.append(be, bb);
    t.appendChild(ac);

    lista.appendChild(t);
  });
}

async function cargar() {
  try {
    ejercicios = await BD.todos();
  } catch (err) {
    alert('No se pudo abrir la base de datos de este navegador.');
    ejercicios = [];
  }
  pintarLista();
}

// ---------- Formulario ----------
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
  if (!confirm('¿Borrar el ejercicio "' + e.nombre + '"? Esta acción no se puede deshacer.')) return;
  await BD.borrar(e.id);
  await cargar();
}

$('buscador').addEventListener('input', pintarLista);
$('filtro-grupo').addEventListener('change', pintarLista);

cargar();

// ---------- Service worker (uso sin conexión) ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
