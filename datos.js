// NEMEA v1.5 - Exportar e importar datos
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

// Deja un plan importado con la estructura correcta (tipo de plan, notas y categorías incluidos)
function limpiarPlan(p) {
  if (!p || typeof p.nombre !== 'string' || !Array.isArray(p.semanas)) return null;
  const semanas = p.semanas.map(s => ({
    notas: String((s && s.notas) || ''),
    dias: (s && Array.isArray(s.dias) ? s.dias : []).map(d => {
      const ids = Array.isArray(d && d.ejercicios) ? d.ejercicios.filter(Number.isInteger) : [];
      const categorias = {};
      if (d && d.categorias && typeof d.categorias === 'object') {
        Object.keys(d.categorias).forEach(k => {
          if (ids.includes(Number(k)) && CATEGORIAS.includes(d.categorias[k])) categorias[k] = d.categorias[k];
        });
      }
      return {
        tipo: TIPOS_DIA.includes(d && d.tipo) ? d.tipo : TIPOS_DIA[0],
        notas: String((d && d.notas) || ''),
        ejercicios: ids, categorias
      };
    })
  }));
  const o = {
    nombre: p.nombre.trim() || 'Entrenamiento',
    tipo: TIPOS_PLAN.includes(p.tipo) ? p.tipo : 'Muscular',
    notas: String(p.notas || ''), semanas
  };
  if (Number.isInteger(p.id)) o.id = p.id;
  return o;
}

// ---------- JSON ----------
$('btn-exp-json').onclick = async () => {
  const ej = await BD.todos();
  const reg = await BD.todosRegistros();
  const pl = await BD.todosPlanes();
  const copia = { app: 'APP GYM', formato: 7, fecha: new Date().toISOString(), ejercicios: ej, registros: reg, planes: pl };
  descargar('nemea-copia-' + fechaHoy() + '.json', JSON.stringify(copia, null, 2), 'application/json');
  if (typeof window.copiaExportada === 'function') window.copiaExportada();   // apunta la fecha para el recordatorio
  mensaje('Copia exportada: ' + ej.length + ' ejercicios, ' + reg.length + ' series y ' + pl.length + ' entrenamientos.\nBusca el archivo en Descargas.');
};

$('btn-imp-json').onclick = () => $('archivo-json').click();
$('archivo-json').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo) return;
  try {
    const datos = JSON.parse(await archivo.text());
    if (datos.app !== 'APP GYM' || !Array.isArray(datos.ejercicios)) throw new Error('formato');
    const ej = datos.ejercicios
      .filter(e => e && typeof e.nombre === 'string' && e.nombre.trim())
      .map(e => {
        const o = {
          nombre: e.nombre.trim(),
          familia: FAMILIAS.includes(e.familia) ? e.familia : 'Muscular',
          grupo: String(e.grupo || ''), carga: String(e.carga || ''), notas: String(e.notas || '')
        };
        if (Number.isInteger(e.id)) o.id = e.id;
        return o;
      });
    const reg = Array.isArray(datos.registros)
      ? datos.registros.filter(r => r && Number.isInteger(r.ejercicioId)).map(r => Object.assign({}, r, { tipo: tipoActual(r.tipo) }))
      : [];
    const pl = Array.isArray(datos.planes) ? datos.planes.map(limpiarPlan).filter(Boolean) : [];
    const ok = confirm('ATENCIÓN: importar esta copia BORRARÁ los ejercicios, registros y entrenamientos actuales de este dispositivo.\n\nSe importarán ' + ej.length + ' ejercicios, ' + reg.length + ' series y ' + pl.length + ' entrenamientos.\n\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }
    await BD.reemplazarTodos(ej);
    await BD.reemplazarTodosRegistros(reg);
    await BD.reemplazarTodosPlanes(pl);
    await cargar();
    mensaje('Copia importada: ' + ej.length + ' ejercicios, ' + reg.length + ' series y ' + pl.length + ' entrenamientos.');
  } catch (e) {
    mensaje('El archivo no es una copia válida de NEMEA. No se ha cambiado nada.', true);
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
