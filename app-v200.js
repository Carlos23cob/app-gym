// NEMEA v2.0 — Versión estable
window.NEMEA_BUILD='2.0';
const FAMILIAS = ['Muscular', 'Movilidad', 'Flexibilidad'];
const TIPOS_PLAN = ['Muscular', 'Movilidad', 'Flexibilidad'];
// Categorías para el radar (se eligen por ejercicio dentro de cada día, solo en ejercicios musculares)
const CATEGORIAS = ['Pot.-Plio', 'Isométrico', 'Resistencia', 'Hipertrófica', 'Fuerza Máxima'];
const GRUPOS = ['Bíceps','Espalda alta','Espalda dorsal','Pecho','Hombro','Hombro posterior','Trapecios','Tríceps','Gemelo','Sóleo','Cuádriceps','Isquiotibial','Glúteo','Aductores','Abductores','Grupo mixto pierna','Abdominales'];
const ZONAS_MOVILIDAD = ['Pie','Tobillo','Rodilla','Cuádriceps','Isquios','Cadera','Espalda','Hombro','Codo','Cuello','Grupo mixto']; // v1.13
const ZONAS_FLEXIBILIDAD = ['Tobillo','Pie','Gemelos','Cuádriceps','Abductor','Aductor','Glúteo','Piramidal','Espalda','Bíceps','Tríceps','Hombro','Pecho','Cuello']; // v1.14: añadidas Tobillo, Pie y Piramidal
const ZONAS = { 'Muscular': GRUPOS, 'Movilidad': ZONAS_MOVILIDAD, 'Flexibilidad': ZONAS_FLEXIBILIDAD };
const CARGAS = ['Barra','Mancuerna','Máquina','Polea','Peso corporal','Gomas'];

// Tipos de serie de cada familia. El número entre paréntesis es el rango de repeticiones habitual (solo informativo)
const TIPOS_FUERZA = ['Calentamiento','Aproximación','Fuerza máxima (1RM)','Fuerza máxima (3-5 rep.)','RIR 3','RIR 2','RIR 1','RIR 0','Fallo','Drop-set','Resistencia muscular (15-20 rep.)','Isométrica'];
const TIPOS_FLEX = ['Corta (5-10 s)','Media (10-30 s)','Larga (30-60 s)'];
const ACENTOS_CAPACIDAD={'Fuerza':'#ef4444','Resistencia':'#fb923c','Coordinación y agilidad':'#60a5fa','Flexibilidad y movilidad':'#4ade80','Velocidad y potencia':'#facc15'};
let contextoRegistro=null;
function tiposSerieContexto(c) {
  return c?.bloque==='Fuerza'?TIPOS_FUERZA:c?.bloque==='Flexibilidad y movilidad'&&c.tipo==='Flexibilidad'?TIPOS_FLEX:[];
}
function contextoDeRegistro(ej,aparicion) {
  const c=clasificacionDe(ej);
  return {version:1,bloque:c.bloque,tipo:c.bloque==='Fuerza'?aparicion?.tipoObjetivo||null:c.tipo,subtipo:c.subtipo};
}
const TIPOS_EQUIVALENTES={
  'Calent. (8-12)':'Calentamiento','Aprox. (3-5)':'Aproximación','Hpf.RIR.3 (8-12)':'RIR 3','Hpf.RIR.2 (8-12)':'RIR 2','Hpf.RIR.1 (8-12)':'RIR 1','Hpf.RIR.0 (8-12)':'RIR 0','Fuerza Max. (3-5)':'Fuerza máxima (3-5 rep.)','Prueb.F.Max. (1)':'Fuerza máxima (1RM)','Resist. (15-20)':'Resistencia muscular (15-20 rep.)','Isométrico':'Isométrica','Fallo (8-15)':'Fallo'
};
// Nombres antiguos de versiones anteriores -> nombre actual (para no perder los registros ya guardados)
const TIPOS_ANTIGUOS = {
  'Calent.': 'Calent. (8-12)', 'Aprox.': 'Aprox. (3-5)',
  'Hpf.RIR.3': 'Hpf.RIR.3 (8-12)', 'Hpf.RIR.2': 'Hpf.RIR.2 (8-12)',
  'Hpf.RIR.1': 'Hpf.RIR.1 (8-12)', 'Hpf.RIR.0': 'Hpf.RIR.0 (8-12)',
  'Fuerza Max.': 'Fuerza Max. (3-5)', 'Fallo': 'Fallo (8-15)'
};
function tipoActual(t) { return Object.hasOwn(TIPOS_ANTIGUOS,t) ? TIPOS_ANTIGUOS[t] : t; }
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
  pestanas.forEach(x => {x.classList.remove('activa');x.removeAttribute('aria-current');});
  vistas.forEach(v => v.classList.remove('activa'));
  p.classList.add('activa');p.setAttribute('aria-current','page');
  $(p.dataset.vista).classList.add('activa');
  window.scrollTo(0,0);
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
const CAPACIDADES = Object.keys(NEMEA_MODELO.clasificaciones);
const BLOQUES_EJ = CAPACIDADES.filter(b=>b !== 'Resistencia');
const SIN_CLASIFICAR = 'Pendiente de clasificar';
const TODAS_LAS_ZONAS = NEMEA_MODELO.gruposZonas;
rellenar($('filtro-familia'), [...CAPACIDADES,SIN_CLASIFICAR], 'Todas las capacidades');
rellenar($('filtro-grupo'), TODAS_LAS_ZONAS, 'Todos los grupos y zonas');
rellenar($('filtro-carga'), [...NEMEA_MODELO.cargas,'Sin carga'], 'Todas las cargas');
rellenar($('f-familia'), CAPACIDADES);
rellenar($('f-carga'), NEMEA_MODELO.cargas, 'Sin carga');
rellenar($('p-tipo'), CAPACIDADES);
rellenar($('select-bloque-dia'), CAPACIDADES);
rellenarNumeros($('p-semanas'), MAX_SEMANAS);

function quitaTildes(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function fechaBonita(f) { const p = f.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : f; }
function ejercicioPorId(id) { return ejercicios.find(e => e.id === id); }
function familiaDe(e) { return FAMILIAS.includes(e && e.familia) ? e.familia : 'Muscular'; }
function tipoPlanDe(p) { return [...new Set(p.semanas.flatMap(s=>s.dias.flatMap(d=>(d.bloques||[]).map(b=>b.bloque||SIN_CLASIFICAR))))].join(' · ') || 'Sin bloques'; }
function aparicionesDia(d) { return (d.bloques||[]).flatMap(b=>b.apariciones.map(a=>({b,a}))); }
function clasificacionDe(e) {
  try { return NEMEA_MODELO.clasificarFicha(e); }
  catch (_) { return {bloque:null,tipo:null,subtipo:null,pendiente:true,motivo:'Clasificación no válida: revisar ficha'}; }
}
function etiquetasClasificacion(e) {
  const c=clasificacionDe(e);
  return [c.bloque || SIN_CLASIFICAR,c.tipo,c.subtipo,c.pendiente && c.bloque ? 'Pendiente de clasificar' : null].filter(Boolean);
}
function descripcionEj(e) { return [...etiquetasClasificacion(e),e.grupo,e.carga].filter(Boolean).join(' · '); }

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
  return aparicionesDia(dia).map(({b,a})=>{
    const ej=ejercicioPorId(a.ejercicioId);
    return (ej?ej.nombre:a.disciplina||'Ejercicio borrado') + (a.tipoObjetivo?' ('+(a.subtipoObjetivo||a.tipoObjetivo)+')':'');
  });
}
function totalDias(plan) { return plan.semanas.reduce((t, s) => t + s.dias.length, 0); }

async function cargar(propagarError = false) {
  try {
    try { await BD.migrarCatalogo(); $('aviso-migracion').hidden=true; $('btn-nuevo-plan').disabled=false; }
    catch (e) { console.warn('Migración no aplicada:',e); $('aviso-migracion').hidden=false; $('btn-nuevo-plan').disabled=true; }
    ejercicios = await BD.todos();
    registros = await BD.todosRegistros();
    planes = await BD.todosPlanes();
    await cargarDocumentos();

  } catch (err) {
    if (propagarError) throw err;
    alert('No se pudo abrir la base de datos de este navegador.');
    ejercicios = []; registros = []; planes = [];
  }
  pintarLista();
  pintarPlanes();
  if(typeof actualizarRecordsSiVisible==='function')actualizarRecordsSiVisible();
}

// ---------- Ejercicios ----------
function tiposFijos(bloque) {
  const def=NEMEA_MODELO.clasificaciones[bloque];
  return def && def.contexto==='ficha' ? Object.keys(def.tipos) : [];
}
function subtiposFijos(bloque,tipo) {
  return tiposFijos(bloque).includes(tipo) ? NEMEA_MODELO.clasificaciones[bloque].tipos[tipo] : [];
}
function opcionesSelect(el,opciones,primera,valor) {
  rellenar(el,opciones,primera);
  el.value=opciones.includes(valor) ? valor : '';
}
function actualizarFiltros() {
  const bloque=$('filtro-familia').value, tipo=$('filtro-tipo'), sub=$('filtro-subtipo');
  opcionesSelect(tipo,tiposFijos(bloque),'Todos los tipos',tipo.value);
  tipo.hidden=!tipo.options.length || tipo.options.length===1;
  opcionesSelect(sub,subtiposFijos(bloque,tipo.value),'Todos los subtipos',sub.value);
  sub.hidden=sub.options.length===1;
  pintarLista();
}
function pintarLista() {
  const lista=$('lista-ejercicios'); lista.textContent='';
  const texto=quitaTildes($('buscador').value.trim());
  const bloque=$('filtro-familia').value, grupo=$('filtro-grupo').value, carga=$('filtro-carga').value;
  const tipo=$('filtro-tipo').value, subtipo=$('filtro-subtipo').value;
  const visibles=ejercicios.filter(e=>{
    const c=clasificacionDe(e);
    return (!bloque || (bloque===SIN_CLASIFICAR ? c.pendiente : c.bloque===bloque)) &&
      (!grupo || e.grupo===grupo) && (!carga || (carga==='Sin carga'?!e.carga:e.carga===carga)) && (!tipo || c.tipo===tipo) &&
      (!subtipo || c.subtipo===subtipo) && quitaTildes(e.nombre).includes(texto);
  }).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
  const disciplinas=(!bloque || bloque==='Resistencia') && !grupo && !carga && !tipo && !subtipo
    ? NEMEA_MODELO.clasificaciones.Resistencia.disciplinas.filter(n=>quitaTildes(n).includes(texto)) : [];
  disciplinas.forEach(nombre=>{
    const t=crear('div','tarjeta tarjeta-capacidad');aplicarAcento(t,'Resistencia');
    t.append(crear('p','ej-nombre',nombre),etiquetas([['Resistencia',true]]),
      crear('p','suave','Historial y registro de sesiones'));
    const ac=crear('div','acciones'); ac.append(boton('Abrir','principal resistencia-boton',()=>abrirDisciplina(nombre)));t.appendChild(ac);
    lista.appendChild(t);
  });
  visibles.forEach(e=>{
    const t=crear('div','tarjeta tarjeta-capacidad');aplicarAcento(t,clasificacionDe(e).bloque); t.appendChild(crear('p','ej-nombre',e.nombre));
    const et=etiquetasClasificacion(e).map((v,i)=>[v,i===0]);
    if(e.grupo)et.push([e.grupo,false]); if(e.carga)et.push([e.carga,false]);
    t.appendChild(etiquetas(et));
    if(e.notas)t.appendChild(crear('div','ej-notas',e.notas));
    const ac=crear('div','acciones');
    ac.append(boton('Abrir','principal',()=>abrirEjercicio(e,false)),boton('Editar','',()=>abrirFormulario(e)),boton('Borrar','peligro',()=>borrarEjercicio(e)));
    t.appendChild(ac);lista.appendChild(t);
  });
  if(!visibles.length&&!disciplinas.length)lista.appendChild(crear('div','tarjeta suave','No hay ejercicios que coincidan con la búsqueda.'));
}
function ajustarFormularioFamilia(tipoElegido,subtipoElegido) {
  const bloque=$('f-familia').value;
  aplicarAcento($('modal'),bloque);
  const resistencia=bloque==='Resistencia';
  $('f-resistencia-aviso').hidden=!resistencia;
  $('f-guardar').disabled=resistencia;
  const tipos=tiposFijos(bloque);
  opcionesSelect($('f-tipo'),tipos,'Seleccionar tipo',tipoElegido);
  $('f-tipo-label').hidden=!tipos.length;
  const subt= subtiposFijos(bloque,$('f-tipo').value);
  opcionesSelect($('f-subtipo'),subt,'Seleccionar subtipo',subtipoElegido);
  $('f-subtipo-label').hidden=!subt.length;
}
$('f-familia').addEventListener('change',()=>ajustarFormularioFamilia(null,null));
$('f-tipo').addEventListener('change',()=>ajustarFormularioFamilia($('f-tipo').value,null));
function abrirFormulario(ej) {
  editandoId=ej?ej.id:null;
  $('titulo-form').textContent=ej?'Editar ejercicio':'Nuevo ejercicio';
  $('f-nombre').value=ej?ej.nombre:'';
  const c=ej?clasificacionDe(ej):{bloque:'Fuerza',tipo:null,subtipo:null};
  opcionesSelect($('f-familia'),CAPACIDADES,'Seleccionar capacidad',c.bloque);
  ajustarFormularioFamilia(c.tipo,c.subtipo);
  const grupos=[...TODAS_LAS_ZONAS]; if(ej?.grupo&&!grupos.includes(ej.grupo))grupos.push(ej.grupo);
  opcionesSelect($('f-grupo'),grupos,'Sin grupo o zona',ej?.grupo);
  const cargas=[...NEMEA_MODELO.cargas]; if(ej?.carga&&!cargas.includes(ej.carga))cargas.push(ej.carga);
  opcionesSelect($('f-carga'),cargas,'Sin carga',ej?.carga);
  $('f-notas').value=ej?(ej.notas||''):'';
  $('f-pendiente').hidden=!c.pendiente;
  $('f-pendiente').textContent=c.pendiente?c.motivo+'. Puedes completar la clasificación o mantenerla pendiente.':'';
  $('f-confirmar-label').hidden=!(c.pendiente&&c.bloque==='Fuerza');$('f-confirmar').checked=false;
  $('modal').classList.remove('oculto');$('f-nombre').focus();
}
function cerrarFormulario(){$('modal').classList.add('oculto');}
$('btn-nuevo').onclick=()=>abrirFormulario(null);
$('btn-cancelar').onclick=cerrarFormulario;
$('f-ver-disciplinas').onclick=()=>{cerrarFormulario();$('buscador').value='';$('filtro-familia').value='Resistencia';$('filtro-grupo').value='';$('filtro-carga').value='';actualizarFiltros();};
$('formulario').addEventListener('submit',async ev=>{
  ev.preventDefault();
  const nombre=$('f-nombre').value.trim();if(!nombre)return;
  const bloque=$('f-familia').value||null,tipo=$('f-tipo').value||null,subtipo=$('f-subtipo').value||null;
  const anterior=editandoId!==null?ejercicioPorId(editandoId):null;
  const original=anterior?clasificacionDe(anterior):null;
  const conservar=original?.pendiente&&original.bloque===bloque&&original.tipo===tipo&&original.subtipo===subtipo&&!$('f-confirmar').checked;
  if(!conservar&&!NEMEA_MODELO.validarClasificacion(bloque,tipo,subtipo,'ficha')){
    alert('Selecciona una capacidad, tipo y subtipo válidos cuando correspondan.');return;
  }
  if(anterior&&original.bloque!==bloque&&registrosDeEjercicio(anterior.id).length&&
    !confirm('Vas a cambiar la capacidad de este ejercicio. Se conservan las series y sus etiquetas históricas. ¿Continuar?'))return;
  const clasificacion=conservar?original:{version:NEMEA_MODELO.VERSION,bloque,tipo,subtipo,pendiente:false,motivo:null};
  // La familia interna anterior se conserva para el formulario antiguo y los récords.
  const datos={...(anterior||{origenCatalogo:'v1.18'}),nombre,
    familia:anterior?.familia??NEMEA_MODELO.familiaCompatible(bloque,tipo),
    grupo:$('f-grupo').value,carga:$('f-carga').value,notas:$('f-notas').value.trim(),
    clasificacionNemea:clasificacion};
  if(anterior?.origenCatalogo==='v1.18'&&!registrosDeEjercicio(anterior.id).length)
    datos.familia=NEMEA_MODELO.familiaCompatible(bloque,tipo);
  try{await BD.guardar(datos);}catch(e){alert('No se pudo guardar el ejercicio.');return;}
  cerrarFormulario();await cargar();
});

async function borrarEjercicio(e) {
  if (!confirm('¿Borrar el ejercicio "' + e.nombre + '"?\n\nTambién se borrarán sus registros de series y desaparecerá de los entrenamientos. Esta acción no se puede deshacer.')) return;
  await BD.borrar(e.id);
  await BD.borrarRegistrosDeEjercicio(e.id);
  await BD.quitarEjercicioDePlanes(e.id);
  await cargar();
}
$('buscador').addEventListener('input', pintarLista);
$('filtro-familia').addEventListener('change', actualizarFiltros);
$('filtro-tipo').addEventListener('change', actualizarFiltros);
$('filtro-subtipo').addEventListener('change', pintarLista);
$('filtro-grupo').addEventListener('change', pintarLista);
$('filtro-carga').addEventListener('change', pintarLista);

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
      [p.semanas.length + (p.semanas.length === 1 ? ' semana' : ' semanas'), false],
      [totalDias(p) + (totalDias(p) === 1 ? ' día' : ' días'), false]
    ]));
    t.appendChild(indicadoresCapacidades([...new Set(p.semanas.flatMap(s=>s.dias.flatMap(d=>(d.bloques||[]).map(b=>b.bloque||SIN_CLASIFICAR))))]));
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
  $('p-tipo').value = CAPACIDADES[0];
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
      dias.push(viejos[j] || { tipo: TIPOS_DIA[0], notas: '', ejercicios: [], categorias: {}, bloques:[NEMEA_MODELO.bloqueNuevo($('p-tipo').value)] });
    }
    viejos.slice(diasForm[i]).forEach(d => { diasQuitados++; ejerciciosQuitados += d.ejercicios.length; });
    semanas.push({ ...antiguas[i], notas: antiguas[i]?.notas || '', dias });
  }
  antiguas.slice(nSemanas).forEach(s => s.dias.forEach(d => { diasQuitados++; ejerciciosQuitados += d.ejercicios.length; }));

  if (diasQuitados > 0 && !confirm('Se quitarán ' + diasQuitados + ' día(s) y ' + ejerciciosQuitados + ' ejercicio(s) asignados a ellos del plan.\n\nTus ejercicios y registros no se borran.\n\n¿Continuar?')) return;

  const plan = { ...planEditando, nombre, versionPlan:1, notas: $('p-notas').value.trim(), semanas };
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

// ---------- Estadísticas de planificación v1.24 ----------
// Lectura exclusivamente del plan y catálogo. Los bloques son la fuente de verdad.
// No cuentan registros, series, sesiones, notas ni documentos.
function calcularEstadisticasPlan(plan) {
  const definiciones=NEMEA_MODELO.clasificaciones;
  const bloques=Object.fromEntries(CAPACIDADES.map(b=>[b,{
    total:0,sinTipo:0,tipos:Object.fromEntries(Object.entries(definiciones[b].tipos).map(([t,subs])=>[t,{
      total:0,sinSubtipo:0,subtipos:Object.fromEntries(subs.map(s=>[s,0]))
    }]))
  }]));
  let total=0,sinBloque=0;
  for(const sem of plan.semanas) for(const dia of sem.dias) for(const b of dia.bloques||[]) for(const a of b.apariciones){
    total++;
    if(!Object.hasOwn(bloques,b.bloque)){sinBloque++;continue;}
    const datos=bloques[b.bloque];datos.total++;
    let tipo=null,subtipo=null;
    if(b.bloque==='Resistencia'){
      if(definiciones.Resistencia.disciplinas.includes(a.disciplina)){tipo=a.tipoObjetivo;subtipo=a.subtipoObjetivo;}
    }else{
      const ej=ejercicioPorId(a.ejercicioId),c=ej?clasificacionDe(ej):null;
      // Una ficha reclasificada no cambia silenciosamente la capacidad planificada.
      if(c?.bloque===b.bloque){
        if(b.bloque==='Fuerza')tipo=a.tipoObjetivo;
        else {tipo=c.tipo;subtipo=c.subtipo;}
      }
    }
    if(!Object.hasOwn(datos.tipos,tipo)){datos.sinTipo++;continue;}
    const t=datos.tipos[tipo];t.total++;
    if(Object.keys(t.subtipos).length){
      if(Object.hasOwn(t.subtipos,subtipo))t.subtipos[subtipo]++;
      else t.sinSubtipo++;
    }
  }
  return {total,sinBloque,bloques,conteo:Object.fromEntries(CAPACIDADES.map(b=>[b,bloques[b].total]))};
}
function porcentajePlan(n,total){return total?n*100/total:0;}
function textoPorcentajePlan(n,total){return porcentajePlan(n,total).toLocaleString('es-ES',{maximumFractionDigits:1})+' %';}
// Tipos y subtipos son niveles de una misma clasificación, no sumandos independientes.
function filasDistribucionPlan(b){
  const filas=[];
  for(const [tipo,t] of Object.entries(b.tipos)){
    filas.push({nombre:tipo,n:t.total,nivel:0});
    for(const [sub,n] of Object.entries(t.subtipos))filas.push({nombre:sub,n,nivel:1});
    if(t.sinSubtipo)filas.push({nombre:'Subtipo pendiente',n:t.sinSubtipo,nivel:1,pendiente:true});
  }
  if(b.sinTipo)filas.push({nombre:'Tipo u objetivo pendiente',n:b.sinTipo,nivel:0,pendiente:true});
  return filas;
}
const NS_SVG = 'http://www.w3.org/2000/svg';
function elSvg(tag, atributos) {
  const el = document.createElementNS(NS_SVG, tag);
  Object.keys(atributos || {}).forEach(k => el.setAttribute(k, atributos[k]));
  return el;
}
// Como en v1.15, la escala exterior corresponde a la capacidad de mayor recuento.
// Los porcentajes de las tablas conservan el denominador real, no el máximo del radar.
const ETIQUETAS_RADAR_PLAN=[['Fuerza'],['Resistencia'],['Coordinación','y agilidad'],['Flexibilidad','y movilidad'],['Velocidad','y potencia']];
function dibujarRadar(est) {
  const cx=180,cy=130,R=75,n=CAPACIDADES.length;
  const maximo=Math.max(1,...CAPACIDADES.map(c=>est.conteo[c]));
  const punto=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];};
  const puntos=r=>CAPACIDADES.map((_,i)=>punto(i,r).map(v=>v.toFixed(1)).join(',')).join(' ');
  const svg=elSvg('svg',{viewBox:'0 0 360 258',class:'radar radar-plan',role:'img','aria-label':'Radar de planificación de las cinco capacidades. El eje exterior representa la capacidad más frecuente. Los datos exactos están debajo.'});
  for(let i=1;i<=4;i++)svg.append(elSvg('polygon',{points:puntos(R*i/4),fill:'none',stroke:'#3a3a40','stroke-width':'1'}));
  CAPACIDADES.forEach((_,i)=>{const [x,y]=punto(i,R);svg.append(elSvg('line',{x1:cx,y1:cy,x2:x,y2:y,stroke:'#3a3a40'}));});
  if(est.total>est.sinBloque){
    svg.append(elSvg('polygon',{class:'radar-datos',points:CAPACIDADES.map((c,i)=>punto(i,R*est.conteo[c]/maximo).map(v=>v.toFixed(1)).join(',')).join(' '),fill:'rgba(239,68,68,0.35)',stroke:'#ef4444','stroke-width':'2'}));
    CAPACIDADES.forEach((c,i)=>{if(est.conteo[c]){const [x,y]=punto(i,R*est.conteo[c]/maximo);svg.append(elSvg('circle',{cx:x,cy:y,r:3,fill:'#ef4444'}));}});
  }
  const pos=[[180,36,'middle'],[263,105,'start'],[232,218,'start'],[128,218,'end'],[97,99,'end']];
  ETIQUETAS_RADAR_PLAN.forEach((lineas,i)=>{
    const [x,y,ancla]=pos[i],t=elSvg('text',{x,y,'text-anchor':ancla,fill:'#f2f2f3','font-size':'15.5','font-weight':'600'});
    lineas.forEach((l,j)=>{const s=elSvg('tspan',{x,dy:j===0?0:16});s.textContent=l;t.append(s);});svg.append(t);
  });
  return svg;
}
function filaEstadisticaPlan(nombre,n,total,color,nivel=0,pendiente=false){
  const fila=crear('div','plan-stat-fila'+(nivel?' plan-stat-sub':'')+(pendiente?' plan-stat-pendiente':''));
  fila.dataset.nombre=nombre;fila.dataset.cantidad=n;
  fila.style.setProperty('--stat-color',color);
  const linea=crear('div','plan-stat-linea');
  linea.append(crear('span','plan-stat-nombre',nombre),crear('span','plan-stat-numero',n+' · '+textoPorcentajePlan(n,total)));
  const pista=crear('div','plan-stat-pista'),barra=crear('span','plan-stat-barra');
  pista.setAttribute('aria-hidden','true');barra.style.width=porcentajePlan(n,total)+'%';pista.append(barra);
  fila.append(linea,pista);return fila;
}
function pintarEstadisticas() {
  const zona=$('estadisticas-plan');zona.textContent='';
  if(!planAbierto)return;
  const est=calcularEstadisticasPlan(planAbierto);
  zona.append(crear('h4','plan-stat-titulo','Estadísticas del plan'),
    crear('p','suave','Distribución de '+est.total+' apariciones planificadas. No mide la condición física, el tiempo ni la carga.'),
    dibujarRadar(est));
  if(!est.total)zona.append(crear('p','suave','El plan todavía no tiene ejercicios ni disciplinas.'));
  else if(est.total===est.sinBloque)zona.append(crear('p','suave','No hay apariciones con capacidad identificada para dibujar el radar.'));
  else zona.append(crear('p','suave plan-stat-escala','Radar relativo a la capacidad más frecuente. Los porcentajes reales aparecen abajo.'));
  const general=crear('div','plan-stat-general');
  CAPACIDADES.forEach(c=>general.append(filaEstadisticaPlan(c,est.conteo[c],est.total,ACENTOS_CAPACIDAD[c])));
  if(est.sinBloque)general.append(filaEstadisticaPlan('Capacidad pendiente de clasificar',est.sinBloque,est.total,'#9a9aa2',0,true));
  zona.append(general,crear('h4','plan-stat-titulo','Distribución por capacidad'),
    crear('p','suave','Despliega cada capacidad. Los tipos y subtipos usan como base el total de esa capacidad; los subtipos forman parte de su tipo.'));
  for(const c of CAPACIDADES){
    const b=est.bloques[c],detalle=crear('details','plan-stat-detalle');detalle.dataset.capacidad=c;
    detalle.style.setProperty('--stat-color',ACENTOS_CAPACIDAD[c]);
    const resumen=crear('summary','plan-stat-resumen');resumen.append(crear('span','',c),crear('span','plan-stat-numero',b.total+' apar.'));
    detalle.append(resumen);
    if(!b.total)detalle.append(crear('p','suave','Sin apariciones en esta capacidad.'));
    filasDistribucionPlan(b).forEach(f=>detalle.append(filaEstadisticaPlan(f.nombre,f.n,b.total,f.pendiente?'#9a9aa2':ACENTOS_CAPACIDAD[c],f.nivel,f.pendiente)));
    zona.append(detalle);
  }
  zona.append(crear('p','suave plan-stat-escala','Porcentajes redondeados a un decimal; por redondeo las sumas pueden variar ligeramente.'));
}

// ---------- Ver un plan ----------
function abrirPlan(p) {
  if(p.versionPlan!==1){alert('No se pudo adaptar este plan. Exporta una copia JSON antes de continuar.');return;}
  planAbierto = p;
  pintarPlan();
  $('modal-plan').classList.remove('oculto');$('modal-plan').scrollTop=0;
}

function pintarPlan() {
  const p = planAbierto;
  $('titulo-plan').textContent = p.nombre;
  pintarAdjuntos($('pdf-plan-adjuntos'),p,{planId:p.id});
  $('info-plan').textContent = tipoPlanDe(p) + ' · ' + p.semanas.length + ' semana(s) · ' + totalDias(p) + ' día(s)' + (p.notas ? ' · ' + p.notas : '');
  const zona = $('contenido-plan');
  zona.textContent = '';
  p.semanas.forEach((sem, s) => {
    zona.appendChild(crear('h3', 'titulo-semana', 'Semana ' + (s + 1)));
    const dupSem=boton('Duplicar semana','',async()=>{if(!confirm('¿Duplicar esta semana con sus días, bloques y enlaces PDF?'))return;planAbierto.semanas.splice(s+1,0,structuredClone(sem));await guardarPlanActual(true);});dupSem.disabled=p.semanas.length>=MAX_SEMANAS;zona.appendChild(dupSem);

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
      t.appendChild(indicadoresCapacidades((dia.bloques||[]).map(b=>b.bloque||SIN_CLASIFICAR)));
      t.appendChild(crear('p', 'ej-notas', aparicionesDia(dia).length
        ? nombresDia(dia).join(' · ')
        : 'Sin ejercicios todavía.'));
      const ac = crear('div', 'acciones');
      ac.appendChild(boton('Abrir día', 'principal', () => abrirDia(s, d)));
      const dupDia=boton('Duplicar día','',async()=>{if(!confirm('¿Duplicar el día y sus enlaces PDF?'))return;planAbierto.semanas[s].dias.splice(d+1,0,structuredClone(dia));await guardarPlanActual(true);});dupDia.disabled=sem.dias.length>=MAX_DIAS;ac.appendChild(dupDia);
      t.appendChild(ac);
      zona.appendChild(t);
    });
  });
  pintarEstadisticas();
}

async function guardarPlanActual(repintar) {
  await BD.guardarPlan(planAbierto);
  planes = await BD.todosPlanes();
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
  if (!confirm('¿Borrar el entrenamiento "' + planAbierto.nombre + '" con todas sus semanas y días?\n\nNo se borrarán los ejercicios, sus registros ni los PDF adjuntos de la biblioteca. Esta acción no se puede deshacer.')) return;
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
  pintarEjerciciosDia();
  $('modal-dia').classList.remove('oculto');$('modal-dia').scrollTop=0;
}

$('dia-notas').addEventListener('change', async () => {
  if (!diaAbierto) return;
  diaActual().notas = $('dia-notas').value.trim();
  await guardarPlanActual(false);
});

function esfuerzoTexto(r) {
  const datos=[], decimal=v=>String(v).replace('.',',');
  if(hayValor(r.peso)) datos.push(decimal(r.peso)+' kg');
  if(hayValor(r.reps)) datos.push((r.repsTexto||decimal(r.reps))+' reps');
  if(hayValor(r.segundos)) datos.push(decimal(r.segundos)+' s');
  if(hayValor(r.metros)) datos.push(decimal(r.metros)+' m');
  return datos.join(' · ') || 'Sin mediciones';
}
function clasificacionSerie(r) {
  const c=r.clasificacionEjecucion;
  if(!c) return '';
  return [c.bloque,c.tipo,c.subtipo].filter(Boolean).join(' · ');
}
function resumenUltimo(id) {
  const del=registrosDeEjercicio(id);
  if(!del.length)return 'Sin registros todavía.';
  const fecha=del.map(r=>r.fecha).sort().reverse()[0];
  const series=del.filter(r=>r.fecha===fecha).sort((a,b)=>a.serie-b.serie);
  return 'Último ('+fechaBonita(fecha)+'): '+series.map(textoSerie).join(' · ');
}

function pintarEjerciciosDia() {
  const zona=$('lista-ejercicios-dia'); zona.textContent='';
  const bloques=diaActual().bloques;
  if(!bloques.length) zona.appendChild(crear('p','suave','Añade un bloque para organizar este día.'));
  const colores=ACENTOS_CAPACIDAD;
  const mover=(arr,i,c)=>{const j=i+c;if(j>=0&&j<arr.length)[arr[i],arr[j]]=[arr[j],arr[i]];};
  const accionesOrden=(arr,i,borrar)=> {
    const ac=crear('div','acciones');
    const up=boton('↑','',async()=>{mover(arr,i,-1);await guardarYPintarDia();});
    const down=boton('↓','',async()=>{mover(arr,i,1);await guardarYPintarDia();});
    up.disabled=i===0; down.disabled=i===arr.length-1;
    ac.append(up,down,boton('Quitar','peligro',borrar));return ac;
  };
  bloques.forEach((b,bi)=>{
    const tarjeta=crear('details','tarjeta-interna bloque-dia');
    tarjeta.open=true;
    aplicarAcento(tarjeta,b.bloque);
    const resumen=crear('summary','ultimo-titulo',b.bloque||SIN_CLASIFICAR);
    const titulo=()=>{resumen.textContent='';const cab=crear('span','bloque-cabecera');cab.append(iconoCapacidad(b.bloque),crear('span','', (b.bloque||SIN_CLASIFICAR)+(b.nombre?' · '+b.nombre:'')));resumen.append(cab,crear('span','bloque-meta',b.apariciones.length+' elemento(s)'));};titulo();
    tarjeta.appendChild(resumen);
    for(const [k,label] of [['nombre','Nombre del bloque (opcional)'],['notas','Notas del bloque (opcional)']]){
      const l=crear('label','',label), input=document.createElement(k==='nombre'?'input':'textarea');
      input.value=b[k];input.onchange=async()=>{b[k]=input.value.trim();titulo();try{await guardarPlanActual(false);}catch(e){alert('No se pudo guardar el cambio.');}};l.appendChild(input);tarjeta.appendChild(l);
    }
    tarjeta.appendChild(accionesOrden(bloques,bi,async()=>{
      if(confirm('¿Quitar este bloque y sus elementos del plan? No se borrarán ejercicios, registros ni archivos PDF.')){bloques.splice(bi,1);await guardarYPintarDia();}
    }));
    tarjeta.appendChild(boton('Duplicar bloque','',async()=>{if(!confirm('¿Duplicar este bloque con sus enlaces PDF?'))return;bloques.splice(bi+1,0,structuredClone(b));await guardarYPintarDia();}));
    const adj=crear('div','pdf-adjuntos');pintarAdjuntos(adj,b,{planId:planAbierto.id,s:diaAbierto.s,d:diaAbierto.d,b:bi});tarjeta.appendChild(adj);
    b.apariciones.forEach((a,i)=>{
      const id=a.ejercicioId,ej=ejercicioPorId(id),fila=crear('div','tarjeta-interna');
      fila.appendChild(crear('p','ultimo-titulo',(i+1)+'. '+(ej?ej.nombre:a.disciplina||'Ejercicio borrado')));
      if(a.categoriaOriginal && a.pendiente) fila.appendChild(crear('p','suave','Categoría histórica: '+a.categoriaOriginal));
      if(ej){
        fila.appendChild(crear('p','ej-notas',descripcionEj(ej)));
        if(clasificacionDe(ej).bloque!==b.bloque) fila.appendChild(crear('p','mensaje','La clasificación de la ficha ha cambiado; revisa este bloque.'));
        if(b.bloque==='Fuerza'){
          const l=crear('label','categoria-dia','Objetivo de fuerza'),sel=document.createElement('select');
          rellenar(sel,Object.keys(NEMEA_MODELO.clasificaciones.Fuerza.tipos),'Sin objetivo');
          sel.value=a.tipoObjetivo||'';
          sel.onchange=async()=>{const x=diaActual().bloques[bi].apariciones[i];x.tipoObjetivo=sel.value||null;if(x.categoriaOriginal!==null && !Object.hasOwn(x,'categoriaHistorica'))x.categoriaHistorica=x.categoriaOriginal;x.categoriaOriginal=null;x.pendiente=clasificacionDe(ej).pendiente;await guardarYPintarDia();};
          l.appendChild(sel);fila.appendChild(l);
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
      reg.append(boton('Registrar series', 'principal', () => abrirEjercicio(ej, true, b.bloque===clasificacionDe(ej).bloque?a:null)), btnGraf);
      fila.appendChild(reg);
      zonaGraf.style.display = sd.abierto ? '' : 'none';
      if (sd.abierto) pintarEstadisticasEn(zonaGraf, ej, sd);
      fila.appendChild(zonaGraf);
      } else if(a.disciplina){
        const def=NEMEA_MODELO.clasificaciones.Resistencia;
        const l=crear('label','','Objetivo de resistencia'),sel=document.createElement('select');
        const opciones=Object.entries(def.tipos).flatMap(([t,subs])=>subs.map(sub=>[t,sub]));
        opciones.forEach(([t,sub],j)=>sel.add(new Option(t+' · '+sub,String(j))));
        sel.value=String(opciones.findIndex(([t,sub])=>t===a.tipoObjetivo&&sub===a.subtipoObjetivo));
        sel.onchange=async()=>{const x=diaActual().bloques[bi].apariciones[i];[x.tipoObjetivo,x.subtipoObjetivo]=opciones[Number(sel.value)];await guardarYPintarDia();};
        l.appendChild(sel);fila.appendChild(l);
        fila.appendChild(boton('Registrar sesión','principal ancho resistencia-boton',()=>abrirDisciplina(a.disciplina,a.tipoObjetivo,a.subtipoObjetivo,true)));
      }
      fila.appendChild(accionesOrden(b.apariciones,i,async()=>{if(confirm('¿Quitar este elemento del bloque?')){b.apariciones.splice(i,1);await guardarYPintarDia();}}));
      tarjeta.appendChild(fila);
    });
    if(CAPACIDADES.includes(b.bloque)){
      const sel=document.createElement('select'),l=crear('label','',b.bloque==='Resistencia'?'Disciplina':'Ejercicio de '+b.bloque);
      l.appendChild(sel);tarjeta.appendChild(l);
      if(b.bloque==='Resistencia'){
        rellenar(sel,NEMEA_MODELO.clasificaciones.Resistencia.disciplinas);
        const tipos=Object.entries(NEMEA_MODELO.clasificaciones.Resistencia.tipos).flatMap(([t,subs])=>subs.map(sub=>[t,sub]));
        const obj=document.createElement('select'),lo=crear('label','','Objetivo de resistencia');
        tipos.forEach(([t,sub],j)=>obj.add(new Option(t+' · '+sub,String(j))));lo.appendChild(obj);tarjeta.appendChild(lo);
        tarjeta.appendChild(boton('Añadir disciplina','principal ancho',async()=>{
          const [tipoObjetivo,subtipoObjetivo]=tipos[Number(obj.value)];
          b.apariciones.push({disciplina:sel.value,tipoObjetivo,subtipoObjetivo,categoriaOriginal:null,pendiente:false});await guardarYPintarDia();
        }));
      }else{
        const disponibles=ejercicios.filter(e=>clasificacionDe(e).bloque===b.bloque).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
        disponibles.forEach(e=>sel.add(new Option(e.nombre,String(e.id))));
        if(!disponibles.length)sel.add(new Option('No hay ejercicios de esta capacidad',''));
        const add=boton('Añadir ejercicio','principal ancho',async()=>{
          const e=ejercicioPorId(Number(sel.value));if(!e||clasificacionDe(e).bloque!==b.bloque)return;
          b.apariciones.push({ejercicioId:e.id,tipoObjetivo:null,subtipoObjetivo:null,categoriaOriginal:null,pendiente:clasificacionDe(e).pendiente});await guardarYPintarDia();
        });add.disabled=!disponibles.length;tarjeta.appendChild(add);
      }
    }
    zona.appendChild(tarjeta);
  });
}
async function guardarYPintarDia(){
  NEMEA_MODELO.sincronizarDia(diaActual());
  try{await guardarPlanActual(false);}catch(e){alert('No se pudo guardar el cambio. Vuelve a abrir NEMEA.');return;}
  pintarEjerciciosDia();
}
$('btn-anadir-bloque').onclick=async()=>{
  diaActual().bloques.push(NEMEA_MODELO.bloqueNuevo($('select-bloque-dia').value));await guardarYPintarDia();
};

$('btn-cerrar-dia').onclick = () => {
  $('modal-dia').classList.add('oculto');
  diaAbierto = null;
  pintarPlan();
};

// ---------- Ficha del ejercicio y registros ----------
function registrosDeEjercicio(id) { return registros.filter(r => r.ejercicioId === id); }
function textoSerie(r) {
  return ['Serie '+r.serie+': '+esfuerzoTexto(r),r.tipo,clasificacionSerie(r),r.notas].filter(Boolean).join(' · ');
}
function ajustarCamposRegistro(c, historico) {
  const tipos=tiposSerieContexto(c);
  const sel=$('r-tipo');
  rellenar(sel,tipos, 'Sin tipo de serie');
  // Un histórico nunca pierde su etiqueta, aunque ya no esté en el catálogo.
  if(historico && !tipos.includes(historico)) sel.add(new Option(historico+' (histórico)',historico));
  sel.value=historico||'';
  if(!tipos.includes(sel.value) && !historico) sel.value='';
  $('r-tipo-label').hidden=!tipos.length&&!historico;
  $('modal-ejercicio').style.setProperty('--acento-serie',ACENTOS_CAPACIDAD[c?.bloque]||'#ef4444');
}
function limpiarMediciones(){
  for(const id of ['r-peso','r-reps','r-seg','r-metros','r-notas']) $(id).value='';
}
function tipoCompatiblePrecarga(r,c) {
  const lista=tiposSerieContexto(c),tipo=tipoActual(r.tipo);
  if(r.clasificacionEjecucion && r.clasificacionEjecucion.bloque!==c.bloque)return null;
  if(!r.clasificacionEjecucion && tipo==='Calentamiento')return null; // etiqueta histórica de movilidad
  const equivalente=TIPOS_EQUIVALENTES[tipo]||tipo;
  return lista.includes(equivalente)?equivalente:null;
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


// ---------- Estadísticas del ejercicio ----------
const RANGOS_STATS = [['todo','Todo el historial'],['30','Últimos 30 días'],['90','Últimos 3 meses'],['180','Últimos 6 meses'],['365','Último año']];
let statsModal = { grupo: '', rango: 'todo' };   // filtros de la ficha del ejercicio
const statsDia = {};                              // filtros de las gráficas dentro de un día del plan (por ejercicio)
function grupoSerie(tipo, r) {
  const t = tipoActual(tipo || '');
  if(t==='Calentamiento' && r?.clasificacionEjecucion?.bloque==='Fuerza') return 'Calentamiento';
  if(t==='Aproximación') return 'Fuerza máxima';
  if(/^RIR [0-3]$/.test(t)) return 'Hipertrofia';
  if(t==='Fuerza máxima (1RM)' || t==='Fuerza máxima (3-5 rep.)') return 'Fuerza máxima';
  if(TIPOS_FLEX.includes(t)) return 'Flexibilidad';
  if(!t && r?.clasificacionEjecucion) {
    const c=r.clasificacionEjecucion;
    if(c.bloque==='Flexibilidad y movilidad') return c.tipo==='Flexibilidad'?'Flexibilidad':'Movilidad';
    // Sin tipo de serie: no deducir récord de potencia/pliometría.
  }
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
function puntosStats(regs, unidad="reps") {
  const porFecha = {};
  regs.forEach(r => {
    const p = porFecha[r.fecha] || (porFecha[r.fecha] = { fecha: r.fecha, peso: null, valor: null });
    if (hayValor(r.peso) && (p.peso === null || r.peso > p.peso)) p.peso = Number(r.peso);
    const v = r[unidad==="s"?"segundos":unidad==="m"?"metros":"reps"];
    if (hayValor(v) && (p.valor === null || v > p.valor)) p.valor = Number(v);
  });
  return Object.values(porFecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

function unidadesStats(regs){const u=['reps','s','m'].filter(k=>regs.some(r=>hayValor(r[k==='s'?'segundos':k==='m'?'metros':'reps'])));return u.length?u:['reps'];}
function nombreUnidad(u){return u==='s'?'Segundos':u==='m'?'Metros':'Repeticiones';}
function dibujarGraficaEjercicio(puntos, unidad, acento='#ef4444') {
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
      const t = elSvg('text', { x: ml - 5, y: y + 4, 'text-anchor': 'end', fill: acento, 'font-size': '10' });
      t.textContent = numBonito(ePeso.max - (ePeso.max - ePeso.min) * i / 4);
      svg.appendChild(t);
    }
    if (eVal) {
      const t = elSvg('text', { x: W - mr + 5, y: y + 4, 'text-anchor': 'start', fill: '#f2f2f3', 'font-size': '10' });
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
  linea('peso', ePeso, acento);
  linea('valor', eVal, '#f2f2f3');
  const etiquetaX = (i, ancla) => {
    const t = elSvg('text', { x: xDe(i), y: H - mb + 16, 'text-anchor': ancla, fill: '#9a9aa2', 'font-size': '10' });
    const f = puntos[i].fecha.split('-');
    t.textContent = f[2] + '/' + f[1] + '/' + f[0].slice(2);
    svg.appendChild(t);
  };
  if (puntos.length === 1) etiquetaX(0, 'middle');
  else { etiquetaX(0, 'start'); etiquetaX(puntos.length - 1, 'end'); }
  const lp = elSvg('text', { x: ml, y: 12, 'text-anchor': 'start', fill: acento, 'font-size': '11' });
  lp.textContent = '● Peso (kg)';
  const lv = elSvg('text', { x: W - mr, y: 12, 'text-anchor': 'end', fill: '#f2f2f3', 'font-size': '11' });
  lv.textContent = '● ' + nombreUnidad(unidad);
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
  const grupos = ORDEN_GRUPOS_SERIE.filter(g => todos.some(r => grupoSerie(r.tipo,r) === g));
  if (!grupos.includes(est.grupo)) est.grupo = (grupos.length > 1 && grupos[0] === 'Calentamiento') ? grupos[1] : grupos[0];

  const selG = document.createElement('select');
  grupos.forEach(g => selG.add(new Option(nombreGrupoSerie(g), g)));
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
  const regs = todos.filter(r => grupoSerie(r.tipo,r) === est.grupo && (!desde || r.fecha >= desde));
  if (!regs.length) zona.appendChild(crear('p','suave','No hay series de este tipo en ese periodo.'));
  else {
    const unidades=unidadesStats(regs);
    zona.appendChild(crear('p','ej-notas','Máximos diarios de peso y de cada unidad registrada.'));
    unidades.forEach(u=>zona.appendChild(dibujarGraficaEjercicio(puntosStats(regs,u),u,ACENTOS_CAPACIDAD[clasificacionDe(ej).bloque])));
  }
  // Mejores marcas = RÉCORDS (mismo cálculo que la pestaña Récords; usa todo el historial del ejercicio)
  const marcas = crear('div', 'tarjeta-interna');
  marcas.appendChild(crear('p', 'ultimo-titulo', 'Récords (' + nombreGrupoSerie(est.grupo) + ') · Todo el historial'));
  const lineasRec = (typeof lineasRecordsGrupo === 'function') ? lineasRecordsGrupo(todos, est.grupo) : [];
  if (lineasRec.length) lineasRec.forEach(l => marcas.appendChild(crear('p', 'serie-linea', l)));
  else marcas.appendChild(crear('p', 'suave', 'Este tipo de serie no cuenta para récords, o todavía no tiene series con peso.'));
  zona.appendChild(marcas);
  if(!regs.length)return;

  const tabla = crear('div', 'tarjeta-interna');
  tabla.appendChild(crear('p', 'ultimo-titulo', 'Valores por día'));
  const fechas=[...new Set(regs.map(r=>r.fecha))].sort().reverse();
  fechas.forEach(f=>{const del=regs.filter(r=>r.fecha===f);
    const max=k=>{const datos=del.filter(r=>hayValor(r[k])).map(r=>r[k]);return datos.length?Math.max(...datos):null;};
    tabla.appendChild(crear('p','serie-linea',fechaBonita(f)+': '+esfuerzoTexto({peso:max('peso'),reps:max('reps'),segundos:max('segundos'),metros:max('metros')})));
  });
  zona.appendChild(tabla);
}
function pintarEstadisticasEjercicio() { pintarEstadisticasEn($('estadisticas-ejercicio'), ejercicioAbierto, statsModal); }

function siguienteSerie() {
  return registrosDeEjercicio(ejercicioAbierto.id).filter(r => r.fecha === $('r-fecha').value).length + 1;
}

// Última serie guardada de un ejercicio. Si ya hay series en la fecha del formulario (hoy), se usa la última de ese día;
// si no, la última serie guardada de cualquier fecha.
function ultimaSerieDe(ejercicioId, fechaForm) {
  const todas = registrosDeEjercicio(ejercicioId);
  if (!todas.length) return null;
  const delDia = todas.filter(r => r.fecha === fechaForm);
  let lista = delDia;
  if (!lista.length) {
    const ultimaFecha = todas.map(r => r.fecha).sort().reverse()[0];
    lista = todas.filter(r => r.fecha === ultimaFecha);
  }
  return lista.slice().sort((a, b) => (a.serie - b.serie) || ((a.id || 0) - (b.id || 0))).pop();
}
// Rellena el formulario con los datos de la última serie (tipo, peso y repeticiones o segundos). Las notas no se copian.
function precargarUltima() {
  if (!ejercicioAbierto || editandoRegistroId !== null) return null;
  const r = ultimaSerieDe(ejercicioAbierto.id, $('r-fecha').value);
  if (!r) return null;
  const tipo = tipoCompatiblePrecarga(r,contextoRegistro);
  if(tipo) $('r-tipo').value=tipo;
  $('r-peso').value = hayValor(r.peso) ? r.peso : '';
  $('r-reps').value = r.repsTexto ? r.repsTexto : (hayValor(r.reps) ? r.reps : '');
  $('r-seg').value = hayValor(r.segundos) ? r.segundos : '';
  $('r-metros').value = hayValor(r.metros) ? r.metros : '';
  $('r-notas').value = '';
  return r;
}

function abrirEjercicio(ej, desdeDia, aparicion=null) {
  ejercicioAbierto = ej;
  ejercicioDesdeDia = !!(desdeDia && diaAbierto);
  editandoRegistroId = null;
  statsModal = { grupo: '', rango: 'todo' };
  contextoRegistro=contextoDeRegistro(ej,aparicion);
  $('titulo-ejercicio').textContent = ej.nombre;
  const contexto = ejercicioDesdeDia ? planAbierto.nombre + ' · ' + etiquetaDia() + ' · ' : '';
  $('info-ejercicio').textContent = contexto + descripcionEj(ej) + (contextoRegistro.bloque==='Fuerza'&&contextoRegistro.tipo?' · Objetivo: '+contextoRegistro.tipo:'') + (ej.notas ? ' · ' + ej.notas : '');
  ajustarCamposRegistro(contextoRegistro);
  $('r-fecha').value = new Date().toLocaleDateString('sv-SE');
  limpiarMediciones();
  $('mensaje-registro').textContent = '';
  $('btn-guardar-registro').textContent = 'Guardar serie';
  $('btn-cerrar-ejercicio').textContent = ejercicioDesdeDia ? 'Volver al día' : 'Cerrar';
  $('r-serie').value = siguienteSerie();
  if (precargarUltima()) $('mensaje-registro').textContent = 'Campos rellenados con tu última serie. Cambia lo que haga falta y guarda.';
  pintarUltimoRegistro();
  pintarHistorial();
  $('registro-pendiente').hidden=!!contextoRegistro.bloque;
  $('titulo-registro').hidden=!contextoRegistro.bloque;
  $('formulario-registro').hidden=!contextoRegistro.bloque;
  $('modal-ejercicio').classList.remove('oculto');$('modal-ejercicio').scrollTop=0;
}

$('btn-cerrar-ejercicio').onclick = () => {
  $('modal-ejercicio').classList.add('oculto');
  ejercicioAbierto = null; contextoRegistro=null;
  editandoRegistroId = null;
  if (ejercicioDesdeDia && diaAbierto) pintarEjerciciosDia();
  else cargar();
  ejercicioDesdeDia = false;
};

$('r-fecha').addEventListener('change', () => {
  if (ejercicioAbierto && editandoRegistroId === null) { $('r-serie').value = siguienteSerie(); limpiarMediciones(); ajustarCamposRegistro(contextoRegistro);precargarUltima(); }
});

$('formulario-registro').addEventListener('submit', async ev => {
  ev.preventDefault();
  if(!ejercicioAbierto || (!contextoRegistro?.bloque && editandoRegistroId===null)) return;
  const error=txt=>{$('mensaje-registro').textContent=txt;$('mensaje-registro').className='mensaje error';};
  const repsTexto=$('r-reps').value.trim();
  const nums=(repsTexto.match(/\d+(?:[.,]\d+)?/g)||[]).map(n=>Number(n.replace(',','.')));
  if(repsTexto&&(!nums.length||nums.some(n=>!Number.isFinite(n))||/(^|[\s/+])[-−]\d/.test(repsTexto)))return error('Repeticiones no válidas. Escribe un número no negativo o texto como 12-16.');
  const numero=id=>$(id).value.trim()===''?null:Number($(id).value);
  const reps=repsTexto?nums.reduce((a,b)=>Math.min(a,b),Infinity):null;
  const peso=numero('r-peso'),segundos=numero('r-seg'),metros=numero('r-metros');
  const valores=[peso,reps,segundos,metros];
  if(valores.every(v=>v===null))return error('Introduce al menos una medición: kg, repeticiones, segundos o metros.');
  if(valores.some(v=>v!==null&&(!Number.isFinite(v)||v<0)))return error('Las mediciones deben ser números no negativos.');
  const anterior=editandoRegistroId===null?null:registros.find(r=>r.id===editandoRegistroId);
  const registro={...(anterior||{}),ejercicioId:ejercicioAbierto.id,fecha:$('r-fecha').value,serie:Number($('r-serie').value),
    peso,reps,segundos,metros,tipo:$('r-tipo').value||null,notas:$('r-notas').value.trim()};
  delete registro.repsTexto;
  if(repsTexto&&!/^\d+$/.test(repsTexto))registro.repsTexto=repsTexto;
  if(anterior && repsTexto===(anterior.repsTexto || (hayValor(anterior.reps)?String(anterior.reps):''))){
    registro.reps=anterior.reps;
    if(Object.hasOwn(anterior,'repsTexto'))registro.repsTexto=anterior.repsTexto;
  }
  if(!anterior) registro.clasificacionEjecucion=structuredClone(contextoRegistro);
  // Un histórico sin contexto no se reclasifica al editar mediciones.
  if(anterior && anterior.tipo!==registro.tipo && !anterior.clasificacionEjecucion) {
    registro.tipoHistoricoOriginal=anterior.tipoHistoricoOriginal??anterior.tipo;
    if(registro.tipo==='Calentamiento'&&contextoRegistro.bloque==='Fuerza')registro.clasificacionEjecucion={...contextoRegistro,tipo:null,subtipo:null};
  }
  // Récords: se guardan los de antes para comparar (solo al añadir una serie nueva)
  const recordsAntes = (editandoRegistroId === null && typeof calcularRecordsEjercicio === 'function')
    ? calcularRecordsEjercicio(registrosDeEjercicio(ejercicioAbierto.id)) : null;
  $('btn-guardar-registro').disabled=true;
  try { await BD.guardarRegistro(registro); } catch (err) {
    $('btn-guardar-registro').disabled=false;
    $('mensaje-registro').textContent = 'No se pudo guardar la serie.';
    $('mensaje-registro').className = 'mensaje error';
    return;
  }
  editandoRegistroId = null;
  $('btn-guardar-registro').disabled=false;
  $('btn-guardar-registro').textContent = 'Guardar serie';
  $('mensaje-registro').textContent = 'Serie guardada.';
  $('mensaje-registro').className = 'mensaje';
  registros = await BD.todosRegistros();
  // Aviso si esta serie supera un récord anterior
  if (recordsAntes) {
    const aviso = textoRecordSuperado(recordsAntes, calcularRecordsEjercicio(registrosDeEjercicio(ejercicioAbierto.id)), grupoSerie(registro.tipo,registro));
    if (aviso) {
      $('mensaje-registro').textContent = 'Serie guardada.\n' + aviso;
      $('mensaje-registro').className = 'mensaje record';
    }
  }
  pintarUltimoRegistro();
  pintarHistorial();
  actualizarRecordsSiVisible();
  limpiarMediciones();
  ajustarCamposRegistro(contextoRegistro);
  $('r-serie').value = siguienteSerie();
  precargarUltima();
  $('formulario-registro').hidden=!contextoRegistro.bloque;
});

function editarRegistro(r) {
  $('formulario-registro').hidden=false;
  editandoRegistroId = r.id;
  const c=r.clasificacionEjecucion||contextoRegistro;
  ajustarCamposRegistro(c,r.tipo);
  $('r-fecha').value = r.fecha;
  $('r-serie').value = r.serie;
  $('r-tipo').value = r.tipo||'';
  $('r-peso').value = r.peso === null || r.peso === undefined ? '' : r.peso;
  $('r-reps').value = r.repsTexto ? r.repsTexto : (r.reps === null || r.reps === undefined ? '' : r.reps);
  $('r-seg').value = r.segundos === null || r.segundos === undefined ? '' : r.segundos;
  $('r-metros').value = hayValor(r.metros)?r.metros:'';
  $('r-notas').value = r.notas || '';
  $('btn-guardar-registro').textContent = 'Guardar cambios';
  $('mensaje-registro').textContent = 'Editando la serie ' + r.serie + ' del ' + fechaBonita(r.fecha) + '.' + (r.clasificacionEjecucion?' · '+clasificacionSerie(r):' · Registro histórico sin contexto nuevo.');
  $('mensaje-registro').className = 'mensaje';
  $('formulario-registro').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function borrarRegistro(r) {
  if (!confirm('¿Borrar la serie ' + r.serie + ' del ' + fechaBonita(r.fecha) + '?\n\nEsta acción no se puede deshacer.')) return;
  await BD.borrarRegistro(r.id);
  registros = await BD.todosRegistros();
  if(editandoRegistroId===r.id){editandoRegistroId=null;limpiarMediciones();ajustarCamposRegistro(contextoRegistro);$('btn-guardar-registro').textContent='Guardar serie';$('mensaje-registro').textContent='Serie borrada.';$('r-serie').value=siguienteSerie();precargarUltima();$('formulario-registro').hidden=!contextoRegistro.bloque;}
  pintarUltimoRegistro();
  pintarHistorial();
  actualizarRecordsSiVisible();
}

// ---------- Motor de PDF propio ----------
// Crea el archivo PDF directamente (sin ventana de imprimir), así funciona en cualquier navegador.
const PDF_ANCHO_N = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const PDF_ANCHO_B = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const PDF_ESPECIALES = { '–': 0x96, '—': 0x97, '…': 0x85, '€': 0x80, '’': 0x27, '‘': 0x27, '“': 0x22, '”': 0x22, '●': 0x95, '•': 0x95 };
// Silueta del león (imagen de 1 bit) para la cabecera de los PDF
const PDF_LEON = { w: 135, h: 170, hex: 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFDFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF1FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFE3FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFC7FE3FFFFFFFFFFFFFFFFFFFFFFFFFFFFF87F80000003FFFFFFFFFFFFFFFFFFFFFFF0FF0000000FFFFFFFFFFFFFFFFFFFFFFFE1FC000000FFFFFFFFFFFFFFFFFFFFFFFFC1F000000FFFFFFFFFFFFFFFFFFFFFFFFF83C000007FFFFC7FFFFFFFFFFFFFFFFFFF07800007FC0001FFFFFFFFFFFFFFFFFFFC0E00007FC0001FFFFFFFFFFFFFFFFFFFF80C0003FC0001FFFFFFFFFFFFFFFFFFFFF01C003FE0000FFFFFFFFFFFFFFFFFFFFFE038007E0000FFFFFFFFFFFFFFFFFFFFFFC03000FC000FFC00FFFFFFFFFFFFFFFFFB807000F000FC000007FFFFFFFFFFFFFFF300E001F802000000003FFFFFFFFFFFFFF300E003FF000000000007FFFFFFFFFFFFE701C007FFE000000000FFFFFFFFFFFFFFE7038007C7F80000000FFFFFFFFFFFFFFFC703800F80FC000000FFFFFFFFFFFFFFFFC707011F001C00001FFFFFFFFFFFFFFFFF860F033C000E0001FDFFFFFFFFFFFFFFFF060E0F38000E003FE07FFFFFFFFFFFFFFF061E1E70000E03FF000FFFFFFFFFFFFFFF863C3EE0200E7FFC0003FFFFFFFFFFFFFFCE38FFE06007FFE000007FFFFFFFFFFFFECE79FFE0E307FF0000001FFFFFFFFFFFFE6EF3FFE1CF87F80000000FFFFFFFFFFFFE7CFFFFE3FF87C000000007FFFFFFFFFFFE3DFFDFE7FF87C000000003FFFFFFFFFFFC3FF8C7EFFFC3F000000001FFFFFFFFFFFC7FC061FFFF83FE00000000FFFFFFFFFFFCFE00707FFF83FF800000007FFFFFFFFFFDFC00381FFF07FFE00000003FFFFFFFFFFF78001807FF07FFF80000001FFFFFFFFFFE70001C03FF0FFFFE0000000FFFFFFFFFFCE0000E01FF0FFFFF80000007FFFFFFFFF9C0000601FF1FFFDFF00C0003FFFFFFFFF380000300FF1FFFE7FC078001FFFFFFFFE300000380FFBFFFF9FE03F000FFFFFFFFC6000001C07FBFFFFC7F01FE007FFFFFFF8C080001C03FFFFFFF1F80FFC03FFFFFFF18300003E03FFF8FFF87C07FF81FFFFFFE30600007F01FFFC0FFC1E03FFF0FFFFFFC20C0001FF00EFFC01FF0701FFFE7FFFFF840C0003FF80F3FE001F81807FFFFFFFFFCC18000FFFC071FF000FE0603FFFFFFFFFCC1BC01FFF6078FF8003F0301FFFFFFFFFDE1FFFFFFF20383FC001F8000FFFFFFFFFD3FFFFFFFF801C1FE000FE0007FFFFFFFFE1DC1DFFFF801C0FF0003F0003FFFFFFFFC09C3B1FFF800E07F8001FC001FFFFFFFFC01E3207FF800607F8000FF000FFFFFFFF803FC40FFFC00707FC0003FF007FFFFFFF003F0C0FFFE00303FE0001FFF03FFFFFFE0070180FFFF00183FF00007FFF1FFFFFFC00F0F00FFFB80183FF80003F3FFFFFFFF801E1000FFF9C0083FBC0001F83FFFFFFF00380001FFF8E00C3FBE0000FC01FFFFFC00700001FFF870041F9F00007C003FFFF800600001FFF838021F8F00003E001FFFF000C00003FFF81C021FC780001F001FFFE001800007FFF81E011FC3C0000F801FFFC00300000FFFF80F001FC3E00007C01FFF800200001FF3F807808FC1F00003C00FFF000000003FE7FC03C00FE0F80003E00FFE000000007FC7FC01E00FE07C0001F00FFC00000007FF07FE00F80FE03F0000F807FC0000001FFE07FE007C0FE03FC0007807F800100043F80FFF003E07E01FF0003C07F87C700060700FFB001F07F00FF8001E03FFFFE00060000FFB800F87F007FE000F03FFFFE000F0001FFB8007C7F003DF800783FFFFC000F0001FF1C003E7F003CFC00381FFFF8000F8013FF1C001F3F801E7F001C1FFFE007FF8063FF0C001FBF801F1FC00E1FFFC00003C1C7FF0E000FFF800F8FF00F1FE7800007C787FF060007FF800FC7FC0F0FF7800003FF0FFF070003FFC007E3FC0F8FF3000001FE0FFF030001FFC007F0FE0FCFF3001FFFFE1FFF038001DFC003F87E0FE7F100001FFE1FFF018001DFC003F83E0FE7F980000FFC3FF70180019FC001FC1F0FF7F9800007FC3FF701C0039FE001FE0F07FBF8800F80FC7FE601C0038FE000FF0F07FFF8E001FE787FEE01C0070FE000FF8F87FFFCF8007FF8FFCE01C0070FE0007FCF87FFFEFE007FF8FFCE01C0070FF0007FEF87FFFFEF807FF9FFCE01C00E0FF0007FE787FFFFC1F3FFF1FF8E01C00E07F0003FFFC7FFFF807FFFF3FF8E01C00E07F0003FFFC7FFFF801FFFC3FF0E01C01C07F8001FFFC7FFFF80003F0FFF0E01E01C07F8001FFFE7FFFF80001FFFFF0E01E01C07F9000FFBE3FFFF800007FFFE0E01E0380FF9000FF9E3FFFF800003FFFE0C01E0380FFD8007FDF3FFFF80001FFFFC0C01E0781FFD8007FDF3FFFFC0007FFFFC0C01E0701FFDC003FCF3FFFFCC00FFFFF81C01E0703FFCC003FCFBFFFFE410FFFFF83C01E0F03FFCC001FCFBFFFFF619FFFFF8FC01F0E07FFEE001FC7BFFFFFF19FFFFF3F007F0E07FFEE001FE7FFFFFFF9DFFFFF7C00F71E0FFFEF001FF3FFFFFFF9FFFFFFF801E71C0FFFEF003FF3FFFFFFFFFFFFFFE007C73C0FFFFF003FFBFFFFFFFFFFFFFF800F033C1FFFFF807FFDFFFFFFFFFFFFFE001E03381FFFFF807FFFFFFFFFFFFFFFFC003C03783FFFFFC07FFFFFFFFFFFFFFFF000F803F83FFFFF80FFFFFFFFFFFFFFFFC001E003F07FFFFF80FFFFFFFFFFFFFFFF8003C003F07FFFFF81FFFFFFFFFFFFFFFE00078007F0FFFFFF81FFFFFFFFFFFFFFFC001F000FE0FFFFFF83FFFFFFFFFFFFFFFC003C003FC0FFFFFF83FFFFFFFFFFFFFFDC0078007F81FFFFFF83FFFFFFFFFFFFFF9801F000FF01FFFFDF07FFFFFFFFFFFFFF3803E001FC03FFFFDF07FFFFFFFFFFFFFF38078007F803FFFFBF0FFFFFFFFFFFFFFE300F000FF007FFFFBF0FFFFFFFFFFFFFFC701E001FE007FFFFBF1FFFFFFFFFFFFFF8701C007F801FFFFF3F1FFFFFFFFFFFFFF0601C00FF007FFFFF3F1FFFFFFFFFFFFFF0E03801FE03FFFFFF3E3FFFFFFFFFFFFFF0E03803FC0FFFFFFF7E3FFFFFFFFFFFFFF0C0380FF03FFFFFFE7E7FFFFFFFFFFFFFF1C0381FE0FFFFFFFE7E7FFFFFFFFFFFFFF1C0781FC3FFFFFFFE7EFFFFFFFFFFFFFFF980783F0FFFFFFFFC7EFFFFFFFFFFFFFFFB80703E7FFFFFFFFCFCFFFFFFFFFFFFFFFB80707DFFFFFFFFFCFDFFFFFFFFFFFFFFFB80F07FFFFEFFFFF8FFFFFFFFFFFFFFFFFF80F0FFFFF1FFFFF8FFFFFFFFFFFFFFFFFFC0F0FFFF83FFFFF8FFFFFFFFFFFFFFFFFFC0F1FFFC07FFFFF0FFFFFFFFFFFFFFFFFFC1F1FFF00FFFFFF0FFFFFFFFFFFFFFFFFFC1E3FFE01FFFFFF1FFFFFFFFFFFFFFFFFFC1E3FFC03FFFFFE1FFFFFFFFFFFFFFFFFFC1E7FFC0FFFFFFE1FFFFFFFFFFFFFFFFFFE3E7FF81FFFFFFE1FFFFFFFFFFFFFFFFFFE3E7FF03FFFFFFC1FFFFFFFFFFFFFFFFFFE3EFFE07FFFFFFC3FFFFFFFFFFFFFFFFFFE3CFFC0FFFFFFFC7FFFFFFFFFFFFFFFFFFE7DFFC1FFFFFFF8FFFFFFFFFFFFFFFFFFFE7DFF83FFFFFFF9FFFFFFFFFFFFFFFFFFFF7FFF83FFFFFFF1FFFFFFFFFFFFFFFFFFFF7FFF87FFFFFFF3FFFFFFFFFFFFFFFFFFFF7FFF87FFFFFFE7FFFFFFFFFFFFFFFFFFFF7FFF8FFFFFFFEFFFFFFFFFFFFFFFFFFFFF3FFF8FFFFFFFDFFFFFFFFFFFFFFFFFFFFF3FFF8FFFFFFFFFFFFFFFFFFFFFFFFFFFFF9FFF9FFFFFFFFFFFFFFFFFFFFFFFFFFFFF9FFF9FFFFFFFFFFFFFFFFFFFFFFFFFFFFFCFFFBFFFFFFFFFFFFFFFFFFFFFFFFFFFFFCFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFE7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF3FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFBFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFDFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFDFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF' };

function pdfCodifica(texto) {
  let s = '';
  for (const ch of String(texto === null || texto === undefined ? '' : texto).replace(/\r/g, '')) {
    const c = ch.codePointAt(0);
    if (ch === '\n') s += '\n';
    else if (PDF_ESPECIALES[ch]) s += String.fromCharCode(PDF_ESPECIALES[ch]);
    else if (c >= 32 && c <= 126) s += ch;
    else if (c >= 160 && c <= 255) s += ch;
    else s += '?';
  }
  return s;
}
function pdfAnchoCar(b, negrita) {
  const tabla = negrita ? PDF_ANCHO_B : PDF_ANCHO_N;
  if (b >= 32 && b <= 126) return tabla[b - 32];
  if (b === 0x95) return 350;
  if (b === 0x96) return 556;
  if (b === 0x97 || b === 0x85) return 1000;
  const especiales = { 183: 278, 176: 400, 186: 365, 170: 370, 215: 584, 191: 611, 161: 333 };
  if (especiales[b]) return especiales[b];
  const base = String.fromCharCode(b).normalize('NFD').charAt(0);
  const cb = base.charCodeAt(0);
  if (cb >= 32 && cb <= 126) return tabla[cb - 32];
  return 556;
}
function pdfAncho(texto, negrita, tam) {
  let t = 0;
  for (let i = 0; i < texto.length; i++) t += pdfAnchoCar(texto.charCodeAt(i), negrita);
  return t * tam / 1000;
}
function pdfEscapa(texto) {
  let s = '';
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i), ch = texto.charAt(i);
    if (ch === '(' || ch === ')' || ch === '\\') s += '\\' + ch;
    else if (c < 32 || c > 126) s += '\\' + ('00' + c.toString(8)).slice(-3);
    else s += ch;
  }
  return s;
}
function pdfLineas(texto, negrita, tam, ancho) {
  const res = [];
  pdfCodifica(texto).split('\n').forEach(parrafo => {
    let actual = '';
    parrafo.split(' ').forEach(pal => {
      let palabra = pal;
      while (pdfAncho(palabra, negrita, tam) > ancho) {
        let corte = palabra.length - 1;
        while (corte > 1 && pdfAncho(palabra.slice(0, corte), negrita, tam) > ancho) corte--;
        if (actual) { res.push(actual); actual = ''; }
        res.push(palabra.slice(0, corte));
        palabra = palabra.slice(corte);
      }
      const prueba = actual ? actual + ' ' + palabra : palabra;
      if (actual && pdfAncho(prueba, negrita, tam) > ancho) { res.push(actual); actual = palabra; } else actual = prueba;
    });
    res.push(actual);
  });
  return res;
}

// ---------- PDF del plan ----------
function crearPdfPlan(plan) {

  const PW = 595.28, PH = 841.89, M = 36, CW = PW - 2 * M;
  const COL = { fondo: '#0b0b0c', tarjeta: '#161618', borde: '#26262a', texto: '#f2f2f3', gris: '#9a9aa2', acento: '#ef4444', azul: '#f2f2f3', interna: '#101012', etq: '#222226', nota: '#181a1c', rejilla: '#3a3a40', radar: '#622727' };
  const f = n => (Math.round(n * 100) / 100).toString();
  const rgb = h => [1, 3, 5].map(i => f(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
  const paginas = [];
  let ops = null, y = M;

  function nuevaPagina() {
    ops = [rgb(COL.fondo) + ' rg 0 0 ' + f(PW) + ' ' + f(PH) + ' re f'];
    paginas.push(ops);
    y = M;
  }
  function asegura(h) { if (y + h > PH - M) nuevaPagina(); }
  function trazo(x, yy, w, h, r) {
    const k = 0.5523 * r;
    return [f(x + r), f(yy), 'm', f(x + w - r), f(yy), 'l', f(x + w - r + k), f(yy), f(x + w), f(yy + r - k), f(x + w), f(yy + r), 'c',
      f(x + w), f(yy + h - r), 'l', f(x + w), f(yy + h - r + k), f(x + w - r + k), f(yy + h), f(x + w - r), f(yy + h), 'c',
      f(x + r), f(yy + h), 'l', f(x + r - k), f(yy + h), f(x), f(yy + h - r + k), f(x), f(yy + h - r), 'c',
      f(x), f(yy + r), 'l', f(x), f(yy + r - k), f(x + r - k), f(yy), f(x + r), f(yy), 'c h'].join(' ');
  }
  function caja(x, arriba, w, h, relleno, borde, r) {
    let s = rgb(relleno) + ' rg ';
    if (borde) s += rgb(borde) + ' RG 0.8 w ';
    s += trazo(x, PH - arriba - h, w, h, r || 0) + (borde ? ' B' : ' f');
    ops.push(s);
  }
  function circulo(cx, cyArriba, r, relleno) {
    const cy = PH - cyArriba, k = 0.5523 * r;
    ops.push(rgb(relleno) + ' rg ' + [f(cx + r), f(cy), 'm', f(cx + r), f(cy + k), f(cx + k), f(cy + r), f(cx), f(cy + r), 'c',
      f(cx - k), f(cy + r), f(cx - r), f(cy + k), f(cx - r), f(cy), 'c', f(cx - r), f(cy - k), f(cx - k), f(cy - r), f(cx), f(cy - r), 'c',
      f(cx + k), f(cy - r), f(cx + r), f(cy - k), f(cx + r), f(cy), 'c f'].join(' '));
  }
  function texto(t, x, base, tam, negrita, color, sep) {
    if (/[^\x00-\xff]/.test(t)) t = pdfCodifica(t);
    ops.push('BT /' + (negrita ? 'F2' : 'F1') + ' ' + f(tam) + ' Tf ' + rgb(color) + ' rg ' + (sep ? f(sep) + ' Tc ' : '') +
      f(x) + ' ' + f(PH - base) + ' Td (' + pdfEscapa(t) + ') Tj' + (sep ? ' 0 Tc' : '') + ' ET');
  }
  function linea(x1, y1, x2, y2, color, grosor) {
    ops.push(rgb(color) + ' RG ' + f(grosor) + ' w ' + f(x1) + ' ' + f(PH - y1) + ' m ' + f(x2) + ' ' + f(PH - y2) + ' l S');
  }
  function lineaPoli(pts, color, grosor) {
    ops.push(rgb(color) + ' RG ' + f(grosor) + ' w 1 j 1 J ' + pts.map((p, i) => f(p[0]) + ' ' + f(PH - p[1]) + (i ? ' l' : ' m')).join(' ') + ' S');
  }
  function poligono(pts, relleno, borde) {
    const trazoP = pts.map((p, i) => f(p[0]) + ' ' + f(PH - p[1]) + (i ? ' l' : ' m')).join(' ') + ' h';
    let s = '';
    if (relleno) s += rgb(relleno) + ' rg ';
    if (borde) s += rgb(borde) + ' RG 1.4 w ';
    ops.push(s + trazoP + (relleno && borde ? ' B' : (relleno ? ' f' : ' S')));
  }
  // Dibuja el león (imagen de 1 bit) en blanco, con la altura indicada
  function leon(x, arriba, h) {
    const w = h * PDF_LEON.w / PDF_LEON.h;
    ops.push(rgb(COL.texto) + ' rg q ' + f(w) + ' 0 0 ' + f(h) + ' ' + f(x) + ' ' + f(PH - arriba - h) + ' cm /Leon Do Q');
  }
  // Cabecera de marca: NEMEA seguido del león
  function marca() {
    texto('NEMEA', M, y + 12, 13, true, COL.acento, 3);
    const w = pdfAncho('NEMEA', true, 13) + 5 * 3;
    leon(M + w + 6, y - 1, 18);
    y += 24;
  }
  function etiquetas(lista, x0, arriba, ancho, dibuja) {
    const tam = 8, alto = 15, hueco = 4;
    let cx = x0, fila = 0;
    lista.forEach(([txt, acento]) => {
      const t = pdfCodifica(txt);
      const w = pdfAncho(t, false, tam) + 14;
      if (cx + w > x0 + ancho && cx > x0) { cx = x0; fila++; }
      if (dibuja) {
        const top = arriba + fila * (alto + hueco);
        caja(cx, top, w, alto, COL.etq, null, 7.5);
        texto(t, cx + 7, top + 10.5, tam, false, acento ? COL.acento : COL.gris);
      }
      cx += w + hueco;
    });
    return (fila + 1) * (alto + hueco) - hueco;
  }
  function nota(txt) {
    const lineas = pdfLineas(txt, false, 10, CW - 26);
    const h = lineas.length * 13 + 12;
    asegura(h + 6);
    caja(M, y, CW, h, COL.nota, null, 6);
    caja(M, y, 3, h, COL.gris, null, 0);
    lineas.forEach((l, i) => texto(l, M + 12, y + 6 + 10 + i * 13, 10, false, COL.texto));
    y += h + 8;
  }
  function terminar(nombreCorto) {
    paginas.forEach((p, i) => {
      ops = p;
      const t = 'NEMEA · ' + pdfCodifica(nombreCorto).slice(0, 40) + ' · Página ' + (i + 1) + ' de ' + paginas.length;
      texto(t, PW / 2 - pdfAncho(t, false, 8) / 2, PH - 18, 8, false, COL.gris);
    });
    const cuerpos = [];
    cuerpos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    cuerpos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    cuerpos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    const datosLeon = PDF_LEON.hex + '>';
    cuerpos[5] = '<< /Type /XObject /Subtype /Image /Width ' + PDF_LEON.w + ' /Height ' + PDF_LEON.h + ' /ImageMask true /BitsPerComponent 1 /Filter /ASCIIHexDecode /Length ' + datosLeon.length + ' >>\nstream\n' + datosLeon + '\nendstream';
    const kids = [];
    paginas.forEach((p, i) => {
      const contenido = p.join('\n');
      const nC = 6 + i * 2, nP = 7 + i * 2;
      cuerpos[nC] = '<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream';
      cuerpos[nP] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(PW) + ' ' + f(PH) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Leon 5 0 R >> >> /Contents ' + nC + ' 0 R >>';
      kids.push(nP + ' 0 R');
    });
    cuerpos[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + paginas.length + ' >>';
    let pdf = '%PDF-1.4\n';
    const pos = [];
    for (let i = 1; i < cuerpos.length; i++) {
      pos[i] = pdf.length;
      pdf += i + ' 0 obj\n' + cuerpos[i] + '\nendobj\n';
    }
    const inicioXref = pdf.length;
    pdf += 'xref\n0 ' + cuerpos.length + '\n0000000000 65535 f \n';
    for (let i = 1; i < cuerpos.length; i++) pdf += ('0000000000' + pos[i]).slice(-10) + ' 00000 n \n';
    pdf += 'trailer\n<< /Size ' + cuerpos.length + ' /Root 1 0 R >>\nstartxref\n' + inicioXref + '\n%%EOF';
    return pdf;
  }

  function prepararDia(dia) {
    const W = CW - 24, xi = M + 12, wTexto = W - 38;
    const lineasNota = dia.notas ? pdfLineas('Nota: ' + dia.notas, false, 9.5, W - 14) : [];
    const hNota = lineasNota.length ? lineasNota.length * 12.5 + 10 + 6 : 0;
    const filas = (dia.bloques||[]).flatMap(b=>b.apariciones.length?b.apariciones.map(a=>({b,a})): [{b,a:{}}]).map(({b,a}, pos) => {
      const ej = ejercicioPorId(a.ejercicioId);
      const nombre = pdfLineas((b.nombre?b.nombre+' · ':'')+(ej ? ej.nombre : a.disciplina||'Bloque sin elementos')+(b.notas?' · '+b.notas:''), true, 10.5, wTexto);
      let etq = [[b.bloque||SIN_CLASIFICAR,true]];
      if(a.tipoObjetivo) etq.push([a.tipoObjetivo,false]);
      if(a.subtipoObjetivo) etq.push([a.subtipoObjetivo,false]);
      if(a.categoriaOriginal&&a.pendiente) etq.push([a.categoriaOriginal,false]);
      if (ej) {
        if (familiaDe(ej) !== 'Muscular') etq.push([familiaDe(ej), false]);
        etq.push([ej.grupo, false]);
        if (ej.carga) etq.push([ej.carga, false]);

      }
      const hEtq = etq.length ? etiquetas(etq, 0, 0, wTexto, false) : 0;
      const h = 8 + nombre.length * 13 + (hEtq ? 3 + hEtq : 0) + 8;
      return { pos, nombre, etq, h };
    });
    const hFilas = filas.length ? filas.reduce((t, r) => t + r.h + 5, 0) : 16;
    const H = 12 + 18 + hNota + hFilas + 7;
    return { W, xi, wTexto, filas, lineasNota, H, unidad: H <= PH - 2 * M };
  }

  nuevaPagina();
  marca();
  pdfLineas(plan.nombre, true, 24, CW).forEach(l => { texto(l, M, y + 22, 24, true, COL.texto); y += 29; });
  y += 4;
  const hoy = fechaBonita(new Date().toLocaleDateString('sv-SE'));
  const etqPlan = [[tipoPlanDe(plan), true],
    [plan.semanas.length + (plan.semanas.length === 1 ? ' semana' : ' semanas'), false],
    [totalDias(plan) + (totalDias(plan) === 1 ? ' día' : ' días'), false],
    ['Exportado el ' + hoy, false]];
  y += etiquetas(etqPlan, M, y, CW, true) + 10;
  if (plan.notas) nota(plan.notas);

  plan.semanas.forEach((sem, s) => {
    const primero = sem.dias.length ? prepararDia(sem.dias[0]) : null;
    asegura(30 + (sem.notas ? 40 : 0) + (primero ? (primero.unidad ? primero.H : 90) : 20));
    y += 6;
    texto('Semana ' + (s + 1), M, y + 14, 15, true, COL.acento);
    y += 24;
    if (sem.notas) nota('Notas de la semana: ' + sem.notas);

    sem.dias.forEach((dia, d) => {
      const { W, xi, wTexto, filas, lineasNota, H, unidad } = prepararDia(dia);
      asegura(unidad ? H : 90);
      const yIni = y;
      if (unidad) { caja(M, y, CW, H, COL.tarjeta, COL.borde, 10); y += 12; }
      texto('Día ' + (d + 1) + ' · ' + dia.tipo, xi, y + 11, 12, true, COL.texto);
      y += 18;
      if (lineasNota.length) {
        const h = lineasNota.length * 12.5 + 10;
        caja(xi, y, W, h, COL.nota, null, 5);
        caja(xi, y, 3, h, COL.gris, null, 0);
        lineasNota.forEach((l, i) => texto(l, xi + 10, y + 5 + 9 + i * 12.5, 9.5, false, COL.texto));
        y += h + 6;
      }
      if (!filas.length) { texto('Sin ejercicios.', xi, y + 10, 9.5, false, COL.gris); y += 16; }
      filas.forEach(r => {
        if (!unidad && y + r.h > PH - M) nuevaPagina();
        caja(xi, y, W, r.h, COL.interna, COL.borde, 8);
        circulo(xi + 17, y + 17, 8.5, COL.etq);
        const num = String(r.pos + 1);
        texto(num, xi + 17 - pdfAncho(num, true, 8) / 2, y + 20, 8, true, COL.acento);
        r.nombre.forEach((l, i) => texto(l, xi + 34, y + 8 + 9.5 + i * 13, 10.5, true, COL.texto));
        if (r.etq.length) etiquetas(r.etq, xi + 34, y + 8 + r.nombre.length * 13 + 3, wTexto, true);
        y += r.h + 5;
      });
      if (unidad) y = yIni + H;
      y += 10;
    });
  });

  const est=calcularEstadisticasPlan(plan);
  // Resumen y radar en una página; las distribuciones posteriores se paginan por filas.
  asegura(450);
  texto('Estadísticas de planificación',M,y+16,15,true,COL.acento);y+=25;
  texto('Total: '+est.total+' apariciones planificadas. No mide carga ni condición física.',M,y+10,10,false,COL.gris);y+=20;
  const cx=PW/2,cy=y+118,R=82,n=CAPACIDADES.length;
  const maximo=Math.max(1,...CAPACIDADES.map(c=>est.conteo[c]));
  const punto=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];};
  for(let nivel=1;nivel<=4;nivel++)poligono(CAPACIDADES.map((_,i)=>punto(i,R*nivel/4)),null,COL.rejilla);
  CAPACIDADES.forEach((_,i)=>{const p=punto(i,R);linea(cx,cy,p[0],p[1],COL.rejilla,.8);});
  if(est.total>est.sinBloque)poligono(CAPACIDADES.map((c,i)=>punto(i,R*est.conteo[c]/maximo)),COL.radar,COL.acento);
  const pos=[[cx,cy-101,'middle'],[cx+94,cy-30,'start'],[cx+62,cy+87,'start'],[cx-62,cy+87,'end'],[cx-94,cy-30,'end']];
  ETIQUETAS_RADAR_PLAN.forEach((ls,i)=>{
    const [x,base,ancla]=pos[i];ls.forEach((l,j)=>{const w=pdfAncho(l,true,10);texto(l,x-(ancla==='end'?w:ancla==='middle'?w/2:0),base+j*13,10,true,COL.texto);});
  });
  y+=240;
  texto(!est.total?'Plan vacío.':est.total===est.sinBloque?'Sin capacidad identificada.':'Radar relativo a la capacidad más frecuente. Porcentajes reales abajo.',M,y+10,9,false,COL.gris);y+=20;
  function filaPlanPdf(nombre,n,total,color,nivel=0){
    asegura(30);
    const x=M+(nivel?14:0),W=CW-(nivel?14:0),valor=n+' · '+textoPorcentajePlan(n,total);
    texto(nombre.replaceAll('→',' a '),x,y+11,nivel?9:10,!nivel,COL.texto);
    texto(valor,M+CW-pdfAncho(valor,true,10),y+11,10,true,COL.texto);
    caja(x,y+16,W,4,COL.borde,null,2);
    const ancho=W*porcentajePlan(n,total)/100;if(ancho>0)caja(x,y+16,ancho,4,color,null,Math.min(2,ancho/2));
    y+=27;
  }
  for(const c of CAPACIDADES)filaPlanPdf(c,est.conteo[c],est.total,ACENTOS_CAPACIDAD[c]);
  if(est.sinBloque)filaPlanPdf('Capacidad pendiente de clasificar',est.sinBloque,est.total,COL.gris);
  y+=12;
  asegura(66);texto('Distribución por tipos y subtipos',M,y+14,13,true,COL.acento);y+=23;
  texto('Porcentajes respecto al total de cada capacidad. Los subtipos forman parte de su tipo.',M,y+10,9,false,COL.gris);y+=24;
  for(const c of CAPACIDADES){
    const b=est.bloques[c],filas=filasDistribucionPlan(b);
    asegura(57);
    const cabecera=()=>{texto(c+' · '+b.total+' apariciones',M,y+13,11,true,ACENTOS_CAPACIDAD[c]);y+=24;};
    cabecera();
    for(const fila of filas){
      if(y+30>PH-M){nuevaPagina();cabecera();}
      filaPlanPdf(fila.nombre,fila.n,b.total,fila.pendiente?COL.gris:ACENTOS_CAPACIDAD[c],fila.nivel);
    }
    y+=10;
  }
  asegura(20);texto('Porcentajes redondeados a un decimal.',M,y+10,9,false,COL.gris);
  return terminar(plan.nombre);
}

function exportarPdfPlan() {
  const p = planAbierto;
  if (!p) return;
  const msg = $('mensaje-pdf-plan');
  try {
    const pdf = crearPdfPlan(p);
    const slug = quitaTildes(p.nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'plan';
    const nombre = 'nemea-plan-' + slug + '-' + new Date().toLocaleDateString('sv-SE') + '.pdf';
    descargar(nombre, pdf, 'application/pdf');
    msg.textContent = 'PDF creado: ' + nombre + '\nBúscalo en la carpeta Descargas de tu dispositivo.';
    msg.className = 'mensaje';
  } catch (err) {
    msg.textContent = 'No se pudo crear el PDF de este plan.';
    msg.className = 'mensaje error';
  }
}
$('btn-pdf-plan').onclick = exportarPdfPlan;

// ---------- PDF del ejercicio ----------
// Cabecera, una gráfica por tipo de serie (sin calentamiento), mejores marcas e historial completo.
function crearPdfEjercicio(ej) {

  const PW = 595.28, PH = 841.89, M = 36, CW = PW - 2 * M;
  const COL = { fondo: '#0b0b0c', tarjeta: '#161618', borde: '#26262a', texto: '#f2f2f3', gris: '#9a9aa2', acento: '#ef4444', azul: '#f2f2f3', interna: '#101012', etq: '#222226', nota: '#181a1c', rejilla: '#3a3a40', radar: '#622727' };
  const f = n => (Math.round(n * 100) / 100).toString();
  const rgb = h => [1, 3, 5].map(i => f(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
  const paginas = [];
  let ops = null, y = M;

  function nuevaPagina() {
    ops = [rgb(COL.fondo) + ' rg 0 0 ' + f(PW) + ' ' + f(PH) + ' re f'];
    paginas.push(ops);
    y = M;
  }
  function asegura(h) { if (y + h > PH - M) nuevaPagina(); }
  function trazo(x, yy, w, h, r) {
    const k = 0.5523 * r;
    return [f(x + r), f(yy), 'm', f(x + w - r), f(yy), 'l', f(x + w - r + k), f(yy), f(x + w), f(yy + r - k), f(x + w), f(yy + r), 'c',
      f(x + w), f(yy + h - r), 'l', f(x + w), f(yy + h - r + k), f(x + w - r + k), f(yy + h), f(x + w - r), f(yy + h), 'c',
      f(x + r), f(yy + h), 'l', f(x + r - k), f(yy + h), f(x), f(yy + h - r + k), f(x), f(yy + h - r), 'c',
      f(x), f(yy + r), 'l', f(x), f(yy + r - k), f(x + r - k), f(yy), f(x + r), f(yy), 'c h'].join(' ');
  }
  function caja(x, arriba, w, h, relleno, borde, r) {
    let s = rgb(relleno) + ' rg ';
    if (borde) s += rgb(borde) + ' RG 0.8 w ';
    s += trazo(x, PH - arriba - h, w, h, r || 0) + (borde ? ' B' : ' f');
    ops.push(s);
  }
  function circulo(cx, cyArriba, r, relleno) {
    const cy = PH - cyArriba, k = 0.5523 * r;
    ops.push(rgb(relleno) + ' rg ' + [f(cx + r), f(cy), 'm', f(cx + r), f(cy + k), f(cx + k), f(cy + r), f(cx), f(cy + r), 'c',
      f(cx - k), f(cy + r), f(cx - r), f(cy + k), f(cx - r), f(cy), 'c', f(cx - r), f(cy - k), f(cx - k), f(cy - r), f(cx), f(cy - r), 'c',
      f(cx + k), f(cy - r), f(cx + r), f(cy - k), f(cx + r), f(cy), 'c f'].join(' '));
  }
  function texto(t, x, base, tam, negrita, color, sep) {
    if (/[^\x00-\xff]/.test(t)) t = pdfCodifica(t);
    ops.push('BT /' + (negrita ? 'F2' : 'F1') + ' ' + f(tam) + ' Tf ' + rgb(color) + ' rg ' + (sep ? f(sep) + ' Tc ' : '') +
      f(x) + ' ' + f(PH - base) + ' Td (' + pdfEscapa(t) + ') Tj' + (sep ? ' 0 Tc' : '') + ' ET');
  }
  function linea(x1, y1, x2, y2, color, grosor) {
    ops.push(rgb(color) + ' RG ' + f(grosor) + ' w ' + f(x1) + ' ' + f(PH - y1) + ' m ' + f(x2) + ' ' + f(PH - y2) + ' l S');
  }
  function lineaPoli(pts, color, grosor) {
    ops.push(rgb(color) + ' RG ' + f(grosor) + ' w 1 j 1 J ' + pts.map((p, i) => f(p[0]) + ' ' + f(PH - p[1]) + (i ? ' l' : ' m')).join(' ') + ' S');
  }
  function poligono(pts, relleno, borde) {
    const trazoP = pts.map((p, i) => f(p[0]) + ' ' + f(PH - p[1]) + (i ? ' l' : ' m')).join(' ') + ' h';
    let s = '';
    if (relleno) s += rgb(relleno) + ' rg ';
    if (borde) s += rgb(borde) + ' RG 1.4 w ';
    ops.push(s + trazoP + (relleno && borde ? ' B' : (relleno ? ' f' : ' S')));
  }
  // Dibuja el león (imagen de 1 bit) en blanco, con la altura indicada
  function leon(x, arriba, h) {
    const w = h * PDF_LEON.w / PDF_LEON.h;
    ops.push(rgb(COL.texto) + ' rg q ' + f(w) + ' 0 0 ' + f(h) + ' ' + f(x) + ' ' + f(PH - arriba - h) + ' cm /Leon Do Q');
  }
  // Cabecera de marca: NEMEA seguido del león
  function marca() {
    texto('NEMEA', M, y + 12, 13, true, COL.acento, 3);
    const w = pdfAncho('NEMEA', true, 13) + 5 * 3;
    leon(M + w + 6, y - 1, 18);
    y += 24;
  }
  function etiquetas(lista, x0, arriba, ancho, dibuja) {
    const tam = 8, alto = 15, hueco = 4;
    let cx = x0, fila = 0;
    lista.forEach(([txt, acento]) => {
      const t = pdfCodifica(txt);
      const w = pdfAncho(t, false, tam) + 14;
      if (cx + w > x0 + ancho && cx > x0) { cx = x0; fila++; }
      if (dibuja) {
        const top = arriba + fila * (alto + hueco);
        caja(cx, top, w, alto, COL.etq, null, 7.5);
        texto(t, cx + 7, top + 10.5, tam, false, acento ? COL.acento : COL.gris);
      }
      cx += w + hueco;
    });
    return (fila + 1) * (alto + hueco) - hueco;
  }
  function nota(txt) {
    const lineas = pdfLineas(txt, false, 10, CW - 26);
    const h = lineas.length * 13 + 12;
    asegura(h + 6);
    caja(M, y, CW, h, COL.nota, null, 6);
    caja(M, y, 3, h, COL.gris, null, 0);
    lineas.forEach((l, i) => texto(l, M + 12, y + 6 + 10 + i * 13, 10, false, COL.texto));
    y += h + 8;
  }
  function terminar(nombreCorto) {
    paginas.forEach((p, i) => {
      ops = p;
      const t = 'NEMEA · ' + pdfCodifica(nombreCorto).slice(0, 40) + ' · Página ' + (i + 1) + ' de ' + paginas.length;
      texto(t, PW / 2 - pdfAncho(t, false, 8) / 2, PH - 18, 8, false, COL.gris);
    });
    const cuerpos = [];
    cuerpos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    cuerpos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    cuerpos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    const datosLeon = PDF_LEON.hex + '>';
    cuerpos[5] = '<< /Type /XObject /Subtype /Image /Width ' + PDF_LEON.w + ' /Height ' + PDF_LEON.h + ' /ImageMask true /BitsPerComponent 1 /Filter /ASCIIHexDecode /Length ' + datosLeon.length + ' >>\nstream\n' + datosLeon + '\nendstream';
    const kids = [];
    paginas.forEach((p, i) => {
      const contenido = p.join('\n');
      const nC = 6 + i * 2, nP = 7 + i * 2;
      cuerpos[nC] = '<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream';
      cuerpos[nP] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(PW) + ' ' + f(PH) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Leon 5 0 R >> >> /Contents ' + nC + ' 0 R >>';
      kids.push(nP + ' 0 R');
    });
    cuerpos[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + paginas.length + ' >>';
    let pdf = '%PDF-1.4\n';
    const pos = [];
    for (let i = 1; i < cuerpos.length; i++) {
      pos[i] = pdf.length;
      pdf += i + ' 0 obj\n' + cuerpos[i] + '\nendobj\n';
    }
    const inicioXref = pdf.length;
    pdf += 'xref\n0 ' + cuerpos.length + '\n0000000000 65535 f \n';
    for (let i = 1; i < cuerpos.length; i++) pdf += ('0000000000' + pos[i]).slice(-10) + ' 00000 n \n';
    pdf += 'trailer\n<< /Size ' + cuerpos.length + ' /Root 1 0 R >>\nstartxref\n' + inicioXref + '\n%%EOF';
    return pdf;
  }

  const todos = registrosDeEjercicio(ej.id);

  function graficaPdf(x, top, w, h, puntos, unidad) {
    const acento=ACENTOS_CAPACIDAD[clasificacionDe(ej).bloque]||COL.acento;
    const ml = 36, mr = 36, mt = 20, mb = 22;
    const px = x + ml, pw = w - ml - mr, py = top + mt, ph = h - mt - mb;
    const escala = vals => {
      if (!vals.length) return null;
      let min = Math.min(...vals), max = Math.max(...vals);
      if (min === max) { min = Math.max(0, min - 1); max = max + 1; }
      const marg = (max - min) * 0.1;
      return { min: Math.max(0, min - marg), max: max + marg };
    };
    const ePeso = escala(puntos.filter(p => p.peso !== null).map(p => p.peso));
    const eVal = escala(puntos.filter(p => p.valor !== null).map(p => p.valor));
    const xDe = i => puntos.length === 1 ? px + pw / 2 : px + pw * i / (puntos.length - 1);
    const yDe = (v, e) => py + ph - ph * (v - e.min) / (e.max - e.min);
    texto('● Peso (kg)', px, top + 9, 8.5, false, acento);
    const lv = '● ' + nombreUnidad(unidad);
    texto(lv, px + pw - pdfAncho(pdfCodifica(lv), false, 8.5), top + 9, 8.5, false, COL.azul);
    for (let i = 0; i <= 4; i++) {
      const yy = py + ph * i / 4;
      linea(px, yy, px + pw, yy, COL.borde, 0.6);
      if (ePeso) {
        const t = pdfCodifica(numBonito(ePeso.max - (ePeso.max - ePeso.min) * i / 4));
        texto(t, px - 4 - pdfAncho(t, false, 8), yy + 3, 8, false, acento);
      }
      if (eVal) texto(pdfCodifica(numBonito(eVal.max - (eVal.max - eVal.min) * i / 4)), px + pw + 4, yy + 3, 8, false, COL.azul);
    }
    const serie = (campo, e, color) => {
      if (!e) return;
      const pts = [];
      puntos.forEach((p, i) => { if (p[campo] !== null) pts.push([xDe(i), yDe(p[campo], e)]); });
      if (pts.length > 1) lineaPoli(pts, color, 1.8);
      pts.forEach(q => circulo(q[0], q[1], 2.8, color));
    };
    serie('peso', ePeso, acento);
    serie('valor', eVal, COL.azul);
    const f0 = fechaBonita(puntos[0].fecha);
    if (puntos.length === 1) texto(f0, xDe(0) - pdfAncho(f0, false, 8) / 2, py + ph + 14, 8, false, COL.gris);
    else {
      const f1 = fechaBonita(puntos[puntos.length - 1].fecha);
      texto(f0, px, py + ph + 14, 8, false, COL.gris);
      texto(f1, px + pw - pdfAncho(f1, false, 8), py + ph + 14, 8, false, COL.gris);
    }
  }

  nuevaPagina();
  marca();
  pdfLineas(ej.nombre, true, 24, CW).forEach(l => { texto(l, M, y + 22, 24, true, COL.texto); y += 29; });
  y += 4;
  const hoy = fechaBonita(new Date().toLocaleDateString('sv-SE'));
  const etq = etiquetasClasificacion(ej).map((v,i)=>[v,i===0]); if(ej.grupo)etq.push([ej.grupo,false]);
  if (ej.carga) etq.push([ej.carga, false]);
  etq.push([todos.length + (todos.length === 1 ? ' serie' : ' series'), false]);
  etq.push(['Exportado el ' + hoy, false]);
  y += etiquetas(etq, M, y, CW, true) + 10;
  if (ej.notas) nota(ej.notas);

  if (!todos.length) {
    nota('Todavía no hay series registradas de este ejercicio.');
    return terminar(ej.nombre);
  }

  const grupos = ORDEN_GRUPOS_SERIE.filter(g => g !== 'Calentamiento' && todos.some(r => grupoSerie(r.tipo,r) === g));
  if (grupos.length) {
    asegura(40);
    texto('Evolución por tipo de serie', M, y + 14, 15, true, COL.acento);
    y += 26;
  }
  grupos.forEach(g => {
    const regs = todos.filter(r => grupoSerie(r.tipo,r) === g);
    unidadesStats(regs).forEach(unidad=>{
    const puntos=puntosStats(regs,unidad);
    if(!puntos.length)return;
    // Mejores marcas = RÉCORDS (mismo cálculo que la pestaña Récords)
    const lineasRec = lineasRecordsGrupo(todos, g);
    const marcas = lineasRec.length ? ['Récords · Todo el historial'].concat(lineasRec) : [];
    const hGraf = 190;
    const H = 12 + 16 + 12 + hGraf + 6 + marcas.length * 14 + 10;
    asegura(H + 10);
    caja(M, y, CW, H, COL.tarjeta, COL.borde, 10);
    texto(nombreGrupoSerie(g)+' · '+nombreUnidad(unidad), M + 14, y + 25, 13, true, COL.texto);
    texto('Máximos diarios de peso y '+nombreUnidad(unidad).toLowerCase()+'.', M + 14, y + 38, 8.5, false, COL.gris);
    graficaPdf(M + 12, y + 44, CW - 24, hGraf, puntos, unidad);
    marcas.forEach((m, i) => texto(m, M + 14, y + 44 + hGraf + 14 + i * 14, 10, false, COL.texto));
    y += H + 10;
    });
  });

  const fechas = [...new Set(todos.map(r => r.fecha))].sort().reverse();
  asegura(60);
  y += 4;
  texto('Historial completo', M, y + 14, 15, true, COL.acento);
  y += 26;
  fechas.forEach(fe => {
    const regs = todos.filter(r => r.fecha === fe).sort((a, b) => a.serie - b.serie);
    const W = CW - 28;
    const bloques = regs.map(r => pdfLineas(textoSerie(r), false, 9.5, W));
    const H = 12 + 16 + bloques.reduce((t, b) => t + b.length * 12 + 4, 0) + 6;
    const unidad = H <= PH - 2 * M;
    asegura(unidad ? H + 8 : 70);
    const yIni = y;
    if (unidad) { caja(M, y, CW, H, COL.tarjeta, COL.borde, 10); y += 12; }
    texto(fechaBonita(fe), M + 14, y + 11, 11, true, COL.acento);
    y += 18;
    bloques.forEach(b => {
      if (!unidad && y + b.length * 12 + 4 > PH - M) nuevaPagina();
      b.forEach((l, i) => texto(l, M + 14, y + 9 + i * 12, 9.5, false, COL.texto));
      y += b.length * 12 + 4;
    });
    if (unidad) y = yIni + H;
    y += 8;
  });
  return terminar(ej.nombre);
}

function exportarPdfEjercicio() {
  const ej = ejercicioAbierto;
  if (!ej) return;
  const msg = $('mensaje-pdf-ejercicio');
  try {
    const pdf = crearPdfEjercicio(ej);
    const slug = quitaTildes(ej.nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'ejercicio';
    const nombre = 'nemea-ejercicio-' + slug + '-' + new Date().toLocaleDateString('sv-SE') + '.pdf';
    descargar(nombre, pdf, 'application/pdf');
    msg.textContent = 'PDF creado: ' + nombre + '\nBúscalo en la carpeta Descargas de tu dispositivo.';
    msg.className = 'mensaje';
  } catch (err) {
    msg.textContent = 'No se pudo crear el PDF de este ejercicio.';
    msg.className = 'mensaje error';
  }
}
$('btn-pdf-ejercicio').onclick = exportarPdfEjercicio;
// FIN PDF propio

// Esperar a que todos los módulos de interfaz estén disponibles antes de cargar IndexedDB.
document.addEventListener('DOMContentLoaded', () => cargar(), {once:true});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
