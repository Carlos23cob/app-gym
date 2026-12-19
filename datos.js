// NEMEA v1.16 - Exportar e importar datos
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
$('btn-datos').onclick = () => { mensaje(''); $('modal-datos').classList.remove('oculto'); };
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
  exigir(Number.isInteger(datos.formato) && datos.formato >= 1 && datos.formato <= 7,
    'Formato de copia desconocido o no compatible con esta versión.');
  const antiguo = datos.formato < 7;
  const avisos = [];
  for (const n of ['ejercicios', 'registros', 'planes']) {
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
    exigir(FAMILIAS.includes(e.familia), lugar + ': familia no compatible.');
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
    exigir(r.reps !== null || r.segundos !== null, lugar + ': faltan repeticiones y tiempo.');
    exigir(textoCopia(r.tipo) && r.tipo.trim(), lugar + ': tipo de serie no válido.');
    if (Object.hasOwn(TIPOS_ANTIGUOS, r.tipo)) r.tipo = TIPOS_ANTIGUOS[r.tipo];
    // Los tipos históricos no reconocidos se conservan; evitar claves reservadas del objeto de alias.
    exigir(!Object.hasOwn(Object.prototype, r.tipo), lugar + ': tipo de serie no válido.');
    opcionalTexto(r, 'notas', lugar);
    exigir(r.repsTexto === undefined || textoCopia(r.repsTexto), lugar + ': texto de repeticiones no válido.');
  });
  datos.planes.forEach(p => {
    const lugar = 'Plan ' + p.id;
    exigir(textoCopia(p.nombre) && p.nombre.trim(), lugar + ': nombre no válido.');
    if (antiguo && !p.tipo) p.tipo = 'Muscular';
    exigir(TIPOS_PLAN.includes(p.tipo), lugar + ': tipo de plan no compatible.');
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
  if (antiguo) avisos.push('Copia de formato anterior: se completarán los campos antiguos ausentes compatibles.');
  return { copia: { ejercicios: datos.ejercicios, registros: datos.registros, planes: datos.planes }, avisos };
}

$('btn-exp-json').onclick = async () => {
  try {
    const { ejercicios: ej, registros: reg, planes: pl } = await BD.leerCopia();
    const copia = { app: 'APP GYM', formato: 7, fecha: new Date().toISOString(), ejercicios: ej, registros: reg, planes: pl };
    descargar('nemea-copia-' + fechaHoy() + '.json', JSON.stringify(copia, null, 2), 'application/json');
    if (typeof window.copiaExportada === 'function') window.copiaExportada();
    mensaje('Copia exportada: ' + ej.length + ' ejercicios, ' + reg.length + ' series y ' + pl.length + ' entrenamientos.\nBusca el archivo en Descargas.');
  } catch (e) { mensaje('No se pudo exportar la copia. Comprueba el almacenamiento y vuelve a intentarlo.', true); }
};

let importandoJSON = false;
$('btn-imp-json').onclick = () => { if (!importandoJSON) $('archivo-json').click(); };
$('archivo-json').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo || importandoJSON) return;
  importandoJSON = true;
  const botones = ['btn-imp-json', 'btn-exp-json', 'btn-imp-csv', 'btn-exp-csv', 'btn-exp-csv-registros', 'btn-exp-pdf', 'btn-cerrar-datos'].map($);
  botones.forEach(b => b.disabled = true);
  let restaurada = false;
  try {
    let datos;
    try { datos = JSON.parse((await archivo.text()).replace(/^\ufeff/, '')); }
    catch (_) { throw new Error('No se puede leer el archivo JSON.'); }
    const { copia, avisos } = validarCopia(datos);
    const resumen = c => c.ejercicios.length + ' ejercicios, ' + c.registros.length + ' series y ' + c.planes.length + ' entrenamientos';
    const actual = await BD.leerCopia();
    const ok = confirm('ATENCIÓN: esta copia REEMPLAZARÁ todos los datos deportivos de este dispositivo. No los combina.\n\nActuales: ' +
      resumen(actual) + '.\nSe restaurarán: ' + resumen(copia) + '.\n\n' +
      (avisos.length ? avisos.join('\n') + '\n\n' : '') +
      'Asegúrate de haber exportado una copia reciente y cerrado las otras ventanas de NEMEA.\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }
    await BD.restaurarCopia(copia);
    restaurada = true;
    // Cerrar fichas antiguas para impedir guardar datos de antes de la restauración.
    ['modal', 'modal-plan-form', 'modal-plan', 'modal-dia', 'modal-ejercicio'].forEach(id => $(id).classList.add('oculto'));
    editandoId = ejercicioAbierto = editandoRegistroId = planAbierto = planEditando = diaAbierto = null;
    ejercicioDesdeDia = false;
    diasForm = [];
    await cargar(true);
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

$('btn-exp-csv').onclick = async () => {
  const lista = (await BD.todos()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const filas = [['nombre', 'familia', 'grupo', 'carga', 'notas']];
  lista.forEach(e => filas.push([e.nombre, familiaDe(e), e.grupo, e.carga || '', e.notas || '']));
  descargar('nemea-ejercicios-' + fechaHoy() + '.csv', '\ufeff' + filas.map(f => f.map(celdaCSV).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  mensaje('CSV de ejercicios exportado: ' + lista.length + ' ejercicios.');
};

$('btn-exp-csv-registros').onclick = async () => {
  const ej = await BD.todos();
  const reg = (await BD.todosRegistros()).sort((a, b) => b.fecha.localeCompare(a.fecha) || a.serie - b.serie);
  if (!reg.length) { mensaje('Todavía no hay registros para exportar.', true); return; }
  const nombres = new Map(ej.map(e => [e.id, e.nombre]));
  const vacio = v => (v === null || v === undefined ? '' : v);
  const filas = [['fecha', 'ejercicio', 'serie', 'peso_kg', 'repeticiones', 'segundos', 'tipo_serie', 'notas', 'repeticiones_texto']];
  reg.forEach(r => filas.push([r.fecha, nombres.get(r.ejercicioId) || 'Ejercicio borrado', r.serie, vacio(r.peso), vacio(r.reps), vacio(r.segundos), r.tipo, r.notas || '', r.repsTexto || '']));
  descargar('nemea-registros-' + fechaHoy() + '.csv', '\ufeff' + filas.map(f => f.map(celdaCSV).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  mensaje('CSV de registros exportado: ' + reg.length + ' series.');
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
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(x => x.trim() !== ''));
}

$('btn-imp-csv').onclick = () => $('archivo-csv').click();
$('archivo-csv').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo) return;
  try {
    const filas = leerCSV(await archivo.text());
    if (filas.length < 2) throw new Error('vacío');
    const cab = filas[0].map(norm);
    const col = (...n) => cab.findIndex(c => n.includes(c));
    const iN = col('nombre'), iF = col('familia'), iG = col('grupo', 'grupo muscular', 'zona'), iC = col('carga', 'tipo de carga'), iT = col('notas');
    if (iN < 0 || iG < 0) throw new Error('columnas');
    const familias = new Map(FAMILIAS.map(f => [norm(f), f]));
    const cargas = new Map(CARGAS.map(c => [norm(c), c]));
    const existentes = new Set(ejercicios.map(e => norm(e.nombre)));
    const nuevos = []; let repetidos = 0, invalidos = 0;
    filas.slice(1).forEach(f => {
      const nombre = (f[iN] || '').trim();
      const familia = iF >= 0 && (f[iF] || '').trim() ? familias.get(norm(f[iF])) : 'Muscular';
      if (!nombre || !familia) { invalidos++; return; }
      const grupo = ZONAS[familia].find(z => norm(z) === norm(f[iG]));
      const carga = familia === 'Muscular' ? cargas.get(norm(iC >= 0 ? f[iC] : '')) : '';
      if (!grupo || (familia === 'Muscular' && !carga)) { invalidos++; return; }
      if (existentes.has(norm(nombre))) { repetidos++; return; }
      existentes.add(norm(nombre));
      nuevos.push({ nombre, familia, grupo, carga, notas: iT >= 0 ? (f[iT] || '').trim() : '' });
    });
    const ok = confirm('Se van a AÑADIR ' + nuevos.length + ' ejercicios nuevos (no se borra nada).\nRepetidos que se saltan: ' + repetidos + '.\nFilas no válidas: ' + invalidos + '.\n\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }
    await BD.anadirVarios(nuevos);
    await cargar();
    mensaje('CSV importado.\nAñadidos: ' + nuevos.length + '\nRepetidos (saltados): ' + repetidos + '\nNo válidos: ' + invalidos);
  } catch (e) {
    mensaje('El CSV no es válido. Debe tener las columnas: nombre, familia, grupo, carga, notas (familia y carga son opcionales en los ejercicios musculares antiguos). No se ha cambiado nada.', true);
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
  FAMILIAS.forEach(familia => {
    const deFamilia = lista.filter(e => familiaDe(e) === familia);
    if (!deFamilia.length) return;
    const hf = document.createElement('h2'); hf.textContent = familia;
    zona.appendChild(hf);
    ZONAS[familia].forEach(g => {
      const deGrupo = deFamilia.filter(e => e.grupo === g);
      if (!deGrupo.length) return;
      const h3 = document.createElement('h3'); h3.textContent = g;
      const tabla = document.createElement('table');
      const cab = tabla.insertRow();
      ['Ejercicio', 'Carga', 'Notas'].forEach(t => { const th = document.createElement('th'); th.textContent = t; cab.appendChild(th); });
      deGrupo.forEach(e => {
        const r = tabla.insertRow();
        [e.nombre, e.carga || '-', e.notas || ''].forEach(t => { r.insertCell().textContent = t; });
      });
      zona.append(h3, tabla);
    });
  });
  mensaje('Se abrirá la ventana de imprimir. Elige "Guardar como PDF" como destino.');
  setTimeout(() => window.print(), 300);
};
