// APP GYM v1.3 - PDF del plan con el estilo de la app (sobre v1.2.1: estadísticas por ejercicio)
const FAMILIAS = ['Muscular', 'Movilidad', 'Flexibilidad'];
const TIPOS_PLAN = ['Muscular', 'Movilidad', 'Flexibilidad'];
// Categorías para el radar (se eligen por ejercicio dentro de cada día, solo en ejercicios musculares)
const CATEGORIAS = ['Pot.-Plio', 'Isométrico', 'Resistencia', 'Hipertrófica', 'Fuerza Máxima'];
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
function categoriaDe(dia, id) { const c = dia.categorias && dia.categorias[id]; return CATEGORIAS.includes(c) ? c : ''; }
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
// Nombres de los ejercicios de un día, con su categoría si la tienen
function nombresDia(dia) {
  return dia.ejercicios.map(id => {
    const ej = ejercicioPorId(id);
    if (!ej) return 'Ejercicio borrado';
    const cat = familiaDe(ej) === 'Muscular' ? categoriaDe(dia, id) : '';
    return ej.nombre + (cat ? ' (' + cat + ')' : '');
  });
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
      dias.push(viejos[j] || { tipo: TIPOS_DIA[0], notas: '', ejercicios: [], categorias: {} });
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

// ---------- Radar del plan ----------
// Cuenta los ejercicios del plan: cada aparición en un día cuenta una vez
function calcularEstadisticasPlan(plan) {
  const conteo = {};
  CATEGORIAS.forEach(c => { conteo[c] = 0; });
  let sinCategoria = 0, movilidad = 0, flexibilidad = 0;
  plan.semanas.forEach(sem => sem.dias.forEach(dia => dia.ejercicios.forEach(id => {
    const ej = ejercicioPorId(id);
    if (!ej) return;
    const fam = familiaDe(ej);
    if (fam === 'Movilidad') movilidad++;
    else if (fam === 'Flexibilidad') flexibilidad++;
    else {
      const cat = categoriaDe(dia, id);
      if (cat) conteo[cat]++; else sinCategoria++;
    }
  })));
  const total = CATEGORIAS.reduce((t, c) => t + conteo[c], 0);
  return { conteo, total, sinCategoria, movilidad, flexibilidad };
}

const NS_SVG = 'http://www.w3.org/2000/svg';
function elSvg(tag, atributos) {
  const el = document.createElementNS(NS_SVG, tag);
  Object.keys(atributos || {}).forEach(k => el.setAttribute(k, atributos[k]));
  return el;
}

// Dibuja el pentágono de fondo y el polígono relleno encima. La escala llega hasta el grupo con más ejercicios.
function dibujarRadar(est) {
  const n = CATEGORIAS.length;
  const cx = 180, cy = 160, R = 105;
  const maximo = Math.max(1, ...CATEGORIAS.map(c => est.conteo[c]));
  const punto = (i, radio) => {
    const ang = -Math.PI / 2 + i * 2 * Math.PI / n;
    return [cx + radio * Math.cos(ang), cy + radio * Math.sin(ang)];
  };
  const puntos = radio => CATEGORIAS.map((c, i) => punto(i, radio).map(v => v.toFixed(1)).join(',')).join(' ');

  const svg = elSvg('svg', { viewBox: '0 0 360 330', class: 'radar', role: 'img', 'aria-label': 'Radar de categorías del plan' });
  for (let nivel = 1; nivel <= 4; nivel++) {
    svg.appendChild(elSvg('polygon', { points: puntos(R * nivel / 4), fill: 'none', stroke: '#3a3a40', 'stroke-width': '1' }));
  }
  CATEGORIAS.forEach((c, i) => {
    const [x, y] = punto(i, R);
    svg.appendChild(elSvg('line', { x1: cx, y1: cy, x2: x.toFixed(1), y2: y.toFixed(1), stroke: '#3a3a40', 'stroke-width': '1' }));
  });
  if (est.total > 0) {
    const datos = CATEGORIAS.map((c, i) => punto(i, R * est.conteo[c] / maximo).map(v => v.toFixed(1)).join(',')).join(' ');
    svg.appendChild(elSvg('polygon', { points: datos, fill: 'rgba(74,222,128,0.35)', stroke: '#4ade80', 'stroke-width': '2' }));
  }
  CATEGORIAS.forEach((c, i) => {
    const [x, y] = punto(i, R + 22);
    const ancla = x < cx - 8 ? 'end' : (x > cx + 8 ? 'start' : 'middle');
    const t = elSvg('text', { x: x.toFixed(1), y: (y + 4).toFixed(1), 'text-anchor': ancla, fill: '#f2f2f3', 'font-size': '12' });
    t.textContent = c + ' (' + est.conteo[c] + ')';
    svg.appendChild(t);
  });
  return svg;
}

function pintarEstadisticas() {
  const zona = $('estadisticas-plan');
  zona.textContent = '';
  if (!planAbierto) return;
  const est = calcularEstadisticasPlan(planAbierto);
  zona.appendChild(crear('p', 'ultimo-titulo', 'Estadísticas del plan'));
  zona.appendChild(crear('p', 'ej-notas', 'Ejercicios musculares por categoría, sumando todos los días del plan.'));
  zona.appendChild(dibujarRadar(est));
  if (est.total === 0) {
    zona.appendChild(crear('p', 'suave', 'Elige la categoría de cada ejercicio muscular dentro de sus días para ver el radar.'));
  }
  CATEGORIAS.forEach(c => {
    const pct = est.total ? Math.round(est.conteo[c] * 100 / est.total) : 0;
    zona.appendChild(crear('p', 'fila-estadistica', c + ': ' + est.conteo[c] + ' ejercicio(s) · ' + pct + ' %'));
  });
  if (est.sinCategoria > 0) {
    zona.appendChild(crear('p', 'suave', 'Sin categoría (no cuentan en el radar): ' + est.sinCategoria));
  }
  zona.appendChild(crear('p', 'fila-estadistica', 'Movilidad: ' + est.movilidad + ' ejercicio(s) · Flexibilidad: ' + est.flexibilidad + ' ejercicio(s)'));
}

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
        ? nombresDia(dia).join(' · ')
        : 'Sin ejercicios todavía.'));
      const ac = crear('div', 'acciones');
      ac.appendChild(boton('Abrir día', 'principal', () => abrirDia(s, d)));
      t.appendChild(ac);
      zona.appendChild(t);
    });
  });
  pintarEstadisticas();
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
  if (!confirm('¿Duplicar "' + planAbierto.nombre + '"? Se creará una copia con todas sus semanas, días, notas, categorías y ejercicios.')) return;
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
  const dia = diaActual();
  const lista = dia.ejercicios;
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
      if (familiaDe(ej) === 'Muscular') {
        // Categoría con la que se hace este ejercicio en este día (alimenta el radar del plan)
        const etiqueta = crear('label', 'categoria-dia', 'Categoría en este día');
        const sel = document.createElement('select');
        rellenar(sel, CATEGORIAS, 'Sin categoría');
        sel.value = categoriaDe(dia, id);
        sel.onchange = async () => {
          const d = diaActual();
          if (!d.categorias) d.categorias = {};
          if (sel.value) d.categorias[id] = sel.value; else delete d.categorias[id];
          await guardarPlanActual(false);
        };
        etiqueta.appendChild(sel);
        fila.appendChild(etiqueta);
      }
      fila.appendChild(crear('p', 'resumen-ultimo', resumenUltimo(id)));
      const reg = crear('div', 'acciones');
      const sd = statsDia[id] || (statsDia[id] = { grupo: '', rango: 'todo', abierto: false });
      const zonaGraf = crear('div', 'grafica-dia');
      const btnGraf = boton(sd.abierto ? 'Ocultar gráficas' : 'Ver gráficas', '', () => {
        sd.abierto = !sd.abierto;
        btnGraf.textContent = sd.abierto ? 'Ocultar gráficas' : 'Ver gráficas';
        zonaGraf.style.display = sd.abierto ? '' : 'none';
        if (sd.abierto) pintarEstadisticasEn(zonaGraf, ej, sd); else zonaGraf.textContent = '';
      });
      reg.append(boton('Registrar series', 'principal', () => abrirEjercicio(ej, true)), btnGraf);
      fila.appendChild(reg);
      zonaGraf.style.display = sd.abierto ? '' : 'none';
      if (sd.abierto) pintarEstadisticasEn(zonaGraf, ej, sd);
      fila.appendChild(zonaGraf);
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
  const d = diaActual();
  const id = d.ejercicios[pos];
  d.ejercicios.splice(pos, 1);
  if (d.categorias) delete d.categorias[id];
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
  pintarEstadisticasEjercicio();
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


// ---------- Estadísticas del ejercicio (v1.2) ----------
const RANGOS_STATS = [['todo','Todo el historial'],['30','Últimos 30 días'],['90','Últimos 3 meses'],['180','Últimos 6 meses'],['365','Último año']];
let statsModal = { grupo: '', rango: 'todo' };   // filtros de la ficha del ejercicio
const statsDia = {};                              // filtros de las gráficas dentro de un día del plan (por ejercicio)
function grupoSerie(tipo) {
  const t = tipoActual(tipo || '');
  if (t.startsWith('Hpf.RIR') || t.startsWith('Fallo') || t.startsWith('Drop-set')) return 'Hipertrofia';
  if (t.startsWith('Resist')) return 'Resistencia';
  if (t.startsWith('Aprox') || t.startsWith('Fuerza Max') || t.startsWith('Prueb.F.Max')) return 'Fuerza máxima';
  if (t.startsWith('Isom')) return 'Isométrico';
  if (t.startsWith('Potencia') || t.startsWith('Pliom')) return 'Potencia y pliométrica';
  if (t.startsWith('Calent.')) return 'Calentamiento';
  if (t === 'Calentamiento' || t === 'Descarga') return 'Movilidad';
  if (t === 'Flexibilidad') return 'Flexibilidad';
  return 'Otros';
}
const ORDEN_GRUPOS_SERIE = ['Hipertrofia','Resistencia','Fuerza máxima','Isométrico','Potencia y pliométrica','Calentamiento','Movilidad','Flexibilidad','Otros'];
function hayValor(v) { return v !== null && v !== undefined && v !== ''; }
function desdeRango(rango) {
  if (rango === 'todo') return '';
  const d = new Date();
  d.setDate(d.getDate() - Number(rango));
  return d.toLocaleDateString('sv-SE');
}
function numBonito(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }

// Un punto por fecha: peso más alto del día y repeticiones (o segundos) más altas del día
function puntosStats(regs) {
  const porFecha = {};
  regs.forEach(r => {
    const p = porFecha[r.fecha] || (porFecha[r.fecha] = { fecha: r.fecha, peso: null, valor: null });
    if (hayValor(r.peso) && (p.peso === null || r.peso > p.peso)) p.peso = Number(r.peso);
    const v = hayValor(r.segundos) ? r.segundos : r.reps;
    if (hayValor(v) && (p.valor === null || v > p.valor)) p.valor = Number(v);
  });
  return Object.values(porFecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

function dibujarGraficaEjercicio(puntos, unidad) {
  const W = 360, H = 250, ml = 42, mr = 42, mt = 24, mb = 38;
  const ancho = W - ml - mr, alto = H - mt - mb;
  const svg = elSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'grafica', role: 'img', 'aria-label': 'Gráfica de peso y ' + unidad });
  const escala = vals => {
    if (!vals.length) return null;
    let min = Math.min(...vals), max = Math.max(...vals);
    if (min === max) { min = Math.max(0, min - 1); max = max + 1; }
    const marg = (max - min) * 0.1;
    return { min: Math.max(0, min - marg), max: max + marg };
  };
  const ePeso = escala(puntos.filter(p => p.peso !== null).map(p => p.peso));
  const eVal = escala(puntos.filter(p => p.valor !== null).map(p => p.valor));
  const xDe = i => puntos.length === 1 ? ml + ancho / 2 : ml + ancho * i / (puntos.length - 1);
  const yDe = (v, e) => mt + alto - alto * (v - e.min) / (e.max - e.min);
  for (let i = 0; i <= 4; i++) {
    const y = mt + alto * i / 4;
    svg.appendChild(elSvg('line', { x1: ml, y1: y, x2: W - mr, y2: y, stroke: '#26262a', 'stroke-width': '1' }));
    if (ePeso) {
      const t = elSvg('text', { x: ml - 5, y: y + 4, 'text-anchor': 'end', fill: '#4ade80', 'font-size': '10' });
      t.textContent = numBonito(ePeso.max - (ePeso.max - ePeso.min) * i / 4);
      svg.appendChild(t);
    }
    if (eVal) {
      const t = elSvg('text', { x: W - mr + 5, y: y + 4, 'text-anchor': 'start', fill: '#60a5fa', 'font-size': '10' });
      t.textContent = numBonito(eVal.max - (eVal.max - eVal.min) * i / 4);
      svg.appendChild(t);
    }
  }
  const linea = (campo, e, color) => {
    if (!e) return;
    const pts = [];
    puntos.forEach((p, i) => { if (p[campo] !== null) pts.push([xDe(i), yDe(p[campo], e)]); });
    if (pts.length > 1) svg.appendChild(elSvg('polyline', { points: pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), fill: 'none', stroke: color, 'stroke-width': '2.5', 'stroke-linejoin': 'round' }));
    pts.forEach(q => svg.appendChild(elSvg('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: '4', fill: color })));
  };
  linea('peso', ePeso, '#4ade80');
  linea('valor', eVal, '#60a5fa');
  const etiquetaX = (i, ancla) => {
    const t = elSvg('text', { x: xDe(i), y: H - mb + 16, 'text-anchor': ancla, fill: '#9a9aa2', 'font-size': '10' });
    const f = puntos[i].fecha.split('-');
    t.textContent = f[2] + '/' + f[1] + '/' + f[0].slice(2);
    svg.appendChild(t);
  };
  if (puntos.length === 1) etiquetaX(0, 'middle');
  else { etiquetaX(0, 'start'); etiquetaX(puntos.length - 1, 'end'); }
  const lp = elSvg('text', { x: ml, y: 12, 'text-anchor': 'start', fill: '#4ade80', 'font-size': '11' });
  lp.textContent = '● Peso (kg)';
  const lv = elSvg('text', { x: W - mr, y: 12, 'text-anchor': 'end', fill: '#60a5fa', 'font-size': '11' });
  lv.textContent = '● ' + (unidad === 's' ? 'Segundos' : 'Repeticiones');
  svg.append(lp, lv);
  return svg;
}

// Dibuja las estadísticas de un ejercicio dentro de "zona". "est" guarda el tipo de serie y las fechas elegidas.
function pintarEstadisticasEn(zona, ej, est) {
  zona.textContent = '';
  if (!ej) return;
  const repintar = () => pintarEstadisticasEn(zona, ej, est);
  const todos = registrosDeEjercicio(ej.id);
  if (!todos.length) {
    zona.appendChild(crear('p', 'suave', 'Cuando guardes series verás aquí la evolución.'));
    return;
  }
  const grupos = ORDEN_GRUPOS_SERIE.filter(g => todos.some(r => grupoSerie(r.tipo) === g));
  if (!grupos.includes(est.grupo)) est.grupo = (grupos.length > 1 && grupos[0] === 'Calentamiento') ? grupos[1] : grupos[0];

  const selG = document.createElement('select');
  grupos.forEach(g => selG.add(new Option(g, g)));
  selG.value = est.grupo;
  selG.onchange = () => { est.grupo = selG.value; repintar(); };
  const selR = document.createElement('select');
  RANGOS_STATS.forEach(([v, t]) => selR.add(new Option(t, v)));
  selR.value = est.rango;
  selR.onchange = () => { est.rango = selR.value; repintar(); };
  const l1 = crear('label', 'categoria-dia', 'Tipo de serie'); l1.appendChild(selG);
  const l2 = crear('label', 'categoria-dia', 'Fechas'); l2.appendChild(selR);
  zona.append(l1, l2);

  const desde = desdeRango(est.rango);
  const regs = todos.filter(r => grupoSerie(r.tipo) === est.grupo && (!desde || r.fecha >= desde));
  const puntos = puntosStats(regs);
  if (!puntos.length) {
    zona.appendChild(crear('p', 'suave', 'No hay series de este tipo en ese periodo.'));
    return;
  }
  const unidad = regs.some(r => hayValor(r.segundos)) ? 's' : 'reps';
  zona.appendChild(crear('p', 'ej-notas', 'Un punto por día: peso más alto y ' + (unidad === 's' ? 'segundos' : 'repeticiones') + ' más altas de ese día (solo series de ' + est.grupo + ').'));
  zona.appendChild(dibujarGraficaEjercicio(puntos, unidad));

  const pesos = puntos.filter(p => p.peso !== null).map(p => p.peso);
  const vals = puntos.filter(p => p.valor !== null).map(p => p.valor);
  const marcas = crear('div', 'tarjeta-interna');
  marcas.appendChild(crear('p', 'ultimo-titulo', 'Mejores marcas (' + est.grupo + ')'));
  if (pesos.length) {
    const mp = Math.max(...pesos);
    marcas.appendChild(crear('p', 'serie-linea', 'Peso máximo: ' + numBonito(mp) + ' kg (' + fechaBonita(puntos.find(p => p.peso === mp).fecha) + ')'));
  }
  if (vals.length) {
    const mv = Math.max(...vals);
    marcas.appendChild(crear('p', 'serie-linea', (unidad === 's' ? 'Máximo de segundos: ' : 'Máximo de repeticiones: ') + mv + ' (' + fechaBonita(puntos.find(p => p.valor === mv).fecha) + ')'));
  }
  zona.appendChild(marcas);

  const tabla = crear('div', 'tarjeta-interna');
  tabla.appendChild(crear('p', 'ultimo-titulo', 'Valores por día'));
  puntos.slice().reverse().forEach(p => {
    tabla.appendChild(crear('p', 'serie-linea', fechaBonita(p.fecha) + ': ' +
      (p.peso !== null ? numBonito(p.peso) + ' kg' : 'sin peso') + ' · ' +
      (p.valor !== null ? p.valor + (unidad === 's' ? ' s' : ' reps') : '-')));
  });
  zona.appendChild(tabla);
}
function pintarEstadisticasEjercicio() { pintarEstadisticasEn($('estadisticas-ejercicio'), ejercicioAbierto, statsModal); }

function siguienteSerie() {
  return registrosDeEjercicio(ejercicioAbierto.id).filter(r => r.fecha === $('r-fecha').value).length + 1;
}

function abrirEjercicio(ej, desdeDia) {
  ejercicioAbierto = ej;
  ejercicioDesdeDia = !!(desdeDia && diaAbierto);
  editandoRegistroId = null;
  statsModal = { grupo: '', rango: 'todo' };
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

// ---------- PDF del plan (v1.3) ----------
// Documento con el mismo estilo oscuro de la app: cabecera, semanas, días con sus ejercicios y radar final.
function exportarPdfPlan() {
  const p = planAbierto;
  if (!p) return;
  const zona = $('zona-impresion');
  zona.textContent = '';
  zona.className = 'pdf-plan';
  const fechaHoyTxt = fechaBonita(new Date().toLocaleDateString('sv-SE'));

  zona.appendChild(crear('p', 'pdf-marca', 'APP GYM'));
  zona.appendChild(crear('div', 'pdf-titulo', p.nombre));
  zona.appendChild(etiquetas([
    [tipoPlanDe(p), true],
    [p.semanas.length + (p.semanas.length === 1 ? ' semana' : ' semanas'), false],
    [totalDias(p) + (totalDias(p) === 1 ? ' día' : ' días'), false],
    ['Exportado el ' + fechaHoyTxt, false]
  ]));
  if (p.notas) zona.appendChild(crear('p', 'pdf-nota', p.notas));

  p.semanas.forEach((sem, s) => {
    const bloque = crear('section', 'pdf-semana');
    bloque.appendChild(crear('div', 'pdf-semana-titulo', 'Semana ' + (s + 1)));
    if (sem.notas) bloque.appendChild(crear('p', 'pdf-nota', 'Notas de la semana: ' + sem.notas));
    sem.dias.forEach((dia, d) => {
      const tarjeta = crear('div', 'pdf-dia');
      tarjeta.appendChild(crear('div', 'pdf-dia-titulo', 'Día ' + (d + 1) + ' · ' + dia.tipo));
      if (dia.notas) tarjeta.appendChild(crear('p', 'pdf-nota', 'Nota: ' + dia.notas));
      if (!dia.ejercicios.length) {
        tarjeta.appendChild(crear('p', 'pdf-vacio', 'Sin ejercicios.'));
      } else {
        dia.ejercicios.forEach((id, pos) => {
          const ej = ejercicioPorId(id);
          const fila = crear('div', 'pdf-ejercicio');
          fila.appendChild(crear('span', 'pdf-num', String(pos + 1)));
          const texto = crear('div', 'pdf-ej-texto');
          texto.appendChild(crear('p', 'pdf-ej-nombre', ej ? ej.nombre : 'Ejercicio borrado'));
          if (ej) {
            const et = [[ej.grupo, false]];
            if (familiaDe(ej) !== 'Muscular') et.unshift([familiaDe(ej), false]);
            if (ej.carga) et.push([ej.carga, false]);
            const cat = familiaDe(ej) === 'Muscular' ? categoriaDe(dia, id) : '';
            if (cat) et.push([cat, true]);
            texto.appendChild(etiquetas(et));
          }
          fila.appendChild(texto);
          tarjeta.appendChild(fila);
        });
      }
      bloque.appendChild(tarjeta);
    });
    zona.appendChild(bloque);
  });

  // Radar final con el resumen por categorías
  const est = calcularEstadisticasPlan(p);
  const resumen = crear('section', 'pdf-resumen');
  resumen.appendChild(crear('div', 'pdf-semana-titulo', 'Resumen del plan'));
  resumen.appendChild(crear('p', 'pdf-nota', 'Ejercicios musculares por categoría, sumando todos los días del plan.'));
  resumen.appendChild(dibujarRadar(est));
  CATEGORIAS.forEach(c => {
    const pct = est.total ? Math.round(est.conteo[c] * 100 / est.total) : 0;
    resumen.appendChild(crear('p', 'pdf-linea', c + ': ' + est.conteo[c] + ' ejercicio(s) · ' + pct + ' %'));
  });
  if (est.sinCategoria > 0) resumen.appendChild(crear('p', 'pdf-vacio', 'Sin categoría (no cuentan en el radar): ' + est.sinCategoria));
  resumen.appendChild(crear('p', 'pdf-linea', 'Movilidad: ' + est.movilidad + ' ejercicio(s) · Flexibilidad: ' + est.flexibilidad + ' ejercicio(s)'));
  zona.appendChild(resumen);

  const titulo = document.title;
  document.title = 'APP GYM - ' + p.nombre;
  document.body.classList.add('imprimiendo-plan');
  const limpiar = () => {
    document.body.classList.remove('imprimiendo-plan');
    zona.className = '';
    zona.textContent = '';
    document.title = titulo;
    window.removeEventListener('afterprint', limpiar);
  };
  window.addEventListener('afterprint', limpiar);
  setTimeout(() => window.print(), 300);
}
$('btn-pdf-plan').onclick = exportarPdfPlan;

cargar();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
