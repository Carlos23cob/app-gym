// NEMEA v1.18 - Exportar e importar datos
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function fechaHoy() { return new Date().toLocaleDateString('sv-SE'); }
function mensaje(texto, error) {
  const m = $('mensaje-datos');
  m.textContent = texto;
  m.className = 'mensaje' + (error ? ' error' : '');
}
function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
$('btn-datos').onclick = () => { mensaje(''); $('modal-datos').classList.remove('oculto'); prepararFiltrosCSV().catch(()=>mensaje('No se pudieron cargar las opciones de filtro CSV.',true)); };
$('btn-cerrar-datos').onclick = () => $('modal-datos').classList.add('oculto');

// ---------- JSON ----------
const objetoCopia = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const idCopia = v => Number.isSafeInteger(v) && v > 0;
const textoCopia = v => typeof v === 'string';

// Validar sin descartar filas ni reconstruir objetos: conservar campos adicionales.
// Solo completar campos ausentes de formatos antiguos y traducir alias reconocidos.
function validarCopia(datos) {
  function exigir(condicion, detalle) { if (!condicion) throw new Error(detalle); }
  exigir(objetoCopia(datos) && datos.app === 'APP GYM', 'El archivo no pertenece a NEMEA / APP GYM.');
  exigir(Number.isInteger(datos.formato) && datos.formato >= 1 && datos.formato <= 13,
    'Formato de copia desconocido o no compatible con esta versión.');
  const antiguo = datos.formato < 7;
  const avisos = [];
  const traeConfig=Object.hasOwn(datos,'configuraciones');
  if(datos.formato>=13||traeConfig)validarConfiguraciones(datos.configuraciones);
  else avisos.push('Esta copia no incluye configuración: se conservará el recordatorio y la fecha de la última copia de este dispositivo.');
  if(datos.formato<11 && !Object.hasOwn(datos,'sesiones')) {datos.sesiones=[];avisos.push('Esta copia es anterior a las sesiones de resistencia; se restaurará sin sesiones.');}
  if(datos.formato<12&&!Object.hasOwn(datos,'documentos')){datos.documentos=[];avisos.push('Esta copia es anterior a los PDF adjuntos; se restaurará sin documentos.');}
  for (const n of ['ejercicios', 'registros', 'planes', 'sesiones','documentos']) {
    // Las copias anteriores a los planes pueden no incluirlos. Nunca ignorar datos alternativos.
    if (n === 'planes' && antiguo && !Object.hasOwn(datos, n) && !Object.hasOwn(datos, 'entrenamientos')) {
      datos[n] = []; avisos.push('La copia antigua no contiene planes; se restaurará sin planes.');
    }
    exigir(Array.isArray(datos[n]), 'Falta la lista válida de ' + n + '.');
    const ids = new Set();
    datos[n].forEach((v, i) => {
      exigir(objetoCopia(v) && idCopia(v.id), n + ': ID no válido en posición ' + (i + 1) + '.');
      exigir(!ids.has(v.id), n + ': ID duplicado ' + v.id + '.');
      ids.add(v.id);
    });
  }
  exigir(!Object.hasOwn(datos, 'entrenamientos'), 'La copia contiene una estructura antigua de entrenamientos no compatible. Conserva el archivo original.');
  const idsEj = new Set(datos.ejercicios.map(e => e.id));
  const opcionalTexto = (v, k, lugar) => {
    if (antiguo && (v[k] === undefined || v[k] === null)) v[k] = '';
    exigir(textoCopia(v[k]), lugar + ': campo ' + k + ' no válido.');
  };
  datos.ejercicios.forEach(e => {
    const lugar = 'Ejercicio ' + e.id;
    exigir(textoCopia(e.nombre) && e.nombre.trim(), lugar + ': nombre vacío o no válido.');
    if (antiguo && !e.familia) e.familia = 'Muscular';
    exigir(textoCopia(e.familia), lugar + ': familia no válida.');
    if(datos.formato>=8) exigir(Object.hasOwn(e,'clasificacionNemea'), lugar + ': falta clasificación del modelo 1.');
    if(Object.hasOwn(e,'clasificacionNemea')) NEMEA_MODELO.clasificarFicha(e);
    ['grupo', 'carga', 'notas'].forEach(k => opcionalTexto(e, k, lugar));
  });
  datos.registros.forEach(r => {
    const lugar = 'Serie ' + r.id;
    exigir(idsEj.has(r.ejercicioId), lugar + ': referencia a un ejercicio inexistente.');
    exigir(textoCopia(r.fecha) && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) &&
      !Number.isNaN(Date.parse(r.fecha)) && new Date(r.fecha).toISOString().slice(0, 10) === r.fecha, lugar + ': fecha no válida.');
    exigir(idCopia(r.serie), lugar + ': número de serie no válido.');
    ['peso', 'reps', 'segundos'].forEach(k => {
      if (antiguo && r[k] === undefined) r[k] = null;
      exigir(r[k] === null || (typeof r[k] === 'number' && Number.isFinite(r[k]) && r[k] >= 0),
        lugar + ': ' + k + ' no válido.');
    });
    if(Object.hasOwn(r,'metros')) exigir(r.metros===null || (typeof r.metros==='number' && Number.isFinite(r.metros) && r.metros>=0), lugar+': metros no válidos.');
    exigir([r.peso,r.reps,r.segundos,r.metros].some(v=>v!==null&&v!==undefined),lugar+': faltan mediciones.');
    exigir(r.tipo===null || (textoCopia(r.tipo) && r.tipo.trim() && !Object.hasOwn(Object.prototype,r.tipo)),lugar+': tipo de serie no válido.');
    if(datos.formato<10) exigir(r.tipo!==null && (r.reps!==null||r.segundos!==null),lugar+': serie antigua no válida.');
    if(Object.hasOwn(r,'clasificacionEjecucion')){
      const c=r.clasificacionEjecucion;
      exigir(objetoCopia(c)&&c.version===1&&Object.hasOwn(c,'tipo')&&Object.hasOwn(c,'subtipo')&&Object.hasOwn(r,'metros'), lugar+': clasificación de ejecución no válida.');
      const fuerza=c.bloque==='Fuerza'&&c.subtipo===null&&(c.tipo===null||NEMEA_MODELO.validarClasificacion(c.bloque,c.tipo,c.subtipo,'objetivo'));
      const movilidad=c.bloque==='Flexibilidad y movilidad'&&c.tipo==='Movilidad'&&c.subtipo===null;
      exigir(fuerza||movilidad||NEMEA_MODELO.validarClasificacion(c.bloque,c.tipo,c.subtipo,'ficha'),lugar+': contexto de ejecución no válido.');
      // Las etiquetas históricas se conservan; las nuevas deben pertenecer a la capacidad.
      const permitidos=tiposSerieContexto(c);
      exigir(r.tipo===null||permitidos.includes(r.tipo) , lugar+': tipo de serie incompatible con el contexto.');
    }
    opcionalTexto(r, 'notas', lugar);
    exigir(r.repsTexto === undefined || textoCopia(r.repsTexto), lugar + ': texto de repeticiones no válido.');
  });
  datos.planes.forEach(p => {
    const lugar = 'Plan ' + p.id;
    exigir(textoCopia(p.nombre) && p.nombre.trim(), lugar + ': nombre no válido.');
    if (antiguo && !p.tipo) p.tipo = 'Muscular';
    exigir(datos.formato>=9 ? (p.versionPlan===1 && (p.tipo===undefined || TIPOS_PLAN.includes(p.tipo))) : TIPOS_PLAN.includes(p.tipo), lugar + ': tipo de plan no compatible.');
    opcionalTexto(p, 'notas', lugar);
    exigir(Array.isArray(p.semanas), lugar + ': semanas no válidas.');
    p.semanas.forEach((s, i) => {
      const sem = lugar + ', semana ' + (i + 1);
      exigir(objetoCopia(s) && Array.isArray(s.dias), sem + ': días no válidos.');
      opcionalTexto(s, 'notas', sem);
      s.dias.forEach((d, j) => {
        const dia = sem + ', día ' + (j + 1);
        exigir(objetoCopia(d) && Array.isArray(d.ejercicios), dia + ': ejercicios no válidos.');
        if (antiguo && !d.tipo) d.tipo = TIPOS_DIA[0];
        exigir(TIPOS_DIA.includes(d.tipo), dia + ': tipo de día no válido.');
        opcionalTexto(d, 'notas', dia);
        exigir(d.ejercicios.every(id => idsEj.has(id)), dia + ': referencia a un ejercicio inexistente.');
        if (antiguo && d.categorias === undefined) d.categorias = {};
        exigir(objetoCopia(d.categorias), dia + ': categorías no válidas.');
        Object.entries(d.categorias).forEach(([id, categoria]) => {
          exigir(d.ejercicios.some(v => String(v) === id) && textoCopia(categoria),
            dia + ': categoría sin ejercicio asociado o no válida.');
        });
      });
    });
  });
  datos.sesiones.forEach(s=>{try{validarSesion(s);}catch(e){throw new Error('Sesión '+s.id+': '+e.message);}});
  if (antiguo) avisos.push('Copia de formato anterior: se completarán los campos antiguos ausentes compatibles.');
  const migrada=NEMEA_MODELO.migrarPlanes({ ejercicios:datos.ejercicios,registros:datos.registros,planes:datos.planes });
  if(migrada.cambio.length) avisos.push('Se adaptarán '+migrada.cambio.length+' fichas a la clasificación nueva, sin cambiar sus históricos.');
  if(migrada.cambioPlanes.length) avisos.push('Se adaptarán '+migrada.cambioPlanes.length+' planes a bloques, conservando el orden.');
  validarEnlacesPdf(migrada.copia.planes,new Set(datos.documentos.map(d=>d.id)));
  return { copia:{...migrada.copia,sesiones:datos.sesiones,documentos:datos.documentos,...(traeConfig?{configuraciones:datos.configuraciones}:{})}, avisos };
}

async function validarCopiaCompleta(datos){
  const r=validarCopia(datos);r.copia.documentos=await validarDocumentosJson(r.copia.documentos);return r;
}

$('btn-exp-json').onclick = async () => {
  if(importandoJSON)return;
  $('btn-exp-json').disabled=true;$('btn-imp-json').disabled=true;
  try {
    const { ejercicios: ej, registros: reg, planes: pl, sesiones: ses, documentos: docs, configuraciones } = await BD.leerCopia();
    validarEnlacesPdf(pl,new Set(docs.map(d=>d.id)));
    const fecha=Date.now();
    const migrada=pl.every(p=>p.versionPlan===1)&&ej.every(e=>Object.hasOwn(e,'clasificacionNemea'));
    const formato=migrada?13:ej.every(e=>Object.hasOwn(e,'clasificacionNemea'))?8:7;
    const copia={app:'APP GYM',formato,fecha:new Date(fecha).toISOString(),ejercicios:ej,registros:reg,planes:pl,sesiones:ses,documentos:await datosDocumentosJson(docs),configuraciones:{...configuraciones,ultimaCopia:fecha}};
    // Garantizar que la copia completa puede validarse antes de ofrecerla.
    validarCopia(copia);
    descargar('nemea-copia-'+fechaHoy()+'.json',JSON.stringify(copia,null,2),'application/json');
    let advertencia=migrada?'':'\nSe conserva el formato deportivo anterior porque la migración no está completa.';
    try{if(typeof window.copiaExportada==='function')await window.copiaExportada(fecha);}
    catch(e){advertencia+='\nEl archivo se generó, pero no se pudo actualizar la fecha del recordatorio.';}
    mensaje('Copia exportada: '+ej.length+' ejercicios, '+reg.length+' series, '+ses.length+' sesiones, '+pl.length+' entrenamientos, '+docs.length+' PDF y configuración.\nBusca el archivo en Descargas y comprueba que se guardó.'+advertencia);
  } catch (e) { mensaje('No se pudo exportar la copia. '+(e?.message||'Comprueba el almacenamiento y vuelve a intentarlo.'), true); }
  finally{$('btn-exp-json').disabled=false;$('btn-imp-json').disabled=false;}
};

let importandoJSON = false;
$('btn-imp-json').onclick = () => { if (!importandoJSON) $('archivo-json').click(); };
$('archivo-json').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo || importandoJSON) return;
  importandoJSON = true;
  const botones = ['btn-imp-json', 'btn-exp-json', 'btn-imp-csv', 'btn-exp-csv', 'btn-exp-csv-registros', 'btn-exp-csv-sesiones', 'btn-exp-pdf', 'btn-cerrar-datos'].map($);
  botones.forEach(b => b.disabled = true);
  let restaurada = false;
  try {
    let datos;
    try { datos = JSON.parse((await archivo.text()).replace(/^\ufeff/, '')); }
    catch (_) { throw new Error('No se puede leer el archivo JSON.'); }
    const { copia, avisos } = await validarCopiaCompleta(datos);
    const resumen = c => c.ejercicios.length + ' ejercicios, ' + c.registros.length + ' series, ' + c.sesiones.length + ' sesiones y ' + c.planes.length + ' entrenamientos y ' + c.documentos.length + ' PDF';
    const actual = await BD.leerCopia();
    const ok = confirm('ATENCIÓN: esta copia REEMPLAZARÁ todos los datos deportivos de este dispositivo. No los combina. ' + (Object.hasOwn(copia,'configuraciones')?'También reemplazará la configuración del recordatorio.':'Conservará tu configuración actual.') + '\n\nActuales: ' +
      resumen(actual) + '.\nSe restaurarán: ' + resumen(copia) + '.\n\n' +
      (avisos.length ? avisos.join('\n') + '\n\n' : '') +
      'Asegúrate de haber exportado una copia reciente y cerrado las otras ventanas de NEMEA.\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }
    await BD.restaurarCopia(copia);
    restaurada = true;
    // Cerrar fichas antiguas para impedir guardar datos de antes de la restauración.
    ['modal', 'modal-plan-form', 'modal-plan', 'modal-dia', 'modal-ejercicio', 'modal-resistencia', 'modal-documentos','modal-acceso','modal-recordatorio'].forEach(id => $(id).classList.add('oculto'));
    editandoId = ejercicioAbierto = editandoRegistroId = planAbierto = planEditando = diaAbierto = null;
    ejercicioDesdeDia = false; contextoRegistro=null; cerrarDisciplina(); destinoDocumentos=null;
    diasForm = [];
    await actualizarRecordatorioDesdeBD();
    await cargar(true);
    await prepararFiltrosCSV();
    const activa = document.querySelector('.pestana.activa');
    if (activa && activa.dataset.vista === 'vista-records') activa.click();
    mensaje('Copia importada: ' + resumen(copia) + '.');
  } catch (e) {
    mensaje(restaurada ? 'La copia se guardó, pero no se pudo actualizar la pantalla. Cierra y vuelve a abrir NEMEA.'
      : 'Importación rechazada. No se ha cambiado nada.\n' + (e && e.message ? e.message : 'Error de almacenamiento.'), true);
  } finally {
    importandoJSON = false;
    botones.forEach(b => b.disabled = false);
  }
};

// ---------- CSV ----------
function celdaCSV(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }

// Filtros independientes por exportación, no afectan a JSON ni a la importación.
const CSV_SIN='__sin_valor_nemea__';
const csvValor=v=>v===null||v===undefined||v===''?CSV_SIN:String(v);
const camposCsv={
  cat:[['ejercicio','Ejercicio'],['bloque','Capacidad'],['tipo','Tipo'],['subtipo','Subtipo']],
  reg:[['ejercicio','Ejercicio'],['bloque','Capacidad de ejecución'],['tipo','Tipo de entrenamiento'],['subtipo','Subtipo'],['serie','Tipo de serie']],
  ses:[['disciplina','Disciplina'],['tipo','Tipo'],['subtipo','Subtipo']]
};
function valoresCsv(k,r){
  if(k==='cat'){const c=clasificacionDe(r);return {ejercicio:r.id,bloque:c.bloque,tipo:c.tipo,subtipo:c.subtipo};}
  if(k==='reg'){const c=r.clasificacionEjecucion;return {ejercicio:r.ejercicioId,bloque:c?.bloque,tipo:c?.tipo,subtipo:c?.subtipo,serie:r.tipo};}
  return {disciplina:r.disciplina,tipo:r.tipo,subtipo:r.subtipo};
}
function pintarFiltrosCSV(k,filas,nombres){
  const zona=$('csv-filtros-'+k),prev=Object.fromEntries([...zona.querySelectorAll('input,select')].map(e=>[e.id,e.value]));
  zona.textContent='';
  if(k!=='cat')for(const [campo,nombre] of [['desde','Desde'],['hasta','Hasta']]){
    const label=crear('label','',nombre),el=document.createElement('input');el.type='date';el.id='csv-'+k+'-'+campo;el.value=prev[el.id]||'';label.append(el);zona.append(label);
  }
  for(const [campo,nombre] of camposCsv[k]){
    const label=crear('label','',nombre),el=document.createElement('select');el.id='csv-'+k+'-'+campo;
    el.add(new Option('Todos',''));
    const vals=[...new Set(filas.map(r=>csvValor(valoresCsv(k,r)[campo])))];
    const txt=v=>v===CSV_SIN?'Sin valor registrado':campo==='ejercicio'?(nombres.get(Number(v))||'Ejercicio '+v):v;
    vals.sort((a,b)=>txt(a).localeCompare(txt(b),'es')).forEach(v=>el.add(new Option(txt(v),v)));
    if(prev[el.id]&&vals.includes(prev[el.id]))el.value=prev[el.id];
    label.append(el);zona.append(label);
  }
}
async function prepararFiltrosCSV(){
  const [ej,reg,ses]=await Promise.all([BD.todos(),BD.todosRegistros(),BD.todasSesiones()]);
  const nombres=new Map(ej.map(e=>[e.id,e.nombre]));
  pintarFiltrosCSV('cat',ej,nombres);pintarFiltrosCSV('reg',reg,nombres);pintarFiltrosCSV('ses',ses,nombres);
}
for(const k of Object.keys(camposCsv))$('csv-limpiar-'+k).onclick=()=>{$('csv-filtros-'+k).querySelectorAll('select,input').forEach(e=>e.value='');};
function filtrarCSV(k,filas){
  const zona=$('csv-filtros-'+k);
  const desde=$('csv-'+k+'-desde')?.value||'',hasta=$('csv-'+k+'-hasta')?.value||'';
  if(desde&&hasta&&desde>hasta)throw new Error('La fecha inicial no puede ser posterior a la final.');
  return filas.filter(r=>{
    const v=valoresCsv(k,r);
    return (!desde||r.fecha>=desde)&&(!hasta||r.fecha<=hasta)&&camposCsv[k].every(([campo])=>{
      const elegido=$('csv-'+k+'-'+campo)?.value||'';
      return !elegido||csvValor(v[campo])===elegido;
    });
  });
}
function etiquetaCSV(k){return [...$('csv-filtros-'+k).querySelectorAll('input,select')].some(e=>e.value)?' (filtrado)':'';}

$('btn-exp-csv').onclick = async () => {
  try{
  const lista = filtrarCSV('cat',await BD.todos()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if(!lista.length){mensaje('No hay ejercicios con los filtros seleccionados.',true);return;}
  const filas = [['nombre','familia','grupo','carga','notas','bloque','tipo','subtipo','pendiente','motivo','origen_catalogo']];
  lista.forEach(e => {
    const c=clasificacionDe(e);
    filas.push([e.nombre,e.familia,e.grupo,e.carga||'',e.notas||'',c.bloque||'',c.tipo||'',c.subtipo||'',c.pendiente?'1':'0',c.motivo||'',e.origenCatalogo||'']);
  });
  descargar('nemea-ejercicios-' + fechaHoy() + '.csv', '\ufeff' + filas.map(f => f.map(celdaCSV).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  mensaje('CSV de ejercicios exportado'+etiquetaCSV('cat')+': ' + lista.length + ' ejercicios.');
  }catch(e){mensaje(e.message||'No se pudo exportar el catálogo.',true);}
};

$('btn-exp-csv-registros').onclick = async () => {
  const ej = await BD.todos();
  let reg;try{reg=filtrarCSV('reg',await BD.todosRegistros()).sort((a, b) => b.fecha.localeCompare(a.fecha) || a.serie - b.serie);}catch(e){mensaje(e.message,true);return;}
  if (!reg.length) { mensaje('No hay series con los filtros seleccionados.', true); return; }
  const nombres = new Map(ej.map(e => [e.id, e.nombre]));
  const vacio = v => (v === null || v === undefined ? '' : v);
  const filas = [['fecha', 'ejercicio', 'serie', 'peso_kg', 'repeticiones', 'segundos', 'tipo_serie', 'notas', 'repeticiones_texto','metros','bloque_ejecucion','tipo_entrenamiento','subtipo_entrenamiento']];
  reg.forEach(r => filas.push([r.fecha, nombres.get(r.ejercicioId) || 'Ejercicio borrado', r.serie, vacio(r.peso), vacio(r.reps), vacio(r.segundos), r.tipo||'', r.notas || '', r.repsTexto || '', vacio(r.metros), r.clasificacionEjecucion?.bloque||'',r.clasificacionEjecucion?.tipo||'',r.clasificacionEjecucion?.subtipo||'']));
  descargar('nemea-registros-' + fechaHoy() + '.csv', '\ufeff' + filas.map(f => f.map(celdaCSV).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  mensaje('CSV de registros exportado'+etiquetaCSV('reg')+': ' + reg.length + ' series.');
};

// Sesiones: columnas con unidades explícitas; ritmos en segundos por km o 100 m,
// velocidades en km/h. Formato de duración legible y numérico para análisis.
function exportarCsvSesiones(lista) {
  const filas=[['id','fecha','disciplina','tipo','subtipo','duracion_hh_mm_ss','duracion_segundos','distancia','unidad_distancia','ritmo_medio_s_por_unidad','mejor_ritmo_s_por_unidad','unidad_ritmo','velocidad_media_km_h','velocidad_maxima_km_h','fc_media_ppm','fc_maxima_ppm','z1_pct','z2_pct','z3_pct','z4_pct','z5_pct','calorias_kcal','notas']];
  lista.slice().sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id).forEach(s=>{
    const bici=s.disciplina==='Bici';
    filas.push([s.id,s.fecha,s.disciplina,s.tipo,s.subtipo,formatoDuracionSesion(s.duracionSegundos),s.duracionSegundos,s.distancia,unidadDistancia(s.disciplina),bici?null:s.media,bici?null:s.mejor,bici?'':s.disciplina==='Piscina'?'s/100 m':'s/km',bici?s.media:null,bici?s.mejor:null,s.fcMedia,s.fcMaxima,s.z1,s.z2,s.z3,s.z4,s.z5,s.calorias,s.notas]);
  });
  descargar('nemea-sesiones-'+fechaHoy()+'.csv','\ufeff'+filas.map(f=>f.map(celdaCSV).join(';')).join('\r\n'),'text/csv;charset=utf-8');
}
$('btn-exp-csv-sesiones').onclick=async()=>{
  try{const lista=filtrarCSV('ses',await BD.todasSesiones());if(!lista.length){mensaje('No hay sesiones con los filtros seleccionados.',true);return;}exportarCsvSesiones(lista);mensaje('CSV de sesiones exportado'+etiquetaCSV('ses')+': '+lista.length+' sesiones.');}
  catch(e){mensaje(e.message||'No se pudieron exportar las sesiones.',true);}
};
function leerCSV(texto) {
  texto = texto.replace(/^\ufeff/, '');
  const primera = texto.split(/\r?\n/)[0] || '';
  const sep = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ';' : ',';
  const filas = []; let fila = [], campo = '', entre = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entre) {
      if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else entre = false; }
      else campo += c;
    } else if (c === '"') entre = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(campo); filas.push(fila); fila = []; campo = '';
    } else campo += c;
  }
  if(entre)throw new Error('CSV con comillas sin cerrar.');
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(x => x.trim() !== ''));
}

$('btn-imp-csv').onclick = () => $('archivo-csv').click();
$('archivo-csv').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo) return;
  let importado=false;
  try {
    const filas = leerCSV(await archivo.text());
    if (filas.length < 2) throw new Error('vacío');
    const cab = filas[0].map(norm);
    const col = (...n) => cab.findIndex(c => n.includes(c));
    const iN=col('nombre'),iF=col('familia'),iG=col('grupo','grupo muscular','zona'),iC=col('carga','tipo de carga'),iT=col('notas');
    const iB=col('bloque','capacidad'),iTipo=col('tipo'),iSub=col('subtipo','sub-tipo'),iP=col('pendiente'),iM=col('motivo'),iO=col('origen_catalogo');
    if(iN<0||iG<0)throw new Error('columnas');
    const familias=new Map(FAMILIAS.map(f=>[norm(f),f]));
    const bloques=new Map(BLOQUES_EJ.map(b=>[norm(b),b]));
    const cargas=new Map(NEMEA_MODELO.cargas.map(c=>[norm(c),c]));
    const grupos=new Map(TODAS_LAS_ZONAS.map(g=>[norm(g),g]));
    const existentes=new Set((await BD.todos()).map(e=>norm(e.nombre)));
    const nuevos=[];let repetidos=0,invalidos=0;
    for(const f of filas.slice(1)){
      const val=i=>i<0?'':(f[i]||'').trim();
      const nombre=val(iN),grupo=grupos.get(norm(val(iG)))||'',carga=cargas.get(norm(val(iC)))||'';
      if(!nombre||(val(iG)&&!grupo)||(val(iC)&&!carga)){invalidos++;continue;}
      if(existentes.has(norm(nombre))){repetidos++;continue;}
      let familia=familias.get(norm(val(iF)))||'Muscular',c;
      try{
        if(iB>=0){
          const bloque=bloques.get(norm(val(iB)))||null;
          const tipo=tiposFijos(bloque).find(t=>norm(t)===norm(val(iTipo)))||null;
          const subtipo=subtiposFijos(bloque,tipo).find(t=>norm(t)===norm(val(iSub)))||null;
          if((val(iB)&&!bloque)||(val(iTipo)&&!tipo)||(val(iSub)&&!subtipo))throw new Error('clasificación');
          if(!val(iF))familia=NEMEA_MODELO.familiaCompatible(bloque,tipo);
          else familia=familias.get(norm(val(iF)))||val(iF);
          c={version:1,bloque,tipo,subtipo,pendiente:val(iP)==='1',motivo:val(iM)||null};
          NEMEA_MODELO.clasificarFicha({familia,clasificacionNemea:c});
        }else{
          if(val(iF)&&!familias.has(norm(val(iF))))throw new Error('familia');
          c=NEMEA_MODELO.clasificarFicha({familia});
        }
      }catch(_){invalidos++;continue;}
      existentes.add(norm(nombre));
      const datos={nombre,familia,grupo,carga,notas:val(iT),clasificacionNemea:c};
      if(val(iO)==='v1.18'||(iB>=0&&!c.pendiente&&['Coordinación y agilidad','Velocidad y potencia'].includes(c.bloque)))datos.origenCatalogo='v1.18';
      nuevos.push(datos);
    }
    const ok = confirm('Se van a AÑADIR ' + nuevos.length + ' ejercicios nuevos (no se borra nada).\nRepetidos que se saltan: ' + repetidos + '.\nFilas no válidas: ' + invalidos + '.\n\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }
    await BD.anadirVarios(nuevos);
    importado=true;
    await cargar();
    await prepararFiltrosCSV();
    mensaje('CSV importado.\nAñadidos: ' + nuevos.length + '\nRepetidos (saltados): ' + repetidos + '\nNo válidos: ' + invalidos);
  } catch (e) {
    mensaje(importado?'Los ejercicios se añadieron, pero no se pudo actualizar la pantalla. Cierra y vuelve a abrir NEMEA.':'El CSV no es válido. Usa nombre, grupo, carga, notas y, para el catálogo nuevo, bloque, tipo y subtipo. Se admite también la columna familia antigua. No se ha cambiado nada.', true);
  }
};

// ---------- PDF ----------
$('btn-exp-pdf').onclick = async () => {
  const lista = (await BD.todos()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (lista.length === 0) { mensaje('No hay ejercicios para exportar.', true); return; }
  const zona = $('zona-impresion');
  zona.textContent = '';
  const h1 = document.createElement('h1'); h1.textContent = 'NEMEA - Ejercicios';
  const f = document.createElement('div'); f.className = 'fecha'; f.textContent = 'Fecha: ' + fechaHoy() + ' · Total: ' + lista.length;
  zona.append(h1, f);
  [...BLOQUES_EJ,SIN_CLASIFICAR].forEach(bloque=>{
    const del=lista.filter(e=>(clasificacionDe(e).bloque||SIN_CLASIFICAR)===bloque);
    if(!del.length)return;
    const hf=document.createElement('h2');hf.textContent=bloque;zona.appendChild(hf);
    const grupos=[...new Set(del.map(e=>e.grupo||''))];
    grupos.forEach(g=>{
      const h3=document.createElement('h3');h3.textContent=g||'Sin grupo o zona';
      const tabla=document.createElement('table'),cab=tabla.insertRow();
      ['Ejercicio','Tipo / subtipo','Carga','Notas'].forEach(t=>{const th=document.createElement('th');th.textContent=t;cab.appendChild(th);});
      del.filter(e=>(e.grupo||'')===g).forEach(e=>{
        const c=clasificacionDe(e),r=tabla.insertRow();
        [e.nombre,[c.tipo,c.subtipo,c.pendiente?'Pendiente de clasificar':null].filter(Boolean).join(' · ')||'—',e.carga||'-',e.notas||''].forEach(t=>{r.insertCell().textContent=t;});
      });
      zona.append(h3,tabla);
    });
  });
  const disciplinas=document.createElement('p');disciplinas.textContent='Resistencia: Carrera, Piscina y Bici (disciplinas fijas; registro desde v1.21).';zona.appendChild(disciplinas);
  mensaje('Se abrirá la ventana de imprimir. Elige "Guardar como PDF" como destino.');
  setTimeout(() => window.print(), 300);
};
