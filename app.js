// APP GYM v1.0 - Segundos en series, tipo de plan y notas por semana y día
const FAMILIAS = ['Muscular', 'Movilidad', 'Flexibilidad'];
const TIPOS_PLAN = ['Muscular', 'Movilidad', 'Flexibilidad'];
const GRUPOS = ['Bíceps','Espalda alta','Espalda dorsal','Pecho','Hombro','Hombro posterior','Trapecios','Tríceps','Gemelo','Sóleo','Cuádriceps','Isquiotibial','Glúteo','Grupo mixto pierna'];
const ZONAS_MOVILIDAD = ['Tobillo','Rodilla','Cadera','Espalda','Hombro','Codo','Cuello','Grupo mixto'];
const ZONAS_FLEXIBILIDAD = ['Gemelos','Cuádriceps','Abductor','Aductor','Glúteo','Espalda','Bíceps','Tríceps','Hombro','Pecho','Cuello'];
const ZONAS = { 'Muscular': GRUPOS, 'Movilidad': ZONAS_MOVILIDAD, 'Flexibilidad': ZONAS_FLEXIBILIDAD };
const CARGAS = ['Barra','Mancuerna','Máquina','Polea','Peso corporal','Gomas'];

// Tipos de serie de cada familia. El número entre paréntesis es el rango de repeticiones habitual (solo informativo)
const TIPOS_SERIE_POR_FAMILIA = {
  'Muscular': [
    'Calent. (8-12)', 'Aprox. (3-5)',
    'Hpf.RIR.3 (8-12)', 'Hpf.RIR.2 (8-12)', 'Hpf.RIR.1 (8-12)', 'Hpf.RIR.0 (8-12)',
    'Fuerza Max. (3-5)', 'Prueb.F.Max. (1)', 'Resist. (15-20)',
    'Isométrico', 'Potencia', 'Pliométrica', 'Fallo (8-15)', 'Drop-set'
  ],
  'Movilidad': ['Calentamiento', 'Descarga'],
  'Flexibilidad': ['Flexibilidad']
};
const TIPO_POR_DEFECTO = { 'Muscular': 'Hpf.RIR.3 (8-12)', 'Movilidad': 'Calentamiento', 'Flexibilidad': 'Flexibilidad' };

// Nombres antiguos de versiones anteriores -> nombre actual (para no perder los registros ya guardados)
const TIPOS_ANTIGUOS = {
  'Calent.': 'Calent. (8-12)', 'Aprox.': 'Aprox. (3-5)',
  'Hpf.RIR.3': 'Hpf.RIR.3 (8-12)', 'Hpf.RIR.2': 'Hpf.RIR.2 (8-12)',
  'Hpf.RIR.1': 'Hpf.RIR.1 (8-12)', 'Hpf.RIR.0': 'Hpf.RIR.0 (8-12)',
  'Fuerza Max.': 'Fuerza Max. (3-5)', 'Fallo': 'Fallo (8-15)'
};
function tipoActual(t) { return TIPOS_ANTIGUOS[t] || t; }
const TIPOS_DIA = ['Full body','Empuje','Tirón','Pierna','Torso'];
const MAX_SEMANAS = 12;
const MAX_DIAS = 7;

const $ = id => document.getElementById(id);
let ejercicios = [];
let registros = [];
let planes = [];
let editandoId = null;
let ejercicioAbierto = null;
let ejercicioDesdeDia = false;
let editandoRegistroId = null;
let planAbierto = null;
let planEditando = null;
let diaAbierto = null;
let diasForm = [];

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

// ---------- Utilidades ----------
function rellenar(select, lista, primera) {
  select.textContent = '';
  if (primera) select.add(new Option(primera, ''));
  lista.forEach(v => select.add(new Option(v, v)));
}
function rellenarNumeros(select, maximo) {
  for (let i = 1; i <= maximo; i++) select.add(new Option(String(i), String(i)));
}
const TODAS_LAS_ZONAS = [...new Set([].concat(GRUPOS, ZONAS_MOVILIDAD, ZONAS_FLEXIBILIDAD))];
rellenar($('filtro-familia'), FAMILIAS, 'Todas las familias');
rellenar($('filtro-grupo'), TODAS_LAS_ZONAS, 'Todos los grupos y zonas');
rellenar($('f-familia'), FAMILIAS);
rellenar($('f-carga'), CARGAS);
rellenar($('p-tipo'), TIPOS_PLAN);
rellenarNumeros($('p-semanas'), MAX_SEMANAS);

function quitaTildes(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function fechaBonita(f) { const p = f.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : f; }
function ejercicioPorId(id) { return ejercicios.find(e => e.id === id); }
function familiaDe(e) { return FAMILIAS.includes(e && e.familia) ? e.familia : 'Muscular'; }
function tipoPlanDe(p) { return TIPOS_PLAN.includes(p && p.tipo) ? p.tipo : 'Muscular'; }
function descripcionEj(e) { return familiaDe(e) + ' · ' + e.grupo + (e.carga ? ' · ' + e.carga : ''); }
function crear(tag, clase, texto) {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}
function boton(texto, clase, accion) {
  const b = crear('button', 'boton' + (clase ? ' ' + clase : ''), texto);
  b.type = 'button';
  b.onclick = accion;
  return b;
}
function etiquetas(lista) {
  const et = crear('div', 'etiquetas');
  lista.forEach(([txt, ac]) => et.appendChild(crear('span', 'etiqueta' + (ac ? ' acento' : ''), txt)));
  return et;
}
function nombresEjercicios(ids) {
  return ids.map(id => { const ej = ejercicioPorId(id); return ej ? ej.nombre : 'Ejercicio borrado'; });
}
function totalDias(plan) { return plan.semanas.reduce((t, s) => t + s.dias.length, 0); }

async function cargar() {
  try {
    ejercicios = await BD.todos();
    registros = await BD.todosRegistros();
    planes = await BD.todosPlanes();
    if (ejercicios.some(e => !FAMILIAS.includes(e.familia))) {
      ejercicios.forEach(e => { if (!FAMILIAS.includes(e.familia)) e.familia = 'Muscular'; });
      await BD.reemplazarTodos(ejercicios);
    }
    if (registros.some(r => TIPOS_ANTIGUOS[r.tipo])) {
      registros.forEach(r => { r.tipo = tipoActual(r.tipo); });
      await BD.reemplazarTodosRegistros(registros);
    }
    // Los planes anteriores a la v1.0 pasan a tipo Muscular y reciben campos de notas vacíos
    if (planes.some(p => !TIPOS_PLAN.includes(p.tipo))) {
      planes.forEach(p => {
        if (!TIPOS_PLAN.includes(p.tipo)) p.tipo = 'Muscular';
        p.semanas.forEach(s => { if (typeof s.notas !== 'string') s.notas = ''; s.dias.forEach(d => { if (typeof d.notas !== 'string') d.notas = ''; }); });
      });
      await BD.reemplazarTodosPlanes(planes);
    }
  } catch (err) {
    alert('No se pudo abrir la base de datos de este navegador.');
    ejercicios = []; registros = []; planes = [];
  }
  pintarLista();
  pintarPlanes();
}

// ---------- Ejercicios ----------
function pintarLista() {
  const lista = $('lista-ejercicios');
  lista.textContent = '';
  const texto = quitaTildes($('buscador').value.trim());
  const familia = $('filtro-familia').value;
  const grupo = $('filtro-grupo').value;
  const visibles = ejercicios
    .filter(e => (!familia || familiaDe(e) === familia) && (!grupo || e.grupo === grupo) && quitaTildes(e.nombre).includes(texto))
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
    const et = [[e.grupo, true], [familiaDe(e), false]];
    if (e.carga) et.push([e.carga, false]);
    t.appendChild(etiquetas(et));
    if (e.notas) t.appendChild(crear('div', 'ej-notas', e.notas));
    const ac = crear('div', 'acciones');
    ac.append(
      boton('Abrir', 'principal', () => abrirEjercicio(e, false)),
      boton('Editar', '', () => abrirFormulario(e)),
      boton('Borrar', 'peligro', () => borrarEjercicio(e))
    );
    t.appendChild(ac);
    lista.appendChild(t);
  });
}

function ajustarFormularioFamilia(grupoElegido) {
  const familia = $('f-familia').value || 'Muscular';
  $('etiqueta-grupo').textContent = familia === 'Muscular' ? 'Grupo muscular' : 'Zona';
  rellenar($('f-grupo'), ZONAS[familia]);
  $('f-grupo').value = ZONAS[familia].includes(grupoElegido) ? grupoElegido : ZONAS[familia][0];
  $('f-carga-label').style.display = familia === 'Muscular' ? '' : 'none';
}
$('f-familia').addEventListener('change', () => ajustarFormularioFamilia(null));

function abrirFormulario(ej) {
  editandoId = ej ? ej.id : null;
  $('titulo-form').textContent = ej ? 'Editar ejercicio' : 'Nuevo ejercicio';
  $('f-nombre').value = ej ? ej.nombre : '';
  $('f-familia').value = ej ? familiaDe(ej) : FAMILIAS[0];
  ajustarFormularioFamilia(ej ? ej.grupo : null);
  $('f-carga').value = ej && ej.carga ? ej.carga : CARGAS[0];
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
  const familia = $('f-familia').value;
  const datos = {
    nombre, familia, grupo: $('f-grupo').value,
    carga: familia === 'Muscular' ? $('f-carga').value : '',
    notas: $('f-notas').value.trim()
  };
  if (editandoId !== null) {
    datos.id = editandoId;
    const anterior = ejercicioPorId(editandoId);
    const tieneSeries = registrosDeEjercicio(editandoId).length > 0;
    if (anterior && familiaDe(anterior) !== familia && tieneSeries &&
        !confirm('Vas a cambiar la familia de "' + nombre + '".\n\nSus series ya guardadas se conservan, pero conservarán su tipo de serie anterior.\n\n¿Continuar?')) return;
  }
  try { await BD.guardar(datos); } catch (err) { alert('No se pudo guardar el ejercicio.'); return; }
  cerrarFormulario();
  await cargar();
});

async function borrarEjercicio(e) {
  if (!confirm('¿Borrar el ejercicio "' + e.nombre + '"?\n\nTambién se borrarán sus registros de series y desaparecerá de los entrenamientos. Esta acción no se puede deshacer.')) return;
  await BD.borrar(e.id);
  await BD.borrarRegistrosDeEjercicio(e.id);
  await BD.quitarEjercicioDePlanes(e.id);
  await cargar();
}
$('buscador').addEventListener('input', pintarLista);
$('filtro-familia').addEventListener('change', pintarLista);
$('filtro-grupo').addEventListener('change', pintarLista);

// ---------- Lista de planes ----------
function pintarPlanes() {
  const lista = $('lista-planes');
  lista.textContent = '';
  if (planes.length === 0) {
    lista.appendChild(crear('div', 'tarjeta suave', 'Todavía no hay entrenamientos. Pulsa "+ Nuevo entrenamiento".'));
    return;
  }
  planes.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).forEach(p => {
    const t = crear('div', 'tarjeta');
    t.appendChild(crear('p', 'ej-nombre', p.nombre));
    t.appendChild(etiquetas([
      [tipoPlanDe(p), true],
      [p.semanas.length + (p.semanas.length === 1 ? ' semana' : ' semanas'), false],
      [totalDias(p) + (totalDias(p) === 1 ? ' día' : ' días'), false]
    ]));
    if (p.notas) t.appendChild(crear('p', 'ej-notas', p.notas));
    const ac = crear('div', 'acciones');
    ac.append(boton('Abrir', 'principal', () => abrirPlan(p)));
    t.appendChild(ac);
    lista.appendChild(t);
  });
}

// ---------- Crear o editar plan ----------
function pintarDiasSemanas() {
  const zona = $('p-dias-semanas');
  zona.textContent = '';
  const n = Number($('p-semanas').value);
  while (diasForm.length < n) diasForm.push(diasForm.length ? diasForm[diasForm.length - 1] : 3);
  diasForm.length = n;
  for (let i = 0; i < n; i++) {
    const fila = crear('label', '', 'Semana ' + (i + 1) + ': días de entreno');
    const sel = document.createElement('select');
    rellenarNumeros(sel, MAX_DIAS);
    sel.value = String(diasForm[i]);
    sel.onchange = () => { diasForm[i] = Number(sel.value); };
    fila.appendChild(sel);
    zona.appendChild(fila);
  }
}
$('p-semanas').addEventListener('change', pintarDiasSemanas);

function abrirFormularioPlan(plan) {
  planEditando = plan || null;
  $('titulo-plan-form').textContent = plan ? 'Editar plan, semanas y días' : 'Nuevo entrenamiento';
  $('p-nombre').value = plan ? plan.nombre : '';
  $('p-tipo').value = plan ? tipoPlanDe(plan) : TIPOS_PLAN[0];
  $('p-notas').value = plan ? (plan.notas || '') : '';
  diasForm = plan ? plan.semanas.map(s => s.dias.length) : [3, 3];
  $('p-semanas').value = String(plan ? plan.semanas.length : 2);
  pintarDiasSemanas();
  $('modal-plan-form').classList.remove('oculto');
  $('p-nombre').focus();
}
$('btn-nuevo-plan').onclick = () => abrirFormularioPlan(null);
$('btn-cancelar-plan').onclick = () => $('modal-plan-form').classList.add('oculto');

$('formulario-plan').addEventListener('submit', async ev => {
  ev.preventDefault();
  const nombre = $('p-nombre').value.trim();
  if (!nombre) return;
  const nSemanas = Number($('p-semanas').value);
  const antiguas = planEditando ? planEditando.semanas : [];

  let diasQuitados = 0, ejerciciosQuitados = 0;
  const semanas = [];
  for (let i = 0; i < nSemanas; i++) {
    const viejos = antiguas[i] ? antiguas[i].dias : [];
    const dias = [];
    for (let j = 0; j < diasForm[i]; j++) {
      dias.push(viejos[j] || { tipo: TIPOS_DIA[0], notas: '', ejercicios: [] });
    }
    viejos.slice(diasForm[i]).forEach(d => { diasQuitados++; ejerciciosQuitados += d.ejercicios.length; });
    semanas.push({ notas: antiguas[i] && antiguas[i].notas ? antiguas[i].notas : '', dias });
  }
  antiguas.slice(nSemanas).forEach(s => s.dias.forEach(d => { diasQuitados++; ejerciciosQuitados += d.ejercicios.length; }));

  if (diasQuitados > 0 && !confirm('Se quitarán ' + diasQuitados + ' día(s) y ' + ejerciciosQuitados + ' ejercicio(s) asignados a ellos del plan.\n\nTus ejercicios y registros no se borran.\n\n¿Continuar?')) return;

  const plan = { nombre, tipo: $('p-tipo').value, notas: $('p-notas').value.trim(), semanas };
  if (planEditando) plan.id = planEditando.id;
  try { await BD.guardarPlan(plan); } catch (err) { alert('No se pudo guardar el entrenamiento.'); return; }
  $('modal-plan-form').classList.add('oculto');
  const eraEdicion = !!planEditando;
  await cargar();
  if (eraEdicion && planAbierto) {
    planAbierto = planes.find(p => p.id === plan.id);
    pintarPlan();
  }
});

// ---------- Ver un plan ----------
function abrirPlan(p) {
  planAbierto = p;
  pintarPlan();
  $('modal-plan').classList.remove('oculto');
}

function pintarPlan() {
  const p = planAbierto;
  $('titulo-plan').textContent = p.nombre;
  $('info-plan').textContent = tipoPlanDe(p) + ' · ' + p.semanas.length + ' semana(s) · ' + totalDias(p) + ' día(s)' + (p.notas ? ' · ' + p.notas : '');
  const zona = $('contenido-plan');
  zona.textContent = '';
  p.semanas.forEach((sem, s) => {
    zona.appendChild(crear('h3', 'titulo-semana', 'Semana ' + (s + 1)));

    // Notas de la semana: se guardan al salir del cuadro de texto
    const notasSemana = document.createElement('textarea');
    notasSemana.rows = 2;
    notasSemana.className = 'nota-plan';
    notasSemana.placeholder = 'Notas de la semana ' + (s + 1) + ' (opcional)';
    notasSemana.value = sem.notas || '';
    notasSemana.onchange = async () => {
      planAbierto.semanas[s].notas = notasSemana.value.trim();
      await guardarPlanActual(false);
    };
    zona.appendChild(notasSemana);

    sem.dias.forEach((dia, d) => {
      const t = crear('div', 'tarjeta-interna');
      t.appendChild(crear('p', 'ultimo-titulo', 'Día ' + (d + 1)));
      const sel = document.createElement('select');
      rellenar(sel, TIPOS_DIA);
      sel.value = dia.tipo;
      sel.onchange = async () => { planAbierto.semanas[s].dias[d].tipo = sel.value; await guardarPlanActual(false); };
      t.appendChild(sel);
      if (dia.notas) t.appendChild(crear('p', 'nota-dia', 'Nota: ' + dia.notas));
      t.appendChild(crear('p', 'ej-notas', dia.ejercicios.length
        ? nombresEjercicios(dia.ejercicios).join(' · ')
        : 'Sin ejercicios todavía.'));
      const ac = crear('div', 'acciones');
      ac.appendChild(boton('Abrir día', 'principal', () => abrirDia(s, d)));
      t.appendChild(ac);
      zona.appendChild(t);
    });
  });
}

async function guardarPlanActual(repintar) {
  await BD.guardarPlan(planAbierto);
  planes = await BD.todosPlanes();
  planAbierto = planes.find(p => p.id === planAbierto.id);
  pintarPlanes();
  if (repintar) pintarPlan();
}

$('btn-editar-plan').onclick = () => abrirFormularioPlan(planAbierto);

$('btn-duplicar-plan').onclick = async () => {
  if (!planAbierto) return;
  if (!confirm('¿Duplicar "' + planAbierto.nombre + '"? Se creará una copia con todas sus semanas, días, notas y ejercicios.')) return;
  const copia = JSON.parse(JSON.stringify(planAbierto));
  delete copia.id;
  copia.nombre = planAbierto.nombre + ' (copia)';
  await BD.guardarPlan(copia);
  await cargar();
  $('modal-plan').classList.add('oculto');
  planAbierto = null;
};

$('btn-borrar-plan').onclick = async () => {
  if (!planAbierto) return;
  if (!confirm('¿Borrar el entrenamiento "' + planAbierto.nombre + '" con todas sus semanas y días?\n\nNo se borrarán los ejercicios ni sus registros. Esta acción no se puede deshacer.')) return;
  await BD.borrarPlan(planAbierto.id);
  await cargar();
  $('modal-plan').classList.add('oculto');
  planAbierto = null;
};

$('btn-cerrar-plan').onclick = () => {
  $('modal-plan').classList.add('oculto');
  planAbierto = null;
};

// ---------- Ver un día ----------
function diaActual() { return planAbierto.semanas[diaAbierto.s].dias[diaAbierto.d]; }
function etiquetaDia() { return 'Semana ' + (diaAbierto.s + 1) + ' · Día ' + (diaAbierto.d + 1); }

function abrirDia(s, d) {
  diaAbierto = { s, d };
  $('titulo-dia').textContent = etiquetaDia();
  $('info-dia').textContent = planAbierto.nombre + ' · ' + diaActual().tipo;
  $('dia-notas').value = diaActual().notas || '';
  rellenarSelectEjercicios();
  pintarEjerciciosDia();
  $('modal-dia').classList.remove('oculto');
}

// Las notas del día se guardan al salir del cuadro de texto
$('dia-notas').addEventListener('change', async () => {
  if (!diaAbierto) return;
  diaActual().notas = $('dia-notas').value.trim();
  await guardarPlanActual(false);
});

function rellenarSelectEjercicios() {
  const select = $('select-ejercicio-dia');
  select.textContent = '';
  const usados = diaActual().ejercicios;
  const disponibles = ejercicios.filter(e => !usados.includes(e.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (!disponibles.length) {
    select.add(new Option(ejercicios.length ? 'Ya has añadido todos los ejercicios' : 'Primero crea ejercicios en la pestaña Ejercicios', ''));
    select.disabled = true;
    $('btn-anadir-ejercicio').disabled = true;
    return;
  }
  select.disabled = false;
  $('btn-anadir-ejercicio').disabled = false;
  disponibles.forEach(e => select.add(new Option(e.nombre + ' (' + familiaDe(e) + ')', e.id)));
}

// Texto de una serie: "80 kg × 8 reps" o "30 s" (si va por tiempo)
function esfuerzoTexto(r) {
  const hayPeso = !(r.peso === null || r.peso === undefined || r.peso === '');
  const peso = hayPeso ? r.peso + ' kg' : null;
  if (r.segundos !== null && r.segundos !== undefined && r.segundos !== '') {
    return (peso ? peso + ' · ' : '') + r.segundos + ' s';
  }
  return (peso || 'Sin peso') + ' × ' + r.reps + ' reps';
}

function resumenUltimo(id) {
  const del = registrosDeEjercicio(id);
  if (!del.length) return 'Sin registros todavía.';
  const fecha = del.map(r => r.fecha).sort().reverse()[0];
  const series = del.filter(r => r.fecha === fecha).sort((a, b) => a.serie - b.serie);
  return 'Último (' + fechaBonita(fecha) + '): ' + series.map(r => esfuerzoTexto(r) + ' (' + r.tipo + ')').join(' · ');
}

function pintarEjerciciosDia() {
  const zona = $('lista-ejercicios-dia');
  zona.textContent = '';
  const lista = diaActual().ejercicios;
  if (!lista.length) {
    zona.appendChild(crear('p', 'suave', 'Todavía no has añadido ejercicios a este día.'));
    return;
  }
  lista.forEach((id, pos) => {
    const ej = ejercicioPorId(id);
    const fila = crear('div', 'tarjeta-interna');
    fila.appendChild(crear('p', 'ultimo-titulo', (pos + 1) + '. ' + (ej ? ej.nombre : 'Ejercicio borrado')));
    if (ej) {
      fila.appendChild(crear('p', 'ej-notas', descripcionEj(ej)));
      fila.appendChild(crear('p', 'resumen-ultimo', resumenUltimo(id)));
      const reg = crear('div', 'acciones');
      reg.appendChild(boton('Registrar series', 'principal', () => abrirEjercicio(ej, true)));
      fila.appendChild(reg);
    }
    const botones = crear('div', 'acciones');
    const subir = boton('↑', '', () => moverEjercicio(pos, -1));
    subir.disabled = pos === 0;
    const bajar = boton('↓', '', () => moverEjercicio(pos, 1));
    bajar.disabled = pos === lista.length - 1;
    botones.append(subir, bajar, boton('Quitar', 'peligro', () => quitarEjercicioDia(pos)));
    fila.appendChild(botones);
    zona.appendChild(fila);
  });
}

async function guardarYPintarDia() {
  await guardarPlanActual(false);
  rellenarSelectEjercicios();
  pintarEjerciciosDia();
}

$('btn-anadir-ejercicio').onclick = async () => {
  const id = Number($('select-ejercicio-dia').value);
  if (!id) return;
  diaActual().ejercicios.push(id);
  await guardarYPintarDia();
};

async function moverEjercicio(pos, cambio) {
  const l = diaActual().ejercicios;
  const nueva = pos + cambio;
  if (nueva < 0 || nueva >= l.length) return;
  [l[pos], l[nueva]] = [l[nueva], l[pos]];
  await guardarYPintarDia();
}

async function quitarEjercicioDia(pos) {
  diaActual().ejercicios.splice(pos, 1);
  await guardarYPintarDia();
}

$('btn-cerrar-dia').onclick = () => {
  $('modal-dia').classList.add('oculto');
  diaAbierto = null;
  pintarPlan();
};

// ---------- Ficha del ejercicio y registros ----------
function registrosDeEjercicio(id) { return registros.filter(r => r.ejercicioId === id); }
function textoSerie(r) {
  return 'Serie ' + r.serie + ': ' + esfuerzoTexto(r) + ' · ' + r.tipo + (r.notas ? ' · ' + r.notas : '');
}

// Según la familia y el tipo de serie, se pide tiempo (segundos) o repeticiones
function modoTiempo() {
  return !!ejercicioAbierto && (familiaDe(ejercicioAbierto) === 'Flexibilidad' || $('r-tipo').value === 'Isométrico');
}
function ajustarCamposRegistro() {
  const tiempo = modoTiempo();
  const flexibilidad = ejercicioAbierto && familiaDe(ejercicioAbierto) === 'Flexibilidad';
  $('r-reps-label').style.display = tiempo ? 'none' : '';
  $('r-seg-label').style.display = tiempo ? '' : 'none';
  $('r-peso-label').style.display = flexibilidad ? 'none' : '';
  $('r-reps').required = !tiempo;
  $('r-seg').required = tiempo;
}
$('r-tipo').addEventListener('change', ajustarCamposRegistro);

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

function abrirEjercicio(ej, desdeDia) {
  ejercicioAbierto = ej;
  ejercicioDesdeDia = !!(desdeDia && diaAbierto);
  editandoRegistroId = null;
  const familia = familiaDe(ej);
  $('titulo-ejercicio').textContent = ej.nombre;
  const contexto = ejercicioDesdeDia ? planAbierto.nombre + ' · ' + etiquetaDia() + ' · ' : '';
  $('info-ejercicio').textContent = contexto + descripcionEj(ej) + (ej.notas ? ' · ' + ej.notas : '');
  rellenar($('r-tipo'), TIPOS_SERIE_POR_FAMILIA[familia]);
  $('r-fecha').value = new Date().toLocaleDateString('sv-SE');
  $('r-peso').value = '';
  $('r-reps').value = '';
  $('r-seg').value = '';
  $('r-notas').value = '';
  $('r-tipo').value = TIPO_POR_DEFECTO[familia];
  $('mensaje-registro').textContent = '';
  $('btn-guardar-registro').textContent = 'Guardar serie';
  $('btn-cerrar-ejercicio').textContent = ejercicioDesdeDia ? 'Volver al día' : 'Cerrar';
  $('r-serie').value = siguienteSerie();
  ajustarCamposRegistro();
  pintarUltimoRegistro();
  pintarHistorial();
  $('modal-ejercicio').classList.remove('oculto');
}

$('btn-cerrar-ejercicio').onclick = () => {
  $('modal-ejercicio').classList.add('oculto');
  ejercicioAbierto = null;
  editandoRegistroId = null;
  if (ejercicioDesdeDia && diaAbierto) pintarEjerciciosDia();
  else cargar();
  ejercicioDesdeDia = false;
};

$('r-fecha').addEventListener('change', () => {
  if (ejercicioAbierto && editandoRegistroId === null) $('r-serie').value = siguienteSerie();
});

$('formulario-registro').addEventListener('submit', async ev => {
  ev.preventDefault();
  if (!ejercicioAbierto) return;
  const tiempo = modoTiempo();
  const pesoTexto = $('r-peso').value.trim();
  const flexibilidad = familiaDe(ejercicioAbierto) === 'Flexibilidad';
  const registro = {
    ejercicioId: ejercicioAbierto.id, fecha: $('r-fecha').value,
    serie: Number($('r-serie').value),
    peso: (flexibilidad || pesoTexto === '') ? null : Number(pesoTexto),
    reps: tiempo ? null : Number($('r-reps').value),
    segundos: tiempo ? Number($('r-seg').value) : null,
    tipo: $('r-tipo').value, notas: $('r-notas').value.trim()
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
  $('r-seg').value = '';
  $('r-notas').value = '';
  $('r-serie').value = siguienteSerie();
});

function editarRegistro(r) {
  editandoRegistroId = r.id;
  const tipo = tipoActual(r.tipo);
  if (![...$('r-tipo').options].some(o => o.value === tipo)) $('r-tipo').add(new Option(tipo, tipo));
  $('r-fecha').value = r.fecha;
  $('r-serie').value = r.serie;
  $('r-tipo').value = tipo;
  $('r-peso').value = r.peso === null || r.peso === undefined ? '' : r.peso;
  $('r-reps').value = r.reps === null || r.reps === undefined ? '' : r.reps;
  $('r-seg').value = r.segundos === null || r.segundos === undefined ? '' : r.segundos;
  $('r-notas').value = r.notas || '';
  ajustarCamposRegistro();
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
